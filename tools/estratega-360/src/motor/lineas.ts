/**
 * Líneas de ingreso: clientes (embudo con saturación y bajas, por cohortes) y su monetización a tarifa contratada.
 * Cada monetización produce, en su reloj de devengo, IC = producción bruta − ajustes contractuales, más su costo
 * variable; lo de única vez puede llevar anticipo (se cobra antes del servicio) y devengarse al firmar, en línea o
 * a la entrega.
 */
import type { Linea, Monetizacion } from '../caso.js'
import type { FilaLinea } from './tipos.js'
import { aliadoSeFue, lineasDe, parteT, politicaT, segmentoT, type Cohorte, type EstadoLinea, type Mundo } from './mundo.js'
import { acumula, ord, r2 } from './util.js'

export interface Factores { fPrecio: number; fCosto: number; real: boolean; ruido: () => number }

/** Lo que un mes de líneas deja en un libro. */
export interface TotLineas {
  nuevos: number; bajas: number; activos: number; mrr: number; setup: number; ingresos: number; produccion: number; ajustes: number
  costoDirecto: number; costoPorCat: Record<string, number>; consumoInventariable: number; inventarioObjetivo: number
  adquisicion: number; comOrigen: number; comCRO: number; revShare: number; setups: number
  anticiposRecibidos: number; anticiposAplicados: number
  /** anticipos recibidos por pagador (cada uno con su contraparte en caja) */
  anticiposPorPagador: Map<string, number>
  /** IC que queda por cobrar (lo no cubierto por anticipo), por pagador y mes de servicio */
  porCobrar: Map<string, number>
  porSeg: Map<string, { mrr: number; ingresos: number; directo: number; adquisicion: number; comisiones: number; setup: number }>
}

const nuevoTot = (): TotLineas => ({
  nuevos: 0, bajas: 0, activos: 0, mrr: 0, setup: 0, ingresos: 0, produccion: 0, ajustes: 0, costoDirecto: 0, costoPorCat: {},
  consumoInventariable: 0, inventarioObjetivo: 0, adquisicion: 0, comOrigen: 0, comCRO: 0, revShare: 0, setups: 0,
  anticiposRecibidos: 0, anticiposAplicados: 0, anticiposPorPagador: new Map(), porCobrar: new Map(), porSeg: new Map(),
})

const corta = (xs: number[], n: number) => { if (xs.length > n) xs.length = n }

/** Clientes del mes: crecen los prospectos, convierten con saturación, se van con churn. Mismo orden del azar. */
function clientes(M: Mundo, n: Linea, s: EstadoLinea, desdeLanz: number, f: Factores, fAliado: number): { nuevos: number; bajas: number } {
  if (desdeLanz === 0) s.activos = n.activos0
  const g = n.crec * (f.real ? 1 : M.esc.crec * M.aj.crec)
  if (desdeLanz > 0) s.leads = s.leads * (1 + g)
  const sat = Math.max(0, 1 - s.activos / n.mercado)
  // si el aliado se fue, los clientes que originaba no llegan (fAliado = 1 − su fracción); con 1, la cifra no cambia
  const nuevos = s.leads * n.conv * (f.real ? 1 : M.esc.conv * M.aj.conv) * sat * f.ruido() * fAliado
  const churn = n.churn * (f.real ? (M.ruido ? 0.8 + 0.4 * M.rng() : 1) : M.esc.churn * M.aj.churn)
  const bajas = s.activos * churn
  s.activos = s.activos - bajas + nuevos
  return { nuevos, bajas }
}

/** Devengo de una monetización de única vez: firma hoy y devenga según su calendario; cada tramo trae su anticipo. */
function programaUnica(m: Monetizacion, t: number, mes: string, valor: number, s: EstadoLinea): Cohorte[] {
  const mete = (k: number, ic: number) => { if (ic > 0) s.cola.push({ t: t + k, ic, anticipoPct: m.anticipoPct, pagador: m.pagador, mesServicio: mes, mon: m.id }) }
  // el plan, sin armarlo: de inmediato todo hoy, en línea un tramo igual por mes, y a la entrega todo en el mes `meses`
  if (m.devengo.tipo === 'inmediato') mete(0, valor)
  else if (m.devengo.tipo === 'lineal') { const n = Math.max(1, m.devengo.meses); for (let k = 0; k < n; k++) mete(k, valor / n) }
  else mete(m.devengo.meses, valor)
  // lo que devenga hoy sale de la cola en una sola pasada y sin copiarla; lo demás queda en su orden
  const hoy: Cohorte[] = [], cola = s.cola
  let j = 0
  for (let i = 0; i < cola.length; i++) { const c = cola[i]!; if (c.t === t && c.mon === m.id) hoy.push(c); else cola[j++] = c }
  cola.length = j
  return hoy
}

