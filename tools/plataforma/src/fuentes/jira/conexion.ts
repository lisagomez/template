/**
 * Spec 021, RF-2 a RF-6, D-7 y el C3 del plan (O2 y O3): conectar el Jira de un tenant.
 *
 * 1. `iniciaConsentimiento` corre desde una superficie, con el token de quien conecta (`datos:ingestar`). Guarda el
 *    sha256 de un `state` al azar, de un solo uso, atado al tenant y a la persona del token, y devuelve la URL del
 *    consentimiento, que pide solo lectura (RF-2). PKCE no se usa: la guía de Atlassian no lo documenta.
 * 2. `completaConsentimiento` corre en la vuelta, con la sesión de quien vuelve:
 *    - gasta el `state`. La RLS solo deja verlo a quien lo empezó, así que uno ajeno no encuentra nada y no se canjea
 *      ningún código;
 *    - canjea el código y comprueba que lo concedido es exactamente lo pedido (RF-3). Si sobra algo, no conecta y dice
 *      qué sobra; los tokens se descartan sin guardarse;
 *    - si todo cuadra, guarda el refresh token cifrado con el rol del trabajo de plataforma (`t25_fuentes`), nunca con
 *      el de la superficie.
 *
 * Conectar no lee nada de los proyectos, y ninguno entra hasta que el admin de datos lo elige (RF-6).
 */
import { createHash, randomBytes } from 'node:crypto'
import { comoRol, type Base, type Sesion } from '../../base/tipos.js'
import { permisosDe } from '../../control/permisos.js'
import type { ClaimsT25 } from '../../control/tokens.js'
import { cifra, descifra, SobreNoAbre } from './cifrado.js'
import { canjeaCodigo, configJira, ErrorDeAtlassian, FueraDeLoopback, NoEsLectura, refrescaToken, sitiosAccesibles, urlConsentimiento, type ConfigJira, type Fetch, type ParTokens } from './cliente.js'
import { FalloJira } from './lector.js'

/**
 * Lo que se pide a Atlassian, todo de lectura (plan 021, «Lo que se lee de Jira»). Lo concedido tiene que ser esto: ni
 * más (RF-3) ni menos. `read:jira-work` cubre también `GET /rest/api/3/status`, de donde sale la categoría de cada estado.
 */
export const PERMISOS_JIRA = [
  'read:jira-work',
  'read:board-scope:jira-software',
  'read:board-scope.admin:jira-software',
  'read:sprint:jira-software',
  'read:project:jira',
  'read:issue-details:jira',
  'read:jql:jira',
  'offline_access',
] as const

export const CADUCIDAD_STATE_MS = 10 * 60_000

export interface DepsConexion {
  readonly base: Base
  readonly config: ConfigJira
  /** La llave de los secretos de Jira, de fuera de la base y del repo (D-7). */
  readonly llave: Buffer
  readonly fetch?: Fetch
  readonly reloj?: () => number
}

/** Quién conecta: sale del token de la plataforma, nunca de un argumento. */
export type Quien = Pick<ClaimsT25, 'tenant' | 'sub' | 'roles'>

export const RECHAZOS = {
  'sin-permiso': 'Conectar Jira exige el permiso «datos:ingestar» (admin de datos).',
  'ya-conectado': 'Este tenant ya tiene un Jira conectado. Para conectar otro sitio, desconecta antes el actual.',
  'state-desconocido': 'Esta vuelta no corresponde a ningún consentimiento que hayas empezado tú en este tenant, o ya se usó. No se conectó nada: empieza otra vez desde la plataforma.',
  'state-caducado': 'El consentimiento caducó (dura 10 minutos). No se conectó nada: empieza otra vez.',
  'permisos-de-mas': 'Atlassian concedió permisos que la plataforma no pidió. La plataforma solo acepta lectura (RF-3), así que no conectó ni guardó nada. Quita el acceso de la app en tu cuenta de Atlassian y vuelve a conectar.',
  'permisos-de-menos': 'Atlassian no concedió todos los permisos de lectura que la plataforma necesita. No se conectó: vuelve a conectar aceptándolos todos.',
  'sitios': 'La plataforma conecta un sitio de Jira por tenant, y el acceso concedido no es de exactamente uno. No se conectó.',
  'atlassian': 'Atlassian no completó la conexión. No se guardó nada: vuelve a intentarlo.',
} as const
export type Rechazo = keyof typeof RECHAZOS

