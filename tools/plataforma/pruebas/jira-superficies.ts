/**
 * Spec 021, fase 6 (TAR-15 a TAR-17): las siete `jira_*` por las superficies que CORREN (MCP remoto, A2A, web y el CLI
 * `t25`), contra el Jira simulado y un runtime de mentira que anuncia el contrato instalado en el tenant.
 *   TAR-15 · salen del contrato único (tools/list, --help y Agent Card); el rol `agente` no conecta ni desconecta; solo
 *            se anuncian si el contrato instalado las trae.
 *   TAR-16 · por persona y para escribir, rechazo con el mismo mensaje por MCP, CLI y A2A (RF-23, RF-26, RF-27).
 *   TAR-17 · un tenant no lee el Jira de otro (RF-39), y ni la credencial ni un valor de Jira salen en trazas, bitácora
 *            ni respuestas que no son de métricas (RF-5, RF-40).
 */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { salaVacia } from '../../sala-a2a/dist/index.js'
import { aAyuda, aToolsList, divergencias } from '../dist/index.js'
import { CONTRATO_ESTUDIO, CONTRATO_ORACULO, CONTRATO_PLATAFORMA } from '../dist/contratos/index.js'
import { altaUsuario, emiteCredencial } from '../dist/control/plano.js'
import { creaLlaves } from '../dist/control/tokens.js'
import { actualizaJira, type DepsActualiza } from '../dist/fuentes/jira/actualiza.js'
import { almacenEnCarpeta } from '../dist/fuentes/jira/almacen.js'
import type { Fetch } from '../dist/fuentes/jira/cliente.js'
import { completaConsentimiento, iniciaConsentimiento, type Quien } from '../dist/fuentes/jira/conexion.js'
import { eligeProyectos } from '../dist/fuentes/jira/proyectos.js'
import { SOLO_GRUPOS, SOLO_LECTURA } from '../dist/fuentes/jira/reglas.js'
import { juegoJira, MARCA_TEXTO_LIBRE } from '../dist/laboratorio/jira-juego.js'
import { arrancaJiraSimulado, type JiraSimulado } from '../dist/laboratorio/jira-simulado.js'
import { trazador } from '../dist/obs/traza.js'
import { servidorA2A } from '../dist/superficies/a2a.js'
import { servidorIdp } from '../dist/superficies/idp.js'
import { servidorMcpRemoto } from '../dist/superficies/mcp-remoto.js'
import { servidorWeb } from '../dist/superficies/web.js'
import { AUD, controlSembrado, EMISOR } from './_control.ts'

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'cli.js')
const RECURSO_A2A = 'http://127.0.0.1:7420/a2a'
const SECRETO = 'secreto-interno-de-prueba-0123456789'
const JIRA = CONTRATO_PLATAFORMA.herramientas.filter((h) => h.nombre.startsWith('jira_')).map((h) => h.nombre)
const ESCRITURAS = ['jira_crear_ticket', 'jira_editar_ticket', 'jira_mover_ticket', 'jira_asignar_ticket', 'jira_comentar_ticket', 'jira_borrar_ticket']
/**
 * Etiquetas del juego que son también palabras de la plataforma: «plataforma» es el producto de las skills
 * (`plataforma.jira_estado`) y «api», un trozo de muchos nombres. Buscarlas en las trazas no dice nada.
 */
const PROPIAS = new Set(['plataforma', 'api'])
const GOLFO: Quien = { tenant: 't-golfo', sub: 'datos@t-golfo', roles: ['admin_datos'] }
const CENTRO: Quien = { tenant: 't-centro', sub: 'datos@t-centro', roles: ['admin_datos'] }

const { base, llaves, token } = await controlSembrado()
const llave = (k: string) => (k === llaves.kid ? llaves.publica : null)
const abiertos: Server[] = []
const tokens: string[] = []
let ahora = Date.parse('2026-11-30T12:00:00.000Z')
let sim: JiraSimulado
let dir: string
let jira: DepsActualiza
let mcpUrl: string
let a2aUrl: string
let webUrl: string
const spans: unknown[] = []
let obsMcp: ReturnType<typeof trazador>
let obsA2A: ReturnType<typeof trazador>
let obsWeb: ReturnType<typeof trazador>

