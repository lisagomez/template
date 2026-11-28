/**
 * El andamio (Scaffolder): lee un módulo, dice si se le pueden escribir pruebas aisladas y prepara el
 * workspace con la misma forma que el repo. Sin modelo.
 *
 * Elegible, en esta versión, es un módulo que se prueba solo: sin directivas de Next (`'use server'`,
 * `'use client'`) y sin importar nada que no sea `node:`. Lo demás pide dobles de prueba (Supabase, Next,
 * alias `@/`) y se dice por qué se omite, en vez de generar pruebas que no pueden correr.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, posix } from 'node:path';

export interface Modulo {
  /** Ruta relativa a la raíz del repo, con `/`. */
  readonly ruta: string;
  readonly fuente: string;
  readonly sha256: string;
  readonly exportaciones: readonly string[];
  readonly importaciones: readonly string[];
  /** Dónde va la prueba, relativa a la raíz del repo: `<feature>/pruebas/<nombre>.ts`. */
  readonly prueba: string;
  /** Cómo la prueba importa el módulo, relativo a la prueba. */
  readonly importa: string;
  readonly elegible: boolean;
  readonly motivo: string | null;
}

const RE_RUTA = /^(?!\/)(?!.*\.\.)[A-Za-z0-9_./()[\]-]+\.(?:ts|mts|js|mjs)$/;
const RE_EXPORTA = /^export\s+(?:default\s+)?(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/gm;
const RE_EXPORTA_LISTA = /^export\s*\{([^}]*)\}\s*;?\s*$/gm;
const RE_IMPORTA = /^\s*(import|export)\s+(type\s+)?(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]/gm;
const RE_DIRECTIVA = /^\s*['"]use (server|client)['"]/;

export const rutaValida = (ruta: string): boolean => RE_RUTA.test(ruta);

export const sha256 = (texto: string): string => createHash('sha256').update(texto).digest('hex');

export function exportacionesDe(fuente: string): string[] {
  const nombres = new Set<string>();
  for (const m of fuente.matchAll(RE_EXPORTA)) if (m[1]) nombres.add(m[1]);
  for (const m of fuente.matchAll(RE_EXPORTA_LISTA)) {
    for (const parte of (m[1] ?? '').split(',')) {
      const limpio = parte.trim().replace(/^type\s+/, '');
      if (!limpio || parte.trim().startsWith('type ')) continue;
      const alias = limpio.split(/\s+as\s+/).pop()?.trim();
      if (alias) nombres.add(alias);
    }
  }
  return [...nombres].sort();
}

/** Las importaciones de valor: las de solo tipos se borran al quitar los tipos y no cuentan. */
export function importacionesDe(fuente: string): string[] {
  const salida = new Set<string>();
  for (const m of fuente.matchAll(RE_IMPORTA)) if (!m[2] && m[3]) salida.add(m[3]);
  return [...salida].sort();
}

/** `src/features/auth/services/destino.ts` → `src/features/auth/pruebas/destino.ts`. */
export function rutaDePrueba(ruta: string): string {
  const nombre = basename(ruta, extname(ruta));
  return posix.join(posix.dirname(posix.dirname(ruta)), 'pruebas', `${nombre}${extname(ruta)}`);
}

function motivoDe(fuente: string, importaciones: readonly string[], exportaciones: readonly string[]): string | null {
  const directiva = RE_DIRECTIVA.exec(fuente);
  if (directiva) return `lleva 'use ${directiva[1]}': corre dentro de Next y pide dobles de prueba`;
  const ajenas = importaciones.filter((i) => !i.startsWith('node:'));
  if (ajenas.length) return `importa ${ajenas.slice(0, 3).join(', ')}: pide dobles de prueba, fuera de esta versión`;
  if (!exportaciones.length) return 'no exporta nada que probar';
  return null;
}

export function analiza(ruta: string, fuente: string): Modulo {
  if (!rutaValida(ruta)) throw new Error(`ruta inválida: ${ruta}`);
  const exportaciones = exportacionesDe(fuente);
  const importaciones = importacionesDe(fuente);
  const prueba = rutaDePrueba(ruta);
  const rel = posix.relative(posix.dirname(prueba), ruta);
  const motivo = motivoDe(fuente, importaciones, exportaciones);
  return {
    ruta, fuente, sha256: sha256(fuente), exportaciones, importaciones, prueba,
    importa: rel.startsWith('.') ? rel : `./${rel}`, elegible: motivo === null, motivo,
  };
}

/** Escribe en el workspace la fuente, tal cual, en su ruta del repo, y deja lista la carpeta de la prueba. */
export function escribeAndamio(dir: string, m: Pick<Modulo, 'ruta' | 'fuente' | 'prueba'>): void {
  const destino = join(dir, m.ruta);
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, m.fuente);
  mkdirSync(dirname(join(dir, m.prueba)), { recursive: true });
}
