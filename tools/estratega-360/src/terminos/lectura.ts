/**
 * Lectura por parte: retribución mensual, anual y de largo plazo; índice de equilibrio (valor presente de lo que
 * recibe ÷ lo que aporta, normalizado contra el grupo que arriesga o contra 1.0 para quien no arriesga capital);
 * y cobertura de su plan de vida. Más los indicadores del plan: deuda puente, mes de equilibrio, TIR de socios.
 */
import { entradaDe } from '../caso.js'
import type { Simulacion } from '../motor/tipos.js'
import { anioDe, ord, r2, tir } from '../motor/util.js'

export type Banda = 'debajo' | 'equilibrado' | 'arriba'
type Concepto = 'fijo' | 'comision' | 'revshare' | 'honorario' | 'fee' | 'bono' | 'dividendo' | 'sueldo'
type PorAnio = Record<Concepto | 'isrDividendo', number>

export interface LecturaParte {
  id: string; nombre: string; tipo: string; rol: string; arriesgaCapital: boolean; porAnio: Record<number, PorAnio>
  ingresoMensualHoy: number; ingresoMensual3a: number; ingresoMensualFin: number; anioHoy: number; anio3a: number; anioFin: number
  objetivoHoy: number; objetivo3a: number; patrimonio10a: number
  coberturaHoy: number | null; cobertura3a: number | null; patrimonioFin: number; coberturaPatrimonio: number | null
  valorTerminal: number; vpRecibe: number; vpAporta: number; ratio: number; referencia: number; equilibrio: number; banda: Banda
}

const vacio = (): PorAnio => ({ fijo: 0, comision: 0, revshare: 0, honorario: 0, fee: 0, bono: 0, dividendo: 0, sueldo: 0, isrDividendo: 0 })

export function lecturaPartes(sim: Simulacion): { partes: LecturaParte[]; ratioGrupo: number } {
  const S = sim.caso, P = S.politica
  const tasaMes = Math.pow(1 + P.wacc, 1 / 12) - 1
  const t0 = ord(S.corte) + 1
  const descuentos = new Map<string, number>()
  const df = (m: string) => {
    let d = descuentos.get(m)
    if (d === undefined) { d = 1 / Math.pow(1 + tasaMes, Math.max(0, ord(m) - t0)); descuentos.set(m, d) }
    return d
  }
  // los pagos de cada parte, en el orden en que se hicieron: cada parte no recorre los de todas
  const pagosDe = new Map<string, Simulacion['pagos']>()
  for (const y of sim.pagos) { const xs = pagosDe.get(y.participante); if (xs) xs.push(y); else pagosDe.set(y.participante, [y]) }
  const idxFin = ord(S.fin)
  const anioHoy = anioDe(S.corte) + 1, anio3a = anioDe(S.corte) + 3, anioFin = anioDe(S.fin)
  const out = S.partes.map((p) => {
    const pv = S.planVida.find((x) => x.id === p.id)
    const porAnio: Record<number, PorAnio> = {}
    let vpRecibe = 0
    for (const x of pagosDe.get(p.id) ?? []) {
      const a = anioDe(x.mes)
      const y = porAnio[a] ?? (porAnio[a] = vacio())
      y[x.concepto as Concepto] = (y[x.concepto as Concepto] ?? 0) + x.monto
      if (x.concepto === 'dividendo' && (p.tipo === 'socio_interno' || p.tipo === 'franquiciatario')) y.isrDividendo += x.monto * P.isrDividendo
      if (ord(x.mes) >= t0) vpRecibe += x.monto * df(x.mes)
    }
    const term = sim.terminal.porParticipante[p.id] || 0
    vpRecibe += term * df(S.fin)
    let vpTiempo = 0
    // el tiempo cuenta solo mientras la parte participa: desde su entrada (si no la dice, la apertura de su libro) y
    // hasta el mes anterior a su salida
    const entrada = entradaDe(S, p)
    const iDesde = Math.max(t0, entrada ? ord(entrada) : t0), iHasta = Math.min(idxFin, p.hasta ? ord(p.hasta) - 1 : idxFin)
    for (let i = iDesde; i <= iHasta; i++) vpTiempo += p.tarifa * (p.horasMes / 180) / Math.pow(1 + tasaMes, i - t0)
    const vpAporta = (p.efectivo || 0) + (p.ip || 0) + (p.red || 0) + vpTiempo
    const mensual = (a: number) => { const y = porAnio[a]; if (!y) return 0; return (y.fijo + y.comision + y.revshare + y.honorario + y.fee + y.bono + y.dividendo + y.sueldo - y.isrDividendo) / 12 }
    const divAcum = Object.values(porAnio).reduce((s, y) => s + y.dividendo - y.isrDividendo, 0)
    return {
      id: p.id, nombre: p.nombre, tipo: p.tipo, rol: p.rol, arriesgaCapital: p.arriesgaCapital, porAnio,
      ingresoMensualHoy: r2(mensual(anioHoy)), ingresoMensual3a: r2(mensual(anio3a)), ingresoMensualFin: r2(mensual(anioFin)), anioHoy, anio3a, anioFin,
      objetivoHoy: pv?.objetivoHoy ?? 0, objetivo3a: pv?.objetivo3a ?? 0, patrimonio10a: pv?.patrimonio10a ?? 0,
      coberturaHoy: pv?.objetivoHoy ? mensual(anioHoy) / pv.objetivoHoy : null, cobertura3a: pv?.objetivo3a ? mensual(anio3a) / pv.objetivo3a : null,
      patrimonioFin: r2(term + divAcum), coberturaPatrimonio: pv?.patrimonio10a ? (term + divAcum) / pv.patrimonio10a : null,
      valorTerminal: r2(term), vpRecibe: r2(vpRecibe), vpAporta: r2(vpAporta), ratio: vpRecibe / vpAporta, referencia: 1, equilibrio: 0, banda: 'equilibrado' as Banda,
    }
  })
  const riesgo = out.filter((x) => x.arriesgaCapital)
  const R = riesgo.reduce((a, x) => a + x.vpRecibe, 0) / riesgo.reduce((a, x) => a + x.vpAporta, 0)
  out.forEach((x) => {
    x.referencia = x.arriesgaCapital ? R : 1
    x.equilibrio = x.ratio / x.referencia
    x.banda = x.equilibrio < P.banda.min ? 'debajo' : x.equilibrio > P.banda.max ? 'arriba' : 'equilibrado'
  })
  return { partes: out, ratioGrupo: R }
}

