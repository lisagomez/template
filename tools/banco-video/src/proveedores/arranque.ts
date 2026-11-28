/**
 * Cómo arranca el pod (TAR-11): la imagen va fijada por digest (C1) y no trae nada del banco. El
 * código del pod (`pod/*.py`, `pod/motores/*.py` y el plan `config/pod.json`) viaja en el entorno
 * del contenedor, comprimido, con su huella SHA-256:
 *
 *   1. el contenedor lo desempaca en `/opt/banco` SOLO si la huella coincide (si no, no arranca);
 *   2. levanta el vigilante (RF-23) en un bucle que lo reinicia si cae, ANTES que el servidor, y sin los
 *      tokens del banco ni de Hugging Face, que no usa. Lo que dice va al volumen y al registro del contenedor;
 *   3. y deja como proceso principal al servidor del banco, que se prepara y sirve el protocolo.
 *
 * El servidor repite esa huella en `/salud` y el conductor exige que sea la que mandó: así queda
 * dicho qué programa corrió los motores (RF-10). Sin registro de imágenes propio, sin SSH ni
 * Jupyter (no se arranca el `/start.sh` de la imagen): una superficie menos (C3).
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { z } from 'zod';
import type { Red } from './red.js';
import type { OpcionesRunpod } from './runpod.js';

const paso = z.looseObject({ id: z.string().min(1), tipo: z.enum(['git', 'archivo', 'orden', 'pesos']) });
const huella = z.string().regex(/^(sha256:[0-9a-f]{64}|gitblob:[0-9a-f]{40})$/);

export const configPod = z.object({
  version: z.literal('1'),
  runpod: z.object({
    imagen: z.string().regex(/@sha256:[0-9a-f]{64}$/, 'la imagen va por digest (C1), nunca por etiqueta'),
    puerto: z.number().int().positive(),
    disco_gb: z.number().int().positive(),
    volumen_gb: z.number().int().min(10),
    ruta_volumen: z.string().startsWith('/'),
    cuda_minima: z.string().regex(/^\d+\.\d+$/),
    ram_minima_gb: z.number().int().positive(),
  }),
  plazos: z.object({ carga_s: z.number().positive(), genera_s: z.number().positive() }),
  /** Los motores se quedan cargados a la vez si el pod tiene esta RAM (alternativa 1 del mapa de la corrida). */
  residentes: z.object({ ram_minima_gb: z.number().positive(), motivo: z.string() }).optional(),
  inventario: z.array(z.string()).min(1),
  preparacion: z.array(paso).min(1),
  motores: z.record(z.string(), z.object({
    trabajador: z.object({ python: z.string(), programa: z.string(), args: z.record(z.string(), z.union([z.string(), z.number()])) }),
    pesos: z.object({
      repo: z.string(), revision: z.string().regex(/^[0-9a-f]{40}$/), token: z.boolean(),
      descarga: z.array(z.string()).min(1), archivos: z.record(z.string(), huella.nullable()),
    }),
  })),
});
export type ConfigPod = z.infer<typeof configPod>;

export const cargaConfigPod = (ruta: string): ConfigPod => configPod.parse(JSON.parse(readFileSync(ruta, 'utf8')));

/** El código del pod, empacado. `huella` es la del paquete tal como viaja. */
export interface PaquetePod { readonly b64: string; readonly huella: string; readonly archivos: readonly string[] }

/** Lo que el entorno de un contenedor aguanta sin problema (una variable, y el cuerpo de `POST /pods` < 100 KB). */
export const PAQUETE_MAX_BYTES = 60_000;

