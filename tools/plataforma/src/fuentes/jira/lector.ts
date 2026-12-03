/**
 * Spec 021, D-2, D-13, RF-31, RF-34 y RNF-3: lo que una actualización lee de la API de Jira, siempre por la puerta de
 * `cliente.ts` (solo loopback, solo lectura).
 *
 * - **Cuota.** Cada respuesta se cobra con la fórmula de Atlassian (1 por llamada, 1 por objeto y 2 por cada usuario
 *   devuelto) contra el presupuesto diario del tenant. Al agotarse, la lectura para y la actualización conserva lo
 *   anterior.
 * - **429.** Se espera lo que diga `Retry-After` y se reintenta. Si la razón es la cuota global, frena también a los
 *   demás tenants (`freno`). Más de 5 minutos de espera, o tres 429 seguidos, es un fallo temporal.
 * - **Otros fallos.** Un 5xx o un fallo de red es temporal, sin reintento: la siguiente actualización lo vuelve a
 *   intentar. Un 401 o 403 de la API es un fallo de permisos. La revocación solo la dice el refresco (D-14).
 * - **Datos como datos (RF-14).** Las claves de proyecto entran en la JQL solo si tienen forma de clave. El autor de cada
 *   cambio del changelog se descarta al leerlo.
 */
import { z } from 'zod'
import { FueraDeLoopback, NoEsLectura, pide, type ConfigJira, type Fetch } from './cliente.js'
import type { HistoriaCruda, LecturaJira, ProyectoCrudo, SprintCrudo, TableroCrudo, TicketCrudo } from './lectura.js'
import { mesEn, restaMeses, VENTANA_MESES } from './metricas.js'

export const FALLOS = {
  temporal: 'Jira no respondió (caído o un fallo de red). Se conservan los datos anteriores y se reintenta en la siguiente actualización.',
  limite: 'Atlassian limitó las llamadas más de lo que se puede esperar ahora. Se conservan los datos anteriores.',
  presupuesto: 'Se agotó el presupuesto diario de llamadas a Atlassian de este tenant. Se conservan los datos anteriores; mañana se reintenta.',
  permisos: 'Jira negó una lectura con el acceso concedido. Se conservan los datos anteriores; puede hacer falta volver a conectar.',
  respuesta: 'Jira respondió algo que no tiene la forma esperada. Se conservan los datos anteriores.',
  llave: 'La credencial guardada no abre con la llave de la plataforma. Hay que desconectar y volver a conectar Jira.',
} as const
export type MotivoFallo = keyof typeof FALLOS

/**
 * Un fallo de la actualización. El mensaje es fijo: nunca lleva valores de Jira, URLs ni credenciales (RF-32, RF-40).
 * `hasta`: en un 429, el instante antes del cual Atlassian pidió no volver a llamar (RF-34).
 */
export class FalloJira extends Error {
  readonly motivo: MotivoFallo
  readonly hasta: number | null
  constructor(motivo: MotivoFallo, hasta: number | null = null) {
    super(FALLOS[motivo])
    this.name = 'FalloJira'
    this.motivo = motivo
    this.hasta = hasta
  }
}

/** Hasta cuándo esperan todas las actualizaciones por un 429 de cuota global (D-13). Se comparte entre tenants. */
export interface Freno { hasta: number }
/** Los puntos gastados hoy por el tenant y su tope. */
export interface Cuenta { puntos: number; readonly tope: number }

export interface Lector {
  readonly f: Fetch
  readonly config: ConfigJira
  readonly acceso: string
  readonly cloudId: string
  readonly cuenta: Cuenta
  readonly freno: Freno
  readonly reloj: () => number
  readonly espera: (ms: number) => Promise<void>
}

export const ESPERA_MAXIMA_S = 300
const INTENTOS_429 = 3
const CLAVE_PROYECTO = /^[A-Z][A-Z0-9_]{0,254}$/

