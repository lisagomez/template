/**
 * El IdP SINTÉTICO del laboratorio (OIDC + OAuth 2.1). Lo que hace de verdad: código de autorización con PKCE S256
 * obligatorio, `redirect_uri` exacta, `resource` (RFC 8707) que se vuelve la audiencia del token y debe ser uno de los
 * recursos registrados, `client_credentials` para credenciales de agente (secreto comparado por sha256), JWKS y
 * metadatos (RFC 8414). Lo que NO hace: autenticar a una persona — el «login» elige un usuario sintético de la lista.
 * Qué IdP real va en producción (OIDC/SAML, SCIM) lo decide el laboratorio; este existe para que el recorrido sea real.
 */
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import type { Base } from '../base/tipos.js'
import { enruta } from '../control/plano.js'
import { aJwk, firmaJwt, type ParLlaves } from '../control/tokens.js'
import { cuerpo, ESTILO, esc, formulario, html, json, redirige } from './http.js'

export interface Cliente { readonly id: string; readonly redirects: readonly string[]; readonly nombre: string }
export interface OpcionesIdp { readonly base: Base; readonly llaves: ParLlaves; readonly emisor: string; readonly clientes: readonly Cliente[]; readonly recursos: readonly string[]; readonly ttlSegundos?: number }

interface Codigo { readonly cliente: string; readonly redirect: string; readonly reto: string; readonly recurso: string; readonly usuario: string; readonly vence: number; readonly nonce: string | null }

const b64sha = (s: string) => createHash('sha256').update(s).digest('base64url')
const igual = (a: string, b: string) => { const x = Buffer.from(a); const y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y) }

export function metadatos(emisor: string) {
  return {
    issuer: emisor, authorization_endpoint: `${emisor}/authorize`, token_endpoint: `${emisor}/token`, jwks_uri: `${emisor}/jwks`,
    response_types_supported: ['code'], grant_types_supported: ['authorization_code', 'client_credentials'], code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none', 'client_secret_post'], scopes_supported: ['openid', 'mcp'], id_token_signing_alg_values_supported: ['ES256'],
    subject_types_supported: ['public'], authorization_response_iss_parameter_supported: true,
  }
}

async function usuarios(base: Base): Promise<{ id: string; tenant_id: string; nombre: string; roles: string[] }[]> {
  return base.consulta('select id, tenant_id, nombre, roles from t25.usuarios order by tenant_id, id')
}

