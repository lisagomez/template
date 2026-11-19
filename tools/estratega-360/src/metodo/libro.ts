/**
 * El libro de movimientos de efectivo y sus dos lecturas, más la consolidación con eliminación intercompañía:
 *   CI_red = CI_unidades + CI_HQ − intercompañía      CO_red = CO_unidades + CO_HQ − intercompañía
 */
import type { Actividad, Movimiento, Vista } from './contrato.js'

export interface Totales { inflow: number; outflow: number; neto: number }

const suma = (xs: readonly Movimiento[], dir: Movimiento['direccion']): number =>
  xs.filter((m) => m.direccion === dir).reduce((a, m) => a + m.monto, 0)

export const totales = (xs: readonly Movimiento[]): Totales => {
  const inflow = suma(xs, 'entrada')
  const outflow = suma(xs, 'salida')
  return { inflow, outflow, neto: inflow - outflow }
}

export const actividadDe = (m: Movimiento, vista: Vista): Actividad => (vista === 'nif' ? m.actividadNif : m.actividad)

/** Inflow y outflow por actividad en una vista. */
export function porActividad(xs: readonly Movimiento[], vista: Vista): Record<Actividad, Totales> {
  const de = (a: Actividad) => totales(xs.filter((m) => actividadDe(m, vista) === a))
  return { operacion: de('operacion'), inversion: de('inversion'), financiamiento: de('financiamiento') }
}

/** La red consolidada: se eliminan los movimientos intercompañía de las dos puntas. */
export function consolida(xs: readonly Movimiento[]): { red: Totales; sinEliminar: Totales; intercompania: { inflow: number; outflow: number } } {
  const inter = xs.filter((m) => m.esIntercompania)
  return {
    red: totales(xs.filter((m) => !m.esIntercompania)),
    sinEliminar: totales(xs),
    intercompania: { inflow: suma(inter, 'entrada'), outflow: suma(inter, 'salida') },
  }
}

/** Lectura por periodo de caja: inflow y outflow por mes de fecha valor. */
export function porPeriodo(xs: readonly Movimiento[]): Map<string, Totales> {
  const meses = [...new Set(xs.map((m) => m.mes))].sort()
  return new Map(meses.map((mes) => [mes, totales(xs.filter((m) => m.mes === mes))]))
}

const CATEGORIAS_COBRO = new Set(['cobro_cliente', 'cobro_aseguradora', 'cobro_capita', 'cobro_paciente'])

/**
 * Lectura por cohorte de servicio: lo cobrado de lo producido en cada mes, sin anticipos no aplicados. Un anticipo ya
 * aplicado sí es cobro de su mes de servicio: pásalo en `aplicadosPorMes` (sale del devengo, no de un movimiento de caja).
 */
export function cobradoPorCohorte(xs: readonly Movimiento[], aplicadosPorMes: ReadonlyMap<string, number> = new Map()): Map<string, number> {
  const out = new Map<string, number>(aplicadosPorMes)
  for (const m of xs) {
    if (m.direccion !== 'entrada' || !CATEGORIAS_COBRO.has(m.categoria) || m.esAnticipoNoAplicado || !m.mesServicio) continue
    out.set(m.mesServicio, (out.get(m.mesServicio) ?? 0) + m.monto)
  }
  return out
}

export const esCobroDeServicio = (m: Movimiento): boolean => CATEGORIAS_COBRO.has(m.categoria)
