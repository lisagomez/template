/**
 * El reloj de caja de un libro en un mes: capital de trabajo, pagos de impuestos y bono, aportaciones, dividendos
 * con reserva legal (LGSM 19-20) y freno de caja, y el libro de movimientos con su línea revolvente.
 */
import type { EstadoLibro, Mundo } from './mundo.js'
import { fijaPct, pago, politicaT } from './mundo.js'
import type { MesLibro } from './resultados.js'
import type { Bufer } from './contable.js'
import { mesNum, miles } from './util.js'

export interface CajaMes {
  cxp: number; dCxp: number; inventario: number; dInv: number; isrPagado: number; ptuPagada: number; bonoPagado: number
  aportaciones: number; aportacionesSocios: number; dividendo: number; divMinor: number; reservaSep: number
  retencionEnterada: number
}

/** CxP de lo que se compra a crédito, inventario y los pagos del calendario fiscal. */
export function capitalTrabajo(M: Mundo, L: EstadoLibro, x: MesLibro): CajaMes {
  const P = politicaT(M, x.real), C = P.calendario, mn = mesNum(x.mes)
  const inventario = x.dInvReg !== null ? L.inventario + x.dInvReg : x.T.inventarioObjetivo
  // se compra a crédito lo consumido más lo que se repone de inventario (compras = consumo + ΔInventario)
  const base = x.T.costoDirecto + x.T.adquisicion + x.comisiones + (inventario - L.inventario)
  // la ΔCxP de un cierre incluye las retenciones por enterar: la CxP propia es lo demás
  const cxp = x.dCxpReg !== null ? L.cxpPrev + x.dCxpReg - x.partes.retenciones : base * P.dpo / 30
  let isrPagado = 0, ptuPagada = 0, bonoPagado = 0
  if (mn === C.pagoIsr) { isrPagado = L.isrPP; L.isrPP = 0 }
  if (mn === C.pagoPtu) { ptuPagada = L.ptuPP; L.ptuPP = 0 }
  if (mn === C.pagoBono) {
    bonoPagado = L.bonoPP
    if (bonoPagado > 0) M.S.partes.filter((p) => p.tipo === 'socio_interno' && p.pesoBono > 0).forEach((p) => pago(M, x.mes, x.libro, p.id, 'bono', bonoPagado * p.pesoBono))
    L.bonoPP = 0
  }
  isrPagado += x.isrPagadoReg; L.isrPP -= x.isrPagadoReg
  L.isrPP += x.isr; L.ptuPP += x.ptu; L.bonoPP += x.bono
  const retencionEnterada = L.retencionesPorEnterar
  return { cxp, dCxp: cxp - L.cxpPrev, inventario, dInv: inventario - L.inventario, isrPagado, ptuPagada, bonoPagado, aportaciones: 0, aportacionesSocios: 0, dividendo: 0, divMinor: 0, reservaSep: 0, retencionEnterada }
}

export function aportaciones(M: Mundo, L: EstadoLibro, x: MesLibro, k: CajaMes): void {
  const socios = M.S.partes.filter((p) => p.tipo === 'socio_interno').map((p) => p.id)
  for (const a of M.S.aportaciones.filter((y) => y.mes === x.mes && y.libro === x.libro)) {
    k.aportaciones += a.monto
    if (socios.includes(a.parte)) k.aportacionesSocios += a.monto
  }
  if (L.principal) M.aportSocios += k.aportacionesSocios
  if (L.principal && M.ronda && M.ronda.mes === x.mes) {
    k.aportaciones += M.ronda.monto; M.dilucion = 1 - M.ronda.pct; fijaPct(M)
    M.eventos.push({ mes: x.mes, tipo: 'ronda', ref: 'INV', valor: M.ronda.monto, texto: `Ronda semilla: ${miles(Math.round(M.ronda.monto))} por ${(M.ronda.pct * 100).toFixed(0)}% de la holding (valor post ${miles(Math.round(M.ronda.monto / M.ronda.pct))}); socios y bolsa se diluyen en la misma proporcion` })
  }
  L.capitalSocial += k.aportaciones
}

