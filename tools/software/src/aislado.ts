/**
 * Donde corre el código que escribió el modelo: solo aquí, y aislado. El Supervisor tiene que ejecutarlo para juzgarlo
 * (tipos, lint, pruebas), y una prueba escrita por el modelo es código arbitrario. Hermes lo corría en un contenedor que
 * además guardaba la llave de servicio en su entorno; aquí corre con `bwrap`:
 *
 *  - sin red (`--unshare-all`): nada sale, ni a un servidor ni a un registro de paquetes;
 *  - sin la carpeta personal (`--tmpfs $HOME`): ni `.ssh`, ni la sesión de `claude`, ni los `.env` del repo;
 *  - con el entorno vacío (`--clearenv`): ninguna variable del laboratorio llega a la prueba;
 *  - escribe solo en su árbol; las dependencias instaladas y Node se montan de solo lectura.
 *
 * Sin `bwrap` no hay corrida: el gate queda `no_ejecutable`, que es rechazo. Lo escrito por un modelo no corre sin
 * aislar porque falte una herramienta.
 */
import { spawn, spawnSync } from 'node:child_process';
import { homedir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { realpathSync } from 'node:fs';

export interface Corrida {
  /** `null` si no terminó por sí misma (vencida, o no arrancó). */
  readonly codigo: number | null;
  /** La cola de stdout y stderr juntos. */
  readonly salida: string;
  readonly vencida: boolean;
  /** Por qué no arrancó, si no arrancó. */
  readonly error?: string;
}

export interface OpcionesCorrida {
  readonly cwd: string;
  readonly timeoutMs: number;
  /** Carpetas que se montan de solo lectura además de la raíz del sistema (las dependencias enlazadas, el `.git`). */
  readonly lecturas: readonly string[];
}

export type Ejecuta = (argv: readonly string[], o: OpcionesCorrida) => Promise<Corrida>;

const COLA_MAX = 16_000;
/** Los colores de la terminal: en la evidencia que lee el Ejecutor solo son ruido. */
const RE_ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, 'g');

export function bwrapDisponible(bin = 'bwrap'): boolean {
  const r = spawnSync(bin, ['--unshare-all', '--ro-bind', '/', '/', 'true'], { encoding: 'utf8', timeout: 10_000 });
  return !r.error && r.status === 0;
}

/** La carpeta de la instalación de Node que corre esto (`…/bin/node` → `…`). */
export function carpetaNode(): string {
  return dirname(dirname(realpathSync(process.execPath)));
}

/** Los argumentos de `bwrap` para una corrida. Exportado para que las pruebas vean el aislamiento entero. */
export function argumentosBwrap(argv: readonly string[], o: OpcionesCorrida, casa = homedir(), node = carpetaNode()): string[] {
  const cwd = resolve(o.cwd);
  return [
    '--ro-bind', '/', '/', '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp', '--tmpfs', casa,
    '--ro-bind', node, node,
    ...o.lecturas.flatMap((l) => ['--ro-bind', l, l]),
    '--bind', cwd, cwd,
    '--unshare-all', '--die-with-parent', '--new-session',
    '--clearenv',
    '--setenv', 'PATH', `${node}/bin:/usr/local/bin:/usr/bin:/bin`, '--setenv', 'HOME', '/tmp/casa', '--setenv', 'LANG', 'C.UTF-8',
    '--setenv', 'CI', '1', '--setenv', 'NEXT_TELEMETRY_DISABLED', '1', '--setenv', 'npm_config_cache', '/tmp/npm',
    '--chdir', cwd, '--',
    ...argv,
  ];
}

/** Corre un proceso en su grupo, con plazo, y guarda la cola de lo que dijo. */
export function correProceso(bin: string, args: readonly string[], cwd: string, timeoutMs: number): Promise<Corrida> {
  return new Promise((listo) => {
    let salida = '';
    let vencida = false;
    const anota = (b: Buffer) => { salida = (salida + b.toString('utf8').replace(RE_ANSI, '')).slice(-COLA_MAX); };
    const hijo = spawn(bin, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    const mata = () => { try { process.kill(-(hijo.pid ?? 0), 'SIGKILL'); } catch { /* ya no está */ } };
    const reloj = setTimeout(() => { vencida = true; mata(); }, timeoutMs);
    hijo.stdout.on('data', anota);
    hijo.stderr.on('data', anota);
    hijo.on('error', (e: NodeJS.ErrnoException) => { clearTimeout(reloj); listo({ codigo: null, salida, vencida: false, error: `no arrancó ${bin}: ${e.code ?? e.message}` }); });
    hijo.on('close', (codigo) => { clearTimeout(reloj); listo({ codigo: vencida ? null : codigo, salida, vencida }); });
  });
}

/** El ejecutor aislado. Lanza al crearlo si `bwrap` no está: quien lo arma decide qué decir. */
export function ejecutaAislado(bin = 'bwrap'): Ejecuta {
  if (!bwrapDisponible(bin)) throw new Error(`sin ${bin} (o sin espacios de nombres de usuario): el código del modelo no corre sin aislar`);
  return (argv, o) => correProceso(bin, argumentosBwrap(argv, o), o.cwd, o.timeoutMs);
}