function archivosDelPod(dirPod: string): string[] {
  const py = (d: string, pre: string) => readdirSync(d, { withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.py')).map((e) => `${pre}${e.name}`);
  return [...py(dirPod, ''), ...py(join(dirPod, 'motores'), 'motores/')].sort();
}

export function paqueteDelPod(dirPod: string, rutaConfig: string): PaquetePod {
  cargaConfigPod(rutaConfig); // un plan que no valida no se manda
  const nombres = archivosDelPod(dirPod);
  const contenido: Record<string, string> = Object.fromEntries(nombres.map((n) => [n, readFileSync(join(dirPod, n), 'utf8')]));
  contenido['pod.json'] = readFileSync(rutaConfig, 'utf8');
  const gz = gzipSync(Buffer.from(JSON.stringify(contenido), 'utf8'), { level: 9 });
  const b64 = gz.toString('base64');
  if (b64.length > PAQUETE_MAX_BYTES) throw new Error(`el código del pod empacado ocupa ${b64.length} bytes, más de ${PAQUETE_MAX_BYTES}`);
  return { b64, huella: `sha256:${createHash('sha256').update(gz).digest('hex')}`, archivos: [...nombres, 'pod.json'] };
}

/** Desempaca en $BANCO_CODIGO_DIR solo si la huella coincide. Solo biblioteca estándar: corre con el Python de la imagen. */
const DESEMPACA = [
  'import base64,gzip,hashlib,json,os',
  'd=os.environ["BANCO_CODIGO_DIR"]',
  'b=base64.b64decode(os.environ["BANCO_CODIGO"])',
  'h="sha256:"+hashlib.sha256(b).hexdigest()',
  'if h!=os.environ.get("BANCO_CODIGO_SHA256"): raise SystemExit("el codigo del banco no coincide con su huella: no arranca")',
  'for r,c in json.loads(gzip.decompress(b)).items():',
  '  if r.startswith("/") or ".." in r.split("/"): raise SystemExit("ruta invalida en el paquete: "+r)',
  '  p=os.path.join(d,r); os.makedirs(os.path.dirname(p),exist_ok=True)',
  '  open(p,"w",encoding="utf-8").write(c)',
].join('\n');

/** El programa de arranque del contenedor: `bash -c` con este texto. */
export const PROGRAMA_ARRANQUE = [
  'set -eu',
  'export BANCO_RAIZ="${BANCO_RAIZ:-/workspace}"',
  'export BANCO_DIR="${BANCO_DIR:-$BANCO_RAIZ/.banco}"',
  'export BANCO_CODIGO_DIR="${BANCO_CODIGO_DIR:-/opt/banco}"',
  'mkdir -p "$BANCO_DIR" "$BANCO_CODIGO_DIR"',
  `python3 -I -B -c '${DESEMPACA}'`,
  'unset BANCO_CODIGO',
  '( unset BANCO_TOKEN HF_TOKEN; while true; do python3 -I -B "$BANCO_CODIGO_DIR/vigilante.py" || true; sleep 5; done ) 2>&1 | tee -a "$BANCO_DIR/vigilante.log" &',
  'exec python3 -I -B "$BANCO_CODIGO_DIR/servidor.py" >>"$BANCO_DIR/servidor.log" 2>&1',
].join('\n');

/** El arranque y el entorno que lo acompaña. Los tokens los pone quien crea el pod, no esto. */
export function arranqueDelPod(p: PaquetePod, puerto: number) {
  return {
    entrypoint: ['/bin/bash', '-c'] as const,
    cmd: [PROGRAMA_ARRANQUE] as const,
    env: { BANCO_CODIGO: p.b64, BANCO_CODIGO_SHA256: p.huella, BANCO_PUERTO: String(puerto) },
  };
}

/** Las opciones de `nubeRunpod` que salen del plan del pod: lo demás (red, llave, token) lo pone el conductor. */
export function opcionesRunpodDe(c: ConfigPod, o: { red: Red; llave: () => string; tokenPod: string; paquete: PaquetePod }): OpcionesRunpod {
  const a = arranqueDelPod(o.paquete, c.runpod.puerto);
  return {
    red: o.red, llave: o.llave, tokenPod: o.tokenPod, puertoPod: c.runpod.puerto, imagen: c.runpod.imagen,
    discoGb: c.runpod.disco_gb, volumenGb: c.runpod.volumen_gb, rutaVolumen: c.runpod.ruta_volumen,
    cudaMinima: c.runpod.cuda_minima, ramMinimaGb: c.runpod.ram_minima_gb, arranque: { entrypoint: a.entrypoint, cmd: a.cmd },
  };
}
