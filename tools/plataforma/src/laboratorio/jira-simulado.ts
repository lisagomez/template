/**
 * El Jira Cloud simulado de la spec 021 (RF-41). Escucha SOLO en 127.0.0.1 y no toca a Atlassian. Sirve, con las formas
 * de la referencia de Atlassian comprobada el 2026-11-30 (plan 021, «Lo que se lee de Jira»):
 *   - OAuth 2.0 (3LO): `/authorize` (consiente solo, es laboratorio), `/oauth/token` (código y refresco con rotación,
 *     10 minutos de gracia y 90 días de inactividad) y `/oauth/token/accessible-resources`;
 *   - bajo `/ex/jira/{cloudId}`: `search/jql` con `nextPageToken`, `search/approximate-count` (un conteo, exacto aquí),
 *     `changelog/bulkfetch` (con autor en cada entrada),
 *     `project/search`, `field`, `status` (los estados con su categoría), y de la API Agile tableros, sprints y
 *     configuración de tablero.
 * Cada ruta exige los permisos que exige la real; sin ellos, 401 «scope does not match».
 *
 * Lo que añade para probar al conector:
 *   - interruptores: 429 con `Retry-After` y `RateLimit-Reason`, caída (503), revocación (`invalid_grant` y 401),
 *     escritura concedida en el consentimiento, y permisos quitados del consentimiento;
 *   - el cobro de puntos con la fórmula documentada: 1 por llamada, 1 por objeto y 2 por cada usuario devuelto;
 *   - el registro de cada petición a la API, para que una prueba diga qué se leyó, y la cuenta de intentos de escribir.
 * [D] Lo que la referencia no dice y aquí se supone: que la búsqueda con `fields` devuelve también `key`, y los textos
 * exactos de los errores.
 */
import { createHash, randomBytes } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { aguanta, cuerpo, esObjeto, formulario, json, redirige } from '../superficies/http.js'
import { juegoJira, type HistoriaApi, type JuegoJira, type TicketJuego } from './jira-juego.js'
import { acotada, cumple, JqlNoSoportada, ordena, parseaJql } from './jira-jql.js'

const HORA_S = 3600
const GRACIA_MS = 10 * 60_000
const INACTIVIDAD_MS = 90 * 864e5

/** Los permisos que exige cada ruta (referencia de Atlassian; Jira Software solo admite granulares). */
export const REQUIERE = {
  proyectos: ['read:jira-work'],
  campos: ['read:jira-work'],
  estados: ['read:jira-work'],
  busqueda: ['read:jira-work'],
  conteo: ['read:jira-work'],
  changelog: ['read:jira-work'],
  tableros: ['read:board-scope:jira-software', 'read:project:jira'],
  sprints: ['read:board-scope:jira-software', 'read:sprint:jira-software'],
  configuracion: ['read:board-scope.admin:jira-software', 'read:project:jira'],
} as const satisfies Record<string, readonly string[]>
type Recurso = keyof typeof REQUIERE

export interface Interruptores {
  /** El consentimiento concede además `write:jira-work`: el conector no debe aceptarlo (RF-3). */
  concederEscritura: boolean
  /** El refresco devuelve además `write:jira-work`: el conector guarda el token rotado, pero no usa ese acceso. */
  escrituraAlRefrescar: boolean
  /** Permisos pedidos que el consentimiento no concede. */
  quitarDelConsentimiento: string[]
  /** El acceso se revocó: refrescar da 403 `invalid_grant` y la API, 401. */
  revocado: boolean
  /** Las próximas `restantes` llamadas a la API dan 429. */
  limitar: { restantes: number; retryAfter: number; razon: string }
  /** Las próximas `caer` llamadas a la API dan 503. */
  caer: number
}
export interface Peticion { readonly metodo: string; readonly ruta: string; readonly estado: number; readonly jql?: string; readonly tablero?: number }
export interface RegistroJira { puntos: number; escrituras: number; readonly peticiones: Peticion[] }
export interface ClienteOAuth { readonly id: string; readonly secreto: string; readonly vuelta: string }
export interface JiraSimulado {
  /** La base de todo: `${url}/authorize`, `${url}/oauth/token` y `${url}/ex/jira/${cloudId}/rest/…`. */
  readonly url: string
  readonly cloudId: string
  readonly cliente: ClienteOAuth
  readonly interruptores: Interruptores
  readonly registro: RegistroJira
  cierra(): Promise<void>
}
export interface OpcionesJira { readonly juego?: JuegoJira; readonly reloj?: () => number; readonly vuelta?: string }

