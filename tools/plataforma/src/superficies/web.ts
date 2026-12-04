/**
 * La web de la pool para PERSONAS. Es un cliente más del MCP remoto (patrón BFF): entra por SSO (código + PKCE contra
 * el IdP), guarda el token en el servidor —nunca en el navegador— y pide todo por el mismo camino que un agente, así
 * que el filtro por rol, el tenant del token y la bitácora son los mismos. Cada vista exige su permiso.
 *
 * `/jira/vuelta` es la vuelta del consentimiento de Atlassian (spec 021): se completa con la sesión de quien vuelve, y
 * solo vale el `state` que esa misma persona empezó en su tenant.
 */
import { createHash, randomBytes } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import type { KeyObject } from 'node:crypto'
import { comoRol, type Base } from '../base/tipos.js'
import { permisosDe, type Permiso } from '../control/permisos.js'
import { verificaJwt, type ClaimsT25 } from '../control/tokens.js'
import { completaConsentimiento, type DepsConexion } from '../fuentes/jira/conexion.js'
import { CUENTA_DEDICADA } from '../fuentes/jira/herramientas.js'
import { sinObs, type Obs } from '../obs/traza.js'
import { cookie, cookies, cuerpo, ESTILO, esc, formulario, html, redirige } from './http.js'

export interface OpcionesWeb { readonly base: Base; readonly emisor: string; readonly recursoMcp: string; readonly origen: string; readonly llave: (kid: string) => KeyObject | null; readonly obs?: Obs; readonly jira?: DepsConexion }
interface Sesion { readonly token: string; readonly claims: ClaimsT25; readonly csrf: string; readonly vence: number }

const SECCIONES: readonly { ruta: string; titulo: string; permiso: Permiso }[] = [
  { ruta: '/tablero', titulo: 'Tablero', permiso: 'datos:leer' },
  { ruta: '/editar', titulo: 'Editar tablero', permiso: 'tablero:editar' },
  { ruta: '/datos', titulo: 'Gobierno de datos', permiso: 'metrica:aprobar' },
  { ruta: '/bitacora', titulo: 'Bitácora', permiso: 'bitacora:leer' },
  { ruta: '/admin', titulo: 'Organización', permiso: 'org:administrar' },
]

const fmt = (x: unknown, dec = 0) => (typeof x === 'number' ? x.toLocaleString('es-MX', { maximumFractionDigits: dec, minimumFractionDigits: dec }) : esc(x))