interface MonetMes { mrr: number; setup: number; produccion: number; ajustes: number; costo: number; anticipo: number; aplicado: number }

/** Monetización de un mes de una línea. */
function monetiza(n: Linea, s: EstadoLinea, nuevos: number, t: number, mes: string, f: Factores, T: TotLineas): MonetMes {
  const r: MonetMes = { mrr: 0, setup: 0, produccion: 0, ajustes: 0, costo: 0, anticipo: 0, aplicado: 0 }
  for (const m of n.monetizacion) {
    const neto = (1 - m.ajustePct) * (1 - m.descuentoPct)
    // misma asociación que el motor 0.1.0: cuota = activos × (precio × f); única = (nuevos × precio) × f
    const lista = m.recurrencia === 'mensual' ? s.activos * (m.precio * f.fPrecio) : nuevos * m.precio * f.fPrecio
    const contrato = lista * neto
    let ic: number, aplicado = 0
    if (m.recurrencia === 'mensual') { ic = contrato; r.mrr += ic } else {
      r.anticipo += contrato * m.anticipoPct
      T.anticiposPorPagador.set(m.pagador, (T.anticiposPorPagador.get(m.pagador) ?? 0) + contrato * m.anticipoPct)
      const hoy = programaUnica(m, t, mes, contrato, s)
      ic = hoy.reduce((a, c) => a + c.ic, 0); aplicado = hoy.reduce((a, c) => a + c.ic * c.anticipoPct, 0)
      r.setup += ic
    }
    r.aplicado += aplicado
    r.produccion += neto > 0 ? ic / neto : 0; r.ajustes += neto > 0 ? ic / neto - ic : 0
    const costo = ic * m.costoVarPct
    r.costo += costo; acumula(T.costoPorCat, m.costoCategoria, costo)
    if (m.inventarioDias > 0) { T.consumoInventariable += costo; T.inventarioObjetivo += costo * m.inventarioDias / 30 }
    for (const e of m.costosExtra) {
      const c = ic * e.pct
      r.costo += c; acumula(T.costoPorCat, e.categoria, c)
      if (e.inventarioDias > 0) { T.consumoInventariable += c; T.inventarioObjetivo += c * e.inventarioDias / 30 }
    }
    T.porCobrar.set(m.pagador, (T.porCobrar.get(m.pagador) ?? 0) + ic - aplicado)
  }
  return r
}

/** Ingreso de las cohortes de los últimos 12 meses, separando lo que originó el aliado de lo directo. */
function cohortes(M: Mundo, n: Linea, s: EstadoLinea, nuevos: number, f: Factores, shareAliado: number): { ingAli: number; ingDir: number } {
  const ventana = M.S.politica.ventanaComisionMeses
  const ticket = s.ticketNeto * f.fPrecio
  const unico = s.unicoNeto
  const ali = nuevos * shareAliado, dir = nuevos - ali
  s.cohAli.unshift(ali); s.cohDir.unshift(dir); corta(s.cohAli, ventana); corta(s.cohDir, ventana)
  let ingAli = ali * unico * f.fPrecio, ingDir = dir * unico * f.fPrecio
  for (let k = 0; k < s.cohAli.length; k++) { const sv = (s.supervivencia[k] ?? Math.pow(1 - n.churn, k)) * ticket; ingAli += (s.cohAli[k] || 0) * sv; ingDir += (s.cohDir[k] || 0) * sv }
  return { ingAli, ingDir }
}

/** Honorario sobre el setup de la línea para las partes de su segmento que lo tengan pactado. */
function honorarioSetup(M: Mundo, n: Linea, setup: number, real: boolean): number {
  const seg = segmentoT(M, n.segmento, real)
  const aliado = seg?.aliado ? parteT(M, seg.aliado, real) : undefined
  return aliado && aliado.honorarioBase === 'setup' && aliado.honorarioPct ? setup * aliado.honorarioPct : 0
}