interface Concesion { readonly permisos: readonly string[]; readonly caduca: number }
interface Refresco { readonly permisos: readonly string[]; reemplazadoEn: number | null; ultimoUso: number }
interface Estado {
  readonly juego: JuegoJira
  readonly reloj: () => number
  readonly cliente: ClienteOAuth
  readonly interruptores: Interruptores
  readonly registro: RegistroJira
  readonly codigos: Map<string, Concesion>
  readonly accesos: Map<string, Concesion>
  readonly refrescos: Map<string, Refresco>
}
interface Respuesta { readonly estado: number; readonly cuerpo: unknown; readonly objetos?: number; readonly jql?: string; readonly cabeceras?: Record<string, string> }
interface Ctx { readonly url: URL; readonly req: IncomingMessage; readonly tablero?: number }

const azar = () => randomBytes(24).toString('base64url')
const error = (estado: number, mensaje: string, extra: Partial<Respuesta> = {}): Respuesta => ({ estado, cuerpo: { errorMessages: [mensaje] }, ...extra })

async function cuerpoJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  try {
    const v: unknown = JSON.parse(await cuerpo(req, 1024 * 1024))
    return esObjeto(v) ? v : {}
  } catch {
    return {}
  }
}

// --- OAuth 2.0 (3LO) ---------------------------------------------------------------------------------------------

function autoriza(e: Estado, u: URL, res: ServerResponse): void {
  const q = u.searchParams
  const estado = q.get('state')
  if (q.get('client_id') !== e.cliente.id || q.get('redirect_uri') !== e.cliente.vuelta) return json(res, 400, { error: 'invalid_request', error_description: 'client_id o redirect_uri no registrados' })
  if (q.get('response_type') !== 'code' || !estado) return json(res, 400, { error: 'invalid_request', error_description: 'faltan response_type=code o state' })
  const pedidos = (q.get('scope') ?? '').split(/\s+/).filter(Boolean)
  const permisos = [...pedidos.filter((p) => !e.interruptores.quitarDelConsentimiento.includes(p)), ...(e.interruptores.concederEscritura ? ['write:jira-work'] : [])]
  const codigo = azar()
  e.codigos.set(codigo, { permisos, caduca: e.reloj() + GRACIA_MS })
  const destino = new URL(e.cliente.vuelta)
  destino.searchParams.set('code', codigo)
  destino.searchParams.set('state', estado)
  redirige(res, destino.toString())
}

/** `dichos`: el `scope` que dice la respuesta, si no es el concedido (el interruptor `escrituraAlRefrescar`). */
function emitePar(e: Estado, permisos: readonly string[], dichos: readonly string[] = permisos): Record<string, unknown> {
  const acceso = azar()
  const refresco = azar()
  e.accesos.set(acceso, { permisos, caduca: e.reloj() + HORA_S * 1000 })
  e.refrescos.set(refresco, { permisos, reemplazadoEn: null, ultimoUso: e.reloj() })
  return { access_token: acceso, expires_in: HORA_S, token_type: 'Bearer', refresh_token: refresco, scope: dichos.join(' ') }
}

const GRANT_INVALIDO = { error: 'invalid_grant', error_description: 'Unknown or invalid refresh token.' }

function refresca(e: Estado, rt: string, res: ServerResponse): void {
  const r = e.refrescos.get(rt)
  const ahora = e.reloj()
  if (!r || e.interruptores.revocado || (r.reemplazadoEn !== null && ahora - r.reemplazadoEn > GRACIA_MS) || ahora - r.ultimoUso > INACTIVIDAD_MS) return json(res, 403, GRANT_INVALIDO)
  r.reemplazadoEn ??= ahora
  r.ultimoUso = ahora
  json(res, 200, emitePar(e, r.permisos, e.interruptores.escrituraAlRefrescar ? [...r.permisos, 'write:jira-work'] : r.permisos))
}