function paginaLogin(q: URLSearchParams, us: Awaited<ReturnType<typeof usuarios>>, cliente: Cliente): string {
  const ocultos = ['client_id', 'redirect_uri', 'state', 'code_challenge', 'resource', 'nonce'].map((k) => `<input type="hidden" name="${k}" value="${esc(q.get(k))}">`).join('')
  const filas = us.map((u) => `<tr><td><label><input type="radio" name="usuario" value="${esc(u.id)}" required> ${esc(u.nombre)}</label></td><td>${esc(u.tenant_id)}</td><td>${u.roles.map((r) => `<span class="chip">${esc(r)}</span>`).join('')}</td></tr>`).join('')
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>IdP sintético · Turno 25</title>${ESTILO}</head><body><header><b>IdP sintético del laboratorio</b><small>${esc(cliente.nombre)} pide entrar</small></header><main><p>Laboratorio: aquí no hay contraseña. Se elige un usuario sintético; en producción, el IdP del cliente (OIDC/SAML).</p><form method="post" action="/authorize">${ocultos}<table><tr><th>Usuario</th><th>Tenant</th><th>Roles</th></tr>${filas}</table><p><input type="submit" value="Entrar"></p></form></main></body></html>`
}

export function servidorIdp(o: OpcionesIdp): Server {
  const codigos = new Map<string, Codigo>()
  const ttl = o.ttlSegundos ?? 600
  const valida = (q: URLSearchParams): { cliente: Cliente } | { error: string } => {
    const cliente = o.clientes.find((c) => c.id === q.get('client_id'))
    if (!cliente) return { error: 'cliente desconocido' }
    if (!cliente.redirects.includes(q.get('redirect_uri') ?? '')) return { error: 'redirect_uri no registrada (se compara exacta)' }
    if (!q.get('code_challenge') || (q.get('code_challenge_method') ?? 'S256') !== 'S256') return { error: 'PKCE S256 obligatorio' }
    if (!o.recursos.includes(q.get('resource') ?? '')) return { error: 'resource (RFC 8707) ausente o no registrado' }
    return { cliente }
  }
  const emite = async (u: { id: string; tenant_id: string; roles: string[] }, aud: string, extra: Record<string, unknown> = {}) => {
    const r = await enruta(o.base, u.tenant_id)
    return firmaJwt(o.llaves, { iss: o.emisor, sub: u.id, aud, tenant: u.tenant_id, celda: r?.celda ?? 'sin-celda', roles: u.roles, tipo: 'persona', exp: Math.floor(Date.now() / 1000) + ttl, ...extra } as never)
  }
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', o.emisor)
      if (req.method === 'GET' && /^\/\.well-known\/(openid-configuration|oauth-authorization-server)$/.test(url.pathname)) return json(res, 200, metadatos(o.emisor))
      if (req.method === 'GET' && url.pathname === '/jwks') return json(res, 200, { keys: [aJwk(o.llaves)] })
      if (url.pathname === '/authorize' && req.method === 'GET') {
        const v = valida(url.searchParams)
        if ('error' in v) return html(res, 400, `<p>${esc(v.error)}</p>`)
        return html(res, 200, paginaLogin(url.searchParams, await usuarios(o.base), v.cliente))
      }
      if (url.pathname === '/authorize' && req.method === 'POST') {
        const f = new URLSearchParams(await cuerpo(req))
        const v = valida(f)
        if ('error' in v) return html(res, 400, `<p>${esc(v.error)}</p>`)
        const u = (await usuarios(o.base)).find((x) => x.id === f.get('usuario'))
        if (!u) return html(res, 400, '<p>usuario desconocido</p>')
        const code = randomBytes(24).toString('base64url')
        codigos.set(code, { cliente: v.cliente.id, redirect: f.get('redirect_uri')!, reto: f.get('code_challenge')!, recurso: f.get('resource')!, usuario: u.id, vence: Date.now() + 60_000, nonce: f.get('nonce') || null })
        const destino = new URL(f.get('redirect_uri')!)
        destino.searchParams.set('code', code); destino.searchParams.set('state', f.get('state') ?? ''); destino.searchParams.set('iss', o.emisor)
        return redirige(res, destino.toString())
      }
      if (url.pathname === '/token' && req.method === 'POST') {
        const f = formulario(await cuerpo(req))
        if (f['grant_type'] === 'authorization_code') {
          const c = codigos.get(f['code'] ?? '')
          codigos.delete(f['code'] ?? '') // un código sirve UNA vez
          if (!c || c.vence < Date.now() || c.cliente !== f['client_id'] || c.redirect !== f['redirect_uri']) return json(res, 400, { error: 'invalid_grant' })
          if (!f['code_verifier'] || !igual(b64sha(f['code_verifier']), c.reto)) return json(res, 400, { error: 'invalid_grant', error_description: 'PKCE no coincide' })
          const u = (await usuarios(o.base)).find((x) => x.id === c.usuario)!
          return json(res, 200, { access_token: await emite(u, c.recurso, { scope: 'mcp' }), id_token: await emite(u, c.cliente, c.nonce ? { nonce: c.nonce } : {}), token_type: 'Bearer', expires_in: ttl })
        }
        if (f['grant_type'] === 'client_credentials') {
          if (!o.recursos.includes(f['resource'] ?? '')) return json(res, 400, { error: 'invalid_target' })
          const [cr] = await o.base.consulta<{ id: string; tenant_id: string; sujeto: string; secreto_sha256: string | null; tipo: string; revocada: string | null; caduca: string }>('select id, tenant_id, sujeto, secreto_sha256, tipo, revocada, caduca from t25.credenciales where id = $1', [f['client_id'] ?? ''])
          const ok = cr && cr.secreto_sha256 && f['client_secret'] && igual(createHash('sha256').update(f['client_secret']).digest('hex'), cr.secreto_sha256) && !cr.revocada && new Date(cr.caduca).getTime() > Date.now()
          if (!ok) return json(res, 401, { error: 'invalid_client' })
          return json(res, 200, { access_token: await emite({ id: cr.sujeto, tenant_id: cr.tenant_id, roles: [cr.tipo === 'breakglass' ? 'soporte_t25' : 'agente'] }, f['resource']!, { tipo: cr.tipo, jti: cr.id }), token_type: 'Bearer', expires_in: Math.min(ttl, 300) })
        }
        return json(res, 400, { error: 'unsupported_grant_type' })
      }
      json(res, 404, { error: 'no existe' })
    // Sin `detalle`: el texto de la excepción no sale (daba «cuerpo demasiado grande» y cualquier otro; revisor, N19).
    } catch { json(res, 500, { error: 'fallo interno' }) }
  })
}