export interface Rechazado { readonly ok: false; readonly motivo: Rechazo; readonly mensaje: string; readonly detalle: readonly string[] }
export type Inicio = { readonly ok: true; readonly url: string } | Rechazado
export type Conexion = { readonly ok: true; readonly permisos: readonly string[] } | Rechazado

const rechaza = (motivo: Rechazo, detalle: readonly string[] = []): Rechazado => ({ ok: false, motivo, mensaje: RECHAZOS[motivo], detalle })
const huella = (state: string) => createHash('sha256').update(state).digest('hex')
const claims = (q: Quien) => ({ tenant: q.tenant, sub: q.sub, roles: q.roles })
const iso = (ms: number) => new Date(ms).toISOString()

/**
 * La hora UTC fija de la actualización diaria de un tenant (D-13): sale del sha256 de su id, así que se reparte en las
 * 24 h sin que nadie la asigne y no cambia.
 */
export const horaDe = (tenant: string): number => Number.parseInt(createHash('sha256').update(tenant).digest('hex').slice(0, 8), 16) % 24

/**
 * ¿Lo concedido es exactamente lo pedido? Lo que sobra se nombra (RF-3: «y dirá por qué»). En la lista de un sitio,
 * Atlassian puede no repetir `offline_access`: ahí solo se mira lo que sobra.
 */
export function revisaPermisos(concedidos: readonly string[], o: { readonly exigeTodos: boolean } = { exigeTodos: true }): Rechazado | null {
  const pedidos = new Set<string>(PERMISOS_JIRA)
  const deMas = [...new Set(concedidos)].filter((p) => !pedidos.has(p)).sort()
  if (deMas.length) return rechaza('permisos-de-mas', deMas)
  const faltan = o.exigeTodos ? PERMISOS_JIRA.filter((p) => !concedidos.includes(p)) : []
  return faltan.length ? rechaza('permisos-de-menos', faltan) : null
}

/** Empieza el consentimiento: un `state` nuevo de un solo uso y la URL a la que va el admin. */
export async function iniciaConsentimiento(d: DepsConexion, quien: Quien): Promise<Inicio> {
  if (!permisosDe(quien.roles).has('datos:ingestar')) return rechaza('sin-permiso')
  const c = configJira(d.config)
  const ahora = (d.reloj ?? Date.now)()
  const state = randomBytes(32).toString('base64url')
  const yaConectado = await comoRol(d.base, 't25_superficie', claims(quien), async (s) => {
    if ((await s.consulta('select 1 from t25.fuentes_jira')).length) return true
    await s.consulta('delete from t25.jira_consentimientos where caduca < $1', [iso(ahora)])
    await s.consulta('insert into t25.jira_consentimientos (state_sha256, tenant_id, sujeto, caduca) values ($1, $2, $3, $4)', [huella(state), quien.tenant, quien.sub, iso(ahora + CADUCIDAD_STATE_MS)])
    return false
  })
  return yaConectado ? rechaza('ya-conectado') : { ok: true, url: urlConsentimiento(c, PERMISOS_JIRA, state).toString() }
}

/** Un rechazo después de gastar el `state` queda en la bitácora del tenant, con su motivo y sin nada de Atlassian. */
async function termina(d: DepsConexion, quien: Quien, r: Rechazado): Promise<Rechazado> {
  await comoRol(d.base, 't25_superficie', claims(quien), (s) => s.consulta('insert into t25.bitacora (tenant_id, actor, accion, detalle) values ($1, $2, $3, $4)', [quien.tenant, quien.sub, 'jira:conexion_rechazada', { motivo: r.motivo }]))
  return r
}