/** Cuántos usuarios (objetos con `accountId`) hay en una respuesta. */
function usuarios(v: unknown): number {
  if (Array.isArray(v)) return v.reduce<number>((n, x) => n + usuarios(x), 0)
  if (typeof v !== 'object' || v === null) return 0
  const o = v as Record<string, unknown>
  return (typeof o['accountId'] === 'string' ? 1 : 0) + Object.values(o).reduce<number>((n, x) => n + usuarios(x), 0)
}
/** Cuántos objetos devuelve una respuesta: la lista principal, o 1 si es un objeto suelto. */
function objetos(v: unknown): number {
  if (Array.isArray(v)) return v.length
  const o = (typeof v === 'object' && v !== null ? v : {}) as Record<string, unknown>
  for (const k of ['values', 'issues'] as const) if (Array.isArray(o[k])) return o[k].length
  if (Array.isArray(o['issueChangeLogs'])) return o['issueChangeLogs'].reduce<number>((n, x) => n + ((x as { changeHistories?: unknown[] }).changeHistories?.length ?? 0), 0)
  return 1
}
/** El coste de una respuesta con la fórmula de Atlassian: 1 por llamada, 1 por objeto y 2 por cada usuario. */
export const cuesta = (cuerpo: unknown): number => 1 + objetos(cuerpo) + 2 * usuarios(cuerpo)

async function llama(l: Lector, metodo: 'GET' | 'POST', ruta: string, json?: unknown): Promise<unknown> {
  const url = `${l.config.api}/ex/jira/${encodeURIComponent(l.cloudId)}${ruta}`
  for (let intento = 1; ; intento += 1) {
    const pausa = l.freno.hasta - l.reloj()
    if (pausa > ESPERA_MAXIMA_S * 1000) throw new FalloJira('limite')
    if (pausa > 0) await l.espera(pausa)
    if (l.cuenta.puntos >= l.cuenta.tope) throw new FalloJira('presupuesto')
    let r: Response
    try {
      r = await pide(l.f, metodo, url, { token: l.acceso, ...(json !== undefined ? { json } : {}) })
    } catch (e) {
      if (e instanceof FueraDeLoopback || e instanceof NoEsLectura) throw e
      throw new FalloJira('temporal')
    }
    if (r.status === 429) {
      const s = Number(r.headers.get('retry-after'))
      const segundos = Number.isFinite(s) && s >= 0 ? s : 60
      const hasta = l.reloj() + segundos * 1000
      if (r.headers.get('ratelimit-reason') === 'jira-quota-global-based') l.freno.hasta = Math.max(l.freno.hasta, hasta)
      if (intento >= INTENTOS_429 || segundos > ESPERA_MAXIMA_S) throw new FalloJira('limite', hasta)
      await l.espera(segundos * 1000)
      continue
    }
    if (r.status >= 500) throw new FalloJira('temporal')
    if (r.status === 401 || r.status === 403) throw new FalloJira('permisos')
    if (r.status !== 200) throw new FalloJira('respuesta')
    let cuerpo: unknown
    try {
      cuerpo = await r.json()
    } catch {
      throw new FalloJira('respuesta')
    }
    l.cuenta.puntos += cuesta(cuerpo)
    return cuerpo
  }
}

function forma<T>(esquema: z.ZodType<T>, v: unknown): T {
  const p = esquema.safeParse(v)
  if (!p.success) throw new FalloJira('respuesta')
  return p.data
}

const Pagina = <T extends z.ZodType>(t: T) => z.object({ values: z.array(t), isLast: z.boolean().optional() })

/** Las rutas que paginan con `startAt` (proyectos y la API Agile). */
async function paginas<T>(l: Lector, ruta: string, item: z.ZodType<T>): Promise<T[]> {
  const out: T[] = []
  for (let startAt = 0; ; ) {
    const p = forma(Pagina(item), await llama(l, 'GET', `${ruta}${ruta.includes('?') ? '&' : '?'}startAt=${startAt}&maxResults=50`))
    out.push(...(p.values as T[]))
    if (p.isLast !== false || p.values.length === 0) return out
    startAt += p.values.length
  }
}

