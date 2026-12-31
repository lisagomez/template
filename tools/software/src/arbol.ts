/**
 * Los árboles de git del departamento. Tres reglas que vienen de lo que Hermes aprendió, y de dos huecos suyos:
 *
 *  - Todo parte de una BASE fija: un commit resuelto una vez al pedir. Las sub-tareas, la integración y la rama que se
 *    concreta salen del mismo commit (en Hermes las sub-tareas salían de `origin/master` y la integración del HEAD del
 *    clon, y podían no coincidir).
 *  - El cambio se mide contra la base, no contra HEAD. En Hermes el diff era contra HEAD: si el modelo hacía commit, el
 *    diff quedaba vacío y los chequeos pasaban sobre cero archivos. Aquí el agente no tiene terminal y no puede hacer
 *    commit, y aun así se mide contra la base.
 *  - El paquete que se juzga es el parche, no el árbol: `cambio.patch` y `base`. El Supervisor lo aplica en un árbol
 *    limpio, y lo que se aprueba (la huella) son esos bytes. Lo que quede en el árbol del Ejecutor no viaja.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const RE_SHA = /^[0-9a-f]{40}$/;
/** Lo que el Ejecutor entrega en su carpeta de intento, y nada más. */
export const PAQUETE = ['base', 'cambio.patch', 'resumen.json'] as const;

export class ErrorGit extends Error {
  override readonly name = 'ErrorGit';
}

/** `git -C cwd …`. Lanza con el código y la cola de stderr; un binario que falta lo dice. */
export function git(cwd: string, args: readonly string[], entrada?: string): string {
  const r = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8', input: entrada, maxBuffer: 256 * 1024 * 1024 });
  if (r.error) throw new ErrorGit(`git no arrancó: ${r.error.message}`);
  if (r.status !== 0) throw new ErrorGit(`git ${args[0] ?? ''} salió con ${r.status ?? 'señal'}: ${(r.stderr ?? '').trim().slice(-400)}`);
  return r.stdout ?? '';
}

/** El commit de una referencia, en sus 40 caracteres. */
export function resuelveBase(repo: string, ref = 'HEAD'): string {
  const sha = git(repo, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]).trim();
  if (!RE_SHA.test(sha)) throw new ErrorGit(`${ref} no es un commit de ${repo}`);
  return sha;
}

/** Abre un árbol separado en la base, o reusa el que ya está (un reintento sigue sobre lo que dejó el anterior). */
export function abreArbol(repo: string, dir: string, base: string): { readonly nuevo: boolean } {
  if (existsSync(join(dir, '.git'))) return { nuevo: false };
  mkdirSync(dirname(dir), { recursive: true });
  git(repo, ['worktree', 'add', '--detach', '--quiet', dir, base]);
  return { nuevo: true };
}

/** Quita el árbol y su registro. Nunca lanza: limpiar no tumba una tarea. */
export function cierraArbol(repo: string, dir: string): void {
  try { git(repo, ['worktree', 'remove', '--force', dir]); } catch { rmSync(dir, { recursive: true, force: true }); }
  try { git(repo, ['worktree', 'prune']); } catch { /* el registro se poda en la próxima */ }
}

/** Aplica un parche al árbol, sin commit. Lanza con el motivo si no aplica limpio: ningún modelo resuelve un conflicto. */
export function aplicaParche(dir: string, parche: string): void {
  if (!parche.trim()) return;
  git(dir, ['apply', '--whitespace=nowarn', '-'], parche);
}

/**
 * Junta varios parches sobre la base, en orden. Cada parche cuenta desde la base, así que dos que comparten una
 * dependencia traen el mismo cambio: con `--3way` ese cambio repetido se junta limpio, y un choque de verdad lanza
 * (la integración de Hermes, `git apply` en orden topológico, con la misma regla: el conflicto escala).
 */
export function juntaParches(dir: string, parches: readonly { readonly de: string; readonly parche: string }[]): void {
  for (const p of parches) {
    if (!p.parche.trim()) continue;
    try { git(dir, ['apply', '--3way', '--whitespace=nowarn', '-'], p.parche); } catch (e) {
      throw new ErrorGit(`conflicto al juntar ${p.de}: ${(e as Error).message}`);
    }
  }
}

/** Todo lo que cambió en el árbol contra la base: lo nuevo, lo modificado y lo borrado. */
export function parcheDe(dir: string, base: string): string {
  git(dir, ['add', '-A']);
  return git(dir, ['diff', '--cached', '--binary', '--no-color', '--no-ext-diff', '--no-renames', base]);
}