function unaLinea(M: Mundo, libro: string, n: Linea, mes: string, t: number, f: Factores, T: TotLineas): void {
  const s = M.lineas.get(n.id)!
  const ventana = M.S.politica.ventanaComisionMeses
  // meses desde el lanzamiento de la línea: se calcula una vez por mes de línea
  const desdeLanz = ord(mes) - ord(n.lanz)
  if (desdeLanz < 0) { s.cohAli.unshift(0); s.cohDir.unshift(0); corta(s.cohAli, ventana); corta(s.cohDir, ventana); return }
  const seFue = aliadoSeFue(M, n.segmento, mes, f.real)
  const { nuevos, bajas } = clientes(M, n, s, desdeLanz, f, seFue ? 1 - n.shareAliado : 1)
  const mo = monetiza(n, s, nuevos, t, mes, f, T)
  const ingresos = mo.mrr + mo.setup
  const adquisicion = nuevos * n.cac * f.fCosto * (f.real ? 1 : M.aj.cac)
  const { ingAli, ingDir } = cohortes(M, n, s, nuevos, f, seFue ? 0 : n.shareAliado)
  const seg = M.segs.get(n.segmento)!
  const vt = segmentoT(M, n.segmento, f.real)
  const P = politicaT(M, f.real)
  const comOrigen = seg.aliado && !seFue ? P.comisionOrigenAliado * ingAli : 0
  const hayCRO = M.S.partes.some((p) => p.comisionCRO)
  const comCRO = hayCRO ? P.comisionCRO * ingDir : 0
  const revShare = seg.aliado && !seg.convertido && !seFue ? ingresos * (vt?.revShare ?? 0) : 0
  const comSetup = seFue ? 0 : honorarioSetup(M, n, mo.setup, f.real)
  const row: FilaLinea = {
    mes, libro, linea_id: n.id, segmento_id: n.segmento, tipo: f.real ? 'real' : 'plan', nuevos: r2(nuevos), bajas: r2(bajas), activos: r2(s.activos),
    ticket: r2(s.ticketNeto * f.fPrecio),
    mrr: r2(mo.mrr), setup: r2(mo.setup), ingresos: r2(ingresos), produccion_bruta: r2(mo.produccion), ajustes_contractuales: r2(mo.ajustes),
    costo_directo: r2(mo.costo), adquisicion: r2(adquisicion), comision_origen: r2(comOrigen), comision_cro: r2(comCRO), revshare: r2(revShare), honorario_setup: r2(comSetup),
  }
  M.filasLinea.push(row)
  const delMes = M.filasPorMes.get(mes)
  if (delMes) delMes.push(row); else M.filasPorMes.set(mes, [row])
  T.nuevos += nuevos; T.bajas += bajas; T.activos += s.activos; T.mrr += mo.mrr; T.setup += mo.setup; T.ingresos += ingresos
  T.produccion += mo.produccion; T.ajustes += mo.ajustes; T.costoDirecto += mo.costo; T.adquisicion += adquisicion
  T.comOrigen += comOrigen + comSetup; T.comCRO += comCRO; T.revShare += revShare
  T.anticiposRecibidos += mo.anticipo; T.anticiposAplicados += mo.aplicado
  if (n.monetizacion.some((m) => m.implementacion)) T.setups += nuevos
  const pv = T.porSeg.get(n.segmento) ?? { mrr: 0, ingresos: 0, directo: 0, adquisicion: 0, comisiones: 0, setup: 0 }
  pv.mrr += mo.mrr; pv.ingresos += ingresos; pv.directo += mo.costo; pv.adquisicion += adquisicion; pv.comisiones += comOrigen + comSetup + comCRO + revShare; pv.setup += mo.setup
  T.porSeg.set(n.segmento, pv)
}

/** Todas las líneas de un libro en un mes. */
export function operaLineas(M: Mundo, libro: string, mes: string, t: number, f: Factores): TotLineas {
  const T = nuevoTot()
  M.S.segmentos.filter((s) => s.libro === libro).forEach((s) => T.porSeg.set(s.id, { mrr: 0, ingresos: 0, directo: 0, adquisicion: 0, comisiones: 0, setup: 0 }))
  for (const n of lineasDe(M, libro)) unaLinea(M, libro, n, mes, t, f, T)
  return T
}

export type { Cohorte }
