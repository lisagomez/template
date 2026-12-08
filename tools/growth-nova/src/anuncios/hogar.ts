/**
 * Dónde viven los datos de los clientes reales (PRP-024): en `GROWTH_NOVA_HOME`, siempre fuera del repo y con permisos
 * solo para el dueño. Si la ruta resuelve dentro del repo, también por un enlace simbólico, o dentro de cualquier otro
 * repo git (el checkout principal visto desde un worktree, por ejemplo), se rechaza: un archivo del cliente en un repo
 * acaba en un commit. Ahí viven la base PGlite, el registro de inquilinos reales (D-6), las trazas y
 * la carpeta de cada workspace con sus paquetes.
 */
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';

export interface Hogar {
  readonly raiz: string;
  readonly base: string;
  readonly inquilinos: string;
  readonly trazas: string;
  readonly workspaces: string;
  /** El token de Meta de cada workspace y el secreto de la app (PRP-026): archivos 600 en carpetas 700. */
  readonly secretos: string;
}

/** La ruta real: resuelve los enlaces del tramo que ya existe y deja igual el resto. */
function real(p: string): string {
  let actual = resolve(p);
  const resto: string[] = [];
  while (!existsSync(actual)) {
    const padre = dirname(actual);
    if (padre === actual) break;
    resto.unshift(basename(actual));
    actual = padre;
  }
  return join(realpathSync(actual), ...resto);
}

const dentroDe = (hijo: string, padre: string): boolean => {
  const r = relative(padre, hijo);
  return r === '' || (!r.startsWith('..') && !isAbsolute(r));
};

/** El repo git que contiene la ruta, si hay uno: el primer ancestro con `.git` (carpeta, o archivo en un worktree). */
function repoQueContiene(ruta: string): string | null {
  for (let d = ruta; ; d = dirname(d)) {
    if (existsSync(join(d, '.git'))) return d;
    if (dirname(d) === d) return null;
  }
}

export function hogarDe(ruta: string | undefined, repo: string): Hogar {
  if (!ruta?.trim()) throw new Error('GROWTH_NOVA_HOME sin definir: los datos de un cliente viven en una carpeta fuera del repo, nombrada a propósito');
  const raiz = real(ruta);
  if (dentroDe(raiz, real(repo))) throw new Error('GROWTH_NOVA_HOME resuelve dentro del repo: los datos de un cliente no pueden vivir ahí');
  const otro = repoQueContiene(raiz);
  if (otro) throw new Error(`GROWTH_NOVA_HOME resuelve dentro de un repo git (${otro}): los datos de un cliente no pueden vivir ahí`);
  return { raiz, base: join(raiz, 'base'), inquilinos: join(raiz, 'inquilinos'), trazas: join(raiz, 'trazas'), workspaces: join(raiz, 'workspaces'), secretos: join(raiz, 'secretos') };
}

/** Crea las carpetas con permisos 700. Una carpeta que ya existía queda también en 700. */
export function preparaHogar(h: Hogar): void {
  for (const d of [h.raiz, h.base, h.inquilinos, h.trazas, h.workspaces, h.secretos]) {
    mkdirSync(d, { recursive: true, mode: 0o700 });
    chmodSync(d, 0o700);
  }
}

/** Los inquilinos reales de la carpeta, crudos: los valida `registroConReales`. */
export function leeInquilinosReales(h: Hogar): unknown[] {
  if (!existsSync(h.inquilinos)) return [];
  return readdirSync(h.inquilinos).filter((n) => n.endsWith('.json')).sort().map((n) => JSON.parse(readFileSync(join(h.inquilinos, n), 'utf8')) as unknown);
}
