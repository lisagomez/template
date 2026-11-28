/**
 * Lo que comparten las pruebas del servidor del pod: un pod de verdad (el Python de `pod/`) en
 * 127.0.0.1, con un plan de prueba (pesos chicos con su huella, el motor simulado y un `nvidia-smi`
 * falso que dice 50 % de uso y 12000 MiB), y un cliente que habla con él con el token.
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { temporal } from './_ayuda.ts';

export const DIR_POD = fileURLToPath(new URL('../pod/', import.meta.url));
export const TOKEN_HF = 'hf_de_prueba_no_es_real';

const sha256 = (b: string) => `sha256:${createHash('sha256').update(b).digest('hex')}`;
const gitblob = (b: string) => `gitblob:${createHash('sha1').update(`blob ${Buffer.byteLength(b)}\0${b}`).digest('hex')}`;

/** Un bin con `nvidia-smi` y `runpodctl` falsos, delante del PATH. */
export function binFalso(dir: string): string {
  const bin = join(dir, 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'nvidia-smi'), '#!/bin/sh\nwhile :; do echo "50, 12000"; sleep 0.05; done\n');
  writeFileSync(join(bin, 'runpodctl'), `#!/bin/sh\necho "$@" >> "${join(dir, 'runpodctl.txt')}"\n`);
  chmodSync(join(bin, 'nvidia-smi'), 0o755);
  chmodSync(join(bin, 'runpodctl'), 0o755);
  return bin;
}

/** Copia `origen` en `{pesos}` y exige que el token de HF esté (o no) según el paso: el C3 del plan, medido. */
const COPIA = 'import os,shutil,sys; o,d,q=sys.argv[1:4]; t="HF_TOKEN" in os.environ; assert t==(q=="si"), "HF_TOKEN presente=%s" % t; shutil.copytree(o,d,dirs_exist_ok=True)';
const SIN_TOKEN = 'import os; assert "HF_TOKEN" not in os.environ and "BANCO_TOKEN" not in os.environ, "un token llegó a un paso que no lo pide"';

export const PESOS = { wan: { 'modelo.bin': 'pesos de wan', 'config.json': '{"dim": 5120}' }, ltx: { 'transformador.safetensors': 'pesos de ltx' } };

/** El plan del pod para las pruebas: la misma forma que `config/pod.json`, sin red ni GPU. */
/**
 * Con `residentes`, la RAM mínima para dejar los motores cargados a la vez. Con `paralelo`, los pesos de Wan bajan en
 * paralelo y no terminan hasta que un paso POSTERIOR deja una marca: en serie, la preparación no acabaría nunca.
 */
export function planDePrueba(dir: string, o: { malo?: boolean; residentes?: number; paralelo?: boolean } = {}) {
  const origen = join(dir, 'origen');
  for (const [m, archivos] of Object.entries(PESOS)) {
    mkdirSync(join(origen, m), { recursive: true });
    for (const [n, c] of Object.entries(archivos)) writeFileSync(join(origen, m, n), o.malo && n === 'modelo.bin' ? `${c} alterado` : c);
  }
  const motor = (m: 'wan' | 'ltx', fps: number, token: boolean, archivos: Record<string, string>) => ({
    trabajador: { python: 'python3', programa: 'motores/simulado.py', args: { fps, pesos: `{pesos}/${Object.keys(archivos)[0]}`, carga_s: 0.3 } },
    pesos: { repo: `prueba/${m}`, revision: 'a'.repeat(40), token, descarga: ['python3', '-c', COPIA, join(origen, m), '{pesos}', token ? 'si' : 'no'], archivos },
  });
  const marca = join(dir, 'marca-del-paso-siguiente');
  const esperaMarca = `import os,time; [time.sleep(0.05) for _ in range(200) if not os.path.exists(${JSON.stringify(marca)})]; assert os.path.exists(${JSON.stringify(marca)}), "en serie: el paso siguiente no corrió"`;
  const pesosWan = { id: 'pesos-wan', tipo: 'pesos', motor: 'wan-2.2', ...(o.paralelo ? { en_paralelo: true } : {}) };
  const wan = motor('wan', 16, false, { 'modelo.bin': sha256(PESOS.wan['modelo.bin']), 'config.json': gitblob(PESOS.wan['config.json']) });
  if (o.paralelo) wan.pesos.descarga = ['python3', '-c', `${esperaMarca}; ${COPIA}`, join(origen, 'wan'), '{pesos}', 'no'];
  return {
    version: '1',
    runpod: { imagen: `runpod/pytorch@sha256:${'0'.repeat(64)}`, puerto: 8000, disco_gb: 40, volumen_gb: 260, ruta_volumen: '/workspace', cuda_minima: '13.2', ram_minima_gb: 128 },
    plazos: { carga_s: 30, genera_s: 60 },
    ...(o.residentes ? { residentes: { ram_minima_gb: o.residentes, motivo: 'prueba' } } : {}),
    inventario: ['python3', '-c', 'print("simulado==1.0")'],
    preparacion: o.paralelo
      ? [
        pesosWan,
        { id: 'entorno', tipo: 'orden', argv: ['python3', '-c', SIN_TOKEN], hecho: '{raiz}/entornos/.hecho' },
        { id: 'marca', tipo: 'orden', argv: ['python3', '-c', `open(${JSON.stringify(marca)}, "w").close()`] },
        { id: 'pesos-ltx', tipo: 'pesos', motor: 'ltx-2.5' },
      ]
      : [
        { id: 'entorno', tipo: 'orden', argv: ['python3', '-c', SIN_TOKEN], hecho: '{raiz}/entornos/.hecho' },
        pesosWan,
        { id: 'pesos-ltx', tipo: 'pesos', motor: 'ltx-2.5' },
      ],
    motores: {
      'wan-2.2': wan,
      'ltx-2.5': motor('ltx', 24, true, { 'transformador.safetensors': sha256(PESOS.ltx['transformador.safetensors']) }),
    },
  };
}