const Proyecto = z.object({ key: z.string(), name: z.string(), projectTypeKey: z.string() })
const Tablero = z.object({ id: z.number(), name: z.string(), type: z.string(), location: z.object({ projectKey: z.string() }) })
const Sprint = z.object({ id: z.number(), name: z.string(), state: z.string(), originBoardId: z.number(), startDate: z.string().optional(), completeDate: z.string().optional() })
const Configuracion = z.object({ estimation: z.object({ field: z.object({ fieldId: z.string() }).optional() }).optional() })
const Campos = z.array(z.object({ id: z.string(), schema: z.object({ custom: z.string().optional() }).optional() }))
const Estados = z.array(z.object({ id: z.string(), statusCategory: z.object({ key: z.string() }) }))
const Busqueda = z.object({ issues: z.array(z.object({ id: z.string(), key: z.string(), fields: z.record(z.string(), z.unknown()) })), nextPageToken: z.string().optional() })
// Sin `author`: zod lo quita aquí, al leer (RF-12).
const Item = z.object({ fieldId: z.string().optional(), from: z.string().nullable().optional(), to: z.string().nullable().optional(), fromString: z.string().nullable().optional(), toString: z.string().nullable().optional() })
const Changelog = z.object({ issueChangeLogs: z.array(z.object({ issueId: z.string(), changeHistories: z.array(z.object({ created: z.string(), items: z.array(Item) })) })), nextPageToken: z.string().optional() })

/** Los proyectos de Jira Software que ve la cuenta conectada (RF-9). `typeKey` puede ordenar en vez de filtrar: se filtra aquí también. */
export async function leeProyectos(l: Lector): Promise<ProyectoCrudo[]> {
  return (await paginas(l, '/rest/api/3/project/search?typeKey=software', Proyecto)).filter((p) => p.projectTypeKey === 'software' && CLAVE_PROYECTO.test(p.key))
}

/** El campo de estimación de un tablero, o `null` si no estima o su configuración no se puede leer (RF-24): nunca se adivina. */
async function campoDeTablero(l: Lector, id: number): Promise<string | null> {
  try {
    return forma(Configuracion, await llama(l, 'GET', `/rest/agile/1.0/board/${id}/configuration`)).estimation?.field?.fieldId ?? null
  } catch (e) {
    if (e instanceof FalloJira && e.motivo === 'permisos') return null
    throw e
  }
}

async function busca(l: Lector, jql: string, campos: readonly string[]): Promise<TicketCrudo[]> {
  const out: TicketCrudo[] = []
  for (let ficha: string | undefined; ; ) {
    const r = forma(Busqueda, await llama(l, 'POST', '/rest/api/3/search/jql', { jql, fields: campos, maxResults: 100, ...(ficha ? { nextPageToken: ficha } : {}) }))
    out.push(...r.issues)
    if (!r.nextPageToken || r.issues.length === 0) return out
    ficha = r.nextPageToken
  }
}

async function historias(l: Lector, ids: readonly string[], campos: readonly string[]): Promise<Record<string, HistoriaCruda[]>> {
  const out: Record<string, HistoriaCruda[]> = {}
  for (let i = 0; i < ids.length; i += 1000) {
    const lote = ids.slice(i, i + 1000)
    for (let ficha: string | undefined; ; ) {
      const r = forma(Changelog, await llama(l, 'POST', '/rest/api/3/changelog/bulkfetch', { issueIdsOrKeys: lote, fieldIds: campos, maxResults: 1000, ...(ficha ? { nextPageToken: ficha } : {}) }))
      for (const c of r.issueChangeLogs) out[c.issueId] = [...(out[c.issueId] ?? []), ...c.changeHistories]
      if (!r.nextPageToken || r.issueChangeLogs.length === 0) break
      ficha = r.nextPageToken
    }
  }
  return out
}

const trozos = <T>(xs: readonly T[], n: number): T[][] => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, (i + 1) * n))

/** El primer día de la ventana menos uno, en `AAAA-MM-DD`: la fecha de corte de la búsqueda de terminados. */
function margenDe(ahora: number, zona: string): { mes: (ms: number) => string; desde: string; margen: string } {
  const mes = mesEn(zona)
  const desde = restaMeses(mes(ahora), VENTANA_MESES - 1)
  return { mes, desde, margen: new Date(Date.parse(`${desde}-01T00:00:00.000Z`) - 864e5).toISOString().slice(0, 10) }
}
const busquedas = (claves: readonly string[], margen: string) => {
  const en = `project in (${claves.join(', ')})`
  return [`${en} AND statusCategory != Done`, `${en} AND statusCategory = Done AND updated >= "${margen}"`]
}