export function servidorWeb(o: OpcionesWeb): Server {
  const sesiones = new Map<string, Sesion>()
  const pendientes = new Map<string, { verificador: string; vence: number }>()
  const obs = o.obs ?? sinObs
  const redirect = `${o.origen}/callback`

  const mcp = async (s: Sesion, metodo: string, params: Record<string, unknown>, cab: Record<string, string>) => {
    const r = await fetch(o.recursoMcp, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${s.token}`, ...cab }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: metodo, params }) })
    return (await r.json()) as { result?: { content?: { text: string }[]; tools?: { name: string }[]; isError?: boolean; _meta?: Record<string, unknown> }; error?: { message: string } }
  }
  const herramienta = async (s: Sesion, nombre: string, args: Record<string, unknown>, cab: Record<string, string>) => {
    const r = await mcp(s, 'tools/call', { name: nombre, arguments: args }, cab)
    if (r.error) return { error: r.error.message }
    const t = r.result?.content?.[0]?.text ?? '{}'
    try { return { datos: JSON.parse(t) as Record<string, unknown>, meta: r.result?._meta, esError: r.result?.isError } } catch { return { datos: { texto: t }, meta: r.result?._meta, esError: r.result?.isError } }
  }

  const pagina = (s: Sesion, activa: string, contenido: string) => {
    const permisos = permisosDe(s.claims.roles)
    const nav = SECCIONES.filter((x) => permisos.has(x.permiso)).map((x) => `<a href="${x.ruta}" class="${x.ruta === activa ? 'activa' : ''}">${x.titulo}</a>`).join('')
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(SECCIONES.find((x) => x.ruta === activa)?.titulo ?? 'Turno 25')} · ${esc(s.claims.tenant)}</title>${ESTILO}</head><body><header><div><b>Turno 25 · pool</b> <small>${esc(s.claims.tenant)} · celda ${esc(s.claims.celda)}</small></div><div><small>${esc(s.claims.sub)}</small> ${s.claims.roles.map((r) => `<span class="chip">${esc(r)}</span>`).join('')} <a href="/salir">salir</a></div></header><main><nav>${nav}</nav>${contenido}</main></body></html>`
  }

  async function tablero(s: Sesion, cab: Record<string, string>): Promise<string> {
    const periodo = { desde: '2026-01', hasta: '2026-09' }
    const total = await herramienta(s, 'consultar_metricas', { metricas: ['ventas_netas', 'margen_bruto_pct', 'ticket_promedio', 'pedidos'], periodo }, cab)
    const tiendas = await herramienta(s, 'consultar_metricas', { metricas: ['ventas_netas'], agrupar: ['tienda__tienda_nombre'], periodo, orden: [{ campo: 'ventas_netas', desc: true }] }, cab)
    const lista = await mcp(s, 'tools/list', {}, cab)
    // Por NOMBRE de columna, nunca por posición: MetricFlow no devuelve las métricas en el orden pedido (bug visto en la captura).
    const cols = (total.datos?.['columnas'] as string[] | undefined) ?? []
    const fila = (total.datos?.['filas'] as number[][] | undefined)?.[0] ?? []
    const v = (m: string) => fila[cols.indexOf(m)]
    const tarjetas = [['Ventas netas ene–sep 2026', fmt(v('ventas_netas'), 0), 'MXN'], ['Margen bruto', fmt(v('margen_bruto_pct'), 1), '%'], ['Ticket promedio', fmt(v('ticket_promedio'), 2), 'MXN'], ['Pedidos completados', fmt(v('pedidos'), 0), '']].map(([e, v, u]) => `<div class="tarjeta"><div class="etq">${e}</div><div class="cifra">${v} <small>${u}</small></div></div>`).join('')
    const ct = (tiendas.datos?.['columnas'] as string[] | undefined) ?? []
    const [it, iv] = [ct.indexOf('tienda__tienda_nombre'), ct.indexOf('ventas_netas')]
    const filas = ((tiendas.datos?.['filas'] as (string | number)[][] | undefined) ?? []).map((x) => `<tr><td>${esc(x[it])}</td><td>${fmt(x[iv], 0)}</td></tr>`).join('')
    const visibles = lista.result?.tools?.length ?? 0
    return `<h2>Tablero ejecutivo</h2><p class="etq">Cifras de la capa semántica (MetricFlow) por nombre de métrica · ${visibles} herramientas visibles para tus roles</p><div class="grid">${tarjetas}</div><h3>Ventas netas por tienda</h3><table><tr><th>Tienda</th><th>Ventas netas (MXN)</th></tr>${filas}</table>`
  }

  async function editar(s: Sesion, cab: Record<string, string>, instruccion?: string): Promise<string> {
    const form = `<h2>Editar el tablero «growth» con una frase</h2><form method="post" action="/editar"><input type="hidden" name="csrf" value="${esc(s.csrf)}"><input type="text" name="instruccion" value="${esc(instruccion ?? 'agrega la venta por unidad junto a las ventas netas')}"> <input type="submit" value="Proponer (en seco)"></form>`
    if (!instruccion) return form
    const r = await herramienta(s, 'agente_tablero', { tablero: 'growth', instruccion }, cab)
    if (r.error) return `${form}<p class="negado">${esc(r.error)}</p>`
    const p = (r.meta?.['presupuesto'] ?? {}) as { usoPct?: number; aviso?: boolean; costeUsd?: number | null }
    return `${form}<div class="tarjeta"><div class="etq">El agente entendió</div><p>${esc(r.datos?.['entendi'] ?? r.datos?.['texto'])}</p><div class="etq">Componentes tocados (en seco, sin guardar): ${esc((r.datos?.['tocados'] as string[] | undefined)?.join(', ') || '—')}</div><div class="etq">Modelo ${esc(r.datos?.['modelo'])} · coste ${p.costeUsd === null ? 'sin dato (se cuenta la estimación)' : `${fmt(p.costeUsd, 5)} USD`} · presupuesto usado ${fmt(p.usoPct, 1)} %${p.aviso ? ' · <b class="negado">AVISO: pasó el 80 %</b>' : ''}</div></div>`
  }

  async function datos(s: Sesion, cab: Record<string, string>): Promise<string> {
    const r = await herramienta(s, 'listar_metricas', {}, cab)
    const ms = (Array.isArray(r.datos) ? r.datos : (r.datos as unknown as { nombre: string }[]) ?? []) as { nombre: string; etiqueta: string; tipo: string; dueno: string | null }[]
    const filas = ms.map((m) => `<tr><td>${esc(m.nombre)}${m.nombre === 'ventas_tienda_insignia' ? ' <span class="chip">overlay del tenant</span>' : ''}</td><td>${esc(m.etiqueta)}</td><td>${esc(m.tipo)}</td><td>${esc(m.dueno)}</td></tr>`).join('')
    return `<h2>Gobierno de datos: catálogo de métricas</h2><p class="etq">${ms.length} métricas en la capa del tenant (paquete base del release + su overlay)</p><table><tr><th>Métrica</th><th>Etiqueta</th><th>Tipo</th><th>Dueño</th></tr>${filas}</table>`
  }

  async function bitacora(s: Sesion): Promise<string> {
    const filas = await comoRol(o.base, 't25_superficie', { ...s.claims }, (x) => x.consulta<{ n: string; actor: string; accion: string; en: string; herramienta: string | null }>("select n, actor, accion, en, detalle ->> 'herramienta' herramienta from t25.bitacora order by n desc limit 25"))
    return `<h2>Bitácora del tenant</h2><p class="etq">Solo lectura, append-only con cadena SHA-256. La RLS solo deja ver la de este tenant.</p><table><tr><th>#</th><th>Cuándo</th><th>Actor</th><th>Acción</th><th>Herramienta</th></tr>${filas.map((f) => `<tr><td>${esc(f.n)}</td><td>${esc(new Date(f.en).toISOString().slice(0, 19))}</td><td>${esc(f.actor)}</td><td>${esc(f.accion)}</td><td>${esc(f.herramienta)}</td></tr>`).join('')}</table>`
  }

  async function admin(s: Sesion): Promise<string> {
    const [us, cr, rel, pr] = await comoRol(o.base, 't25_superficie', { ...s.claims }, async (x) => [
      await x.consulta<{ id: string; roles: string[] }>('select id, roles from t25.usuarios order by id'),
      await x.consulta<{ id: string; tipo: string; sujeto: string; revocada: string | null }>('select id, tipo, sujeto, revocada from t25.credenciales order by emitida desc limit 10'),
      await x.consulta<{ version: string; estado: string; en: string }>('select version, estado, en from t25.estado_release order by n desc limit 8'),
      await x.consulta<{ clase: string; tope_usd: string; gastado_usd: string; sin_dato: number }>('select clase, tope_usd, gastado_usd, sin_dato from t25.presupuestos'),
    ] as const)
    return `<h2>Organización</h2><div class="grid"><div class="tarjeta"><b>Usuarios (${us.length})</b><table>${us.map((u) => `<tr><td>${esc(u.id)}</td><td>${u.roles.map((r) => `<span class="chip">${esc(r)}</span>`).join('')}</td></tr>`).join('')}</table></div><div class="tarjeta"><b>Releases reportados por el sync</b><table>${rel.map((r) => `<tr><td>${esc(r.version)}</td><td>${esc(r.estado)}</td><td>${esc(new Date(r.en).toISOString().slice(0, 16))}</td></tr>`).join('') || '<tr><td>—</td></tr>'}</table></div><div class="tarjeta"><b>Credenciales de agente</b><table>${cr.map((c) => `<tr><td>${esc(c.sujeto)}</td><td>${esc(c.tipo)}</td><td>${c.revocada ? '<span class="negado">revocada</span>' : 'viva'}</td></tr>`).join('') || '<tr><td>—</td></tr>'}</table></div><div class="tarjeta"><b>Presupuesto de LLM</b><table>${pr.map((p) => `<tr><td>${esc(p.clase)}</td><td>${fmt(Number(p.gastado_usd), 5)} / ${fmt(Number(p.tope_usd), 5)} USD${p.sin_dato ? ` · ${p.sin_dato} sin dato` : ''}</td></tr>`).join('')}</table></div></div>`
  }

  /** La vuelta del consentimiento de Atlassian. Lo que se muestra son mensajes fijos de la plataforma, nunca un valor de Jira. */
  async function vueltaJira(s: Sesion, url: URL): Promise<[number, string]> {
    const q = url.searchParams
    if (q.get('error')) return [400, pagina(s, '/jira', '<h2>Jira</h2><p class="negado">El consentimiento se canceló en Atlassian: no se conectó nada.</p>')]
    const r = await obs.span('GET /jira/vuelta', { 'http.request.method': 'GET', 'http.route': '/jira/vuelta', 't25.tenant': s.claims.tenant }, () => completaConsentimiento(o.jira!, s.claims, { code: q.get('code') ?? '', state: q.get('state') ?? '' }), { tipo: 2 })
    if (r.ok) return [200, pagina(s, '/jira', `<h2>Jira</h2><p>Jira quedó conectado, solo con permisos de lectura. Todavía no entra ningún proyecto: elígelos con <code>jira_elegir_proyectos</code>.</p><p class="etq">${esc(CUENTA_DEDICADA)}</p>`)]
    return [400, pagina(s, '/jira', `<h2>Jira</h2><p class="negado">${esc(r.mensaje)}</p>${r.detalle.length ? `<p>${r.detalle.map((x) => `<span class="chip">${esc(x)}</span>`).join('')}</p>` : ''}`)]
  }

  return createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', o.origen)
    try {
      if (url.pathname === '/login') {
        const state = randomBytes(16).toString('base64url'); const verificador = randomBytes(32).toString('base64url')
        pendientes.set(state, { verificador, vence: Date.now() + 300_000 })
        const a = new URL(`${o.emisor}/authorize`)
        for (const [k, v] of Object.entries({ response_type: 'code', client_id: 'web-pool', redirect_uri: redirect, state, code_challenge: createHash('sha256').update(verificador).digest('base64url'), code_challenge_method: 'S256', resource: o.recursoMcp, scope: 'openid mcp' })) a.searchParams.set(k, v)
        return redirige(res, a.toString())
      }
      if (url.pathname === '/callback') {
        const p = pendientes.get(url.searchParams.get('state') ?? '')
        pendientes.delete(url.searchParams.get('state') ?? '')
        if (!p || p.vence < Date.now() || url.searchParams.get('iss') !== o.emisor) return html(res, 400, '<p>estado inválido</p>')
        const t = await fetch(`${o.emisor}/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code: url.searchParams.get('code') ?? '', redirect_uri: redirect, client_id: 'web-pool', code_verifier: p.verificador }) })
        const j = (await t.json()) as { access_token?: string }
        const v = j.access_token ? verificaJwt(j.access_token, { llave: o.llave, emisor: o.emisor, audiencia: o.recursoMcp }) : null
        if (!v?.ok) return html(res, 401, '<p>el IdP no dio un token válido para el MCP</p>')
        const id = randomBytes(24).toString('base64url')
        sesiones.set(id, { token: j.access_token!, claims: v.claims, csrf: randomBytes(16).toString('base64url'), vence: v.claims.exp * 1000 })
        return redirige(res, '/', { 'set-cookie': cookie('t25s', id, 3600) })
      }
      const s = sesiones.get(cookies(req)['t25s'] ?? '')
      if (url.pathname === '/salir') { sesiones.delete(cookies(req)['t25s'] ?? ''); return redirige(res, '/', { 'set-cookie': cookie('t25s', '', 0) }) }
      if (!s || s.vence < Date.now()) return html(res, 200, `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Entrar · Turno 25</title>${ESTILO}</head><body><header><b>Turno 25 · pool</b></header><main><p>Entra con el SSO de tu organización.</p><p><a href="/login"><button>Entrar con SSO</button></a></p></main></body></html>`)
      if (url.pathname === '/jira/vuelta' && o.jira) return html(res, ...(await vueltaJira(s, url)))
      const permisos = permisosDe(s.claims.roles)
      const ruta = url.pathname === '/' ? SECCIONES.find((x) => permisos.has(x.permiso))?.ruta ?? '/tablero' : url.pathname
      const sec = SECCIONES.find((x) => x.ruta === ruta)
      if (!sec) return html(res, 404, pagina(s, ruta, '<p>no existe</p>'))
      if (!permisos.has(sec.permiso)) return html(res, 403, pagina(s, ruta, `<p class="negado">Tu rol no tiene <b>${esc(sec.permiso)}</b>: esta vista no es para ti.</p>`))
      await obs.span(`${req.method} ${ruta}`, { 'http.request.method': req.method ?? 'GET', 'http.route': ruta, 't25.tenant': s.claims.tenant, 't25.rol': s.claims.roles.join(',') }, async (cab) => {
        let contenido = ''
        if (ruta === '/tablero') contenido = await tablero(s, cab)
        if (ruta === '/editar') {
          const f = req.method === 'POST' ? formulario(await cuerpo(req)) : {}
          if (req.method === 'POST' && f['csrf'] !== s.csrf) { html(res, 403, pagina(s, ruta, '<p class="negado">CSRF</p>')); return }
          contenido = await editar(s, cab, req.method === 'POST' ? f['instruccion'] : undefined)
        }
        if (ruta === '/datos') contenido = await datos(s, cab)
        if (ruta === '/bitacora') contenido = await bitacora(s)
        if (ruta === '/admin') contenido = await admin(s)
        html(res, 200, pagina(s, ruta, contenido))
      }, { tipo: 2 })
    // Texto fijo: el de la excepción no sale (una cookie mal codificada daba «fallo: URI malformed»; revisor, N19).
    } catch { html(res, 500, '<p>fallo interno</p>') }
  })
}
