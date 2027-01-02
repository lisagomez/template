/**
 * Cobranza: cada mes de servicio deja, por pagador, una cohorte por cobrar que se cobra con la curva del pagador
 *   cobro(t) = Σ_k IC(t−k) × (1 − castigo) × p(k)
 * El castigo se reconoce en el mes del servicio. Un saldo inicial (o el de un mes registrado) se cobra con la cola
 * de la curva. La identidad que queda: cobros aplicados = IC − castigos − ΔCxC.
 */
import type { Caso } from '../caso.js'
import type { Bucket, EstadoLibro, Mundo } from './mundo.js'

export interface CobroMes { pagador: string; mesServicio: string; monto: number }
/** `cobroCaja` es lo que entró al banco por servicios; `cobrosAplicados` suma el anticipo que se aplicó (base de una regalía). */
export interface Cobranza { cobros: CobroMes[]; cobroCaja: number; cobrosAplicados: number; castigos: number; cxc: number; cxcPrev: number }

const curvaDe = (c: Caso, id: string) => c.pagadores.find((p) => p.id === id)!
/** La cola de la curva, normalizada: cómo se cobra un saldo que ya tiene antigüedad. */
const cola = (curva: readonly number[]): number[] => {
  const t = curva.slice(1)
  const s = t.reduce((a, b) => a + b, 0)
  return s > 0 ? t.map((x) => x / s) : [1]
}

/** Un saldo con antigüedad se cobra con la cola de la curva del pagador, sin castigo. */
const saldoDe = (c: Caso, mesServicio: string, t: number, ic: number, pagador: string): Bucket => ({ mesServicio, t, ic, pagador, saldo: true, curva: cola(curvaDe(c, pagador).curva), castigo: 0 })

export const cxcDe = (L: EstadoLibro, _c: Caso, t: number): number => {
  let total = 0
  for (const b of L.cxcBuckets) {
    // lo cobrado hasta t: la suma de la curva en orden, sin copiarla
    let cobrado = 0
    for (let i = 0, n = Math.min(b.curva.length, t - b.t + 1); i < n; i++) cobrado += b.curva[i]!
    total += b.ic * (1 - b.castigo) * (1 - cobrado)
  }
  return total
}

/** Siembra los saldos iniciales de CxC de un libro en su primer pagador (o por pagador si se declararon). */
export function siembraSaldo(L: EstadoLibro, c: Caso, libro: string, t0: number, mesPrevio: string): void {
  const s = c.libros.find((l) => l.id === libro)!.saldosIniciales
  const porPagador = Object.keys(s.cxcPagadores).length ? s.cxcPagadores : null
  const primer = c.lineas.find((l) => c.segmentos.find((g) => g.id === l.segmento)?.libro === libro)?.monetizacion[0]?.pagador
  if (porPagador) for (const [pg, m] of Object.entries(porPagador)) L.cxcBuckets.push(saldoDe(c, mesPrevio, t0, m, pg))
  else if (s.cxc > 0 && primer) L.cxcBuckets.push(saldoDe(c, mesPrevio, t0, s.cxc, primer))
  L.cxcSaldo.clear()
}

/** Un mes de cobranza simulada. */
export function cobra(M: Mundo, L: EstadoLibro, mes: string, t: number, porCobrar: Map<string, number>, aplicados: number): Cobranza {
  const c = M.S
  const cxcPrev = cxcDe(L, c, t - 1)
  let castigos = 0
  for (const [pagador, ic] of porCobrar) {
    if (Math.abs(ic) < 1e-12) continue
    const pg = curvaDe(c, pagador)
    L.cxcBuckets.push({ mesServicio: mes, t, ic, pagador, saldo: false, curva: pg.curva, castigo: pg.castigoPct })
    castigos += ic * pg.castigoPct
  }
  const cobros: CobroMes[] = []
  const vivos: Bucket[] = []
  for (const b of L.cxcBuckets) {
    const k = t - b.t
    const p = b.curva[k] ?? 0
    const monto = b.ic * (1 - b.castigo) * p
    if (monto !== 0) cobros.push({ pagador: b.pagador, mesServicio: b.mesServicio, monto })
    if (k < b.curva.length - 1) vivos.push(b)
  }
  L.cxcBuckets = vivos
  const cobroCaja = cobros.reduce((a, x) => a + x.monto, 0)
  return { cobros, cobroCaja, cobrosAplicados: cobroCaja + aplicados, castigos, cxc: cxcDe(L, c, t), cxcPrev }
}

/**
 * Un mes registrado: los cobros salen de la identidad con la ΔCxC del cierre. Lo cobrado liquida primero lo que ya se
 * debía (primero lo más viejo), con su mes de servicio; lo que sobra es cobro de servicios del mes. El saldo final se
 * reparte por pagador.
 */
export function cobraRegistrado(M: Mundo, L: EstadoLibro, mes: string, t: number, ic: number, castigos: number, dCxc: number, porCobrar: Map<string, number>, aplicados: number): Cobranza {
  const c = M.S
  const cxcPrev = cxcDe(L, c, t - 1)
  const cobrosAplicados = ic - castigos - dCxc
  const cxcFin = cxcPrev + dCxc
  const cobroCaja = cobrosAplicados - aplicados
  const pesos = [...porCobrar.entries()].filter(([, v]) => v > 0)
  const total = pesos.reduce((a, [, v]) => a + v, 0)
  const cobros: CobroMes[] = []
  let resto = cobroCaja
  for (const b of [...L.cxcBuckets].sort((x, y) => x.t - y.t)) {
    const pendiente = cxcDe({ ...L, cxcBuckets: [b] }, c, t - 1)
    const monto = Math.min(resto, pendiente)
    if (monto > 0) { cobros.push({ pagador: b.pagador, mesServicio: b.mesServicio, monto }); resto -= monto }
  }
  for (const [pagador, v] of pesos) if (resto > 0 && total > 0) cobros.push({ pagador, mesServicio: mes, monto: resto * v / total })
  L.cxcBuckets = pesos.map(([pagador, v]) => saldoDe(c, mes, t + 1, total > 0 ? cxcFin * v / total : 0, pagador))
  return { cobros, cobroCaja, cobrosAplicados, castigos, cxc: cxcFin, cxcPrev }
}
