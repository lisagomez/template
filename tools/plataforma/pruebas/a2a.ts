/**
 * La tarea larga `plataforma.aplicar_solucion` por el frente A2A real, contra un runtime de mentira que cuenta cuántas
 * veces se ejecuta un paso de mantenimiento (= cuántas veces se aplica):
 *   - una aprobación se aplica UNA vez, aunque el agente vuelva dos veces a la vez sobre la tarea (revisor fresco,
 *     2026-11-25: con dos peticiones simultáneas se aplicaba dos veces);
 *   - la aprobación va atada a su tarea: la de una tarea no sirve para otra;
 *   - tras reiniciar el frente, la tarea en memoria se pierde y nada se aplica (riesgo 4, aceptado: falla cerrado);
 *   - si el paso corre pero su respuesta no se puede leer, la aplicación queda en el grafo como interrumpida.
 */
import './_entorno.ts'
import assert from 'node:assert/strict'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { after, test } from 'node:test'
import { salaVacia } from '../../sala-a2a/dist/index.js'
import { emiteCredencial } from '../dist/control/plano.js'
import { creaLlaves } from '../dist/control/tokens.js'
import { RUNBOOKS } from '../dist/grafo/runbooks.js'
import { servidorA2A } from '../dist/superficies/index.js'
import { controlSembrado, EMISOR } from './_control.ts'

const RECURSO = 'http://127.0.0.1:7420/a2a'
const T = 't-golfo'
const { base, llaves, token } = await controlSembrado()
const abiertos: Server[] = []
after(() => { for (const s of abiertos) { s.closeAllConnections(); s.close() } })
const escucha = async (s: Server) => { abiertos.push(s); await new Promise<void>((r) => s.listen(0, '127.0.0.1', r)); return `http://127.0.0.1:${(s.address() as AddressInfo).port}` }

let aplicaciones = 0
let respuestaRota = false
const destino = { secreto: 'prueba', url: await escucha(createServer(async (req, res) => {
  let c = ''; for await (const x of req) c += x
  // El paso tarda: así las dos peticiones a la vez se solapan de verdad.
  if (req.url === '/mantenimiento') { aplicaciones++; await new Promise((r) => setTimeout(r, 150)); res.end(respuestaRota ? '<html>error</html>' : '{"ok":true}'); return }
  const nombre = (JSON.parse(c) as { params: { name: string } }).params.name
  res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { content: [{ text: nombre === 'oraculo_sql' ? '{"n": 12}' : 'COM-01' }] } }))
})) }
const sala = { estado: salaVacia(), guarda: () => {} }
const frente = () => escucha(servidorA2A({ base, emisor: EMISOR, recurso: RECURSO, llaveIdp: (k) => (k === llaves.kid ? llaves.publica : null), firma: creaLlaves('tarjeta-a2a'), destino: () => destino, sala }))
const cred = await emiteCredencial(base, { tenant: T, tipo: 'agente', sujeto: 'agente-prueba', alcance: ['datos:leer', 'cambio:proponer'], caduca: new Date(Date.now() + 3_600_000) })
const agente = token(T, ['agente'], { aud: RECURSO, tipo: 'agente', jti: cred.id, sub: 'agente-prueba' })
const persona = token(T, ['aprobador'], { aud: RECURSO, sub: `aprobador@${T}` })

type Tarea = { id?: string; status?: { state?: string }; artifacts?: { parts?: { data?: { mensaje?: string } }[] }[] }
type Respuesta = { result?: { task?: Tarea } & Tarea; error?: { message: string } }
let n = 0
async function envia(url: string, taskId?: string): Promise<{ r: Respuesta; t: Tarea | undefined }> {
  const message = { messageId: `m-${++n}`, contextId: 'c', role: 'ROLE_USER', ...(taskId ? { taskId } : {}), parts: [{ data: { skill: 'plataforma.aplicar_solucion', datos: { huella: RUNBOOKS[0]!.huella } } }] }
  const r = (await (await fetch(`${url}/a2a`, { method: 'POST', headers: { 'content-type': 'application/json', 'A2A-Version': '1.0', authorization: `Bearer ${agente}` }, body: JSON.stringify({ jsonrpc: '2.0', id: n, method: 'SendMessage', params: { message } }) })).json()) as Respuesta
  return { r, t: r.result?.task ?? r.result }
}
async function aprueba(url: string, t: Tarea | undefined): Promise<void> {
  const mensaje = t?.artifacts?.[0]?.parts?.[0]?.data?.mensaje
  const r = await fetch(`${url}/sala/decide`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${persona}` }, body: JSON.stringify({ mensaje, accion: 'aprobar' }) })
  assert.equal(r.status, 200, `la sala no aceptó la aprobación del mensaje ${mensaje}`)
}
const enGrafo = async () => (await base.consulta<{ n: number }>("select count(*)::int n from t25.grafo where clase = 'nodo' and tipo = 'aplicacion'"))[0]!.n

test('una aprobación se aplica UNA vez aunque el agente vuelva dos veces a la vez sobre la tarea', async () => {
  const url = await frente()
  const { t } = await envia(url)
  assert.equal(t?.status?.state, 'TASK_STATE_INPUT_REQUIRED')
  await aprueba(url, t)
  const [antes, grafoAntes] = [aplicaciones, await enGrafo()]
  const [a, b] = await Promise.all([envia(url, t!.id), envia(url, t!.id)])
  assert.equal(aplicaciones - antes, 1, 'el runtime recibió el paso más de una vez')
  assert.equal((await enGrafo()) - grafoAntes, 1, 'el grafo registra más de una aplicación')
  assert.deepEqual([a.t?.status?.state, b.t?.status?.state], ['TASK_STATE_COMPLETED', 'TASK_STATE_COMPLETED'])
})

test('la aprobación de una tarea no sirve para otra, y tras reiniciar el frente nada se aplica', async () => {
  let url = await frente()
  const uno = await envia(url); await aprueba(url, uno.t)
  const dos = await envia(url)
  const antes = aplicaciones
  // La tarea `dos` no tiene aprobación propia: la de `uno` no le sirve (va atada a taskId y sha256 del plan).
  assert.equal((await envia(url, dos.t!.id)).t?.status?.state, 'TASK_STATE_INPUT_REQUIRED')
  url = await frente() // reinicio: las tareas y los planes en memoria se pierden; la sala, no
  assert.match((await envia(url, uno.t!.id)).r.error?.message ?? '', /Task not found/)
  assert.equal(aplicaciones, antes, 'se aplicó algo sin su tarea')
})

test('si el paso corre pero su respuesta no se puede leer, queda en el grafo como aplicación interrumpida', async () => {
  const url = await frente()
  const { t } = await envia(url); await aprueba(url, t)
  const [antes, grafoAntes] = [aplicaciones, await enGrafo()]
  respuestaRota = true
  try {
    const r = await envia(url, t!.id)
    // El agente recibe el error t25 de siempre (N19), no el texto de la excepción.
    assert.equal(r.t?.status?.state, 'TASK_STATE_FAILED')
  } finally { respuestaRota = false }
  assert.equal(aplicaciones - antes, 1, 'el paso no llegó al runtime')
  assert.equal((await enGrafo()) - grafoAntes, 1, 'el paso corrió y el grafo no lo registra (revisor fresco, 2026-11-25)')
  const [v] = await base.consulta<{ datos: { ok: boolean; interrumpida?: boolean } }>("select datos from t25.grafo where clase = 'nodo' and tipo = 'verificacion' order by n desc limit 1")
  assert.deepEqual([v?.datos.ok, v?.datos.interrumpida], [false, true])
})
