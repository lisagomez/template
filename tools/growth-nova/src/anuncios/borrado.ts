/**
 * El borrado de un lote se verifica, no se supone (PRP-024, fase 4). Borrar en Postgres no borra bytes: la fila vieja
 * queda en la página hasta `VACUUM FULL`, y el WAL la guarda hasta cambiar de segmento. Por eso, antes de vaciar, se
 * toman testigos del contenido (los textos y los números que solo ese lote tiene), y después del mantenimiento se buscan
 * en cada archivo de la base, WAL incluido. La constancia lleva cuántos se buscaron y cuántos se hallaron, nunca cuáles.
 *
 * Medido el 2026-12-05 en PGlite 0.5.8: tras vaciar, VACUUM FULL y CHECKPOINT, el contenido sigue en el WAL; tras tres
 * `pg_switch_wal()` con su CHECKPOINT, ya no está en ningún archivo. Comprimido (TOAST) o en jsonb (los números, en
 * binario), la búsqueda no lo vería aunque estuviera: por eso el lote se guarda como texto sin comprimir.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DatosDelLote } from './lotes.js';

const FECHA = /^\d{4}-\d{2}-\d{2}([T ][\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/;
const MAX_TESTIGOS = 200;

/** Lo que el texto guardado tiene literal: el valor tal como lo escribe `JSON.stringify`, sin las comillas. */
const literal = (v: string): string => JSON.stringify(v).slice(1, -1);

function recoge(x: unknown, acc: Set<string>): void {
  if (typeof x === 'string') { if (x.length >= 8 && !FECHA.test(x)) acc.add(literal(x)); return; }
  if (typeof x === 'number') { const t = JSON.stringify(x); if (Number.isFinite(x) && t.replace(/[-.]/g, '').length >= 5) acc.add(t); return; }
  if (Array.isArray(x)) { for (const v of x) recoge(v, acc); return; }
  if (x && typeof x === 'object') for (const v of Object.values(x)) recoge(v, acc);
}

/**
 * Los testigos de un lote: sus textos de 8 caracteres o más que no son fechas, y sus números de 5 cifras o más, como
 * aparecen en el texto guardado. Sin los que también estén en lo que queda del lote tras vaciarlo (`queda`: la lectura).
 */
export function testigosDe(contenido: readonly string[], queda: string): string[] {
  const acc = new Set<string>();
  for (const c of contenido) recoge(JSON.parse(c), acc);
  return [...acc].filter((t) => !queda.includes(t)).sort((a, b) => b.length - a.length || (a < b ? -1 : 1)).slice(0, MAX_TESTIGOS);
}

/** Cuántas filas tenía el lote: las del export que leyó el lector y las del registro de ventas. */
export function conteoDe(datos: DatosDelLote, ventas: number): number {
  if (datos.tipo === 'conciliacion' || datos.tipo === 'clinica') return datos.meta.dias.length + ventas;
  if (datos.tipo === 'embudo') return datos.embudo.filas.length;
  return datos.filas.length;
}

function archivos(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => join(d.parentPath, d.name));
}

/**
 * Cuáles de los testigos aparecen en algún archivo bajo `dir` (o solo en los que `incluye` acepte). Devuelve los
 * hallados para contarlos, nunca para imprimirlos.
 */
export function hallaEnArchivos(dir: string, testigos: readonly string[], incluye: (ruta: string) => boolean = () => true): string[] {
  if (!testigos.length) return [];
  const buscados = testigos.map((t) => Buffer.from(t, 'utf8'));
  const hallados = new Set<number>();
  for (const f of archivos(dir).filter(incluye)) {
    const b = readFileSync(f);
    buscados.forEach((t, i) => { if (!hallados.has(i) && b.includes(t)) hallados.add(i); });
    if (hallados.size === buscados.length) break;
  }
  return [...hallados].map((i) => testigos[i]!);
}

/**
 * Si un archivo de la base guarda el contenido de los lotes: el WAL, y la tabla de lotes y su TOAST (con sus segmentos
 * `.1`, `_fsm`, `_vm`). Un testigo que antes de vaciar ya aparece fuera de ellos (un número en `postgresql.conf`, unas
 * cifras dentro de una huella) no prueba nada y se descarta.
 */
export function deContenido(dir: string, relaciones: readonly string[]): (ruta: string) => boolean {
  const wal = join(dir, 'pg_wal');
  const rel = relaciones.map((r) => join(dir, r));
  return (f) => f.startsWith(`${wal}/`) || rel.some((r) => f === r || f.startsWith(`${r}.`) || f.startsWith(`${r}_`));
}
