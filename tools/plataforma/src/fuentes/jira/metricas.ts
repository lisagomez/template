/**
 * Spec 021, RF-15 a RF-24 y D-1 a D-6: de lo leído de Jira a las métricas de scrum por proyecto, tablero, sprint y
 * etiqueta, ya filtradas por el mínimo de 3 personas. Funciones puras: sin red, sin base y sin reloj (el instante llega
 * en la lectura). Lo que devuelve `calculaMetricas` es lo único que se guarda (D-1), y no lleva ninguna identidad (RF-12):
 * de las personas, solo cuántas hay en cada grupo visible (RF-13).
 *
 * Definiciones. Los meses se cuentan en la zona del tenant (`zona` de la lectura); las duraciones, en días de 24 h:
 * - Sprint (D-5), solo los cerrados en la ventana: lo **comprometido** son los tickets que estaban en él al empezar, con
 *   su estimación de ese momento; lo **terminado**, los que estaban al cerrar en la categoría «hecho», con su estimación
 *   al cerrar (la **velocidad** es `terminado.puntos`, RF-15); el **arrastre**, los que estaban al cerrar sin terminar,
 *   en cada sprint que los deja así (RF-17).
 * - Tablero: la suma de sus sprints visibles, y cuántos son de cuántos (D-3). Un ticket arrastrado cuenta en cada sprint.
 * - Tiempo de ciclo (RF-18): de la primera entrada en «en curso» a la última en «hecho», por mes de esa última entrada.
 * - Backlog (RF-19): los tickets abiertos ahora, con su antigüedad desde que se crearon, en el mes del cálculo.
 * - Puntos (RF-24, RNF-4): sin campo de estimación, o sin ningún ticket estimado, `null`; nunca cero. Los no estimados se
 *   cuentan aparte.
 */
import { leeTickets, valorEn, type LecturaJira, type SprintCrudo, type TableroCrudo, type TicketLeido } from './lectura.js'
import { alcanza, etiquetasVisibles, MINIMO_PERSONAS, personas, type Motivo } from './minimo.js'

/**
 * Ventana de historia (D-2): el mes del cálculo y los 5 anteriores, enteros, en la zona del tenant. Eran 12; el
 * laboratorio la bajó a 6 el 2026-12-02, cuando TAR-20 midió que un año entero no cabe en la cuota de Atlassian.
 */
export const VENTANA_MESES = 6
/** Bordes de las cubetas del tiempo de ciclo, en días y con el borde dentro (D-6). La última cubeta es «más de 34». */
export const CUBETAS_CICLO = [1, 2, 3, 5, 8, 13, 21, 34] as const
/** Bordes de las cubetas de antigüedad del backlog, en días. La última es «más de un año». */
export const CUBETAS_EDAD = [7, 30, 90, 180, 365] as const

export interface Suma { readonly puntos: number | null; readonly tickets: number; readonly sinEstimar: number }
export interface MedidasSprint { readonly comprometido: Suma; readonly terminado: Suma; readonly arrastre: Suma }
export interface Ciclo { readonly tickets: number; readonly sinInicio: number; readonly sumaDias: number; readonly histograma: readonly number[] }
export interface Backlog { readonly tamano: Suma; readonly sumaEdadDias: number; readonly histograma: readonly number[] }

type Visible<C, M> = C & { readonly visible: true; readonly personas: number } & M
type Oculto<C> = C & { readonly visible: false; readonly motivo: Motivo }
export type Grupo<C, M> = Visible<C, M> | Oculto<C>

export interface ClaveProyecto { readonly proyecto: string; readonly nombre: string }
export interface ClaveTablero { readonly proyecto: string; readonly tablero: number; readonly nombre: string; readonly tipo: string }
export interface ClaveSprint { readonly proyecto: string; readonly tablero: number; readonly sprint: number; readonly nombre: string; readonly cierre: string }
export interface ClaveFlujo { readonly proyecto: string; readonly etiqueta: string | null; readonly mes: string }

