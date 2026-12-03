/**
 * El MCP REMOTO de la pool (spec MCP 2026-07-28: sin sesión de protocolo; cualquier instancia atiende cualquier
 * petición). Es un resource server OAuth 2.1:
 *   - publica sus metadatos (RFC 9728) y responde 401 con `WWW-Authenticate: Bearer resource_metadata=…`;
 *   - acepta solo tokens cuya AUDIENCIA es este servidor (RFC 8707): un token para otro recurso no sirve;
 *   - el tenant sale del token, nunca de un argumento; el plano de control decide si entra (celda, credencial viva);
 *   - `tools/list` y `tools/call` se filtran por los permisos del rol: lo que no puedes usar no se anuncia;
 *   - cuotas por credencial y por tenant (429), y presupuesto de LLM fail-closed por tenant con aviso al 80 %;
 *   - las `jira_*` (spec 021) se resuelven AQUÍ, con el plano de control, y no en el runtime del tenant, que no tiene la
 *     credencial ni la llave. Se anuncian solo si el contrato instalado en el tenant las trae (llegan por release). Un
 *     nombre `jira_*` que no existe responde que la fuente es de solo lectura (RF-27).
 * Cada llamada queda en la bitácora del tenant (herramienta y resultado; nunca los argumentos ni la respuesta).
 */
import { createServer, type Server } from 'node:http'
import type { KeyObject } from 'node:crypto'
import { guardiaPresupuesto } from '../../../sala-a2a/dist/index.js'
import type { Base } from '../base/tipos.js'
import { acceso, anotaGasto, filaPresupuesto, registra } from '../control/plano.js'
import type { Permiso } from '../control/permisos.js'
import { verificaJwt, type ClaimsT25 } from '../control/tokens.js'
import { CONTRATOS } from '../contratos/index.js'
import { VERSION_PLATAFORMA } from '../contratos/plataforma.js'
import type { HerramientaMcp } from '../contrato/tipos.js'
import type { DepsActualiza } from '../fuentes/jira/actualiza.js'
import { ejecutaJira, HERRAMIENTAS_JIRA, type Salida } from '../fuentes/jira/herramientas.js'
import { esNombreJira, SOLO_LECTURA } from '../fuentes/jira/reglas.js'
import { VERSIONES_MCP } from '../runtime/rpc.js'
import { sinObs, type Obs } from '../obs/traza.js'
import { aguanta, cuerpo, esObjeto, json } from './http.js'

export interface DestinoTenant { readonly url: string; readonly secreto: string }
export interface OpcionesMcpRemoto {
  readonly base: Base
  readonly emisor: string
  readonly recurso: string
  readonly llave: (kid: string) => KeyObject | null
  readonly destino: (tenant: string) => DestinoTenant | null
  readonly cuotas?: { readonly porCredencialMin: number; readonly porTenantMin: number }
  readonly costeEstimadoAgente?: number
  readonly obs?: Obs
  /** La fuente Jira (spec 021): sin ella, las `jira_*` responden que no está configurada. */
  readonly jira?: DepsActualiza
}

/** Una salida de `jira_*` como resultado de `tools/call`. */
export const resultadoJira = (id: unknown, s: Salida) => ({ jsonrpc: '2.0', id: id ?? null, result: { content: [{ type: 'text', text: JSON.stringify(s.datos) }], ...(s.error ? { isError: true } : {}) } })

/** El permiso de cada herramienta, del contrato único. Una herramienta que ningún contrato declara no se ejecuta. */
const PERMISO_DE: ReadonlyMap<string, Permiso> = new Map(Object.values(CONTRATOS).flatMap((c) => c.herramientas.map((h) => [h.nombre, h.permiso as Permiso] as const)))

class Cubeta {
  private readonly cuentas = new Map<string, number[]>()
  pasa(clave: string, porMinuto: number): boolean {
    const ahora = Date.now()
    const v = (this.cuentas.get(clave) ?? []).filter((t) => ahora - t < 60_000)
    if (v.length >= porMinuto) { this.cuentas.set(clave, v); return false }
    v.push(ahora); this.cuentas.set(clave, v); return true
  }
}

const rpc = (id: unknown, error: { code: number; message: string }) => ({ jsonrpc: '2.0', id: id ?? null, error })