/** Canjea el código y comprueba lo concedido. Devuelve el par y el sitio, o el rechazo. Nada se guarda aquí. */
async function canjeaYRevisa(d: DepsConexion, codigo: string): Promise<{ readonly par: ParTokens & { readonly refresh_token: string }; readonly cloudId: string } | Rechazado> {
  const c = configJira(d.config)
  const f = d.fetch ?? fetch
  try {
    const par = await canjeaCodigo(f, c, codigo)
    const revision = revisaPermisos(par.scope.split(/\s+/).filter(Boolean))
    if (revision) return revision
    if (!par.refresh_token) return rechaza('atlassian', ['Atlassian no devolvió el refresh token.'])
    const sitios = await sitiosAccesibles(f, c, par.access_token)
    const [sitio] = sitios
    if (sitios.length !== 1 || !sitio) return rechaza('sitios', [`sitios con acceso: ${sitios.length}`])
    const enElSitio = revisaPermisos(sitio.scopes, { exigeTodos: false })
    if (enElSitio) return enElSitio
    return { par: { ...par, refresh_token: par.refresh_token }, cloudId: sitio.id }
  } catch (e) {
    if (e instanceof ErrorDeAtlassian) return rechaza('atlassian', [e.message])
    throw e
  }
}

/** La fuente y su credencial cifrada, en una transacción, con el rol del trabajo de plataforma. `false` si ya había una. */
async function guarda(s: Sesion, d: DepsConexion, quien: Quien, cloudId: string, refresco: string, ahora: number): Promise<boolean> {
  const [nueva] = await s.consulta('insert into t25.fuentes_jira (tenant_id, cloud_id, permisos, conectada_por, hora, conectada) values ($1, $2, $3, $4, $5, $6) on conflict (tenant_id) do nothing returning tenant_id', [quien.tenant, cloudId, [...PERMISOS_JIRA], quien.sub, horaDe(quien.tenant), iso(ahora)])
  if (!nueva) return false
  await s.consulta('insert into t25_priv.jira_secretos (tenant_id, sobre) values ($1, $2)', [quien.tenant, cifra(d.llave, quien.tenant, refresco)])
  await s.consulta('insert into t25.bitacora (tenant_id, actor, accion, detalle) values ($1, $2, $3, $4)', [quien.tenant, quien.sub, 'jira:conectado', { permisos: PERMISOS_JIRA.length, proyectos: 0 }])
  return true
}

/** La vuelta del consentimiento, con la sesión de quien vuelve. */
export async function completaConsentimiento(d: DepsConexion, quien: Quien, vuelta: { readonly code: string; readonly state: string }): Promise<Conexion> {
  const ahora = (d.reloj ?? Date.now)()
  const [gastado] = await comoRol(d.base, 't25_superficie', claims(quien), (s) => s.consulta<{ caduca: string }>('delete from t25.jira_consentimientos where state_sha256 = $1 returning caduca', [huella(vuelta.state)]))
  if (!gastado) return termina(d, quien, rechaza('state-desconocido'))
  if (Date.parse(gastado.caduca) < ahora) return termina(d, quien, rechaza('state-caducado'))
  const r = await canjeaYRevisa(d, vuelta.code)
  if ('ok' in r) return termina(d, quien, r)
  const guardada = await comoRol(d.base, 't25_fuentes', { tenant: quien.tenant, sub: quien.sub }, (s) => guarda(s, d, quien, r.cloudId, r.par.refresh_token, ahora))
  return guardada ? { ok: true, permisos: PERMISOS_JIRA } : termina(d, quien, rechaza('ya-conectado'))
}

/**
 * El refresh token de un tenant, descifrado. Solo para el trabajo de plataforma (`t25_fuentes`, C7): ninguna superficie
 * llega a la tabla. `null` si el tenant no tiene Jira conectado.
 */
export async function leeRefresco(d: Pick<DepsConexion, 'base' | 'llave'>, tenant: string): Promise<string | null> {
  const [f] = await comoRol(d.base, 't25_fuentes', { tenant, sub: 'plataforma:fuentes' }, (s) => s.consulta<{ sobre: string }>('select sobre from t25_priv.jira_secretos'))
  return f ? descifra(d.llave, tenant, f.sobre) : null
}

