/**
 * Lo común de las pruebas del glosario: las rutas y los lectores. Las pruebas importan el glosario por `../dist`,
 * el mismo camino que sus consumidores (`tools/<x>/src` → `../../glosario-meta/dist`), nunca `src/` directo.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

export const HERR = join(import.meta.dirname, '..')
export const RAIZ = join(HERR, '..', '..')
export const json = <T = unknown>(ruta: string): T => JSON.parse(readFileSync(join(HERR, ruta), 'utf8')) as T

export interface Ficha { readonly id: string; readonly clase?: string; readonly definicion?: { readonly url?: string } }
export interface ArchivoFichas { readonly area: string; readonly fichas: readonly Ficha[]; readonly descartes?: readonly { readonly campo: string; readonly motivo: string }[] }

/** Las fichas por área tal como salieron de los extractores (`fichas/<area>.json`). */
export function fichas(): ArchivoFichas[] {
  return readdirSync(join(HERR, 'fichas')).filter((n) => n.endsWith('.json')).sort().map((n) => json<ArchivoFichas>(join('fichas', n)))
}

export interface UsoActual { readonly formulas: readonly { readonly id: string; readonly entrada?: string; readonly descarte?: string; readonly archivo: string; readonly linea: number }[] }
export const usoActual = (): UsoActual => json<UsoActual>('fuentes/uso-actual.json')
