/**
 * Las superficies tal como CORREN (servidores reales en puertos efímeros, no las funciones sueltas):
 *   - N19 · ninguna deja salir el texto de una excepción: la tarea A2A cuyo ejecutor lanza, la web ante una cookie mal
 *     codificada, el IdP ante un cuerpo demasiado grande. La persona ve un texto fijo; en el A2A, el error t25 (código
 *     y traza), y la huella queda en la traza;
 *   - N20 · la Agent Card, el `serverInfo` del MCP remoto y el `scope` de las trazas anuncian la versión del paquete
 *     (`package.json`), no una escrita a mano.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { salaVacia } from '../../sala-a2a/dist/index.js'
import { creaLlaves } from '../dist/control/tokens.js'
import { leeSpans, servidorColector } from '../dist/obs/colector.js'
import { trazador } from '../dist/obs/traza.js'
import { servidorA2A } from '../dist/superficies/a2a.js'
import { servidorIdp } from '../dist/superficies/idp.js'
import { servidorMcpRemoto } from '../dist/superficies/mcp-remoto.js'
import { servidorWeb } from '../dist/superficies/web.js'
import { AUD, controlSembrado, EMISOR } from './_control.ts'

const VERSION = (JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json'), 'utf8')) as { version: string }).version
const RECURSO_A2A = 'http://127.0.0.1:7420/a2a'
// Un runtime que no existe: `fetch` lanza «fetch failed» DENTRO del ejecutor A2A, la excepción que el SDK copiaba al estado.
const SIN_RUNTIME = { url: 'http://127.0.0.1:1', secreto: 'prueba' }

const { base, llaves, token } = await controlSembrado()
const llave = (k: string) => (k === llaves.kid ? llaves.publica : null)
const abiertos: Server[] = []
after(() => { for (const s of abiertos) { s.closeAllConnections(); s.close() } })

async function escucha(s: Server): Promise<string> {
  abiertos.push(s)
  await new Promise<void>((r) => s.listen(0, '127.0.0.1', r))
  return `http://127.0.0.1:${(s.address() as AddressInfo).port}`
}

/** Un colector OTLP de mentira que guarda lo que recibe. */
async function colector(): Promise<{ url: string; spans: () => { scope: { version: string }; spans: { attributes: { key: string; value: { stringValue?: string } }[]; status: { code: number } }[] }[] }> {
  const recibidos: unknown[] = []
  const url = await escucha(createServer(async (req, res) => { let c = ''; for await (const x of req) c += x; recibidos.push(JSON.parse(c)); res.end('{}') }))
  return { url, spans: () => recibidos.flatMap((r) => (r as { resourceSpans: { scopeSpans: never[] }[] }).resourceSpans.flatMap((x) => x.scopeSpans)) }
}