async function token(e: Estado, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const b: Record<string, unknown> = (req.headers['content-type'] ?? '').includes('json') ? await cuerpoJson(req) : formulario(await cuerpo(req))
  if (b['client_id'] !== e.cliente.id || b['client_secret'] !== e.cliente.secreto) return json(res, 401, { error: 'access_denied', error_description: 'Unauthorized' })
  if (b['grant_type'] === 'refresh_token') return refresca(e, String(b['refresh_token'] ?? ''), res)
  if (b['grant_type'] !== 'authorization_code') return json(res, 400, { error: 'unsupported_grant_type' })
  const codigo = String(b['code'] ?? '')
  const c = e.codigos.get(codigo)
  e.codigos.delete(codigo)
  if (!c || c.caduca < e.reloj() || b['redirect_uri'] !== e.cliente.vuelta) return json(res, 403, { error: 'invalid_grant', error_description: 'Invalid authorization code' })
  json(res, 200, emitePar(e, c.permisos))
}

function accesoDe(e: Estado, req: IncomingMessage): Concesion | null {
  const m = /^Bearer\s+(\S+)$/.exec(req.headers.authorization ?? '')
  const a = m ? e.accesos.get(m[1]!) : undefined
  return !a || a.caduca < e.reloj() || e.interruptores.revocado ? null : a
}

function recursos(e: Estado, req: IncomingMessage, res: ServerResponse): void {
  const a = accesoDe(e, req)
  if (!a) return json(res, 401, { code: 401, message: 'Unauthorized' })
  json(res, 200, [{ id: e.juego.sitio.cloudId, url: e.juego.sitio.url, name: e.juego.sitio.name, scopes: a.permisos, avatarUrl: '' }])
}

// --- La API ------------------------------------------------------------------------------------------------------

/** Paginación de las rutas clásicas (`startAt` y `maxResults`, 50 por defecto). */
function pagina<T>(u: URL, lista: readonly T[]): Respuesta {
  const startAt = Math.max(0, Number(u.searchParams.get('startAt') ?? 0) || 0)
  const maxResults = Math.min(50, Math.max(1, Number(u.searchParams.get('maxResults') ?? 50) || 50))
  const values = lista.slice(startAt, startAt + maxResults)
  return { estado: 200, cuerpo: { startAt, maxResults, total: lista.length, isLast: startAt + values.length >= lista.length, values }, objetos: values.length }
}

/** La ficha de página va atada a la consulta: con otra consulta no vale. */
const atadura = (consulta: string) => createHash('sha256').update(consulta).digest('hex').slice(0, 16)
const ficha = (desde: number, consulta: string) => Buffer.from(JSON.stringify({ o: desde, q: atadura(consulta) })).toString('base64url')
function leeFicha(v: unknown, consulta: string): number | null {
  if (v === undefined || v === null || v === '') return 0
  try {
    const d: unknown = JSON.parse(Buffer.from(String(v), 'base64url').toString('utf8'))
    return esObjeto(d) && d['q'] === atadura(consulta) && Number.isInteger(d['o']) ? (d['o'] as number) : null
  } catch {
    return null
  }
}

interface Campos { readonly todos: boolean; readonly incluye: readonly string[]; readonly excluye: readonly string[] }
function camposPedidos(v: unknown): Campos | null {
  const x = (Array.isArray(v) ? v.map(String) : typeof v === 'string' ? v.split(',') : []).map((s) => s.trim()).filter(Boolean)
  if (!x.length) return null
  return { todos: x.includes('*all') || x.includes('*navigable'), incluye: x.filter((s) => !/^[*-]/.test(s)), excluye: x.filter((s) => s.startsWith('-')).map((s) => s.slice(1)) }
}
function proyecta(t: TicketJuego, c: Campos | null): Record<string, unknown> {
  if (!c) return { id: t.api.id }
  const fields = Object.fromEntries(Object.entries(t.api.fields).filter(([k]) => (c.todos || c.incluye.includes(k)) && !c.excluye.includes(k)))
  return { id: t.api.id, key: t.api.key, fields }
}

