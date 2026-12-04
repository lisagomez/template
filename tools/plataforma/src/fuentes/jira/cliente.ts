/**
 * Spec 021, D-8, D-12 y RF-26: la única puerta de la plataforma hacia Jira. `fetch` nativo e inyectado, sin SDK.
 *
 * - **Solo loopback.** Una URL cuyo host no sea `127.0.0.1` se rechaza ANTES de abrir conexión, al configurar y otra vez
 *   en cada petición. Tampoco se siguen redirecciones: una respuesta 3xx podría sacar la petición fuera. Abrir esto a
 *   Atlassian es un cambio de este código, que espera a la AISIA de la fuente, al C3 de salir de loopback y a un IdP
 *   real (RNF-2).
 * - **Solo lectura.** GET, y POST solo a las cuatro rutas que leen: el canje del token, la búsqueda, su conteo y el
 *   changelog.
 *   Cualquier otra petición se rechaza sin salir.
 *
 * Lo que devuelve Atlassian al canjear lleva tokens: aquí no se registra ni se mete en un error. Los errores dicen el
 * estado HTTP y el código de error de OAuth, nada más.
 */
import { z } from 'zod'

export type Fetch = (url: URL, init: RequestInit) => Promise<Response>

export interface ClienteOAuthJira {
  readonly id: string
  readonly secreto: string
  /** La vuelta del consentimiento (`redirect_uri`), registrada en la app de Atlassian. */
  readonly vuelta: string
}

export interface ConfigJira {
  /** Donde viven `/authorize` y `/oauth/token`: en Atlassian, `auth.atlassian.com`. */
  readonly auth: string
  /** Donde viven `/oauth/token/accessible-resources` y `/ex/jira/{cloudId}/rest/…`: en Atlassian, `api.atlassian.com`. */
  readonly api: string
  readonly cliente: ClienteOAuthJira
}

export class FueraDeLoopback extends Error {
  constructor(donde: string) {
    super(`Jira solo se alcanza en 127.0.0.1 mientras no se firme la AISIA de esta fuente (spec 021, D-8): ${donde} se rechaza sin abrir conexión.`)
    this.name = 'FueraDeLoopback'
  }
}

export class NoEsLectura extends Error {
  constructor(metodo: string, ruta: string) {
    super(`La fuente Jira es de solo lectura (spec 021, RF-26): ${metodo} ${ruta} se rechaza sin salir.`)
    this.name = 'NoEsLectura'
  }
}

export class ErrorDeAtlassian extends Error {
  readonly estado: number
  readonly codigo: string | null
  constructor(que: string, estado: number, codigo: string | null) {
    super(`Atlassian respondió ${estado}${codigo ? ` (${codigo})` : ''} al ${que}.`)
    this.name = 'ErrorDeAtlassian'
    this.estado = estado
    this.codigo = codigo
  }
}

/** La URL, si su host es exactamente `127.0.0.1` por http y sin credenciales en la URL. El error no repite la URL entera. */
export function soloLoopback(url: string | URL): URL {
  let u: URL
  try {
    u = new URL(url)
  } catch {
    throw new FueraDeLoopback('una dirección que no es URL')
  }
  if (u.protocol !== 'http:' || u.hostname !== '127.0.0.1' || u.username !== '' || u.password !== '') throw new FueraDeLoopback(`${u.protocol}//${u.host}`)
  return u
}

const sinBarraFinal = (s: string) => s.replace(/\/+$/, '')

/** Valida la configuración entera antes de usarla: las tres direcciones, en loopback. */
export function configJira(c: ConfigJira): ConfigJira {
  for (const d of [c.auth, c.api, c.cliente.vuelta]) soloLoopback(d)
  if (!c.cliente.id || !c.cliente.secreto) throw new Error('Falta el id o el secreto del cliente OAuth de Jira.')
  return Object.freeze({ auth: sinBarraFinal(c.auth), api: sinBarraFinal(c.api), cliente: Object.freeze({ ...c.cliente }) })
}

/** Las únicas rutas a las que se hace POST: las cuatro leen. */
const POST_QUE_LEE = [/\/oauth\/token$/, /\/rest\/api\/3\/search\/jql$/, /\/rest\/api\/3\/search\/approximate-count$/, /\/rest\/api\/3\/changelog\/bulkfetch$/] as const