test('N19 · A2A: si el ejecutor lanza, la tarea dice el error t25 (código y traza), nunca el texto de la excepción; la huella va a la traza', async () => {
  const col = await colector()
  const obs = trazador({ servicio: 't25-a2a', colector: col.url })
  const url = await escucha(servidorA2A({ base, emisor: EMISOR, recurso: RECURSO_A2A, llaveIdp: llave, firma: creaLlaves('tarjeta-prueba'), destino: () => SIN_RUNTIME, sala: { estado: salaVacia(), guarda: () => {} }, obs }))
  const r = (await (await fetch(`${url}/a2a`, { method: 'POST', headers: { 'content-type': 'application/json', 'A2A-Version': '1.0', authorization: `Bearer ${token('t-golfo', ['analista'], { aud: RECURSO_A2A })}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'SendMessage', params: { message: { messageId: 'm-n19', contextId: 'c', role: 'ROLE_USER', parts: [{ data: { skill: 'oraculo.oraculo_radiografia', datos: {} } }] } } }) })).json()) as { result?: { task?: TareaA2A } & TareaA2A; error?: unknown }
  const tarea = r.result?.task ?? r.result
  const texto = tarea?.status?.message?.parts?.[0]?.text ?? ''
  assert.equal(tarea?.status?.state, 'TASK_STATE_FAILED', JSON.stringify(r).slice(0, 300))
  assert.doesNotMatch(texto, /fetch failed|Agent execution error/, `salió el texto de la excepción: «${texto}»`)
  const m = /^(t25-[a-z]{3}-\d{3}) · traza ([0-9a-f]{32})$/.exec(texto)
  assert.ok(m, `el estado no es un error t25: «${texto}»`)
  await obs.vacia()
  const span = col.spans().flatMap((s) => s.spans).find((s) => s.attributes.some((a) => a.key === 't25.error.codigo' && a.value.stringValue === m[1]))
  assert.ok(span, 'el span no lleva el código del error')
  assert.equal(span.status.code, 2)
  assert.match(span.attributes.find((a) => a.key === 't25.error.huella')?.value.stringValue ?? '', /^[0-9a-f]{16}$/)
})

test('N19 · web: una cookie mal codificada da 500 con texto fijo, sin «URI malformed»', async () => {
  const url = await escucha(servidorWeb({ base, emisor: EMISOR, recursoMcp: AUD, origen: 'http://127.0.0.1:7430', llave }))
  const r = await fetch(`${url}/tablero`, { headers: { cookie: 't25s=%E0%A4%A' } })
  const cuerpo = await r.text()
  assert.equal(r.status, 500)
  assert.doesNotMatch(cuerpo, /URI|malformed/i, `salió el texto de la excepción: ${cuerpo}`)
  assert.match(cuerpo, /fallo interno/)
})

test('N19 · IdP: un cuerpo demasiado grande da 500 sin `detalle`', async () => {
  const url = await escucha(servidorIdp({ base, llaves, emisor: EMISOR, clientes: [], recursos: [AUD] }))
  const r = await fetch(`${url}/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=client_credentials&x=${'a'.repeat(70 * 1024)}` })
  const cuerpo = (await r.json()) as Record<string, unknown>
  assert.equal(r.status, 500)
  assert.deepEqual(cuerpo, { error: 'fallo interno' })
})

test('`vacia()` espera también el lote que el reloj ya tenía en vuelo: al volver, el colector lo guardó', async () => {
  // Un colector lento: anota que llegó la petición y tarda en guardarla. Antes, `vacia()` volvía con ese lote en vuelo
  // y quien cerraba el colector justo después lo perdía sin error (lo cazó el p95 del PRP-024, con comandos de ~0.5 s).
  let llego = false
  const guardados: unknown[] = []
  const url = await escucha(createServer(async (req, res) => {
    llego = true
    let c = ''
    for await (const x of req) c += x
    await new Promise((ok) => setTimeout(ok, 100))
    guardados.push(JSON.parse(c))
    res.end('{}')
  }))
  const obs = trazador({ servicio: 't25-prueba', colector: url, loteMs: 10 })
  await obs.span('cerrado', {}, async () => {})
  while (!llego) await new Promise((ok) => setTimeout(ok, 5))
  await obs.vacia()
  assert.equal(guardados.length, 1, '`vacia()` volvió con el lote del reloj todavía en vuelo')
})

test('el colector re-filtra al recibir: un atributo fuera de la lista blanca no llega al JSONL y se cuenta', async () => {
  // Nadie lo probaba (revisor fresco del PRP-024, P2): sin el filtro del colector, un trazador ajeno mete lo que quiera.
  const archivo = join(mkdtempSync(join(tmpdir(), 't25-colector-')), 'trazas.jsonl')
  const secreto = 's'.repeat(24)
  const col = servidorColector({ archivo, secreto })
  const url = await escucha(col)
  const span = { traceId: 'a'.repeat(32), spanId: 'b'.repeat(16), name: 'x', kind: 1, startTimeUnixNano: '1', endTimeUnixNano: '2', status: { code: 1 },
    attributes: [{ key: 't25.tenant', value: { stringValue: 't-golfo' } }, { key: 'cliente.nombre', value: { stringValue: 'CANARIO-COLECTOR' } }] }
  const r = await fetch(`${url}/v1/traces`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-t25-colector': secreto },
    body: JSON.stringify({ resourceSpans: [{ resource: { attributes: [{ key: 'service.name', value: { stringValue: 'ajeno' } }] }, scopeSpans: [{ spans: [span] }] }] }) })
  assert.equal(r.status, 200)
  assert.deepEqual(leeSpans(archivo).map((s) => s.attributes.map((a) => a.key)), [['t25.tenant']])
  assert.ok(!readFileSync(archivo, 'utf8').includes('CANARIO-COLECTOR'))
  assert.equal(col.descartados(), 1)
})

test('N20 · la Agent Card servida, el serverInfo del MCP remoto y el scope de las trazas dicen la versión del paquete', async () => {
  const col = await colector()
  const obs = trazador({ servicio: 't25-mcp-remoto', colector: col.url })
  const a2a = await escucha(servidorA2A({ base, emisor: EMISOR, recurso: RECURSO_A2A, llaveIdp: llave, firma: creaLlaves('tarjeta-prueba'), destino: () => SIN_RUNTIME, sala: { estado: salaVacia(), guarda: () => {} } }))
  const card = (await (await fetch(`${a2a}/.well-known/agent-card.json`)).json()) as { version?: string }
  assert.equal(card.version, VERSION, 'Agent Card')
  const mcp = await escucha(servidorMcpRemoto({ base, emisor: EMISOR, recurso: AUD, llave, destino: () => SIN_RUNTIME, obs }))
  const r = (await (await fetch(`${mcp}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token('t-golfo', ['analista'])}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'prueba', version: '0' } } }) })).json()) as { result?: { serverInfo?: { version?: string } } }
  assert.equal(r.result?.serverInfo?.version, VERSION, `serverInfo del MCP remoto: ${JSON.stringify(r).slice(0, 200)}`)
  await obs.vacia()
  const scopes = col.spans().map((s) => s.scope.version)
  assert.ok(scopes.length > 0, 'el trazador no exportó nada')
  assert.deepEqual([...new Set(scopes)], [VERSION], 'scope de las trazas')
})

interface TareaA2A { readonly status?: { readonly state?: string; readonly message?: { readonly parts?: readonly { readonly text?: string }[] } } }
