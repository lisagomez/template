/**
 * El corredor (Executor): corre UNA prueba con el runner nativo de Node y mide la cobertura del módulo.
 * Es lo único con shell de esta herramienta, y su comando es fijo: el modelo escribe el archivo de
 * prueba, nunca la línea de comando.
 *
 * Dos corridas, porque en Node 22 el modelo de permisos y la cobertura no conviven:
 *  1. `encierro`: `--permission` con lectura solo del workspace, sin escritura, sin hijos ni workers.
 *     Una prueba que escribe disco, lanza procesos o lee fuera del workspace cae aquí.
 *  2. `cobertura`: la misma prueba con `--experimental-test-coverage`, lcov a un temporal FUERA del
 *     workspace (el artefacto no se ensucia) y acotada al módulo con `--test-coverage-include`.
 *
 * Las dos con entorno limpio: ni una variable del proceso padre (llaves incluidas) llega a la prueba.
 * La red NO la cierra el modelo de permisos de Node 22: la cierra `sin_trampas` estáticamente. Es un
 * límite declarado, no un sandbox (ver PRP-021).
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const TIMEOUT_DEFAULT_MS = 60_000;
const SALIDA_MAX = 16_000;

export interface Porcentaje { readonly total: number; readonly cubiertas: number; readonly pct: number }
export interface Cobertura { readonly lineas: Porcentaje; readonly ramas: Porcentaje; readonly funciones: Porcentaje; readonly sinCubrir: readonly number[] }

export interface Corrida {
  readonly fase: 'encierro' | 'cobertura';
  readonly exit: number | null;
  readonly agotada: boolean;
  readonly pasaron: number;
  readonly fallaron: number;
  readonly salida: string;
}

export interface Medicion {
  /** Verde: las dos corridas en exit 0, al menos una prueba y ninguna en rojo. */
  readonly verde: boolean;
  readonly corridas: readonly Corrida[];
  readonly cobertura: Cobertura | null;
}

/** Lo único que hereda la prueba. Sin HOME, sin llaves, sin NODE_OPTIONS. */
export function entornoLimpio(): NodeJS.ProcessEnv {
  return { PATH: process.env.PATH ?? '/usr/bin:/bin', NODE_ENV: 'test', TZ: 'UTC', LANG: 'C.UTF-8', NO_COLOR: '1' };
}

const cuenta = (salida: string, que: 'pass' | 'fail'): number => Number(new RegExp(`^ℹ ${que} (\\d+)$`, 'm').exec(salida)?.[1] ?? 0);

function corre(fase: Corrida['fase'], args: readonly string[], cwd: string, timeoutMs: number): Promise<Corrida> {
  return new Promise((listo) => {
    const hijo = spawn(process.execPath, args, { cwd, env: entornoLimpio(), detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let salida = '';
    let agotada = false;
    const junta = (b: Buffer) => { salida = (salida + b.toString()).slice(-SALIDA_MAX); };
    hijo.stdout.on('data', junta);
    hijo.stderr.on('data', junta);
    const reloj = setTimeout(() => {
      agotada = true;
      try { if (hijo.pid) process.kill(-hijo.pid, 'SIGKILL'); } catch { /* ya salió */ }
    }, timeoutMs);
    const termina = (exit: number | null) => {
      clearTimeout(reloj);
      listo({ fase, exit, agotada, pasaron: cuenta(salida, 'pass'), fallaron: cuenta(salida, 'fail'), salida });
    };
    hijo.on('error', (e) => { salida += `\n${e.message}`; termina(null); });
    hijo.on('close', (code) => termina(code));
  });
}

const BASE = ['--disable-warning=ExperimentalWarning', '--experimental-test-isolation=none', '--test', '--test-reporter=spec', '--test-reporter-destination=stdout'];

const porcentaje = (total: number, cubiertas: number): Porcentaje => ({ total, cubiertas, pct: total === 0 ? 100 : Math.round((cubiertas / total) * 10_000) / 100 });

/** Del lcov, el registro del módulo. Sin registro, null: no medido no es cero ni cien. */
export function leeLcov(lcov: string, ruta: string): Cobertura | null {
  const registro = lcov.split('end_of_record').find((r) => r.split('\n').some((l) => l.trim() === `SF:${ruta}`));
  if (!registro) return null;
  const n = (clave: string) => Number(new RegExp(`^${clave}:(\\d+)$`, 'm').exec(registro)?.[1] ?? 0);
  const sinCubrir = [...registro.matchAll(/^DA:(\d+),0$/gm)].map((m) => Number(m[1]));
  return { lineas: porcentaje(n('LF'), n('LH')), ramas: porcentaje(n('BRF'), n('BRH')), funciones: porcentaje(n('FNF'), n('FNH')), sinCubrir };
}

const enVerde = (c: Corrida) => c.exit === 0 && !c.agotada && c.pasaron > 0 && c.fallaron === 0;

/** Corre `prueba` (relativa a `dir`) y mide `fuente` (relativa a `dir`). */
export async function mide(dirCrudo: string, prueba: string, fuente: string, timeoutMs = TIMEOUT_DEFAULT_MS): Promise<Medicion> {
  const dir = realpathSync(dirCrudo);
  const encierro = await corre('encierro', ['--permission', `--allow-fs-read=${dir}`, ...BASE, prueba], dir, timeoutMs);
  if (!enVerde(encierro)) return { verde: false, corridas: [encierro], cobertura: null };
  const tmp = mkdtempSync(join(tmpdir(), 'autocobertura-lcov-'));
  try {
    const lcov = join(tmp, 'lcov.info');
    const args = [...BASE, '--experimental-test-coverage', `--test-coverage-include=${fuente}`, '--test-reporter=lcov', `--test-reporter-destination=${lcov}`, prueba];
    const cobertura = await corre('cobertura', args, dir, timeoutMs);
    let texto = '';
    try { texto = readFileSync(lcov, 'utf8'); } catch { /* sin lcov: no medido */ }
    return { verde: enVerde(cobertura), corridas: [encierro, cobertura], cobertura: leeLcov(texto, fuente) };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

/** Lo que el Fixer le devuelve al generador: la cola de la corrida que cayó, sin ruido. */
export function resumenDeFallas(m: Medicion, max = 3_000): string {
  const ultima = m.corridas[m.corridas.length - 1];
  if (!ultima) return 'no corrió';
  const cabeza = `fase ${ultima.fase}: exit ${ultima.exit ?? 'sin código'}${ultima.agotada ? ' (agotó el tiempo)' : ''}, ${ultima.pasaron} pasaron, ${ultima.fallaron} fallaron`;
  const fallas = ultima.salida.includes('✖ failing tests:') ? ultima.salida.slice(ultima.salida.indexOf('✖ failing tests:')) : ultima.salida;
  return `${cabeza}\n${fallas.slice(-max)}`;
}