/** Toda petición a Jira pasa por aquí. Lo que no es loopback o no es lectura se rechaza antes de llamar a `f`. */
export async function pide(f: Fetch, metodo: string, url: string | URL, o: { readonly token?: string; readonly json?: unknown } = {}): Promise<Response> {
  const u = soloLoopback(url)
  if (metodo !== 'GET' && !(metodo === 'POST' && POST_QUE_LEE.some((r) => r.test(u.pathname)))) throw new NoEsLectura(metodo, u.pathname)
  const cabeceras: Record<string, string> = { accept: 'application/json' }
  if (o.token) cabeceras['authorization'] = `Bearer ${o.token}`
  if (o.json !== undefined) cabeceras['content-type'] = 'application/json'
  return f(u, { method: metodo, redirect: 'error', headers: cabeceras, ...(o.json !== undefined ? { body: JSON.stringify(o.json) } : {}) })
}

/** La URL del consentimiento (OAuth 2.0 3LO de Atlassian), con los permisos pedidos y el `state`. */
export function urlConsentimiento(c: ConfigJira, permisos: readonly string[], state: string): URL {
  const u = soloLoopback(`${c.auth}/authorize`)
  const q = { audience: 'api.atlassian.com', client_id: c.cliente.id, scope: permisos.join(' '), redirect_uri: c.cliente.vuelta, state, response_type: 'code', prompt: 'consent' }
  for (const [k, v] of Object.entries(q)) u.searchParams.set(k, v)
  return u
}

const ErrorOAuth = z.object({ error: z.string() })
async function codigoDeError(r: Response): Promise<string | null> {
  try {
    return ErrorOAuth.safeParse(await r.json()).data?.error ?? null
  } catch {
    return null
  }
}

const ParTokens = z.object({ access_token: z.string().min(1), refresh_token: z.string().min(1).optional(), scope: z.string().default(''), expires_in: z.number() })
export type ParTokens = z.infer<typeof ParTokens>

/** Canjea el código de la vuelta por el par de tokens. */
export async function canjeaCodigo(f: Fetch, c: ConfigJira, codigo: string): Promise<ParTokens> {
  const r = await pide(f, 'POST', `${c.auth}/oauth/token`, { json: { grant_type: 'authorization_code', client_id: c.cliente.id, client_secret: c.cliente.secreto, code: codigo, redirect_uri: c.cliente.vuelta } })
  if (r.status !== 200) throw new ErrorDeAtlassian('canjear el código', r.status, await codigoDeError(r))
  const p = ParTokens.safeParse(await r.json())
  if (!p.success) throw new ErrorDeAtlassian('canjear el código (respuesta sin la forma esperada)', r.status, null)
  return p.data
}

/** Refresca el par con el refresh token guardado. Atlassian lo rota: el viejo deja de valer a los 10 minutos. */
export async function refrescaToken(f: Fetch, c: ConfigJira, refresco: string): Promise<ParTokens> {
  const r = await pide(f, 'POST', `${c.auth}/oauth/token`, { json: { grant_type: 'refresh_token', client_id: c.cliente.id, client_secret: c.cliente.secreto, refresh_token: refresco } })
  if (r.status !== 200) throw new ErrorDeAtlassian('refrescar el acceso', r.status, await codigoDeError(r))
  const p = ParTokens.safeParse(await r.json())
  if (!p.success) throw new ErrorDeAtlassian('refrescar el acceso (respuesta sin la forma esperada)', r.status, null)
  return p.data
}

const Sitios = z.array(z.object({ id: z.string().min(1), scopes: z.array(z.string()).default([]) }))
export type Sitio = z.infer<typeof Sitios>[number]

/** Los sitios a los que da acceso el token. De cada uno solo interesan su `cloudId` y sus permisos. */
export async function sitiosAccesibles(f: Fetch, c: ConfigJira, acceso: string): Promise<Sitio[]> {
  const r = await pide(f, 'GET', `${c.api}/oauth/token/accessible-resources`, { token: acceso })
  if (r.status !== 200) throw new ErrorDeAtlassian('pedir los sitios accesibles', r.status, null)
  const p = Sitios.safeParse(await r.json())
  if (!p.success) throw new ErrorDeAtlassian('pedir los sitios accesibles (respuesta sin la forma esperada)', r.status, null)
  return p.data
}
