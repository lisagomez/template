/**
 * El navegador del render, fijado por huella (spec 016, fase 6). HyperFrames baja su Chrome si no se le da otro; aquí
 * se le da siempre uno, bajado una vez (`npm run navegador`) y comprobado byte por byte contra `navegador.json` antes de
 * cada render. Con otro binario, o sin él, el render no corre y dice por qué.
 */
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

/** La carpeta de la herramienta: `navegador.json` y `.navegador/` viven ahí. */
export const RAIZ_HERRAMIENTA = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const esquemaNavegadorFijado = z.strictObject({
  nota: z.string(),
  version: z.string().regex(/^\d+\.\d+\.\d+\.\d+$/),
  plataforma: z.string(),
  archivo: z.string().regex(/^[\w./-]+$/).refine((a) => !a.split('/').includes('..'), 'sin `..`'),
  /** `sha256:<hex>`: con el prefijo, la auditoría de credenciales la reconoce como ancla pública. */
  huella: z.string().regex(/^sha256:[0-9a-f]{64}$/),
});
export type NavegadorFijado = z.output<typeof esquemaNavegadorFijado>;

export const leeNavegadorFijado = (raiz = RAIZ_HERRAMIENTA): NavegadorFijado =>
  esquemaNavegadorFijado.parse(JSON.parse(readFileSync(join(raiz, 'navegador.json'), 'utf8')));

/** La huella de un archivo, como `sha256:<hex>`. */
export async function sha256DeArchivo(ruta: string): Promise<string> {
  const h = createHash('sha256');
  for await (const trozo of createReadStream(ruta)) h.update(trozo as Buffer);
  return `sha256:${h.digest('hex')}`;
}

export type Comprobacion = { readonly ok: true; readonly ruta: string } | { readonly ok: false; readonly motivo: string };

/** Lo ya comprobado en este proceso, por ruta, tamaño y fecha: no se vuelve a leer el binario en cada render. */
const comprobados = new Map<string, string>();

export async function compruebaNavegador(fijado: NavegadorFijado = leeNavegadorFijado(), raiz = RAIZ_HERRAMIENTA): Promise<Comprobacion> {
  const ruta = join(raiz, fijado.archivo);
  if (!existsSync(ruta)) return { ok: false, motivo: `falta el navegador fijado (${fijado.version}): hay que bajarlo una vez con «npm run navegador» en la herramienta de video` };
  const s = statSync(ruta);
  const clave = `${ruta}|${s.size}|${s.mtimeMs}`;
  const huella = comprobados.get(clave) ?? await sha256DeArchivo(ruta);
  if (huella !== fijado.huella) return { ok: false, motivo: `el navegador no es el fijado: su huella es ${huella.slice(0, 19)}… y se esperaba ${fijado.huella.slice(0, 19)}…` };
  comprobados.set(clave, huella);
  return { ok: true, ruta };
}
