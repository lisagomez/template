/**
 * El estado de resultados devengado de un libro en un mes y su cierre anual: bono (se devenga en diciembre, se
 * paga en febrero), depreciación en línea recta, intereses, ISR con pérdidas por amortizar y PTU, participación no
 * controladora de las JV y utilidad de cada segmento después de su licencia y del gasto fijo asignado.
 */
import { politicaT, type EstadoLibro, type Mundo } from './mundo.js'
import type { TotLineas } from './lineas.js'
import type { CostosPartes } from './partes.js'
import type { Cargo } from './intercompania.js'
import { mesNum } from './util.js'

export interface MesLibro {
  mes: string; t: number; real: boolean; registrado: boolean; libro: string
  T: TotLineas; castigos: number; cobrosAplicados: number; cxc: number; cxcPrev: number
  partes: CostosPartes; gastosGenerales: number; gastoFijo: number; comisiones: number
  cargos: Cargo[]; recibidos: Cargo[]; ingresosInter: number; cargosInter: number; gastoFondo: number; devengoDiferido: number
  ebitdaPreBono: number; bono: number; ebitda: number; da: number; intereses: number; uai: number; isr: number; ptu: number
  utilidadNeta: number; minoritarioAnual: number
  capex: number; capexMant: number; amortizacionReg: number | null; isrPagadoReg: number
  dCxpReg: number | null; dInvReg: number | null; redondeo: number; ivaEnterado: number
}

/** Gasto fijo, comisiones y EBITDA antes de bono (misma suma, en el mismo orden, que el motor 0.1.0). */
export function ebitdaMes(M: Mundo, L: EstadoLibro, x: MesLibro): void {
  const T = x.T, p = x.partes
  x.gastoFijo = p.costoSocios + p.nominaEquipo + p.costoTransv + x.gastosGenerales + p.sueldos + x.cargosInter + x.gastoFondo
  x.comisiones = T.comOrigen + T.comCRO + T.revShare
  const ingresos = T.ingresos + x.ingresosInter + x.devengoDiferido
  x.ebitdaPreBono = ingresos - x.castigos - T.costoDirecto - T.adquisicion - x.comisiones - p.honorariosAtencion - x.gastoFijo
  if (mesNum(x.mes) === 1 || !L.anual) L.anual = { anio: Number(x.mes.slice(0, 4)), ingresos: 0, ebitdaPreBono: 0, uai: 0, vert: {} }
  L.anual.ingresos += ingresos; L.anual.ebitdaPreBono += x.ebitdaPreBono
}

export function bonoYResultado(M: Mundo, L: EstadoLibro, x: MesLibro): void {
  const P = politicaT(M, x.real)
  x.bono = 0
  if (mesNum(x.mes) === 12 && L.principal && L.anual) {
    const margen = L.anual.ingresos > 0 ? L.anual.ebitdaPreBono / L.anual.ingresos : 0
    if (margen >= P.bonoUmbralMargen) x.bono = P.bonoPctEbitda * L.anual.ebitdaPreBono
    if (x.bono > 0) M.eventos.push({ mes: x.mes, tipo: 'bono', ref: 'socios', valor: Math.round(x.bono * 100) / 100, texto: `Bolsa de bono ${L.anual.anio}: ${Math.round(x.bono).toLocaleString('es-MX')} (margen EBITDA ${(margen * 100).toFixed(1)}%)` })
  }
  x.ebitda = x.ebitdaPreBono - x.bono
  const vida = P.calendario.vidaActivoMeses
  let da = 0; L.capexHist.forEach((c) => { if (x.t > c.t && x.t <= c.t + vida) da += c.monto / vida })
  L.amortHist.forEach((c) => { if (x.t > c.t && x.t <= c.t + c.meses) da += c.monto / c.meses })
  if (x.capex) L.capexHist.push({ t: x.t, monto: x.capex })
  L.activoFijoBruto += x.capex; L.depAcum += da
  x.da = da
  x.intereses = x.amortizacionReg !== null ? x.intereses : L.deuda * P.tasaDeuda / 12
  x.uai = x.ebitda - da - x.intereses
  L.anual!.uai += x.uai
}

export function impuestos(M: Mundo, L: EstadoLibro, x: MesLibro): void {
  const P = politicaT(M, x.real)
  x.isr = 0; x.ptu = 0
  if (mesNum(x.mes) === 12) {
    const util = L.anual!.uai
    const amort = Math.min(L.perdidasPend, Math.max(0, util))
    const base = Math.max(0, util - amort)
    L.perdidasPend = L.perdidasPend - amort + Math.max(0, -util)
    x.isr = P.isr * base; x.ptu = P.ptu * Math.max(0, util)
  }
  x.utilidadNeta = x.uai - x.isr - x.ptu
}

/** Participación no controladora (diciembre) y utilidad por segmento convertido a JV. */
export function minoritarios(M: Mundo, L: EstadoLibro, x: MesLibro): void {
  const P = politicaT(M, x.real)
  x.minoritarioAnual = 0
  const segs = M.S.segmentos.filter((s) => s.libro === x.libro)
  if (mesNum(x.mes) === 12) {
    for (const vv of segs) {
      const v = M.segs.get(vv.id)!
      if (!v.convertido) continue
      const util = (L.anual!.vert[v.id] || 0) * (1 - P.isr)
      const parte = Math.max(0, util) * v.jvPct
      if (parte > 0) { x.minoritarioAnual += parte; L.minorPorPagar[v.id] = (L.minorPorPagar[v.id] || 0) + parte }
    }
    L.minoritario += x.minoritarioAnual
  }
  for (const vv of segs) {
    const pv = x.T.porSeg.get(vv.id)!
    const asign = x.T.ingresos > 0 ? x.gastoFijo * pv.ingresos / x.T.ingresos : 0
    const licencia = x.cargos.filter((c) => c.mismoLibro && M.S.intercompania.find((i) => i.id === c.id)?.de === vv.id).reduce((a, c) => a + c.monto, 0)
    const uv = pv.ingresos - pv.directo - pv.adquisicion - pv.comisiones - licencia - asign
    if (M.segs.get(vv.id)!.convertido) L.anual!.vert[vv.id] = (L.anual!.vert[vv.id] || 0) + uv
  }
}
