/**
 * El estado de una corrida: el caso con los términos iniciales (rigen los meses reales), el caso con los términos de
 * la corrida (rigen la proyección), y el estado de cada libro contable, segmento y línea.
 */
import type { Ajustes, Caso, Libro as LibroCaso, Linea, Parte } from '../caso.js'
import type { Movimiento } from '../metodo/contrato.js'
import type { CapTable, Evento, FilaFinanzas, FilaLinea, Pago } from './tipos.js'
import type { Cargo } from './intercompania.js'
import { capTable, conAjustes } from './terminos.js'
import { tramosDe, type Tramo } from './choques.js'
import { ord, prng, r2 } from './util.js'

export type LibroCasoT = LibroCaso
export interface Cohorte { t: number; ic: number; anticipoPct: number; pagador: string; mesServicio: string; mon: string }

export interface EstadoLinea {
  activos: number; leads: number; cohAli: number[]; cohDir: number[]
  /** constantes de la línea en la corrida: cuota mensual y de única vez a precio de lista neto, y supervivencia (1 − churn)^k de cada cohorte */
  ticketNeto: number; unicoNeto: number; supervivencia: number[]
  /** devengo pendiente de contratos de única vez: (mes índice, IC, fracción anticipada, pagador) */
  cola: Cohorte[]
}

/** Una cohorte por cobrar lleva la curva y el castigo con que nació: un pagador que paga tarde desde un choque no reescribe lo que ya se debía. */
export interface Bucket { mesServicio: string; t: number; ic: number; pagador: string; saldo: boolean; curva: readonly number[]; castigo: number }

export interface EstadoLibro {
  id: string; principal: boolean; fase: number
  caja: number; cajaCent: number; cajaRestringida: number; cajaRestringidaCent: number; deuda: number; capitalSocial: number; resultados: number; reserva: number; minoritario: number
  cxcBuckets: Bucket[]; cxcSaldo: Map<string, number>; cxpPrev: number; cxpPrevPorCat: Record<string, number>
  anticipos: number; inventario: number; ingresoDiferido: number; fondoPorAplicar: number; retencionesPorEnterar: number
  activoFijoBruto: number; depAcum: number; intangible: number
  isrPP: number; ptuPP: number; bonoPP: number; perdidasPend: number
  capexHist: { t: number; monto: number }[]; amortHist: { t: number; monto: number; meses: number }[]
  anual: { anio: number; ingresos: number; ebitdaPreBono: number; uai: number; vert: Record<string, number> } | null
  ultimoAnual: { anio: number; utilidadNeta: number; minoritario: number } | null
  minorPorPagar: Record<string, number>; fondoRecaudadoPrev: number
  /** resultados acumulados al cierre del último diciembre (lo que la asamblea de abril aprueba) */
  resultadosCierre: number | null
  /** IVA trasladado a otra entidad del grupo que se entera al SAT el mes siguiente */
  ivaPorPagar: number
  /** ingresos diferidos por devengar (cuotas iniciales): mes índice de inicio, monto y meses */
  diferidos: { t: number; monto: number; meses: number }[]
}

export interface EstadoSegmento { id: string; nombre: string; aliado: string | null; sobreUmbral: number; convertido: boolean; tramoPct: number; jvPct: number; mesConversion: string | null }

export interface Mundo {
  S0: Caso; S: Caso; esc: { crec: number; churn: number; precio: number; conv: number }
  /** la proyección partida por los choques del escenario; vacío si no trae choques */
  tramos: Tramo[]
  aj: { crec: number; churn: number; precio: number; conv: number; cac: number }
  escenario: string; ruido: boolean; rng: () => number; corte: number
  /** reproduce las reglas del motor 0.1.0 donde el método las corrigió (solo para medir la paridad y su delta) */
  compat010: boolean
  /** si la corrida guarda el libro de movimientos (`Opciones.movimientos`) */
  conMovimientos: boolean
  cap: CapTable; pctBase: Record<string, number>; pctSocio: Record<string, number>; dilucion: number; aportSocios: number
  ronda: Caso['ronda']; libros: Map<string, EstadoLibro>; orden: string[]
  segs: Map<string, EstadoSegmento>; lineas: Map<string, EstadoLinea>
  filasLinea: FilaLinea[]
  /** las mismas filas de línea, por mes y en el orden en que se escribieron: quien suma un mes no recorre toda la corrida */
  filasPorMes: Map<string, FilaLinea[]>
  finanzas: FilaFinanzas[]; pagos: Pago[]; eventos: Evento[]; movimientos: Movimiento[]
  /** cargos intercompañía del mes, por libro que los recibe */
  recibos: Map<string, Cargo[]>
}

const estadoLibro = (l: LibroCaso): EstadoLibro => {
  const s = l.saldosIniciales
  return {
    id: l.id, principal: l.principal, fase: 0, caja: s.caja, cajaCent: Math.round(s.caja * 100), cajaRestringida: s.fondoRestringido, cajaRestringidaCent: Math.round(s.fondoRestringido * 100), deuda: s.deuda,
    capitalSocial: s.capitalSocial, resultados: 0, reserva: 0, minoritario: 0,
    cxcBuckets: [], cxcSaldo: new Map(), cxpPrev: s.cxp, cxpPrevPorCat: s.cxp > 0 ? { saldo_inicial: s.cxp } : {},
    anticipos: s.anticipos, inventario: s.inventario, ingresoDiferido: s.ingresoDiferido, fondoPorAplicar: s.fondoRestringido, retencionesPorEnterar: 0,
    activoFijoBruto: s.activoFijo, depAcum: 0, intangible: s.intangible,
    isrPP: 0, ptuPP: 0, bonoPP: 0, perdidasPend: 0, capexHist: [], amortHist: [], anual: null, ultimoAnual: null,
    minorPorPagar: {}, fondoRecaudadoPrev: 0, diferidos: [], resultadosCierre: null, ivaPorPagar: 0,
  }
}