export interface CambioArchivo {
  readonly ruta: string;
  readonly estado: 'nuevo' | 'modificado' | 'borrado';
  readonly binario: boolean;
  /** Las líneas que el parche agrega a este archivo, sin el `+`. */
  readonly agregadas: readonly string[];
  /** El número (1-based, en el archivo nuevo) de cada línea agregada, en el mismo orden. */
  readonly numeros: readonly number[];
}

/**
 * La ruta de una cabecera `diff --git a/P b/P` (sin renombres las dos son iguales, así que un espacio no confunde).
 * Una cabecera entre comillas se devuelve entera; una línea que no es cabecera, `null`.
 */
function rutaDeCabecera(l: string): string | null {
  if (!l.startsWith('diff --git ')) return null;
  const resto = l.slice('diff --git '.length);
  if (resto.startsWith('"')) return resto;
  if (!resto.startsWith('a/')) return resto;
  const p = resto.slice(2, 2 + (resto.length - 5) / 2);
  return resto === `a/${p} b/${p}` ? p : resto;
}

/**
 * Los archivos que toca un parche, leídos del parche mismo. Una ruta entre comillas (espacios o caracteres raros) se
 * devuelve tal cual, entre comillas: el chequeo de forma la rechaza.
 */
export function leeParche(parche: string): CambioArchivo[] {
  const salida: { ruta: string; estado: CambioArchivo['estado']; binario: boolean; agregadas: string[]; numeros: number[] }[] = [];
  let actual: (typeof salida)[number] | null = null;
  let enCabecera = false;
  let n = 0;
  for (const l of parche.split('\n')) {
    const ruta = rutaDeCabecera(l);
    if (ruta !== null) {
      actual = { ruta, estado: 'modificado', binario: false, agregadas: [], numeros: [] };
      salida.push(actual);
      enCabecera = true;
      continue;
    }
    if (!actual) continue;
    if (enCabecera) {
      if (l.startsWith('new file mode')) actual.estado = 'nuevo';
      else if (l.startsWith('deleted file mode')) actual.estado = 'borrado';
      else if (l.startsWith('GIT binary patch') || l.startsWith('Binary files')) actual.binario = true;
      else if (l.startsWith('@@')) { enCabecera = false; n = Number(/\+(\d+)/.exec(l)?.[1] ?? 1); }
      continue;
    }
    if (l.startsWith('@@')) { n = Number(/\+(\d+)/.exec(l)?.[1] ?? 1); continue; }
    if (l.startsWith('+')) { actual.agregadas.push(l.slice(1)); actual.numeros.push(n); n += 1; }
    else if (l.startsWith(' ')) n += 1;
  }
  return salida;
}

/**
 * El git de un árbol separado: su registro (`.git/worktrees/<n>`) y la carpeta `.git` común del repo, que lo contiene.
 * Medido el 2026-12-31: una prueba de `plataforma` corre `git status` sobre su árbol, y con el `.git` escondido fallaba
 * en los tres intentos sin que el cambio tuviera nada que ver. De solo lectura basta: `git status` no necesita escribir.
 */
export function gitDelArbol(dir: string): { readonly registro: string; readonly comun: string } | null {
  const p = join(dir, '.git');
  if (!existsSync(p) || lstatSync(p).isDirectory()) return null;
  const registro = /^gitdir:\s*(.+)$/m.exec(readFileSync(p, 'utf8'))?.[1]?.trim();
  return registro ? { registro, comun: dirname(dirname(registro)) } : null;
}

/**
 * Enlaza las dependencias instaladas del repo en un árbol: el árbol no instala nada y no sale a la red. Devuelve las
 * carpetas reales enlazadas, para montarlas de solo lectura en el aislamiento.
 */
export function enlazaDependencias(repo: string, dir: string): string[] {
  const enlazadas: string[] = [];
  const enlaza = (rel: string) => {
    const real = join(repo, rel);
    const destino = join(dir, rel);
    if (!existsSync(real) || !lstatSync(real).isDirectory() || existsSync(destino)) return;
    symlinkSync(real, destino, 'dir');
    enlazadas.push(real);
  };
  enlaza('node_modules');
  const tools = join(repo, 'tools');
  if (existsSync(tools)) for (const t of readdirSync(tools)) if (existsSync(join(dir, 'tools', t))) enlaza(join('tools', t, 'node_modules'));
  return enlazadas;
}