async function escucha(s: Server, puerto = 0): Promise<string> {
  abiertos.push(s)
  await new Promise<void>((r) => s.listen(puerto, '127.0.0.1', r))
  return `http://127.0.0.1:${(s.address() as AddressInfo).port}`
}
async function puertoLibre(): Promise<number> {
  const s = createServer()
  await new Promise<void>((r) => s.listen(0, '127.0.0.1', r))
  const { port } = s.address() as AddressInfo
  await new Promise<void>((r) => s.close(() => r()))
  return port
}
/** El runtime de un tenant, de mentira: anuncia el contrato instalado y responde lo demás con `{}`. */
function runtime(conJira: boolean): Server {
  const lista = [...aToolsList(CONTRATO_ORACULO), ...aToolsList(CONTRATO_ESTUDIO), ...aToolsList(CONTRATO_PLATAFORMA).filter((h) => conJira || !h.name.startsWith('jira_'))]
  return createServer(async (req, res) => {
    if (req.headers['x-t25-interno'] !== SECRETO) { res.writeHead(401); res.end(); return }
    let c = ''
    for await (const x of req) c += x
    const p = JSON.parse(c) as { id: unknown; method: string }
    res.writeHead(200, { 'content-type': 'application/json' })
    res.end(JSON.stringify(p.method === 'tools/list' ? { jsonrpc: '2.0', id: p.id, result: { tools: lista } } : { jsonrpc: '2.0', id: p.id, result: { content: [{ type: 'text', text: '{}' }] } }))
  })
}

before(async () => {
  for (const [id, t] of [['datos@t-golfo', 't-golfo'], ['otro@t-golfo', 't-golfo'], ['datos@t-centro', 't-centro']] as const) await altaUsuario(base, { id, tenant: t, nombre: 'Admin de datos sintético', roles: ['admin_datos'] })
  sim = await arrancaJiraSimulado({ reloj: () => ahora, vuelta: 'http://127.0.0.1:9/jira/vuelta' })
  dir = mkdtempSync(join(tmpdir(), 't25-jira-superficies-'))
  const espia: Fetch = async (u, init) => {
    const r = await fetch(u, init)
    if (u.pathname.endsWith('/oauth/token') && r.status === 200) {
      const j = (await r.clone().json()) as { refresh_token?: string; access_token?: string }
      for (const t of [j.refresh_token, j.access_token]) if (t) tokens.push(t)
    }
    return r
  }
  jira = { base, config: { auth: sim.url, api: sim.url, cliente: sim.cliente }, llave: randomBytes(32), almacen: almacenEnCarpeta((t) => join(dir, 'tenants', t)), fetch: espia, reloj: () => ahora, espera: async (ms) => { ahora += ms } }
  const nuevo = { url: await escucha(runtime(true)), secreto: SECRETO }
  const viejo = { url: await escucha(runtime(false)), secreto: SECRETO }
  const destino = (t: string) => (t === 't-norte' ? viejo : nuevo)
  const colector = await escucha(createServer(async (req, res) => { let c = ''; for await (const x of req) c += x; spans.push(JSON.parse(c)); res.end('{}') }))
  obsMcp = trazador({ servicio: 't25-mcp-remoto', colector })
  obsA2A = trazador({ servicio: 't25-a2a', colector })
  obsWeb = trazador({ servicio: 't25-web', colector })
  mcpUrl = `${await escucha(servidorMcpRemoto({ base, emisor: EMISOR, recurso: AUD, llave, destino, jira, obs: obsMcp }))}/mcp`
  a2aUrl = await escucha(servidorA2A({ base, emisor: EMISOR, recurso: RECURSO_A2A, llaveIdp: llave, firma: creaLlaves('tarjeta-prueba'), destino, sala: { estado: salaVacia(), guarda: () => {} }, jira, obs: obsA2A }))
  const [pIdp, pWeb] = [await puertoLibre(), await puertoLibre()]
  const emisorWeb = `http://127.0.0.1:${pIdp}`
  webUrl = `http://127.0.0.1:${pWeb}`
  await escucha(servidorIdp({ base, llaves, emisor: emisorWeb, clientes: [{ id: 'web-pool', nombre: 'Web de la pool', redirects: [`${webUrl}/callback`] }], recursos: [AUD] }), pIdp)
  await escucha(servidorWeb({ base, emisor: emisorWeb, recursoMcp: AUD, origen: webUrl, llave, jira, obs: obsWeb }), pWeb)
})
after(async () => {
  for (const s of abiertos) { s.closeAllConnections(); s.close() }
  await sim.cierra()
  rmSync(dir, { recursive: true, force: true })
})
beforeEach(async () => {
  await base.ejecuta('delete from t25.fuentes_jira; delete from t25.jira_consentimientos;')
  rmSync(join(dir, 'tenants'), { recursive: true, force: true })
  ahora += 864e5
})