/**
 * Cuántos tickets traería una actualización de estos proyectos, con el conteo aproximado de Jira
 * (`search/approximate-count`, que no devuelve tickets): para decir ANTES de elegirlos si caben en la cuota (D-13).
 */
export async function cuentaTickets(l: Lector, claves: readonly string[], zona: string): Promise<number> {
  const validas = claves.filter((k) => CLAVE_PROYECTO.test(k))
  if (!validas.length) return 0
  let n = 0
  for (const jql of busquedas(validas, margenDe(l.reloj(), zona).margen)) n += forma(z.object({ count: z.number() }), await llama(l, 'POST', '/rest/api/3/search/approximate-count', { jql })).count
  return n
}

/**
 * Todo lo que el cálculo necesita de los proyectos elegidos, y nada de los demás (RF-6, RF-7). Los tickets son la unión
 * de las búsquedas (la JQL no necesita OR): los abiertos y los terminados con cambios en la ventana (con un día de
 * margen). Una tercera, por sprint, solo para los sprints de la ventana que empezaron antes de ella: un ticket que se
 * terminó antes de la ventana en un sprint que cerró dentro no lo traen las otras dos. Sin esa cota, la búsqueda por
 * sprint repetía casi todo y costaba un 20 % de la cuota (TAR-20).
 */
export async function leeJira(l: Lector, elegidos: readonly string[], zona: string): Promise<LecturaJira> {
  const ahora = l.reloj()
  const vacia: LecturaJira = { ahora: new Date(ahora).toISOString(), zona, proyectos: [], tableros: [], sprints: [], campoPuntos: {}, campoSprint: '', categorias: {}, tickets: [], historias: {} }
  const quiero = new Set(elegidos.filter((k) => CLAVE_PROYECTO.test(k)))
  if (!quiero.size) return vacia
  const proyectos = (await leeProyectos(l)).filter((p) => quiero.has(p.key))
  const claves = proyectos.map((p) => p.key)
  if (!claves.length) return vacia
  const tableros = new Map<number, TableroCrudo>()
  for (const k of claves) for (const t of await paginas(l, `/rest/agile/1.0/board?projectKeyOrId=${k}`, Tablero)) if (claves.includes(t.location.projectKey)) tableros.set(t.id, t)
  const campoPuntos: Record<number, string | null> = {}
  const sprints: SprintCrudo[] = []
  for (const t of tableros.values()) {
    campoPuntos[t.id] = await campoDeTablero(l, t.id)
    if (t.type === 'scrum') sprints.push(...(await paginas(l, `/rest/agile/1.0/board/${t.id}/sprint?state=closed`, Sprint)))
  }
  const campoSprint = forma(Campos, await llama(l, 'GET', '/rest/api/3/field')).find((c) => c.schema?.custom === 'com.pyxis.greenhopper.jira:gh-sprint')?.id ?? ''
  const categorias = Object.fromEntries(forma(Estados, await llama(l, 'GET', '/rest/api/3/status')).map((e) => [e.id, e.statusCategory.key]))
  const { mes, desde, margen } = margenDe(ahora, zona)
  const aCaballo = sprints.filter((s) => s.completeDate && mes(Date.parse(s.completeDate)) >= desde && (s.startDate ?? '').slice(0, 10) <= margen).map((s) => s.id)
  const puntos = [...new Set(Object.values(campoPuntos).filter((c): c is string => c !== null))]
  const campos = ['project', 'status', 'labels', 'created', 'assignee', ...(campoSprint ? [campoSprint] : []), ...puntos]
  const jqls = [...busquedas(claves, margen), ...trozos(aCaballo, 50).map((ids) => `project in (${claves.join(', ')}) AND sprint in (${ids.join(', ')})`)]
  const tickets = new Map<string, TicketCrudo>()
  for (const jql of jqls) for (const t of await busca(l, jql, campos)) tickets.set(t.id, t)
  const cambios = ['status', ...(campoSprint ? [campoSprint] : []), ...puntos].slice(0, 10)
  return {
    ahora: new Date(ahora).toISOString(), zona, proyectos, tableros: [...tableros.values()], sprints, campoPuntos, campoSprint, categorias,
    tickets: [...tickets.values()],
    historias: tickets.size ? await historias(l, [...tickets.keys()], cambios) : {},
  }
}