/** Atlassian dijo `invalid_grant` al refrescar: el acceso ya no vale (D-14). Quien lo recibe desconecta y avisa. */
export class Revocado extends Error {
  constructor() {
    super('Atlassian respondió que el acceso a Jira ya no vale (invalid_grant): el tenant queda desconectado y hay que volver a conectar.')
    this.name = 'Revocado'
  }
}

/**
 * Un token de acceso nuevo para el trabajo de plataforma (D-14). El refresh token rotado se guarda, cifrado y en su
 * propia transacción, ANTES de nada más, también antes de revisar sus permisos: si se perdiera, el viejo dejaría de
 * valer a los 10 minutos y el tenant quedaría desconectado por un fallo nuestro. Se guarda solo si la credencial sigue
 * siendo la que se leyó: si en medio se desconectó, o se desconectó y se volvió a conectar, el token rotado de la
 * conexión vieja no pisa la nueva ni resucita la fila (hallazgo del revisor fresco). Entonces devuelve `null`.
 *
 * Dos renovaciones a la vez del mismo tenant (la lista de proyectos durante una actualización, o dos listas) comparten
 * la misma promesa: si no, las dos rotaban el mismo refresh token, la segunda perdía el `where sobre` y su `null` se
 * leía como «desconectado» (y `actualizaJira` dejaba su cerrojo puesto una hora). Cubre un proceso; entre procesos
 * sigue guardando el `where sobre`.
 */
export function renuevaAcceso(d: DepsConexion, tenant: string): Promise<string | null> {
  const enCurso = enVueloDe(d.base)
  const ya = enCurso.get(tenant)
  if (ya) return ya
  const p = rotaYGuarda(d, tenant).finally(() => {
    if (enCurso.get(tenant) === p) enCurso.delete(tenant)
  })
  enCurso.set(tenant, p)
  return p
}

/** Las renovaciones en vuelo, por base (una por proceso en la plataforma, una por prueba en el laboratorio) y tenant. */
const enVuelo = new WeakMap<Base, Map<string, Promise<string | null>>>()
function enVueloDe(base: Base): Map<string, Promise<string | null>> {
  let m = enVuelo.get(base)
  if (!m) enVuelo.set(base, (m = new Map()))
  return m
}

async function rotaYGuarda(d: DepsConexion, tenant: string): Promise<string | null> {
  const [fila] = await comoRol(d.base, 't25_fuentes', { tenant, sub: 'plataforma:fuentes' }, (s) => s.consulta<{ sobre: string }>('select sobre from t25_priv.jira_secretos'))
  if (!fila) return null
  let refresco: string
  try {
    refresco = descifra(d.llave, tenant, fila.sobre)
  } catch (e) {
    if (e instanceof SobreNoAbre) throw new FalloJira('llave')
    throw e
  }
  let par: ParTokens
  try {
    par = await refrescaToken(d.fetch ?? fetch, configJira(d.config), refresco)
  } catch (e) {
    if (e instanceof ErrorDeAtlassian && e.estado === 403 && e.codigo === 'invalid_grant') throw new Revocado()
    if (e instanceof FueraDeLoopback || e instanceof NoEsLectura) throw e
    throw new FalloJira('temporal')
  }
  if (!par.refresh_token) throw new FalloJira('respuesta')
  const nuevo = par.refresh_token
  const [guardado] = await comoRol(d.base, 't25_fuentes', { tenant, sub: 'plataforma:fuentes' }, (s) => s.consulta('update t25_priv.jira_secretos set sobre = $1, guardado = now() where sobre = $2 returning 1', [cifra(d.llave, tenant, nuevo), fila.sobre]))
  if (!guardado) return null
  // Un acceso con permisos de más no se usa (RF-3), pero su refresh token ya quedó guardado.
  if (revisaPermisos(par.scope.split(/\s+/).filter(Boolean), { exigeTodos: false })) throw new FalloJira('permisos')
  return par.access_token
}