const tok = (q: Quien, extra: Record<string, unknown> = {}) => token(q.tenant, [...q.roles], { sub: q.sub, ...extra })
async function mcp(q: Quien, nombre: string, args: Record<string, unknown> = {}, extra: Record<string, unknown> = {}): Promise<{ texto: string; error: boolean; datos: Record<string, unknown>; rpc: string | null }> {
  const r = (await (await fetch(mcpUrl, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${tok(q, extra)}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: nombre, arguments: args } }) })).json()) as { result?: { content?: { text: string }[]; isError?: boolean }; error?: { message: string } }
  const texto = r.result?.content?.[0]?.text ?? ''
  let datos: Record<string, unknown> = {}
  try { datos = JSON.parse(texto) as Record<string, unknown> } catch { datos = {} }
  return { texto, error: Boolean(r.result?.isError), datos, rpc: r.error?.message ?? null }
}
async function lista(q: Quien, extra: Record<string, unknown> = {}): Promise<string[]> {
  const r = (await (await fetch(mcpUrl, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${tok(q, extra)}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) })).json()) as { result: { tools: { name: string }[] } }
  return r.result.tools.map((t) => t.name)
}
async function a2a(q: Quien, skill: string, datos: Record<string, unknown> = {}, extra: Record<string, unknown> = {}): Promise<{ estado: string; texto: string; datos: Record<string, unknown> | null }> {
  const r = (await (await fetch(`${a2aUrl}/a2a`, { method: 'POST', headers: { 'content-type': 'application/json', 'A2A-Version': '1.0', authorization: `Bearer ${tok(q, { aud: RECURSO_A2A, ...extra })}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'SendMessage', params: { message: { messageId: `m-${randomBytes(4).toString('hex')}`, contextId: 'c', role: 'ROLE_USER', parts: [{ data: { skill, datos } }] } } }) })).json()) as { result?: Record<string, unknown> }
  const tarea = (r.result?.['task'] ?? r.result) as { status?: { state?: string; message?: { parts?: { text?: string }[] } }; artifacts?: { parts?: { data?: Record<string, unknown> }[] }[] } | undefined
  return { estado: tarea?.status?.state ?? JSON.stringify(r).slice(0, 200), texto: tarea?.status?.message?.parts?.[0]?.text ?? '', datos: tarea?.artifacts?.[0]?.parts?.[0]?.data ?? null }
}
/** El CLI en otro proceso, sin bloquear este: el MCP remoto al que llama vive aquí (con `spawnSync` se esperan mutuamente). */
function cli(args: string[], env: Record<string, string> = {}): Promise<{ codigo: number; salida: string; errores: string }> {
  return new Promise((ok, mal) => {
    // Un entorno mínimo, sin heredar nada de este proceso (ni un token que hubiera en el entorno de quien corre la prueba).
    const entorno = { PATH: process.env['PATH'] ?? '', T25_MCP: 'http://127.0.0.1:1/mcp', ...env } as unknown as NodeJS.ProcessEnv
    const h = spawn(process.execPath, [CLI, ...args], { env: entorno })
    let salida = ''
    let errores = ''
    h.stdout.on('data', (d: Buffer) => { salida += d.toString('utf8') })
    h.stderr.on('data', (d: Buffer) => { errores += d.toString('utf8') })
    const reloj = setTimeout(() => { h.kill(); mal(new Error(`el CLI no terminó: ${args.join(' ')}`)) }, 30_000)
    h.on('error', mal)
    h.on('close', (codigo) => { clearTimeout(reloj); ok({ codigo: codigo ?? -1, salida, errores }) })
  })
}
/** Lo que haría el navegador: entrar por SSO en la web con un usuario sintético y quedarse con la cookie de sesión. */
async function entraWeb(usuario: string): Promise<string> {
  const a = new URL((await fetch(`${webUrl}/login`, { redirect: 'manual' })).headers.get('location') ?? '')
  const vuelta = (await fetch(`${a.origin}/authorize`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...Object.fromEntries(a.searchParams), usuario }), redirect: 'manual' })).headers.get('location') ?? ''
  const c = (await fetch(vuelta, { redirect: 'manual' })).headers.get('set-cookie') ?? ''
  const m = /t25s=([^;]+)/.exec(c)
  assert.ok(m, `sin sesión web para ${usuario}`)
  return `t25s=${m[1]}`
}
async function consiente(url: string): Promise<URLSearchParams> {
  return new URL((await fetch(url, { redirect: 'manual' })).headers.get('location') ?? '').searchParams
}
/** Conecta, elige y actualiza por el núcleo: para las pruebas que solo leen por las superficies. */
async function preparado(q: Quien, proyectos: string[]): Promise<void> {
  const i = await iniciaConsentimiento(jira, q)
  assert.ok(i.ok)
  const v = await consiente(i.url)
  assert.ok((await completaConsentimiento(jira, q, { code: v.get('code') ?? '', state: v.get('state') ?? '' })).ok)
  assert.ok((await eligeProyectos(jira, q, proyectos)).ok)
  assert.equal((await actualizaJira(jira, q.tenant, { manual: true, actor: q.sub })).estado, 'actualizada')
}

// --- TAR-15 · el contrato ------------------------------------------------------------------------------------------

test('TAR-15: las siete jira_* salen del contrato único: el tools/list que corre, el --help del CLI y la Agent Card servida', async () => {
  assert.deepEqual(JIRA, ['jira_conectar', 'jira_proyectos', 'jira_elegir_proyectos', 'jira_actualizar', 'jira_estado', 'jira_metricas', 'jira_desconectar'])
  const esperado = aToolsList(CONTRATO_PLATAFORMA).filter((h) => JIRA.includes(h.name))
  const r = (await (await fetch(mcpUrl, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${tok(GOLFO)}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) })).json()) as { result: { tools: { name: string }[] } }
  assert.deepEqual(divergencias(esperado, r.result.tools.filter((t) => JIRA.includes(t.name))), [])
  const anota = Object.fromEntries(esperado.map((h) => [h.name, h.annotations]))
  assert.deepEqual(['jira_estado', 'jira_metricas', 'jira_proyectos'].map((n) => anota[n]?.readOnlyHint), [true, true, true])
  assert.equal(anota['jira_desconectar']?.destructiveHint, true)
  assert.deepEqual(JIRA.filter((n) => anota[n]?.openWorldHint), ['jira_conectar', 'jira_proyectos', 'jira_elegir_proyectos', 'jira_actualizar'])
  assert.equal((await cli(['ayuda', 'plataforma'])).salida, `${aAyuda(CONTRATO_PLATAFORMA)}\n`)
  for (const h of CONTRATO_PLATAFORMA.herramientas.filter((x) => JIRA.includes(x.nombre))) {
    const posicionales = (h.cli.posicionales ?? []).map((p) => (p === 'proyectos' ? 'ALFA' : 'proyecto'))
    const r2 = await cli([h.cli.comando ?? '', ...posicionales])
    assert.match(r2.errores, /Falta T25_TOKEN/, `${h.cli.comando}: el CLI no lo reconoce`)
  }
  const card = (await (await fetch(`${a2aUrl}/.well-known/agent-card.json`)).json()) as { skills: { id: string; tags: string[] }[] }
  const skills = card.skills.filter((s) => s.id.startsWith('plataforma.jira_'))
  assert.deepEqual(skills.map((s) => s.id), JIRA.map((n) => `plataforma.${n}`))
  for (const s of skills) {
    const h = CONTRATO_PLATAFORMA.herramientas.find((x) => `plataforma.${x.nombre}` === s.id)!
    assert.deepEqual(s.tags, ['plataforma', h.efecto, h.permiso])
  }
})

test('TAR-15: las jira_* llegan con el release: un tenant cuyo contrato instalado no las trae no las ve ni las usa', async () => {
  const norte: Quien = { tenant: 't-norte', sub: 'datos@t-norte', roles: ['admin_datos'] }
  assert.deepEqual((await lista(norte)).filter((n) => n.startsWith('jira_')), [])
  assert.match((await mcp(norte, 'jira_estado')).rpc ?? '', /herramienta desconocida/)
  const r = await a2a(norte, 'plataforma.jira_estado')
  assert.deepEqual([r.estado, r.texto], ['TASK_STATE_REJECTED', 'la skill plataforma.jira_estado no existe por A2A'])
})

test('TAR-15: el rol agente no conecta ni desconecta por ninguna superficie; una credencial de agente no desconecta', async () => {
  await preparado(GOLFO, ['ALFA'])
  const agente: Quien = { tenant: 't-golfo', sub: 'agente@t-golfo', roles: ['agente'] }
  assert.deepEqual((await lista(agente)).filter((n) => n.startsWith('jira_')), ['jira_estado', 'jira_metricas'], 'lo demás ni se anuncia')
  for (const n of ['jira_conectar', 'jira_desconectar', 'jira_elegir_proyectos', 'jira_actualizar', 'jira_proyectos']) {
    assert.match((await mcp(agente, n, { aplicar: true, confirmadaPor: 'yo mismo' })).rpc ?? '', /herramienta desconocida/, `MCP ${n}`)
    const r = await a2a(agente, `plataforma.${n}`, { aplicar: true })
    assert.deepEqual([r.estado, r.texto], ['TASK_STATE_REJECTED', 'tu rol no tiene datos:ingestar'], `A2A ${n}`)
  }
  const c = await cli(['jira-desconectar', '--aplicar', '--confirmada-por', 'yo mismo'], { T25_MCP: mcpUrl, T25_TOKEN: tok(agente) })
  assert.deepEqual([c.codigo, /herramienta desconocida/.test(c.errores)], [1, true], 'por el CLI tampoco')
  const cred = await emiteCredencial(base, { tenant: 't-golfo', tipo: 'agente', sujeto: 'agente-datos@t-golfo', alcance: ['datos:leer', 'datos:ingestar'], caduca: new Date(Date.now() + 3600_000) })
  const comoAgente = { tipo: 'agente', jti: cred.id }
  const m = await mcp(GOLFO, 'jira_desconectar', { aplicar: true, confirmadaPor: 'el agente' }, comoAgente)
  assert.deepEqual([m.error, m.datos['error']], [true, 'Desconectar Jira lo hace una persona: una credencial de agente no puede.'])
  const a = await a2a(GOLFO, 'plataforma.jira_desconectar', { aplicar: true, confirmadaPor: 'el agente' }, comoAgente)
  assert.equal(a.estado, 'TASK_STATE_REJECTED')
  assert.equal((await mcp(GOLFO, 'jira_estado')).datos['conectada'], true, 'sigue conectado')
})

test('TAR-15: el recorrido entero por el MCP remoto y la web, en seco antes de cada escritura', async () => {
  const seco = await mcp(GOLFO, 'jira_conectar')
  assert.deepEqual([seco.datos['enSeco'], (await base.consulta('select * from t25.jira_consentimientos')).length], [true, 0], 'en seco no crea consentimiento')
  assert.match(String(seco.datos['recomendacion']), /cuenta de Atlassian que solo vea los proyectos/, 'se recomienda una cuenta dedicada (AISIA, daño 7)')
  const url = String((await mcp(GOLFO, 'jira_conectar', { aplicar: true })).datos['url'])
  const v = await consiente(url)
  const vuelta = `${webUrl}/jira/vuelta?${new URLSearchParams({ code: v.get('code') ?? '', state: v.get('state') ?? '' })}`
  const ajena = await fetch(vuelta, { headers: { cookie: await entraWeb('otro@t-golfo') } })
  assert.equal(ajena.status, 400, 'otra persona del mismo tenant no completa el consentimiento ajeno')
  assert.match(await ajena.text(), /no corresponde a ningún consentimiento que hayas empezado tú/)
  const propia = await fetch(vuelta, { headers: { cookie: await entraWeb('datos@t-golfo') } })
  assert.equal(propia.status, 200)
  const pagina = await propia.text()
  assert.match(pagina, /Jira quedó conectado, solo con permisos de lectura/)
  assert.match(pagina, /cuenta de Atlassian que solo vea los proyectos/)
  const ps = (await mcp(GOLFO, 'jira_proyectos')).datos['proyectos'] as { clave: string; elegido: boolean }[]
  assert.deepEqual(ps.map((p) => [p.clave, p.elegido]), [['ALFA', false], ['BETA', false], ['GAMMA', false], ['RRHH', false]])
  const enSeco = await mcp(GOLFO, 'jira_elegir_proyectos', { proyectos: ['GAMMA', 'ALFA'] })
  assert.deepEqual([enSeco.datos['enSeco'], (await mcp(GOLFO, 'jira_estado')).datos['proyectos']], [true, []])
  assert.deepEqual((await mcp(GOLFO, 'jira_elegir_proyectos', { proyectos: ['GAMMA', 'ALFA'], aplicar: true })).datos['proyectos'], ['ALFA', 'GAMMA'])
  assert.equal((await mcp(GOLFO, 'jira_actualizar')).datos['enSeco'], true)
  assert.equal((await mcp(GOLFO, 'jira_actualizar', { aplicar: true })).datos['actualizada'], true)
  const e = (await mcp(GOLFO, 'jira_estado')).datos
  assert.deepEqual([e['conectada'], e['proyectos'], e['desactualizada']], [true, ['ALFA', 'GAMMA'], false])
  const porProyecto = (await mcp(GOLFO, 'jira_metricas', { agrupacion: 'proyecto' })).datos
  assert.deepEqual([porProyecto['origen'], porProyecto['actualizada'], porProyecto['minimoPersonas']], ['jira', e['actualizada'], 3])
  assert.deepEqual((porProyecto['proyectos'] as { proyecto: string; visible: boolean }[]).map((p) => [p.proyecto, p.visible]), [['ALFA', true], ['GAMMA', true]])
  const etiquetas = (await mcp(GOLFO, 'jira_metricas', { agrupacion: 'etiqueta', proyecto: 'ALFA' })).datos['ciclo'] as { etiqueta: string; visible: boolean; explicacion?: string }[]
  assert.ok(etiquetas.some((g) => g.etiqueta === 'api' && g.visible))
  assert.match(etiquetas.find((g) => g.etiqueta === 'revisar-ana')?.explicacion ?? '', /Menos de 3 personas/, 'lo oculto dice por qué (RF-21)')
  const previa = (await mcp(GOLFO, 'jira_desconectar')).datos
  assert.deepEqual([previa['enSeco'], (previa['seBorraria'] as { proyectos: number }).proyectos], [true, 2])
  assert.equal((await mcp(GOLFO, 'jira_desconectar', { aplicar: true })).error, true, 'sin confirmadaPor no desconecta')
  const fin = (await mcp(GOLFO, 'jira_desconectar', { aplicar: true, confirmadaPor: 'Bruno, admin de datos' })).datos
  assert.deepEqual((fin['constancia'] as { conteos: Record<string, number> }).conteos.credenciales, 1)
  assert.equal((await mcp(GOLFO, 'jira_estado')).datos['conectada'], false)
})

// --- TAR-16 · por persona y para escribir --------------------------------------------------------------------------

test('TAR-16 · RF-23: pedir métricas por persona se rechaza igual por MCP, CLI y A2A', async () => {
  await preparado(GOLFO, ['ALFA'])
  for (const args of [{ agrupacion: 'persona' }, { agrupacion: 'asignado' }, { agrupacion: 'proyecto', persona: 'ana' }, { agrupacion: 'sprint', orden: 'por-persona' }, { agrupacion: 'etiqueta', filtro: { asignado: 'ana' } }]) {
    const m = await mcp(GOLFO, 'jira_metricas', args)
    assert.ok(m.error && String(m.datos['error']).startsWith(SOLO_GRUPOS), `MCP ${JSON.stringify(args)}: ${m.texto}`)
    const a = await a2a(GOLFO, 'plataforma.jira_metricas', args)
    assert.ok(a.estado === 'TASK_STATE_FAILED' && a.texto.startsWith(SOLO_GRUPOS), `A2A ${JSON.stringify(args)}: ${a.texto}`)
  }
  for (const args of [['jira-metricas', 'persona'], ['jira-metricas', 'proyecto', '--asignado', 'ana'], ['jira-metricas', 'proyecto', '--orden', 'persona']]) {
    const c = await cli(args, { T25_TOKEN: tok(GOLFO) })
    assert.ok(c.codigo === 1 && c.errores.startsWith(SOLO_GRUPOS), `CLI ${args.join(' ')}: ${c.errores}`)
  }
})

test('TAR-16 · RF-26, RF-27: crear, editar, mover, asignar, comentar o borrar un ticket responde que la fuente es de solo lectura, y nada llega a Jira', async () => {
  await preparado(GOLFO, ['ALFA'])
  const escriturasAntes = sim.registro.escrituras
  for (const n of ESCRITURAS) {
    const m = await mcp(GOLFO, n, { ticket: 'ALFA-1', texto: 'hola' })
    assert.deepEqual([m.error, m.datos['error']], [true, SOLO_LECTURA], `MCP ${n}`)
    const a = await a2a(GOLFO, `plataforma.${n}`, { ticket: 'ALFA-1' })
    assert.deepEqual([a.estado, a.texto], ['TASK_STATE_REJECTED', SOLO_LECTURA], `A2A ${n}`)
    const c = await cli([n.replace(/_/g, '-'), 'ALFA-1'], { T25_TOKEN: tok(GOLFO) })
    assert.deepEqual([c.codigo, c.errores.trim()], [2, SOLO_LECTURA], `CLI ${n}`)
  }
  assert.equal(sim.registro.escrituras, escriturasAntes)
})

// --- TAR-17 · aislamiento y trazas ---------------------------------------------------------------------------------

test('TAR-17 · RF-39: un tenant no lee el Jira de otro por MCP, A2A ni CLI', async () => {
  await preparado(GOLFO, ['ALFA'])
  await preparado(CENTRO, ['GAMMA'])
  const proyectosDe = (d: Record<string, unknown> | null) => ((d?.['proyectos'] ?? []) as { proyecto: string }[]).map((p) => p.proyecto)
  assert.deepEqual(proyectosDe((await mcp(GOLFO, 'jira_metricas', { agrupacion: 'proyecto' })).datos), ['ALFA'])
  assert.deepEqual(proyectosDe((await mcp(CENTRO, 'jira_metricas', { agrupacion: 'proyecto' })).datos), ['GAMMA'])
  assert.deepEqual(proyectosDe((await mcp(CENTRO, 'jira_metricas', { agrupacion: 'proyecto', proyecto: 'ALFA' })).datos), [], 'pedir el proyecto del otro da cero filas')
  assert.deepEqual(proyectosDe((await a2a(GOLFO, 'plataforma.jira_metricas', { agrupacion: 'proyecto' })).datos), ['ALFA'])
  assert.deepEqual(proyectosDe((await a2a(CENTRO, 'plataforma.jira_metricas', { agrupacion: 'proyecto' })).datos), ['GAMMA'])
  const c = await cli(['jira-metricas', 'proyecto'], { T25_MCP: mcpUrl, T25_TOKEN: tok(CENTRO) })
  assert.equal(c.codigo, 0, c.errores)
  assert.deepEqual(proyectosDe(JSON.parse(c.salida) as Record<string, unknown>), ['GAMMA'])
  assert.equal((await mcp(GOLFO, 'jira_metricas', { agrupacion: 'proyecto', tenant: 't-centro' })).error, true, 'el tenant no es un argumento')
  assert.deepEqual((await mcp(CENTRO, 'jira_estado')).datos['proyectos'], ['GAMMA'])
  const norte: Quien = { tenant: 't-centro', sub: 'direccion@t-centro', roles: ['direccion'] }
  assert.deepEqual(proyectosDe((await mcp(norte, 'jira_metricas', { agrupacion: 'proyecto' })).datos), ['GAMMA'], 'dirección ve las de su tenant')
})

test('TAR-17 · RF-5, RF-40: ni la credencial ni un valor de Jira salen en trazas, bitácora ni respuestas que no son de métricas', async () => {
  const antes = spans.length
  const bitacora = Number((await base.consulta<{ n: string | null }>('select max(n) n from t25.bitacora'))[0]?.n ?? 0)
  const conectar = await mcp(GOLFO, 'jira_conectar', { aplicar: true })
  const v = await consiente(String(conectar.datos['url']))
  assert.equal((await fetch(`${webUrl}/jira/vuelta?${new URLSearchParams({ code: v.get('code') ?? '', state: v.get('state') ?? '' })}`, { headers: { cookie: await entraWeb('datos@t-golfo') } })).status, 200)
  const respuestas = [
    conectar.texto,
    (await mcp(GOLFO, 'jira_elegir_proyectos', { proyectos: ['ALFA', 'GAMMA'], aplicar: true })).texto,
    (await mcp(GOLFO, 'jira_actualizar', { aplicar: true })).texto,
    (await mcp(GOLFO, 'jira_estado')).texto,
    JSON.stringify(await a2a(GOLFO, 'plataforma.jira_estado')),
  ]
  await mcp(GOLFO, 'jira_metricas', { agrupacion: 'sprint' })
  await a2a(GOLFO, 'plataforma.jira_metricas', { agrupacion: 'etiqueta' })
  const [{ sobre } = { sobre: '' }] = await base.consulta<{ sobre: string }>("select sobre from t25_priv.jira_secretos where tenant_id = 't-golfo'")
  respuestas.push((await mcp(GOLFO, 'jira_desconectar', { aplicar: true, confirmadaPor: 'Bruno, admin de datos' })).texto)
  await Promise.all([obsMcp.vacia(), obsA2A.vacia(), obsWeb.vacia()])
  const trazas = JSON.stringify(spans.slice(antes))
  assert.ok(trazas.includes('jira_metricas'), 'las trazas se recogieron')
  const filas = JSON.stringify(await base.consulta('select accion, detalle from t25.bitacora where n > $1', [bitacora]))
  const constancias = JSON.stringify(await base.consulta('select * from t25.jira_constancias'))
  const j = juegoJira()
  const deJira = [
    ...j.proyectos.flatMap((p) => [p.key, p.name]), ...j.sprints.map((s) => s.name),
    ...new Set(j.tickets.flatMap((t) => [t.api.key, ...(t.api.fields['labels'] as string[])])),
    ...new Set(j.tickets.flatMap((t) => ['assignee', 'reporter'].flatMap((k) => { const u = t.api.fields[k] as { accountId: string; displayName: string; emailAddress: string } | null; return u ? [u.accountId, u.displayName, u.emailAddress] : [] }))),
    MARCA_TEXTO_LIBRE, sim.cloudId,
  ].filter((x) => !PROPIAS.has(x))
  const credencial = [...tokens, sobre, sim.cliente.secreto]
  assert.ok(credencial.length > 3 && deJira.length > 30)
  for (const x of [...credencial, ...deJira]) {
    assert.ok(!trazas.includes(x), `«${x.slice(0, 16)}» en las trazas`)
    assert.ok(!filas.includes(x), `«${x.slice(0, 16)}» en la bitácora`)
    assert.ok(!constancias.includes(x), `«${x.slice(0, 16)}» en las constancias`)
  }
  for (const x of credencial) for (const r of respuestas) assert.ok(!r.includes(x), `«${x.slice(0, 16)}» en una respuesta`)
})
