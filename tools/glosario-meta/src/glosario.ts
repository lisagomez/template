/**
 * El glosario: todas las entradas, una sola vez. Quien necesite una cifra de Meta la pide aquí por su `id` y recibe la
 * fórmula, la regla de agregación y la cita; nadie la vuelve a escribir.
 */
import { agregaEntrada, type Fila, type OpcionesAgrega, type Resultado } from './agrega.js'
import { texto } from './expresion.js'
import { ANUNCIOS } from './entradas/anuncios.js'
import { ORGANICO } from './entradas/organico.js'
import { MENSAJERIA } from './entradas/mensajeria.js'
import { MEDICION } from './entradas/medicion.js'
import { NEGOCIO } from './entradas/negocio.js'
import { DESCARTES } from './entradas/descartes.js'
import type { Area, Descarte, Entrada } from './tipos.js'

export const GLOSARIO: readonly Entrada[] = [...ANUNCIOS, ...ORGANICO, ...MENSAJERIA, ...MEDICION, ...NEGOCIO]
export { DESCARTES }

const POR_ID = new Map(GLOSARIO.map((e) => [e.id, e]))

export class EntradaInexistente extends Error {
  constructor(id: string) {
    super(`«${id}» no está en el glosario de Meta: no se calcula por fuera; se propone como entrada`)
    this.name = 'EntradaInexistente'
  }
}

/** La entrada por su `id`. Una que no existe es un error, no un `undefined` que alguien llene con una cuenta propia. */
export function entrada(id: string): Entrada {
  const e = POR_ID.get(id)
  if (!e) throw new EntradaInexistente(id)
  return e
}

export const existe = (id: string): boolean => POR_ID.has(id)
export const porArea = (a: Area): readonly Entrada[] => GLOSARIO.filter((e) => e.area === a)

/**
 * Agrega N filas con la regla de la entrada. Las filas traen las variables de la fórmula por su nombre (p. ej.
 * `{ spend, impressions }` para el CPM), y opcionalmente el valor que Meta ya calculó (`cpm`) en ese nivel.
 */
export function agrega(id: string, filas: readonly Fila[], opciones?: OpcionesAgrega): Resultado {
  return agregaEntrada(entrada(id), filas, opciones)
}

/** Una sola fila: la fórmula sobre valores ya agregados en el nivel correcto. */
export function calcula(id: string, valores: Fila): Resultado {
  return agregaEntrada(entrada(id), [valores])
}

/** El valor, o `null`: para quien solo quiere la cifra (el motivo sigue en `agrega`). */
export function valor(id: string, valores: Fila): number | null {
  return calcula(id, valores).valor
}

/** Redondeo de PRESENTACIÓN (no cambia la fórmula): a `decimales`, respetando el `null`. */
export function redondea(x: number | null, decimales = 0): number | null {
  return x === null ? null : Math.round(x * 10 ** decimales) / 10 ** decimales
}

/** La fórmula para personas (`spend ÷ impressions × 1000`), o la regla si no es una cifra. */
export function formulaTexto(e: Entrada): string {
  return e.formula ? texto(e.formula.expr) : (e.regla ?? '')
}

export type { Area, Descarte, Entrada }