/** Asamblea anual: reserva legal, dividendo con freno de caja y dividendos minoritarios de las JV. */
export function dividendos(M: Mundo, L: EstadoLibro, x: MesLibro, k: CajaMes): void {
  const P = politicaT(M, x.real)
  if (mesNum(x.mes) !== P.calendario.asamblea || !L.ultimoAnual) return
  const libroCaso = M.S.libros.find((l) => l.id === x.libro)!
  const un = L.ultimoAnual.utilidadNeta - L.ultimoAnual.minoritario
  // LGSM 18 y 20: la reserva se separa de utilidades del ejercicio que aprueba la asamblea, una vez absorbidas las pérdidas
  const sinPerdidas = M.compat010 ? L.resultados - L.minoritario > 0 : (L.resultadosCierre ?? 0) > 0
  if (libroCaso.reservaLegal && un > 0 && sinPerdidas) {
    k.reservaSep = Math.max(0, Math.min(P.reservaPct * un, P.reservaTopePct * L.capitalSocial - L.reserva))
    L.reserva += k.reservaSep
  }
  // LGSM 19: no se reparte mientras el ejercicio que aprueba la asamblea arrastre pérdidas sin absorber; lo
  // distribuible se acota a las utilidades acumuladas a ese cierre (el modo 0.1.0 miraba el acumulado de abril)
  const cierre = M.compat010 ? Infinity : (L.resultadosCierre ?? 0) - L.reserva
  // el saldo del fondo restringido no es distribuible
  const libres = Math.min(L.resultados - L.minoritario - L.reserva, cierre) - L.cajaRestringida
  const cajaMin = P.cajaMinMeses * x.gastoFijo
  if (un > 0 && !M.compat010 && (L.resultadosCierre ?? 0) <= 0) {
    M.eventos.push({ mes: x.mes, tipo: 'dividendo_frenado', ref: x.libro, valor: Math.round(P.payout * un * 100) / 100, texto: `Dividendo frenado por LGSM art. 19: el ejercicio que aprueba la asamblea cierra con pérdidas acumuladas sin absorber (${miles(Math.round(L.resultadosCierre ?? 0))})` })
  } else if (un > 0 && libres > 0) {
    const propuesto = P.payout * Math.max(0, un - k.reservaSep)
    k.dividendo = Math.max(0, Math.min(propuesto, libres, L.caja - L.deuda - cajaMin))
    if (k.dividendo > 0) repartir(M, L, x, k.dividendo, k.reservaSep)
    else if (propuesto > 0) M.eventos.push({ mes: x.mes, tipo: 'dividendo_frenado', ref: x.libro === M.orden.find((id) => M.libros.get(id)!.principal) ? 'holding' : x.libro, valor: Math.round(propuesto * 100) / 100, texto: `Dividendo de ${miles(Math.round(propuesto))} frenado: la caja quedaria debajo de ${P.cajaMinMeses} meses de gasto fijo o con deuda` })
  }
  for (const vv of M.S.segmentos.filter((s) => s.libro === x.libro)) {
    const pend = L.minorPorPagar[vv.id] || 0
    if (pend <= 0) continue
    const d = P.payout * pend
    k.divMinor += d; L.minorPorPagar[vv.id] = 0
    if (vv.aliado) pago(M, x.mes, x.libro, vv.aliado, 'dividendo', d)
  }
}

function repartir(M: Mundo, L: EstadoLibro, x: MesLibro, d: number, reservaSep: number): void {
  const libroCaso = M.S.libros.find((l) => l.id === x.libro)!
  if (L.principal) {
    M.cap.filas.forEach((f) => pago(M, x.mes, x.libro, f.id, 'dividendo', d * (M.pctSocio[f.id] ?? 0)))
    if (M.dilucion < 1) pago(M, x.mes, x.libro, 'INV', 'dividendo', d * (1 - M.dilucion))
    M.eventos.push({ mes: x.mes, tipo: 'dividendo', ref: 'holding', valor: Math.round(d * 100) / 100, texto: `Dividendo decretado ${x.mes}: ${miles(Math.round(d))} (reserva legal separada ${miles(Math.round(reservaSep))}; ISR adicional 10% retenido a cada socio)` })
  } else {
    libroCaso.accionistas.forEach((a) => pago(M, x.mes, x.libro, a.parte, 'dividendo', d * a.pct))
    M.eventos.push({ mes: x.mes, tipo: 'dividendo', ref: x.libro, valor: Math.round(d * 100) / 100, texto: `Distribución de ${libroCaso.nombre} ${x.mes}: ${miles(Math.round(d))} a sus dueños` })
  }
}

/** La última fila de finanzas de un libro, buscada desde el final: la del mes anterior está entre las últimas. */
function filaPrevia(M: Mundo, libro: string): Mundo['finanzas'][number] | undefined {
  for (let i = M.finanzas.length - 1; i >= 0; i--) if (M.finanzas[i]!.libro === libro) return M.finanzas[i]
  return undefined
}

/** La línea revolvente: se dispone si la caja baja del mínimo operativo; se amortiza con lo que sobra del colchón. */
export function revolvente(M: Mundo, L: EstadoLibro, x: MesLibro, b: Bufer, ent: string): { disposicion: number; amortizacion: number } {
  const P = politicaT(M, x.real)
  let disposicion = 0, amortizacion = 0
  if (x.amortizacionReg !== null) {
    amortizacion = x.amortizacionReg
    L.deuda -= amortizacion
    L.cajaCent += b.sale({ categoria: 'amortizacion_deuda', actividad: 'financiamiento', contraparte: 'banco', contraparteTipo: 'banco', entidad: ent }, amortizacion); L.caja = L.cajaCent / 100
    return { disposicion, amortizacion }
  }
  const lc = M.S.libros.find((l) => l.id === x.libro)!
  const cajaMin = lc.cajaMinOperativa ?? P.cajaMinOperativa
  if (lc.desde && x.mes < lc.desde) return { disposicion, amortizacion }
  if (L.caja < cajaMin) {
    disposicion = cajaMin - L.caja
    L.deuda += disposicion
    L.cajaCent += b.entra({ categoria: 'disposicion_deuda', actividad: 'financiamiento', contraparte: 'banco', contraparteTipo: 'banco', entidad: ent }, disposicion); L.caja = L.cajaCent / 100
  } else if (L.deuda > 0 && L.caja > P.cajaMinMeses * x.gastoFijo) {
    amortizacion = Math.min(L.deuda, L.caja - P.cajaMinMeses * x.gastoFijo)
    L.deuda -= amortizacion
    L.cajaCent += b.sale({ categoria: 'amortizacion_deuda', actividad: 'financiamiento', contraparte: 'banco', contraparteTipo: 'banco', entidad: ent }, amortizacion); L.caja = L.cajaCent / 100
  }
  // solo con disposición se mira la fila previa: el primer mes con deuda avisa
  if (disposicion > 0) { const prev = filaPrevia(M, x.libro); if (!prev || prev.deuda === 0) M.eventos.push({ mes: x.mes, tipo: 'deuda', ref: 'linea', valor: Math.round(disposicion * 100) / 100, texto: `Se dispone de la linea revolvente: la caja bajo de ${miles(cajaMin)}` }) }
  return { disposicion, amortizacion }
}