export interface MetricasJira {
  readonly calculado: string
  readonly minimoPersonas: number
  readonly proyectos: readonly Grupo<ClaveProyecto, object>[]
  readonly tableros: readonly Grupo<ClaveTablero, MedidasSprint & { readonly sprints: { readonly visibles: number; readonly total: number } }>[]
  readonly sprints: readonly Grupo<ClaveSprint, MedidasSprint>[]
  readonly ciclo: readonly Grupo<ClaveFlujo, Ciclo>[]
  readonly backlog: readonly Grupo<ClaveFlujo, Backlog>[]
  readonly avisos: { readonly ticketsIgnorados: number; readonly estadosSinCategoria: number }
}

const DIA = 864e5

/** El mes natural (`AAAA-MM`) de un instante en una zona IANA. Una zona que no existe es un error, no UTC. */
export function mesEn(zona: string): (ms: number) => string {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: zona, year: 'numeric', month: '2-digit' })
  return (ms) => {
    const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]))
    return `${p['year']}-${p['month']}`
  }
}
/** `AAAA-MM` menos `n` meses. */
export function restaMeses(m: string, n: number): string {
  const total = Number(m.slice(0, 4)) * 12 + Number(m.slice(5, 7)) - 1 - n
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`
}
const cubeta = (dias: number, bordes: readonly number[]): number => {
  const i = bordes.findIndex((b) => dias <= b)
  return i === -1 ? bordes.length : i
}
const histograma = (dias: readonly number[], bordes: readonly number[]): number[] => {
  const h = new Array<number>(bordes.length + 1).fill(0)
  for (const d of dias) h[cubeta(d, bordes)]! += 1
  return h
}
const suma = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0)
function grupo<C, M>(clave: C, ts: readonly TicketLeido[], motivo: Motivo | null, mide: () => M): Grupo<C, M> {
  return motivo ? { ...clave, visible: false, motivo } : { ...clave, visible: true, personas: personas(ts), ...mide() }
}

/** Puntos de unos tickets en un instante (RF-24): los no estimados no cuentan como cero, se cuentan aparte. */
function puntosEn(ts: readonly TicketLeido[], ms: number, conCampo: boolean): Suma {
  const estimados = ts.flatMap((t) => { const p = t.puntos ? valorEn(t.puntos, ms) : null; return p === null ? [] : [p] })
  const sinDato = !conCampo || (ts.length > 0 && estimados.length === 0)
  return { puntos: sinDato ? null : suma(estimados), tickets: ts.length, sinEstimar: ts.length - estimados.length }
}

const enSprint = (t: TicketLeido, s: number, ms: number): boolean => valorEn(t.sprints, ms).includes(s)
const hecho = (t: TicketLeido, ms: number): boolean => valorEn(t.estado, ms) === 'done'

/** Las medidas de un sprint cerrado, y los tickets que pasaron por él (para contar sus personas). */
function midSprint(ts: readonly TicketLeido[], s: SprintCrudo, conCampo: boolean): { tickets: TicketLeido[]; medidas: MedidasSprint } {
  const inicio = Date.parse(s.startDate ?? '')
  const cierre = Date.parse(s.completeDate ?? '')
  const pasaron = ts.filter((t) => enSprint(t, s.id, inicio) || t.sprints.cambios.some(([ms, v]) => ms > inicio && ms <= cierre && v.includes(s.id)))
  const alCerrar = pasaron.filter((t) => enSprint(t, s.id, cierre))
  return {
    tickets: pasaron,
    medidas: {
      comprometido: puntosEn(pasaron.filter((t) => enSprint(t, s.id, inicio)), inicio, conCampo),
      terminado: puntosEn(alCerrar.filter((t) => hecho(t, cierre)), cierre, conCampo),
      arrastre: puntosEn(alCerrar.filter((t) => !hecho(t, cierre)), cierre, conCampo),
    },
  }
}

/** La suma de las medidas de varios sprints: un `null` de puntos solo sale si todos lo son. */
function sumaSumas(xs: readonly Suma[]): Suma {
  const conDato = xs.flatMap((x) => (x.puntos === null ? [] : [x.puntos]))
  return { puntos: conDato.length ? suma(conDato) : null, tickets: suma(xs.map((x) => x.tickets)), sinEstimar: suma(xs.map((x) => x.sinEstimar)) }
}

type GrupoSprint = MetricasJira['sprints'][number]
type GrupoTablero = MetricasJira['tableros'][number]

/** Un tablero y sus sprints cerrados en la ventana. El total lleva solo los sprints visibles y dice cuántos son (D-3). */
function tablero(b: TableroCrudo, sprints: readonly SprintCrudo[], ts: readonly TicketLeido[], conCampo: boolean): { tablero: GrupoTablero; sprints: GrupoSprint[] } {
  const clave = { proyecto: b.location.projectKey, tablero: b.id, nombre: b.name, tipo: b.type }
  if (b.type !== 'scrum') return { tablero: { ...clave, visible: false, motivo: 'no-aplica-kanban' }, sprints: [] }
  const medidos = sprints.map((s) => ({ s, ...midSprint(ts, s, conCampo) }))
  const grupos = medidos.map((m): GrupoSprint => grupo({ proyecto: clave.proyecto, tablero: b.id, sprint: m.s.id, nombre: m.s.name, cierre: m.s.completeDate ?? '' }, m.tickets, alcanza(m.tickets) ? null : 'menos-de-3-personas', () => m.medidas))
  const visibles = medidos.filter((m) => alcanza(m.tickets))
  const total = grupo(clave, visibles.flatMap((m) => m.tickets), visibles.length ? null : 'ningun-sprint-visible', () => ({
    sprints: { visibles: visibles.length, total: medidos.length },
    comprometido: sumaSumas(visibles.map((m) => m.medidas.comprometido)),
    terminado: sumaSumas(visibles.map((m) => m.medidas.terminado)),
    arrastre: sumaSumas(visibles.map((m) => m.medidas.arrastre)),
  }))
  return { tablero: total, sprints: grupos }
}

/** Primera entrada en «en curso» y última en «hecho» de un ticket que hoy está hecho; si no lo está, nada. */
function tramoDeCiclo(t: TicketLeido): { inicio: number | null; fin: number } | null {
  let inicio: number | null = t.estado.inicial === 'indeterminate' ? t.creado : null
  let fin: number | null = t.estado.inicial === 'done' ? t.creado : null
  let previa = t.estado.inicial
  for (const [ms, c] of t.estado.cambios) {
    if (c === 'indeterminate' && inicio === null) inicio = ms
    if (c === 'done' && previa !== 'done') fin = ms
    previa = c
  }
  return previa === 'done' && fin !== null ? { inicio: inicio !== null && inicio <= fin ? inicio : null, fin } : null
}

/** Los grupos de un proyecto por mes, y los de cada etiqueta de ese mes con el mínimo contra la resta (D-3). */
function porMes<M>(proyecto: string, meses: ReadonlyMap<string, TicketLeido[]>, mide: (ts: readonly TicketLeido[]) => M): Grupo<ClaveFlujo, M>[] {
  const out: Grupo<ClaveFlujo, M>[] = []
  for (const [m, ts] of [...meses].sort(([a], [b]) => (a < b ? -1 : 1))) {
    out.push(grupo({ proyecto, etiqueta: null, mes: m }, ts, alcanza(ts) ? null : 'menos-de-3-personas', () => mide(ts)))
    const porEtiqueta = new Map<string, TicketLeido[]>()
    for (const t of ts) for (const e of t.etiquetas) porEtiqueta.set(e, [...(porEtiqueta.get(e) ?? []), t])
    for (const [e, motivo] of etiquetasVisibles(ts, porEtiqueta)) out.push(grupo({ proyecto, etiqueta: e, mes: m }, porEtiqueta.get(e) ?? [], motivo, () => mide(porEtiqueta.get(e) ?? [])))
  }
  return out
}

function ciclo(proyecto: string, ts: readonly TicketLeido[], mes: (ms: number) => string, desde: string, hasta: number): Grupo<ClaveFlujo, Ciclo>[] {
  const tramos = new Map(ts.flatMap((t) => { const c = tramoDeCiclo(t); return c && mes(c.fin) >= desde && c.fin <= hasta ? [[t, c] as const] : [] }))
  const meses = new Map<string, TicketLeido[]>()
  for (const [t, c] of tramos) meses.set(mes(c.fin), [...(meses.get(mes(c.fin)) ?? []), t])
  return porMes(proyecto, meses, (g) => {
    const dias = g.flatMap((t) => { const c = tramos.get(t); return c?.inicio != null ? [(c.fin - c.inicio) / DIA] : [] })
    return { tickets: dias.length, sinInicio: g.length - dias.length, sumaDias: suma(dias), histograma: histograma(dias, CUBETAS_CICLO) }
  })
}

function backlog(proyecto: string, ts: readonly TicketLeido[], mes: (ms: number) => string, ahora: number, conCampo: boolean): Grupo<ClaveFlujo, Backlog>[] {
  const abiertos = ts.filter((t) => t.creado <= ahora && valorEn(t.estado, ahora) !== null && !hecho(t, ahora))
  const meses = new Map(abiertos.length ? [[mes(ahora), abiertos]] : [])
  return porMes(proyecto, meses, (g) => {
    const edades = g.map((t) => (ahora - t.creado) / DIA)
    return { tamano: puntosEn(g, ahora, conCampo), sumaEdadDias: suma(edades), histograma: histograma(edades, CUBETAS_EDAD) }
  })
}

/** Todas las métricas de una lectura de Jira, listas para guardar. */
export function calculaMetricas(l: LecturaJira): MetricasJira {
  const ahora = Date.parse(l.ahora)
  if (!Number.isFinite(ahora)) throw new Error('la lectura no trae un instante válido')
  const mes = mesEn(l.zona)
  const desde = restaMeses(mes(ahora), VENTANA_MESES - 1)
  const leidos = leeTickets(l)
  const delProyecto = (p: string) => leidos.tickets.filter((t) => t.proyecto === p)
  const conCampo = (p: string) => delProyecto(p).some((t) => t.puntos !== null)
  const cerrados = l.sprints.filter((s) => {
    const inicio = Date.parse(s.startDate ?? '')
    const cierre = Date.parse(s.completeDate ?? '')
    return s.state === 'closed' && inicio <= cierre && mes(cierre) >= desde && cierre <= ahora
  })
  const elegidos = [...l.proyectos].sort((a, b) => (a.key < b.key ? -1 : 1))
  const tableros = l.tableros.filter((b) => elegidos.some((p) => p.key === b.location.projectKey)).sort((a, b) => a.id - b.id)
    .map((b) => tablero(b, cerrados.filter((s) => s.originBoardId === b.id).sort((x, y) => Date.parse(x.completeDate ?? '') - Date.parse(y.completeDate ?? '') || x.id - y.id), leidos.tickets, conCampo(b.location.projectKey)))
  return {
    calculado: new Date(ahora).toISOString(),
    minimoPersonas: MINIMO_PERSONAS,
    proyectos: elegidos.map((p) => grupo({ proyecto: p.key, nombre: p.name }, delProyecto(p.key), alcanza(delProyecto(p.key)) ? null : 'menos-de-3-personas', () => ({}))),
    tableros: tableros.map((x) => x.tablero),
    sprints: tableros.flatMap((x) => x.sprints),
    ciclo: elegidos.flatMap((p) => ciclo(p.key, delProyecto(p.key), mes, desde, ahora)),
    backlog: elegidos.flatMap((p) => backlog(p.key, delProyecto(p.key), mes, ahora, conCampo(p.key))),
    avisos: { ticketsIgnorados: leidos.ignorados, estadosSinCategoria: leidos.estadosSinCategoria },
  }
}
