/**
 * Las cifras del tablero en el laboratorio: las calcula el motor con la misma definición que la capa semántica
 * (la prueba de paridad SQL = motor vive en `tools/estratega-360/semantica`). Una métrica sin cálculo local no se
 * aproxima: se muestra como «se consulta en la capa semántica».
 */
import type { Simulacion } from '../../../../tools/estratega-360/dist/index.js';

type Fila = Simulacion['finanzas'][number];
const SUMA: Record<string, (f: Fila) => number> = {
  ingreso_contratado: (f) => f.ingresos - f.intercompania_ingresos, produccion_bruta: (f) => f.produccion_bruta - f.intercompania_ingresos,
  ajustes_contractuales: (f) => f.ajustes_contractuales, castigos: (f) => f.castigos, ebitda: (f) => f.ebitda, flujo_operativo: (f) => f.fco, fcl: (f) => f.fcl,
  ingresos: (f) => f.ingresos, utilidad_neta: (f) => f.utilidad_neta, capex: (f) => f.capex,
}
const SALDO: Record<string, (f: Fila) => number> = { caja: (f) => f.caja, deuda: (f) => f.deuda, mrr: (f) => f.mrr, clientes_activos: (f) => f.clientes_activos, arr: (f) => f.mrr * 12 }

export function cifra(sim: Simulacion, metrica: string, filtro: { desde: string; hasta: string; libro?: string }): number | null {
  const filas = sim.finanzas.filter((f) => f.mes >= filtro.desde && f.mes <= filtro.hasta && (!filtro.libro || f.libro === filtro.libro))
  if (!filas.length) return null
  if (SUMA[metrica]) return filas.reduce((a, f) => a + SUMA[metrica]!(f), 0)
  if (SALDO[metrica]) { const ult = filas.at(-1)!.mes; return filas.filter((f) => f.mes === ult).reduce((a, f) => a + SALDO[metrica]!(f), 0) }
  const movs = sim.movimientos.filter((m) => m.mes >= filtro.desde && m.mes <= filtro.hasta)
  if (metrica === 'cash_inflow' || metrica === 'cash_outflow' || metrica === 'flujo_neto') {
    const ent = movs.filter((m) => m.direccion === 'entrada').reduce((a, m) => a + m.monto, 0), sal = movs.filter((m) => m.direccion === 'salida').reduce((a, m) => a + m.monto, 0)
    return metrica === 'cash_inflow' ? ent : metrica === 'cash_outflow' ? sal : ent - sal
  }
  const ic = filas.reduce((a, f) => a + f.ingresos - f.intercompania_ingresos, 0)
  if (metrica === 'margen_ebitda_pct') return ic ? filas.reduce((a, f) => a + f.ebitda, 0) / ic : null
  if (metrica === 'conversion_a_caja') return ic ? filas.reduce((a, f) => a + f.cobros_operativos, 0) / ic : null
  return null
}

export const esPorcentaje = (m: string): boolean => /_pct$|tasa_|conversion_/.test(m)