/** Serie consolidada por mes (suma de libros; la intercompañía se cancela en EBITDA). */
export function consolidado(sim: Simulacion) {
  const porMes = new Map<string, { mes: string; ebitda: number; caja: number; deuda: number; ingresos: number; mrr: number; fco: number; fcl: number; aportaciones_socios: number; capital_contable: number; utilidad_neta: number }>()
  // el FCO de la red sale de los movimientos de operación SIN intercompañía: una cuota inicial es inversión de quien la paga
  // y operación de quien la cobra, así que sumar los FCO de los libros la contaría de más
  const fcoRed = new Map<string, number>()
  for (const m of sim.movimientos) if (m.actividad === 'operacion' && !m.esIntercompania) fcoRed.set(m.mes, (fcoRed.get(m.mes) ?? 0) + (m.direccion === 'entrada' ? m.monto : -m.monto))
  for (const f of sim.finanzas) {
    const y = porMes.get(f.mes) ?? { mes: f.mes, ebitda: 0, caja: 0, deuda: 0, ingresos: 0, mrr: 0, fco: fcoRed.get(f.mes) ?? 0, fcl: fcoRed.get(f.mes) ?? 0, aportaciones_socios: 0, capital_contable: 0, utilidad_neta: 0 }
    y.ebitda += f.ebitda - f.intercompania_ingresos + f.intercompania_cargos; y.caja += f.caja; y.deuda += f.deuda
    y.ingresos += f.ingresos - f.intercompania_ingresos; y.mrr += f.mrr; y.fcl -= f.fco - f.fcl
    y.aportaciones_socios += f.aportaciones_socios; y.capital_contable += f.capital_contable; y.utilidad_neta += f.utilidad_neta
    porMes.set(f.mes, y)
  }
  return [...porMes.values()]
}

const deudaMaxima = (serie: ReturnType<typeof consolidado>): number => r2(Math.max(...serie.map((f) => f.deuda)))

/**
 * Solo la deuda puente máxima: lo único de los indicadores que la búsqueda de palancas pide en cada corrida (sin la TIR).
 * Suma la deuda de los libros mes por mes en el orden de las filas, como `consolidado`, pero sin recorrer los movimientos
 * para el FCO, que aquí no se usa: es la misma cifra con una fracción del trabajo.
 */
export const maxDeuda = (sim: Simulacion): number => {
  const porMes = new Map<string, number>()
  for (const f of sim.finanzas) porMes.set(f.mes, (porMes.get(f.mes) ?? 0) + f.deuda)
  return r2(Math.max(...porMes.values()))
}

export function indicadores(sim: Simulacion) {
  const serie = consolidado(sim)
  const minCaja = Math.min(...serie.map((f) => f.caja))
  const equilibrioMes = serie.find((_f, i) => i >= 3 && serie.slice(i - 2, i + 1).every((x) => x.ebitda > 0))?.mes ?? null
  const socios = new Set(sim.capTable.filas.map((f) => f.id))
  const divSocios: Record<string, number> = {}
  sim.pagos.forEach((x) => { if (x.concepto === 'dividendo' && socios.has(x.participante)) divSocios[x.mes] = (divSocios[x.mes] || 0) + x.monto })
  const principal = sim.caso.libros.find((l) => l.principal)!.id
  const flujos: Record<string, number> = {}
  sim.finanzas.filter((f) => f.libro === principal).forEach((f) => { flujos[f.mes] = -f.aportaciones_socios + (divSocios[f.mes] || 0) })
  flujos[sim.caso.fin] = (flujos[sim.caso.fin] ?? 0) + sim.terminal.equitySocios
  const t = tir(Object.values(flujos))
  return { maxDeuda: deudaMaxima(serie), minCaja: r2(minCaja), equilibrioMes, tirSociosAnual: t == null ? null : Math.pow(1 + t, 12) - 1, arrFin: sim.terminal.arr }
}