async function busqueda(e: Estado, { url, req }: Ctx): Promise<Respuesta> {
  const p = req.method === 'POST' ? await cuerpoJson(req) : Object.fromEntries(url.searchParams)
  const jql = String(p['jql'] ?? '')
  let filtro
  try {
    filtro = parseaJql(jql)
  } catch (err) {
    if (err instanceof JqlNoSoportada) return error(400, err.message, { jql })
    throw err
  }
  if (!acotada(filtro)) return error(400, 'Unbounded JQL queries are not allowed here. Please add a search restriction to your query.', { jql })
  const max = Math.min(5000, Math.max(1, Number(p['maxResults'] ?? 50) || 50))
  const desde = leeFicha(p['nextPageToken'], jql)
  if (desde === null) return error(400, 'nextPageToken no válido para esta consulta.', { jql })
  const todos = ordena(filtro, e.juego.tickets.filter((t) => cumple(filtro, t.meta)))
  const trozo = todos.slice(desde, desde + max)
  const siguiente = desde + trozo.length < todos.length ? ficha(desde + trozo.length, jql) : undefined
  const campos = camposPedidos(p['fields'])
  return { estado: 200, cuerpo: { issues: trozo.map((t) => proyecta(t, campos)), nextPageToken: siguiente, isLast: siguiente === undefined }, objetos: trozo.length, jql }
}

async function conteo(e: Estado, { req }: Ctx): Promise<Respuesta> {
  const jql = String((await cuerpoJson(req))['jql'] ?? '')
  let filtro
  try {
    filtro = parseaJql(jql)
  } catch (err) {
    if (err instanceof JqlNoSoportada) return error(400, err.message, { jql })
    throw err
  }
  if (!acotada(filtro)) return error(400, 'Unbounded JQL queries are not allowed here. Please add a search restriction to your query.', { jql })
  return { estado: 200, cuerpo: { count: e.juego.tickets.filter((t) => cumple(filtro, t.meta)).length }, objetos: 1, jql }
}

const filtraItems = (h: HistoriaApi, campos: readonly string[]): HistoriaApi => (campos.length ? { ...h, items: h.items.filter((i) => campos.includes(i.fieldId)) } : h)

async function changelog(e: Estado, { req }: Ctx): Promise<Respuesta> {
  const b = await cuerpoJson(req)
  const ids = Array.isArray(b['issueIdsOrKeys']) ? b['issueIdsOrKeys'].map(String) : []
  const campos = Array.isArray(b['fieldIds']) ? b['fieldIds'].map(String) : []
  if (!ids.length || ids.length > 1000 || campos.length > 10) return error(400, 'issueIdsOrKeys entre 1 y 1000, y como mucho 10 fieldIds.')
  const max = Math.min(10000, Math.max(1, Number(b['maxResults'] ?? 1000) || 1000))
  const consulta = `${ids.join(',')}|${campos.join(',')}`
  const desde = leeFicha(b['nextPageToken'], consulta)
  if (desde === null) return error(400, 'nextPageToken no válido para esta consulta.')
  const pedidos = new Set(ids)
  const planas = e.juego.tickets
    .filter((t) => pedidos.has(t.api.id) || pedidos.has(t.api.key))
    .flatMap((t) => t.historias.map((h) => filtraItems(h, campos)).filter((h) => h.items.length).map((h) => ({ issueId: t.api.id, h })))
  const trozo = planas.slice(desde, desde + max)
  const grupos = new Map<string, HistoriaApi[]>()
  for (const { issueId, h } of trozo) grupos.set(issueId, [...(grupos.get(issueId) ?? []), h])
  const siguiente = desde + trozo.length < planas.length ? ficha(desde + trozo.length, consulta) : undefined
  return { estado: 200, cuerpo: { issueChangeLogs: [...grupos].map(([issueId, changeHistories]) => ({ issueId, changeHistories })), nextPageToken: siguiente }, objetos: trozo.length }
}