export function metadatosRecurso(o: Pick<OpcionesMcpRemoto, 'recurso' | 'emisor'>) {
  return { resource: o.recurso, authorization_servers: [o.emisor], bearer_methods_supported: ['header'], scopes_supported: ['mcp'], resource_name: 'MCP remoto de la pool (Turno 25, laboratorio)' }
}

export function servidorMcpRemoto(o: OpcionesMcpRemoto): Server {
  const cubeta = new Cubeta()
  const cuotas = o.cuotas ?? { porCredencialMin: 120, porTenantMin: 600 }
  const obs = o.obs ?? sinObs
  const urlMeta = `${new URL(o.recurso).origin}/.well-known/oauth-protected-resource`
  const noAutorizado = (res: Parameters<typeof json>[0], motivo: string) => json(res, 401, rpc(null, { code: -32001, message: `no autorizado: ${motivo}` }), { 'www-authenticate': `Bearer resource_metadata="${urlMeta}", error="invalid_token", error_description="${motivo}"` })

  const alRuntime = async (d: DestinoTenant, cuerpoRpc: unknown, cabeceras: Record<string, string>) => {
    const r = await fetch(`${d.url}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-t25-interno': d.secreto, ...cabeceras }, body: JSON.stringify(cuerpoRpc), signal: AbortSignal.timeout(120_000) })
    return (await r.json()) as { result?: Record<string, unknown>; error?: unknown }
  }

  async function llamaHerramienta(c: ClaimsT25, d: DestinoTenant, p: { id?: unknown; params?: { name?: unknown; arguments?: unknown } }, visibles: Set<string>, permisos: ReadonlySet<Permiso>, cab: Record<string, string>) {
    const nombre = String(p.params?.name ?? '')
    if (esNombreJira(nombre) && !HERRAMIENTAS_JIRA.has(nombre)) return resultadoJira(p.id, { datos: { error: SOLO_LECTURA }, error: true })
    if (!visibles.has(nombre)) return rpc(p.id, { code: -32602, message: `herramienta desconocida: ${nombre}` })
    if (HERRAMIENTAS_JIRA.has(nombre)) {
      if (!o.jira) return resultadoJira(p.id, { datos: { error: 'La fuente Jira no está configurada en esta pool.' }, error: true })
      return resultadoJira(p.id, await ejecutaJira(o.jira, c, permisos, nombre, p.params?.arguments))
    }
    if (nombre !== 'agente_tablero') return alRuntime(d, { jsonrpc: '2.0', id: p.id, method: 'tools/call', params: p.params }, cab)
    const estimado = o.costeEstimadoAgente ?? 0.0015
    const fila = await filaPresupuesto(o.base, c.tenant, 'agente-estudio-dashboards')
    const g = guardiaPresupuesto(fila ? [fila] : [], c.tenant, 'agente-estudio-dashboards', estimado)
    if (!g.permitido) { await registra(o.base, c, 'presupuesto:corte', { herramienta: nombre, motivo: g.motivo }); return rpc(p.id, { code: -32003, message: `presupuesto: ${g.texto}` }) }
    // Aviso ANTES de llamar (gasto + estimación ≥ 80 %), como lo calcula la guardia de sala-a2a: quien llama lo sabe a tiempo.
    if (g.aviso) await registra(o.base, c, 'presupuesto:aviso', { antes: true, usoPct: Math.round(((fila!.gastado + estimado) / fila!.tope) * 100) })
    const r = await alRuntime(d, { jsonrpc: '2.0', id: p.id, method: 'tools/call', params: p.params }, cab)
    const texto = (r.result?.['content'] as { text: string }[] | undefined)?.[0]?.text ?? '{}'
    let coste: number | null = null
    try { const v = (JSON.parse(texto) as { costoUsd?: unknown }).costoUsd; coste = typeof v === 'number' ? v : null } catch { coste = null }
    await anotaGasto(o.base, c.tenant, 'agente-estudio-dashboards', coste, estimado)
    const despues = await filaPresupuesto(o.base, c.tenant, 'agente-estudio-dashboards')
    const uso = despues ? despues.gastado / despues.tope : 1
    if (uso >= 0.8) await registra(o.base, c, 'presupuesto:aviso', { uso: Math.round(uso * 100) })
    return { ...r, result: { ...(r.result ?? {}), _meta: { presupuesto: { usoPct: Math.round(uso * 1000) / 10, aviso: g.aviso || uso >= 0.8, costeUsd: coste, sinDato: coste === null, estimadoUsd: estimado } } } }
  }

  return createServer(aguanta(async (req, res) => {
    const url = new URL(req.url ?? '/', o.recurso)
    if (req.method === 'GET' && url.pathname.startsWith('/.well-known/oauth-protected-resource')) return json(res, 200, metadatosRecurso(o))
    if (url.pathname !== new URL(o.recurso).pathname) return json(res, 404, { error: 'no existe' })
    if (req.method !== 'POST') return json(res, 405, rpc(null, { code: -32600, message: 'solo POST: este servidor no abre flujos ni sesiones' }), { allow: 'POST' })
    const token = (req.headers.authorization ?? '').replace(/^Bearer\s+/i, '')
    if (!token) return noAutorizado(res, 'falta el token')
    const v = verificaJwt(token, { llave: o.llave, emisor: o.emisor, audiencia: o.recurso })
    if (!v.ok) return noAutorizado(res, v.motivo)
    const a = await acceso(o.base, v.claims)
    if (!a.ok) return json(res, 403, rpc(null, { code: -32001, message: `acceso negado: ${a.motivo}` }))
    const c = v.claims
    if (!cubeta.pasa(`cred:${c.jti}`, cuotas.porCredencialMin) || !cubeta.pasa(`tenant:${c.tenant}`, cuotas.porTenantMin)) return json(res, 429, rpc(null, { code: -32002, message: 'cuota excedida' }), { 'retry-after': '60' })
    let p: { id?: unknown; method?: unknown; params?: { name?: unknown; arguments?: unknown; protocolVersion?: unknown } }
    try { p = JSON.parse(await cuerpo(req)) } catch { return json(res, 400, rpc(null, { code: -32700, message: 'JSON inválido' })) }
    if (!esObjeto(p)) return json(res, 400, rpc(null, { code: -32600, message: 'la petición JSON-RPC tiene que ser un objeto' }))
    const d = o.destino(a.tenant)
    if (!d) return json(res, 503, rpc(p.id, { code: -32004, message: 'el tenant no tiene runtime en su celda' }))
    const metodo = String(p.method ?? '')
    await obs.span(`mcp ${metodo}`, { 't25.tenant': a.tenant, 't25.celda': a.celda, 't25.rol': c.roles.join(','), 't25.credencial': c.tipo === 'persona' ? 'persona' : c.jti, 'mcp.method.name': metodo, 'gen_ai.tool.name': String(p.params?.name ?? '') }, async (cab) => {
      if (metodo === 'initialize') {
        const pedida = String(p.params?.protocolVersion ?? '')
        return json(res, 200, { jsonrpc: '2.0', id: p.id, result: { protocolVersion: (VERSIONES_MCP as readonly string[]).includes(pedida) ? pedida : VERSIONES_MCP[0], capabilities: { tools: { listChanged: false } }, serverInfo: { name: 't25-mcp-remoto', version: VERSION_PLATAFORMA } } })
      }
      if (metodo.startsWith('notifications/')) { res.writeHead(202); res.end(); return }
      const lista = (await alRuntime(d, { jsonrpc: '2.0', id: 0, method: 'tools/list' }, cab)).result?.['tools'] as HerramientaMcp[] | undefined ?? []
      const visibles = new Set(lista.filter((h) => { const pm = PERMISO_DE.get(h.name); return pm !== undefined && a.permisos.has(pm) }).map((h) => h.name))
      if (metodo === 'tools/list') return json(res, 200, { jsonrpc: '2.0', id: p.id, result: { tools: lista.filter((h) => visibles.has(h.name)) } })
      if (metodo === 'tools/call') {
        const r = await llamaHerramienta(c, d, p, visibles, a.permisos, cab)
        await registra(o.base, c, 'mcp:tools/call', { herramienta: String(p.params?.name ?? ''), ok: !('error' in r && r.error) })
        return json(res, 200, { ...r, id: p.id })
      }
      json(res, 200, rpc(p.id, { code: -32601, message: `método no soportado: ${metodo}` }))
    }, { padre: String(req.headers['traceparent'] ?? ''), tipo: 2 })
  }))
}