/** Orden de proceso: quien paga intercompañía a otro libro se procesa antes que quien cobra. */
function ordenLibros(c: Caso): string[] {
  const libros = c.libros.map((l) => l.id)
  const pagaA = new Map<string, Set<string>>()
  for (const i of c.intercompania) if (libros.includes(i.de) && libros.includes(i.a)) (pagaA.get(i.a) ?? pagaA.set(i.a, new Set()).get(i.a)!).add(i.de)
  const fuera: string[] = []
  const visita = (id: string, pila: Set<string>) => {
    if (fuera.includes(id) || pila.has(id)) return
    pila.add(id); for (const d of pagaA.get(id) ?? []) visita(d, pila); pila.delete(id); fuera.push(id)
  }
  libros.forEach((id) => visita(id, new Set()))
  return fuera
}

const netoDe = (n: Linea, rec: 'mensual' | 'unica') => n.monetizacion.filter((m) => m.recurrencia === rec).reduce((a, m) => a + m.precio * (1 - m.ajustePct) * (1 - m.descuentoPct), 0)
const constantesLinea = (n: Linea, ventana: number) => ({
  ticketNeto: netoDe(n, 'mensual'), unicoNeto: netoDe(n, 'unica'), supervivencia: Array.from({ length: Math.max(0, ventana) }, (_, k) => Math.pow(1 - n.churn, k)),
})

export function creaMundo(caso: Caso, o: { escenario?: string; ruido?: boolean; ajustes?: Ajustes; ronda?: Caso['ronda']; compat010?: boolean; movimientos?: boolean }): Mundo {
  const S0 = conAjustes(caso, undefined)
  const S = conAjustes(caso, o.ajustes)
  const escenario = o.escenario ?? 'base'
  const esc = S.escenarios[escenario] ?? S.escenarios.base ?? { crec: 1, churn: 1, precio: 1, conv: 1, choques: [] }
  const cap = capTable(S, o.ajustes?.multiplicadores)
  const pctBase: Record<string, number> = {}; cap.filas.forEach((f) => { pctBase[f.id] = f.pct })
  const M: Mundo = {
    S0, S, esc, tramos: tramosDe(S, esc.choques), aj: { crec: 1, churn: 1, precio: 1, conv: 1, cac: 1 }, escenario, ruido: o.ruido ?? true, rng: prng(S.semilla), corte: ord(S.corte), compat010: o.compat010 ?? false, conMovimientos: o.movimientos ?? true,
    cap, pctBase, pctSocio: { ...pctBase }, dilucion: 1, aportSocios: 0, ronda: o.ronda === undefined ? S.ronda : o.ronda,
    libros: new Map(S.libros.map((l) => [l.id, estadoLibro(l)])), orden: ordenLibros(S),
    segs: new Map(S.segmentos.map((s) => [s.id, { id: s.id, nombre: s.nombre, aliado: s.aliado, sobreUmbral: 0, convertido: false, tramoPct: 0, jvPct: 0, mesConversion: null }])),
    lineas: new Map(S.lineas.map((n) => [n.id, { activos: 0, leads: n.leads0, cohAli: [], cohDir: [], cola: [], ...constantesLinea(n, S.politica.ventanaComisionMeses) }])),
    filasLinea: [], filasPorMes: new Map(), finanzas: [], pagos: [], eventos: [], movimientos: [], recibos: new Map(),
  }
  return M
}

/** Términos de una parte o de un segmento: los iniciales en meses reales, los de la corrida en la proyección. */
export const parteT = (M: Mundo, id: string, real: boolean): Parte | undefined => (real ? M.S0 : M.S).partes.find((p) => p.id === id)
export const segmentoT = (M: Mundo, id: string, real: boolean) => (real ? M.S0 : M.S).segmentos.find((s) => s.id === id)
export const lineasDe = (M: Mundo, libro: string): Linea[] => {
  const segs = new Set(M.S.segmentos.filter((s) => s.libro === libro).map((s) => s.id))
  return M.S.lineas.filter((l) => segs.has(l.segmento))
}

/** Si el aliado de un segmento ya se fue ese mes (un choque `sale-aliado`, o su `hasta` declarado). */
export const aliadoSeFue = (M: Mundo, seg: string, mes: string, real: boolean): boolean => {
  const s = segmentoT(M, seg, real)
  const a = s?.aliado ? parteT(M, s.aliado, real) : undefined
  return !!a?.hasta && mes >= a.hasta
}

/** La política también es un término: en meses reales rige la inicial, en la proyección la de la corrida. */
export const politicaT = (M: Mundo, real: boolean) => (real ? M.S0 : M.S).politica

export function pago(M: Mundo, mes: string, libro: string, pid: string, concepto: string, monto: number): void {
  if (Math.abs(monto) > 0.004) M.pagos.push({ mes, participante: pid, concepto, monto: r2(monto), libro })
}

export function fijaPct(M: Mundo): void { M.cap.filas.forEach((f) => { M.pctSocio[f.id] = (M.pctBase[f.id] ?? 0) * M.dilucion }) }
