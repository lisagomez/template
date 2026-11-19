/**
 * El diagnóstico de un caso, leído del caso y del motor (nunca supuesto): qué modalidades de ingreso tiene y cómo se
 * valoriza cada una, cómo caminan sus tres relojes por pagador, qué estructura y qué flujos intercompañía tiene, y la
 * economía de cada nicho (NOVA). Todo con su cifra del motor.
 */
import type { Caso, Monetizacion } from '../caso.js'
import type { Simulacion } from '../motor/tipos.js'
import { anioDe } from '../motor/util.js'

export interface Modalidad { modalidad: Monetizacion['modalidad']; lineas: string[]; icPrimerAnio: number; participacion: number; comoSeValoriza: string }
export interface Reloj { pagador: string; nombre: string; tipo: string; dsoDias: number; castigoPct: number; participacion: number }
export interface Relojes { pagadores: Reloj[]; dsoPonderado: number; dio: number; dpo: number; ccc: number; anticiposSobreIc: number; conversionACaja: number; capitalTrabajoInicial: number; queUsaComoIc: string }
export interface Nicho { linea: string; nombre: string; nuevos: number; ingresos: number; cacCargado: number; churn: number; ticket: number; margenMensual: number; ltv: number; ltvCac: number | null; paybackMeses: number | null; ofertas: string[]; canales: string[] }

export const VALORIZA: Record<Monetizacion['modalidad'], string> = {
  suscripcion: 'cuota mensual por cliente activo; el backlog contratado (CARR/RPO) se reporta aparte del ingreso contratado',
  setup: 'por única vez; devenga al implementar, se cobra con la curva del pagador',
  tabulador: 'lista × (1 − ajuste) = tarifa de convenio; el ajuste es contra-ingreso (NIF D-1), no gasto',
  capita: 'miembros × PMPM: se devenga y se cobra con o sin uso',
  privado: 'lista × (1 − descuento), pago directo',
  proyecto: 'contrato con anticipo al firmar; devenga a la entrega o por avance de obra',
  venta: 'venta de producto; el costo sale del inventario',
}

/** El primer año de plan (el siguiente al corte), sumado por línea. */
const primerAnio = (c: Caso) => anioDe(c.corte) + 1

export function modalidades(c: Caso, sim: Simulacion): Modalidad[] {
  const anio = primerAnio(c)
  const porLinea = new Map<string, { mensual: number; unica: number }>()
  for (const f of sim.lineas) if (anioDe(f.mes) === anio) { const x = porLinea.get(f.linea_id) ?? { mensual: 0, unica: 0 }; x.mensual += f.mrr; x.unica += f.setup; porLinea.set(f.linea_id, x) }
  const porMod = new Map<Monetizacion['modalidad'], { lineas: Set<string>; ic: number }>()
  for (const l of c.lineas) {
    const ic = porLinea.get(l.id) ?? { mensual: 0, unica: 0 }
    for (const rec of ['mensual', 'unica'] as const) {
      const ms = l.monetizacion.filter((m) => m.recurrencia === rec)
      const precios = ms.reduce((a, m) => a + m.precio, 0) || 1
      for (const m of ms) {
        const x = porMod.get(m.modalidad) ?? { lineas: new Set<string>(), ic: 0 }
        x.lineas.add(l.id); x.ic += (rec === 'mensual' ? ic.mensual : ic.unica) * (ms.length > 1 ? m.precio / precios : 1)
        porMod.set(m.modalidad, x)
      }
    }
  }
  const total = [...porMod.values()].reduce((a, x) => a + x.ic, 0)
  return [...porMod.entries()].map(([modalidad, x]) => ({ modalidad, lineas: [...x.lineas], icPrimerAnio: Math.round(x.ic), participacion: total > 0 ? x.ic / total : 0, comoSeValoriza: VALORIZA[modalidad] }))
    .sort((a, b) => b.icPrimerAnio - a.icPrimerAnio)
}

