/**
 * El render de un proyecto con HyperFrames, en la máquina y sin red (spec 016, RF-44 y RF-49):
 *
 * - **Sin red**: corre dentro de `unshare -rn --pid --fork --kill-child`, un espacio de red propio con solo `lo`
 *   encendida (HyperFrames sirve el proyecto a su navegador por `127.0.0.1`). No hay ruta a ningún otro lado, ni a la
 *   máquina misma: un pedido a internet, a la telemetría o a la red local no llega.
 * - **Sin llaves**: el entorno es nuevo, no el del proceso. HyperFrames lee llaves de terceros del entorno y carga el
 *   `.env` de donde corre: aquí no hay ninguna, el proyecto es una carpeta sin `.env`, y la telemetría, la búsqueda de
 *   actualizaciones y la carga de `.env` van apagadas.
 * - **El navegador fijado**, comprobado por su huella antes de cada render.
 * - **Con tiempo máximo**: al pasarse, se mata el espacio de procesos entero (el navegador y FFmpeg incluidos) y se dice.
 * - **De uno en uno**: un render a la vez en este proceso.
 *
 * Un render que falla no toca nada más que su carpeta: la página y su versión no cambian.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { compruebaNavegador, leeNavegadorFijado, RAIZ_HERRAMIENTA, type NavegadorFijado } from './navegador.js';

/**
 * El tiempo máximo de un render: 180 s por un video de hasta 30 s (decisión 3 del C3 del render, firmado el 2026-11-13).
 * Se puede pedir menos, nunca más; se ajusta con lo que midan los renders reales, revisando el C3.
 */
export const TIEMPO_MAXIMO_MS = 180_000;

/** El tiempo que se le da a un render: el pedido, sin pasar del máximo firmado. */
export const tiempoDelRender = (pedido?: number): number => Math.min(pedido ?? TIEMPO_MAXIMO_MS, TIEMPO_MAXIMO_MS);

/** El CLI de HyperFrames instalado (fijado exacto en la raíz del repo). Solo se usa su `render` (decisión 1 del C3). */
export const CLI_HYPERFRAMES = join(dirname(createRequire(import.meta.url).resolve('hyperframes/package.json')), 'bin', 'hyperframes.mjs');

/** El entorno completo del render: nada se hereda del proceso. */
export function entornoDelRender(casa: string, navegador: string): Record<string, string> {
  return {
    PATH: '/usr/sbin:/usr/bin:/bin', HOME: casa, TMPDIR: casa, XDG_CONFIG_HOME: join(casa, 'config'), XDG_CACHE_HOME: join(casa, 'cache'),
    HYPERFRAMES_CONFIG_DIR: join(casa, 'hyperframes'), HYPERFRAMES_CACHE_DIR: join(casa, 'cache'), LANG: 'C.UTF-8', TZ: 'UTC',
    HYPERFRAMES_NO_TELEMETRY: '1', DO_NOT_TRACK: '1', HYPERFRAMES_NO_UPDATE_CHECK: '1', HYPERFRAMES_NO_CAPTURE_DOTENV: '1', HYPERFRAMES_SKIP_SKILLS: '1',
    HYPERFRAMES_BROWSER_PATH: navegador,
  };
}

/** `unshare` con su red y sus procesos propios; dentro, encender `lo` y, solo si se pudo, correr el programa. */
export function comandoAislado(programa: readonly string[]): { readonly programa: string; readonly args: readonly string[] } {
  return { programa: 'unshare', args: ['-rn', '--pid', '--fork', '--kill-child', 'sh', '-c', 'ip link set lo up && exec "$@"', 'sh', ...programa] };
}

export interface OpcionesRender {
  /** La carpeta con `index.html`, ya revisada. */
  readonly proyecto: string;
  readonly salida: string;
  /** Sin pasar de `TIEMPO_MAXIMO_MS`; sin él, ese máximo. */
  readonly tiempoMaximoMs?: number;
  readonly calidad?: 'draft' | 'standard';
  /** Otro programa en lugar del CLI de HyperFrames (pruebas). Recibe los mismos argumentos. */
  readonly cli?: string;
  readonly navegador?: { readonly fijado: NavegadorFijado; readonly raiz: string };
}

