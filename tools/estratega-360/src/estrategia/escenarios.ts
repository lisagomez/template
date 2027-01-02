/**
 * Evaluar opciones en todos los escenarios (spec 017, RF-44, RF-48 y RF-49). Cada opción (unos ajustes) corre en cada
 * escenario del caso y deja dos pérdidas que NO se suman:
 * - de equilibrio: cuánto quedan las partes fuera de la banda (suma de distancias a la banda);
 * - de caja: cuánta caja neta de deuda puente del libro principal al final del horizonte le falta frente a la mejor
 *   opción de ese mismo escenario. Neta, porque la revolvente sostiene la caja mínima y lo que falta lo absorbe la deuda.
 */
import type { Ajustes, Caso } from '../caso.js'
import { simula } from '../motor/simula.js'
import { lecturaPartes, maxDeuda } from '../terminos/lectura.js'

export interface EnEscenario {
  escenario: string
  partes: number; enBanda: number; fuera: string[]
  perdidaEquilibrio: number
  /** caja − deuda del libro principal en el último mes */
  cajaNeta: number
  perdidaCaja: number
  maxDeuda: number
  eq: Record<string, number>
  /** valor presente de lo que recibe cada parte (para los pisos de la cadena) */
  vpRecibe: Record<string, number>
}

export interface OpcionCandidata { id: string; nombre: string; ajustes: Ajustes }
export interface OpcionEvaluada extends OpcionCandidata { porEscenario: EnEscenario[] }

/** Distancia de un equilibrio a la banda: 0 dentro. */
export const distanciaBanda = (c: Caso, x: number): number => { const { min, max } = c.politica.banda; return x < min ? min - x : x > max ? x - max : 0 }

/** Una opción en un escenario, sin la pérdida de caja (que necesita a las demás opciones). */
export function enEscenario(c: Caso, ajustes: Ajustes, escenario: string): EnEscenario {
  const sim = simula(c, { escenario, ajustes, movimientos: false })
  const L = lecturaPartes(sim)
  const eq: Record<string, number> = {}, vpRecibe: Record<string, number> = {}
  const fuera: string[] = []
  let perdida = 0
  for (const p of L.partes) {
    eq[p.id] = p.equilibrio; vpRecibe[p.id] = p.vpRecibe
    const d = distanciaBanda(c, p.equilibrio)
    if (d > 0) fuera.push(p.id)
    perdida += d
  }
  const principal = c.libros.find((l) => l.principal)!.id
  const ultima = sim.finanzas.filter((f) => f.libro === principal).at(-1)
  return {
    escenario, partes: L.partes.length, enBanda: L.partes.length - fuera.length, fuera, perdidaEquilibrio: perdida,
    cajaNeta: ultima ? ultima.caja - ultima.deuda : 0, perdidaCaja: 0, maxDeuda: maxDeuda(sim), eq, vpRecibe,
  }
}

/** La tabla opción × escenario, con la pérdida de caja de cada una frente a la mejor de su escenario. */
export function tablaEscenarios(c: Caso, opciones: readonly OpcionCandidata[], escenarios: readonly string[] = Object.keys(c.escenarios)): OpcionEvaluada[] {
  const out = opciones.map((o) => ({ ...o, porEscenario: escenarios.map((e) => enEscenario(c, o.ajustes, e)) }))
  escenarios.forEach((_, i) => {
    const mejor = Math.max(...out.map((o) => o.porEscenario[i]!.cajaNeta))
    for (const o of out) o.porEscenario[i]!.perdidaCaja = mejor - o.porEscenario[i]!.cajaNeta
  })
  return out
}

/**
 * El peor escenario de una opción entre los que cuentan: la mayor pérdida de equilibrio; a igualdad, la mayor pérdida
 * de caja; y a igualdad, el primero en el orden del caso (determinista).
 */
export function peorEscenario(o: OpcionEvaluada, cuentan: readonly string[] = o.porEscenario.map((x) => x.escenario)): EnEscenario {
  const xs = o.porEscenario.filter((x) => cuentan.includes(x.escenario))
  return xs.reduce((peor, x) => (x.perdidaEquilibrio > peor.perdidaEquilibrio + 1e-12 || (Math.abs(x.perdidaEquilibrio - peor.perdidaEquilibrio) <= 1e-12 && x.perdidaCaja > peor.perdidaCaja + 1e-6) ? x : peor), xs[0]!)
}