export function relojes(c: Caso, sim: Simulacion): Relojes {
  const anio = primerAnio(c)
  const filas = sim.finanzas.filter((f) => anioDe(f.mes) === anio)
  const icServ = filas.reduce((a, f) => a + f.ingresos - f.intercompania_ingresos, 0)
  const porPagador = new Map<string, number>()
  for (const l of c.lineas) for (const m of l.monetizacion) {
    const icL = sim.lineas.filter((f) => f.linea_id === l.id && anioDe(f.mes) === anio).reduce((a, f) => a + f.ingresos, 0)
    porPagador.set(m.pagador, (porPagador.get(m.pagador) ?? 0) + icL / l.monetizacion.length)
  }
  const totalP = [...porPagador.values()].reduce((a, b) => a + b, 0) || 1
  const pagadores = c.pagadores.map((p) => ({ pagador: p.id, nombre: p.nombre, tipo: p.tipo, dsoDias: p.curva.reduce((a, q, k) => a + q * k * 30, 0), castigoPct: p.castigoPct, participacion: (porPagador.get(p.id) ?? 0) / totalP }))
  const dsoPonderado = pagadores.reduce((a, p) => a + p.dsoDias * p.participacion, 0)
  const consumo = filas.reduce((a, f) => a + f.costo_directo, 0)
  const mesesAnio = new Set(filas.map((f) => f.mes)).size
  const invProm = filas.reduce((a, f) => a + f.inventario, 0) / Math.max(1, mesesAnio)
  const dio = consumo > 0 ? invProm / (consumo / 360) : 0
  const dpo = c.politica.dpo
  const anticipos = filas.reduce((a, f) => a + f.anticipos_recibidos, 0)
  const cobros = filas.reduce((a, f) => a + f.cobros_operativos, 0)
  const icDia = icServ / 360, consumoDia = consumo / 360
  return {
    pagadores: pagadores.filter((p) => p.participacion > 0).sort((a, b) => b.participacion - a.participacion),
    dsoPonderado, dio, dpo, ccc: dsoPonderado + dio - dpo, anticiposSobreIc: icServ > 0 ? anticipos / icServ : 0, conversionACaja: icServ > 0 ? cobros / icServ : 0,
    capitalTrabajoInicial: icDia * dsoPonderado + consumoDia * dio - consumoDia * dpo,
    queUsaComoIc: c.lineas.some((l) => l.monetizacion.some((m) => m.modalidad === 'suscripcion'))
      ? 'IC = lo devengado a tarifa contratada; aparte, el backlog contratado (CARR/RPO) de las suscripciones'
      : 'IC = producción a tarifa contratada (convenio, cápita o lista con descuento); sin backlog recurrente que reportar aparte',
  }
}

export function nichos(c: Caso, sim: Simulacion): Nicho[] {
  const anio = primerAnio(c)
  const fin = sim.finanzas.filter((f) => anioDe(f.mes) === anio)
  const nuevosLibro = new Map<string, number>()
  for (const f of sim.lineas) if (anioDe(f.mes) === anio) nuevosLibro.set(f.libro, (nuevosLibro.get(f.libro) ?? 0) + f.nuevos)
  return c.lineas.map((l) => {
    const rows = sim.lineas.filter((f) => f.linea_id === l.id && anioDe(f.mes) === anio)
    const libro = c.segmentos.find((s) => s.id === l.segmento)!.libro
    const nuevos = rows.reduce((a, f) => a + f.nuevos, 0)
    const ingresos = rows.reduce((a, f) => a + f.ingresos, 0)
    const adq = fin.filter((f) => f.libro === libro).reduce((a, f) => a + f.nomina_adquisicion, 0) * (nuevos / Math.max(1, nuevosLibro.get(libro) ?? 0))
    const cac = rows.reduce((a, f) => a + f.adquisicion + f.comision_origen, 0) + adq
    const activos = rows.reduce((a, f) => a + f.activos, 0) / Math.max(1, rows.length)
    const margen = rows.reduce((a, f) => a + f.ingresos - f.costo_directo - f.revshare - f.comision_cro, 0)
    const margenMensual = l.churn >= 1 ? (nuevos > 0 ? margen / nuevos : 0) : (activos > 0 ? margen / 12 / activos : 0)
    const cacCargado = nuevos > 0 ? cac / nuevos : 0
    const ltv = l.churn >= 1 ? margenMensual : l.churn > 0 ? margenMensual / l.churn : margenMensual * 60
    return {
      linea: l.id, nombre: l.nombre, nuevos: Math.round(nuevos * 10) / 10, ingresos: Math.round(ingresos), cacCargado: Math.round(cacCargado), churn: l.churn,
      ticket: rows.at(-1)?.ticket ?? 0, margenMensual: Math.round(margenMensual), ltv: Math.round(ltv), ltvCac: cacCargado > 0 ? ltv / cacCargado : null,
      paybackMeses: cacCargado > 0 && margenMensual > 0 && l.churn < 1 ? cacCargado / margenMensual : null,
      ofertas: c.nova.lineaOferta.filter(([x]) => x === l.id).map(([, o]) => c.nova.ofertas.find((y) => y.id === o)?.nombre ?? o),
      canales: Object.entries(c.nova.lineaCanal[l.id] ?? {}).filter(([, w]) => w > 0).map(([k, w]) => `${c.nova.canales.find((y) => y.id === k)?.nombre ?? k} ${Math.round(w * 100)} %`),
    }
  })
}