function sprints(e: Estado, { url, tablero }: Ctx): Respuesta {
  const t = e.juego.tableros.find((x) => x.id === tablero)
  if (!t) return error(404, 'Board does not exist or you do not have permission to see it.')
  if (t.type !== 'scrum') return error(400, 'The board does not support sprints')
  const estados = (url.searchParams.get('state') ?? '').split(',').map((s) => s.trim()).filter(Boolean)
  return pagina(url, e.juego.sprints.filter((s) => s.originBoardId === tablero && (!estados.length || estados.includes(s.state))))
}

const MANEJADORES: Readonly<Record<Recurso, (e: Estado, c: Ctx) => Respuesta | Promise<Respuesta>>> = {
  proyectos: (e, { url }) => pagina(url, e.juego.proyectos.filter((p) => !url.searchParams.get('typeKey') || p.projectTypeKey === url.searchParams.get('typeKey'))),
  campos: (e) => ({ estado: 200, cuerpo: e.juego.campos, objetos: e.juego.campos.length }),
  estados: (e) => ({ estado: 200, cuerpo: e.juego.estados, objetos: e.juego.estados.length }),
  busqueda,
  conteo,
  changelog,
  tableros: (e, { url }) => {
    const pk = url.searchParams.get('projectKeyOrId')
    const tipo = url.searchParams.get('type')
    return pagina(url, e.juego.tableros.filter((t) => (!pk || t.location.projectKey === pk || String(t.location.projectId) === pk) && (!tipo || t.type === tipo)))
  },
  sprints,
  configuracion: (e, { tablero }) => {
    const c = tablero === undefined ? undefined : e.juego.configuraciones[tablero]
    return c ? { estado: 200, cuerpo: c, objetos: 1 } : error(404, 'Board does not exist or you do not have permission to see it.')
  },
}

function enruta(metodo: string, ruta: string): { recurso: Recurso; tablero?: number } | null {
  if (metodo === 'GET' && ruta === '/rest/api/3/project/search') return { recurso: 'proyectos' }
  if (metodo === 'GET' && ruta === '/rest/api/3/field') return { recurso: 'campos' }
  if (metodo === 'GET' && ruta === '/rest/api/3/status') return { recurso: 'estados' }
  if ((metodo === 'GET' || metodo === 'POST') && ruta === '/rest/api/3/search/jql') return { recurso: 'busqueda' }
  if (metodo === 'POST' && ruta === '/rest/api/3/search/approximate-count') return { recurso: 'conteo' }
  if (metodo === 'POST' && ruta === '/rest/api/3/changelog/bulkfetch') return { recurso: 'changelog' }
  if (metodo === 'GET' && ruta === '/rest/agile/1.0/board') return { recurso: 'tableros' }
  const m = /^\/rest\/agile\/1\.0\/board\/(\d+)\/(sprint|configuration)$/.exec(ruta)
  if (metodo === 'GET' && m) return { recurso: m[2] === 'sprint' ? 'sprints' : 'configuracion', tablero: Number(m[1]) }
  return null
}

/** Cuántos usuarios (objetos con `accountId`) hay en una respuesta: cada uno cuesta 2 puntos. */
function usuarios(v: unknown): number {
  if (Array.isArray(v)) return v.reduce<number>((n, x) => n + usuarios(x), 0)
  if (!esObjeto(v)) return 0
  return (typeof v['accountId'] === 'string' ? 1 : 0) + Object.values(v).reduce<number>((n, x) => n + usuarios(x), 0)
}

function interrumpe(e: Estado): Respuesta | null {
  const i = e.interruptores
  if (i.caer > 0) {
    i.caer -= 1
    return error(503, 'Servicio no disponible (simulado).')
  }
  if (i.limitar.restantes > 0) {
    i.limitar.restantes -= 1
    return error(429, 'Rate limit exceeded.', { cabeceras: { 'retry-after': String(i.limitar.retryAfter), 'ratelimit-reason': i.limitar.razon } })
  }
  return null
}