export interface PodDePrueba {
  readonly base: string;
  readonly token: string;
  readonly dir: string;
  readonly raiz: string;
  readonly proc: ChildProcess;
  pide(ruta: string, init?: RequestInit, token?: string): Promise<Response>;
  salud(): Promise<Record<string, unknown>>;
  espera(fase: string): Promise<Record<string, unknown>>;
  cierra(): void;
}

export const SONDA_OK = { ok: true, falta: [], runpodctl: '/usr/bin/runpodctl', version: 'runpodctl v1.14.4', llave: 'presente (40 caracteres)' };

/**
 * Levanta `pod/servidor.py` con su plan de prueba y espera a que escuche. Con `dir`, sobre el volumen de otro (un reinicio).
 * El vigilante no corre aquí: su latido con la sonda lo deja la prueba (`sonda`; `null`, sin latido).
 */
export async function levantaPod(o: { malo?: boolean; prepara?: boolean; env?: Record<string, string>; dir?: string; sonda?: Record<string, unknown> | null; residentes?: number; paralelo?: boolean } = {}): Promise<PodDePrueba> {
  const dir = o.dir ?? temporal('banco-pod-');
  const raiz = join(dir, 'workspace');
  mkdirSync(join(raiz, '.banco'), { recursive: true });
  if (!o.dir && o.sonda !== null) writeFileSync(join(raiz, '.banco', 'latido.json'), JSON.stringify({ cuando: new Date().toISOString(), apagar: false, motivo: 'prueba', sonda: o.sonda ?? SONDA_OK }));
  if (!o.dir) writeFileSync(join(dir, 'pod.json'), JSON.stringify(planDePrueba(dir, o)));
  const token = randomBytes(32).toString('hex');
  const proc = spawn('python3', ['-I', '-B', join(DIR_POD, 'servidor.py')], {
    env: {
      NODE_ENV: 'test', PATH: `${binFalso(dir)}:/usr/bin:/bin`, BANCO_RAIZ: raiz, BANCO_DIR: join(raiz, '.banco'), BANCO_PLAN: join(dir, 'pod.json'), BANCO_TOKEN: token,
      HF_TOKEN: TOKEN_HF, BANCO_HOST: '127.0.0.1', BANCO_PUERTO: '0', BANCO_PREPARA_PAUSA_S: '0.1', BANCO_CODIGO_SHA256: 'sha256:prueba',
      ...(o.prepara === false ? { BANCO_PREPARA: 'no' } : {}), ...o.env,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const errores: string[] = [];
  proc.stderr!.on('data', (d: Buffer) => { errores.push(d.toString()); });
  const linea = await new Promise<string>((ok, no) => {
    createInterface({ input: proc.stdout! }).once('line', ok);
    proc.once('exit', (c) => { no(new Error(`el servidor salió con ${c}: ${errores.join('')}`)); });
  });
  const base = `http://127.0.0.1:${(JSON.parse(linea) as { escuchando: number }).escuchando}`;
  const pide = (ruta: string, init: RequestInit = {}, t = token) => fetch(`${base}${ruta}`, { ...init, headers: { authorization: `Bearer ${t}`, ...(init.headers ?? {}) } });
  const salud = async () => (await (await pide('/salud')).json()) as Record<string, unknown>;
  const espera = async (fase: string) => {
    for (let i = 0; i < 200; i += 1) {
      const s = await salud();
      if (s.fase === fase) return s;
      await new Promise((r) => { setTimeout(r, 50); });
    }
    throw new Error(`el pod no llegó a «${fase}»: ${JSON.stringify(await salud())}`);
  };
  return { base, token, dir, raiz, proc, pide, salud, espera, cierra: () => { proc.kill('SIGKILL'); } };
}