export type ResultadoRender = { readonly ok: true; readonly archivo: string; readonly ms: number } | { readonly ok: false; readonly motivo: string };

const sinColor = (s: string) => s.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '');

/** Las últimas líneas que dicen algo, para el motivo de una falla. Nunca el entorno: no tiene nada que contar. */
function ultimas(salida: string): string {
  const lineas = sinColor(salida).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('@hf-progress') && !/^\[INFO\]/.test(l) && !/^[█░\s]+\d+%/.test(l));
  return lineas.slice(-3).join(' · ').slice(0, 400);
}

async function ejecuta(o: OpcionesRender): Promise<ResultadoRender> {
  const nav = o.navegador ?? { fijado: leeNavegadorFijado(), raiz: RAIZ_HERRAMIENTA };
  const comprobado = await compruebaNavegador(nav.fijado, nav.raiz);
  if (!comprobado.ok) return comprobado;
  const casa = join(dirname(o.salida), '.casa-render');
  mkdirSync(casa, { recursive: true });
  const args = [o.cli ?? CLI_HYPERFRAMES, 'render', '-o', o.salida, '--quality', o.calidad ?? 'standard', '--fps', '30', '--workers', '1', '--no-browser-gpu', '--strict'];
  const c = comandoAislado([process.execPath, ...args]);
  const inicio = Date.now();
  const tiempo = tiempoDelRender(o.tiempoMaximoMs);
  return new Promise<ResultadoRender>((listo) => {
    let salida = '';
    let cortado = false;
    // El tipo de `env` de la raíz (Next) pide `NODE_ENV`; aquí no se pone a propósito: nada del proceso entra al render.
    const env = entornoDelRender(casa, comprobado.ruta) as NodeJS.ProcessEnv;
    const hijo = spawn(c.programa, [...c.args], { cwd: o.proyecto, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const guarda = (b: Buffer) => { salida = (salida + b.toString('utf8')).slice(-20_000); };
    hijo.stdout.on('data', guarda);
    hijo.stderr.on('data', guarda);
    const reloj = setTimeout(() => {
      cortado = true;
      try { process.kill(-hijo.pid!, 'SIGKILL'); } catch { /* ya terminó */ }
    }, tiempo);
    hijo.on('error', (e) => { clearTimeout(reloj); rmSync(casa, { recursive: true, force: true }); listo({ ok: false, motivo: `no se pudo aislar el render: ${e.message}` }); });
    hijo.on('close', (codigo) => {
      clearTimeout(reloj);
      // La casa del render es temporal y deja enlaces (el de PulseAudio, con voz): no se queda en el paquete.
      rmSync(casa, { recursive: true, force: true });
      const ms = Date.now() - inicio;
      if (cortado || codigo !== 0) rmSync(o.salida, { force: true });
      if (cortado) listo({ ok: false, motivo: `el render pasó de ${Math.round(tiempo / 1000)} s y se cortó; no quedó video y la página no cambió` });
      else if (codigo !== 0) listo({ ok: false, motivo: `el render falló (salida ${codigo ?? 'sin código'}): ${ultimas(salida) || 'sin detalle'}` });
      else if (!existsSync(o.salida)) listo({ ok: false, motivo: 'el render terminó sin dejar el video' });
      else listo({ ok: true, archivo: o.salida, ms });
    });
  });
}

let cola: Promise<unknown> = Promise.resolve();

/** Rinde un proyecto ya revisado. De uno en uno: el siguiente espera a que termine el anterior. */
export function rinde(o: OpcionesRender): Promise<ResultadoRender> {
  const r = cola.then(() => ejecuta(o));
  cola = r.catch(() => undefined);
  return r;
}