const PREFIJO = /^\/ex\/jira\/([^/]+)(\/rest\/.*)$/

async function api(e: Estado, req: IncomingMessage, res: ServerResponse, u: URL): Promise<void> {
  const metodo = req.method ?? 'GET'
  const responde = (r: Respuesta, tablero?: number) => {
    e.registro.peticiones.push({ metodo, ruta: u.pathname, estado: r.estado, ...(r.jql !== undefined ? { jql: r.jql } : {}), ...(tablero !== undefined ? { tablero } : {}) })
    json(res, r.estado, r.cuerpo, r.cabeceras)
  }
  const m = PREFIJO.exec(u.pathname)
  if (!m || m[1] !== e.juego.sitio.cloudId) return responde(error(404, 'Site not found'))
  const destino = enruta(metodo, m[2]!)
  if (!destino && metodo !== 'GET') {
    e.registro.escrituras += 1
    return responde(error(403, 'El Jira simulado no acepta escrituras (spec 021, RF-26).'))
  }
  if (!destino) return responde(error(404, 'El simulado no tiene este recurso.'))
  const corte = interrumpe(e)
  if (corte) return responde(corte, destino.tablero)
  const a = accesoDe(e, req)
  if (!a || REQUIERE[destino.recurso].some((p) => !a.permisos.includes(p))) return responde({ estado: 401, cuerpo: { code: 401, message: 'Unauthorized; scope does not match' } }, destino.tablero)
  const r = await MANEJADORES[destino.recurso](e, { url: u, req, ...(destino.tablero !== undefined ? { tablero: destino.tablero } : {}) })
  if (r.estado === 200) e.registro.puntos += 1 + (r.objetos ?? 0) + 2 * usuarios(r.cuerpo)
  responde(r, destino.tablero)
}

function manejador(e: Estado) {
  return aguanta(async (req, res) => {
    const u = new URL(req.url ?? '/', 'http://127.0.0.1')
    if (req.method === 'GET' && u.pathname === '/authorize') return autoriza(e, u, res)
    if (req.method === 'POST' && u.pathname === '/oauth/token') return token(e, req, res)
    if (req.method === 'GET' && u.pathname === '/oauth/token/accessible-resources') return recursos(e, req, res)
    if (u.pathname.startsWith('/ex/jira/')) return api(e, req, res, u)
    json(res, 404, { error: 'no existe en el simulado' })
  })
}

/** Arranca el simulado en un puerto libre de 127.0.0.1. El cliente OAuth (id, secreto y vuelta) es nuevo en cada arranque. */
export async function arrancaJiraSimulado(o: OpcionesJira = {}): Promise<JiraSimulado> {
  const e: Estado = {
    juego: o.juego ?? juegoJira(),
    reloj: o.reloj ?? Date.now,
    cliente: { id: `cliente-${azar().slice(0, 12)}`, secreto: azar(), vuelta: o.vuelta ?? 'http://127.0.0.1/jira/vuelta' },
    interruptores: { concederEscritura: false, escrituraAlRefrescar: false, quitarDelConsentimiento: [], revocado: false, limitar: { restantes: 0, retryAfter: 1, razon: 'jira-quota-global-based' }, caer: 0 },
    registro: { puntos: 0, escrituras: 0, peticiones: [] },
    codigos: new Map(), accesos: new Map(), refrescos: new Map(),
  }
  const servidor = createServer(manejador(e))
  await new Promise<void>((ok, mal) => {
    servidor.once('error', mal)
    servidor.listen(0, '127.0.0.1', () => ok())
  })
  const { port } = servidor.address() as AddressInfo
  return {
    url: `http://127.0.0.1:${port}`, cloudId: e.juego.sitio.cloudId, cliente: e.cliente, interruptores: e.interruptores, registro: e.registro,
    cierra: () => new Promise<void>((ok) => {
      servidor.closeAllConnections()
      servidor.close(() => ok())
    }),
  }
}
