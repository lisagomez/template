/**
 * Términos de una corrida: los ajustes (palancas) se aplican SOLO hacia adelante del corte; los meses reales
 * corren con los términos iniciales. Y la participación en la holding por valor aportado ajustado al riesgo.
 */
import type { Ajustes, Caso, Parte } from '../caso.js'
import type { CapTable } from './tipos.js'
import { clona } from './util.js'

/** Copia del caso con las palancas aplicadas a partes, segmentos y política. */
export function conAjustes(caso: Caso, aj: Ajustes | undefined): Caso {
  const c = clona(caso)
  if (!aj) return c
  for (const [pid, cambios] of Object.entries(aj.partes ?? {})) {
    const p = c.partes.find((x) => x.id === pid)
    if (p) Object.assign(p, cambios)
  }
  for (const [sid, cambios] of Object.entries(aj.segmentos ?? {})) {
    const s = c.segmentos.find((x) => x.id === sid)
    if (s) Object.assign(s, cambios)
  }
  for (const [iid, cambios] of Object.entries(aj.intercompania ?? {})) {
    const i = c.intercompania.find((x) => x.id === iid)
    if (i) Object.assign(i, cambios)
  }
  Object.assign(c.politica, aj.politica ?? {})
  return c
}

export const sociosDe = (c: Caso): Parte[] => {
  const principal = c.libros.find((l) => l.principal)?.id
  return c.partes.filter((p) => p.tipo === 'socio_interno' && (p.libro ?? principal) === principal)
}

/** Participación de cada socio interno: efectivo, IP, tiempo pagado debajo de mercado en la ventana de riesgo y red. */
export function capTable(c: Caso, mult?: Record<string, number>): CapTable {
  const P = c.politica
  const m = { ...P.multiplicadores, ...(mult ?? {}) }
  const filas = sociosDe(c).map((p) => {
    const tiempoMercado = p.tarifa * (p.horasMes / 180)
    const r = p.retrib ?? [0, 0]
    // retribución pagada en la ventana de riesgo: F0 el primer año, F1 el segundo (compromiso debajo de mercado)
    const pagado = ((r[0] ?? 0) * 12 + (r[1] ?? r[0] ?? 0) * 12) / 24
    const brechaMes = Math.max(0, tiempoMercado - pagado)
    const tiempoEnRiesgo = brechaMes * P.ventanaRiesgoMeses
    const v = { efectivo: p.efectivo * m.efectivo, ip: p.ip * m.ip, tiempo: tiempoEnRiesgo * m.tiempo, red: p.red * m.red }
    const total = v.efectivo + v.ip + v.tiempo + v.red
    return {
      id: p.id, nombre: p.nombre, efectivo: p.efectivo, ip: p.ip, red: p.red, brechaMes: Math.round(brechaMes * 100) / 100,
      tiempoEnRiesgo: Math.round(tiempoEnRiesgo * 100) / 100, valor: v, valorTotal: Math.round(total * 100) / 100, pctSocios: 0, pct: 0,
    }
  })
  const suma = filas.reduce((a, f) => a + f.valorTotal, 0)
  filas.forEach((f) => { f.pctSocios = suma > 0 ? f.valorTotal / suma : 0; f.pct = f.pctSocios * (1 - P.pool) })
  return { filas, pool: P.pool, multiplicadores: m, valorTotal: suma }
}
