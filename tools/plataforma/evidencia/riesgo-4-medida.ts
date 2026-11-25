/**
 * Riesgo 4 del reporte (PRP-020, fase 10): las tareas A2A viven en memoria y la sala persiste en disco. ¿Qué pasa con
 * una aprobación de la sala cuya tarea se perdió al reiniciar el frente? ¿Se aplica dos veces, ninguna, o queda
 * huérfana? Esto MIDE, no arregla: corre el frente real (`servidorA2A`) dos veces sobre la misma sala en disco, con un
 * runtime de mentira que cuenta cuántas veces se ejecuta un paso de mantenimiento (= cuántas veces se aplica).
 *   node evidencia/riesgo-4-medida.ts   → el relato en stdout; código 1 si alguna comprobación no se cumple
 * Lo que NO puede medir: una caída del PROCESO a media aplicación. Aquí el «reinicio» es otro servidor en el mismo
 * proceso, y un `execute` en vuelo termina igual (revisor fresco, 2026-11-25).
 * Todo en 127.0.0.1, con el plano de control sembrado de las pruebas (tenants sintéticos).
 */
import '../pruebas/_entorno.ts'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { salaVacia, type EstadoSala } from '../../sala-a2a/dist/index.js'
import { emiteCredencial } from '../dist/control/plano.js'
import { creaLlaves } from '../dist/control/tokens.js'
import { RUNBOOKS } from '../dist/grafo/runbooks.js'
import type { Sala } from '../dist/superficies/a2a-solucion.js'
import { servidorA2A } from '../dist/superficies/index.js'
import { controlSembrado, EMISOR } from '../pruebas/_control.ts'

const RECURSO = 'http://127.0.0.1:7420/a2a'
const TENANT = 't-golfo'
const { base, llaves, token } = await controlSembrado()
const llave = (k: string) => (k === llaves.kid ? llaves.publica : null)
const firma = creaLlaves('tarjeta-medida')
const dir = mkdtempSync(join(tmpdir(), 't25-riesgo4-'))
const rutaSala = join(dir, 'sala.json')
const lineas: string[] = []
const di = (s: string) => { lineas.push(s); console.log(s) }
const fallos: string[] = []
const comprueba = (ok: boolean, que: string) => { di(`   ${ok ? '✓' : '✗'} ${que}`); if (!ok) fallos.push(que) }

/** La sala como en el laboratorio (`salaEnDisco`): se lee del archivo al arrancar y se reescribe al cambiar. */
const salaEnDisco = (): Sala => {
  const sala: Sala = { estado: existsSync(rutaSala) ? (JSON.parse(readFileSync(rutaSala, 'utf8')) as EstadoSala) : salaVacia(), guarda: () => writeFileSync(rutaSala, JSON.stringify(sala.estado)) }
  return sala
}

/** Un runtime de mentira: cuenta los pasos de mantenimiento y contesta lo que la verificación del runbook espera. */
let aplicaciones = 0
const runtime = createServer(async (req, res) => {
  let c = ''; for await (const x of req) c += x
  // El paso tarda, como uno de verdad: así dos peticiones a la vez se solapan (caso D).
  if (req.url === '/mantenimiento') { aplicaciones++; await new Promise((r) => setTimeout(r, 150)); res.end(JSON.stringify({ ok: true })); return }
  const nombre = (JSON.parse(c) as { params: { name: string } }).params.name
  res.end(JSON.stringify({ jsonrpc: '2.0', id: 1, result: { content: [{ text: nombre === 'oraculo_sql' ? '{"n": 12}' : 'COM-01: descuentos' }] } }))
})
const escucha = async (s: Server) => { await new Promise<void>((r) => s.listen(0, '127.0.0.1', r)); return `http://127.0.0.1:${(s.address() as AddressInfo).port}` }
const cierra = (s: Server) => new Promise<void>((r) => { s.closeAllConnections(); s.close(() => r()) })
const destino = { url: await escucha(runtime), secreto: 'medida' }

const arranca = async () => { const s = servidorA2A({ base, emisor: EMISOR, recurso: RECURSO, llaveIdp: llave, firma, destino: () => destino, sala: salaEnDisco() }); return { s, url: await escucha(s) } }

// El agente que pide la solución (credencial de agente con su alcance) y la persona que aprueba en la sala.
const cred = await emiteCredencial(base, { tenant: TENANT, tipo: 'agente', sujeto: 'agente-medida', alcance: ['datos:leer', 'cambio:proponer'], caduca: new Date(Date.now() + 3_600_000) })
const agente = token(TENANT, ['agente'], { aud: RECURSO, tipo: 'agente', jti: cred.id, sub: 'agente-medida' })
const persona = token(TENANT, ['aprobador'], { aud: RECURSO, sub: `aprobador@${TENANT}` })

type Respuesta = { result?: { task?: Tarea } & Tarea; error?: { code: number; message: string } }
type Tarea = { id?: string; status?: { state?: string; message?: { parts?: { text?: string }[] } }; artifacts?: { parts?: { data?: Record<string, unknown> }[] }[] }
let n = 0
async function envia(url: string, taskId?: string): Promise<Respuesta> {
  const message = { messageId: `m-${++n}`, contextId: 'c-medida', role: 'ROLE_USER', ...(taskId ? { taskId } : {}), parts: [{ data: { skill: 'plataforma.aplicar_solucion', datos: { huella: RUNBOOKS[0]!.huella } } }] }
  return (await (await fetch(`${url}/a2a`, { method: 'POST', headers: { 'content-type': 'application/json', 'A2A-Version': '1.0', authorization: `Bearer ${agente}` }, body: JSON.stringify({ jsonrpc: '2.0', id: n, method: 'SendMessage', params: { message } }) })).json()) as Respuesta
}
async function consulta(url: string, id: string): Promise<Respuesta> {
  return (await (await fetch(`${url}/a2a`, { method: 'POST', headers: { 'content-type': 'application/json', 'A2A-Version': '1.0', authorization: `Bearer ${agente}` }, body: JSON.stringify({ jsonrpc: '2.0', id: ++n, method: 'GetTask', params: { id } }) })).json()) as Respuesta
}
async function aprueba(url: string, mensaje: string): Promise<{ status: number; cuerpo: unknown }> {
  const r = await fetch(`${url}/sala/decide`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${persona}` }, body: JSON.stringify({ mensaje, accion: 'aprobar' }) })
  return { status: r.status, cuerpo: await r.json() }
}
const tarea = (r: Respuesta) => r.result?.task ?? r.result
const estado = (r: Respuesta) => r.error ? `error ${r.error.code}: ${r.error.message}` : `${tarea(r)?.status?.state} · ${tarea(r)?.status?.message?.parts?.[0]?.text ?? ''}`
const plan = (r: Respuesta) => tarea(r)?.artifacts?.[0]?.parts?.[0]?.data as { mensaje?: string; sha256?: string } | undefined
const sala = () => JSON.parse(readFileSync(rutaSala, 'utf8')) as EstadoSala
const resumenSala = () => { const s = sala(); return `${s.mensajes.length} mensaje(s), ${s.aprobaciones.length} aprobación(es)` }
const filasAplicacion = async () => (await base.consulta<{ a: string }>("select datos->>'aprobacion' a from t25.grafo where clase = 'nodo' and tipo = 'aplicacion'")).map((x) => x.a)
const aprobacionesAplicadas = async () => new Set(await filasAplicacion())
const aplicacionesEnGrafo = async () => (await filasAplicacion()).length

try {
  di('# Riesgo 4: una aprobación de la sala cuya tarea A2A se perdió al reiniciar')
  di('')
  di('## A. Aprobación DESPUÉS del reinicio')
  let a = await arranca()
  const r1 = await envia(a.url)
  const t1 = tarea(r1)?.id ?? ''; const p1 = plan(r1)
  di(`1. El agente pide aplicar_solucion → ${estado(r1)} (tarea ${t1.slice(0, 8)}, mensaje ${p1?.mensaje})`)
  await cierra(a.s); a = await arranca()
  di(`2. Reinicio del frente: tareas y planes pendientes en memoria se pierden; la sala en disco queda (${resumenSala()})`)
  const ap1 = await aprueba(a.url, p1?.mensaje ?? '')
  di(`3. Una persona aprueba el mensaje en la sala → HTTP ${ap1.status} ${JSON.stringify(ap1.cuerpo)} (${resumenSala()})`)
  const r2 = await envia(a.url, t1)
  di(`4. El agente vuelve sobre la MISMA tarea → ${estado(r2)}`)
  di(`5. GetTask de esa tarea → ${estado(await consulta(a.url, t1))}`)
  comprueba(aplicaciones === 0 && (await aplicacionesEnGrafo()) === 0, `la aprobación de una tarea perdida no se aplica (runtime ${aplicaciones}, grafo ${await aplicacionesEnGrafo()})`)
  const r3 = await envia(a.url)
  const t3 = tarea(r3)?.id ?? ''; const p3 = plan(r3)
  di(`6. El agente pide de nuevo (tarea nueva) → ${estado(r3)} (tarea ${t3.slice(0, 8)}, mensaje ${p3?.mensaje}, plan ${p3?.sha256?.slice(0, 12)})`)
  const r3b = await envia(a.url, t3)
  di(`7. El agente vuelve sobre la tarea nueva sin que nadie la apruebe (la aprobación del paso 3 es de otra tarea) → ${estado(r3b)}`)
  comprueba(tarea(r3b)?.status?.state === 'TASK_STATE_INPUT_REQUIRED' && aplicaciones === 0, 'la aprobación va atada a su tarea: la de otra no sirve')

  di('')
  di('## B. Aprobación ANTES del reinicio')
  const ap3 = await aprueba(a.url, p3?.mensaje ?? '')
  di(`1. Una persona aprueba el plan de la tarea ${t3.slice(0, 8)} → HTTP ${ap3.status}`)
  await cierra(a.s); a = await arranca()
  di('2. Reinicio del frente antes de que el agente vuelva')
  const r4 = await envia(a.url, t3)
  di(`3. El agente vuelve sobre esa tarea → ${estado(r4)}`)
  comprueba(aplicaciones === 0, `aprobar antes del reinicio tampoco aplica nada (runtime ${aplicaciones})`)

  di('')
  di('## C. Control sin reinicio, y la tarea ya terminada')
  const r5 = await envia(a.url); const t5 = tarea(r5)?.id ?? ''; const p5 = plan(r5)
  await aprueba(a.url, p5?.mensaje ?? '')
  const r6 = await envia(a.url, t5)
  di(`1. Pedir, aprobar y volver sin reiniciar → ${estado(r6)} · aplicaciones en el runtime: ${aplicaciones}`)
  comprueba(aplicaciones === 1, 'con su tarea viva, la aprobación se aplica una vez')
  const r7 = await envia(a.url, t5)
  di(`2. El agente vuelve OTRA VEZ sobre la tarea ya completada → ${estado(r7)} · aplicaciones en el runtime: ${aplicaciones}`)
  comprueba(aplicaciones === 1, 'una tarea terminada no se vuelve a aplicar')
  await cierra(a.s); a = await arranca()
  const r8 = await envia(a.url, t5)
  di(`3. Tras otro reinicio, sobre esa misma tarea → ${estado(r8)} · aplicaciones en el runtime: ${aplicaciones}`)
  comprueba(aplicaciones === 1, 'ni tras un reinicio')

  di('')
  di('## D. Dos peticiones A LA VEZ sobre la misma tarea aprobada')
  const r9 = await envia(a.url); const t9 = tarea(r9)?.id ?? ''
  await aprueba(a.url, plan(r9)?.mensaje ?? '')
  const antes = aplicaciones
  const [d1, d2] = await Promise.all([envia(a.url, t9), envia(a.url, t9)])
  di(`1. Una aprobación y dos vueltas simultáneas del agente → ${estado(d1)} | ${estado(d2)}`)
  comprueba(aplicaciones - antes === 1, `se aplica una vez, no dos (runtime +${aplicaciones - antes})`)

  const aplicadas = await aprobacionesAplicadas()
  const huerfanas = sala().aprobaciones.filter((x) => x.accion === 'aprobar' && !aplicadas.has(x.id))
  di('')
  di(`Sala al final: ${resumenSala()}; aprobaciones sin aplicación en el grafo: ${huerfanas.length} · aplicaciones en el grafo: ${aplicadas.size}`)
  comprueba(huerfanas.length === 2 && aplicadas.size === 2 && (await aplicacionesEnGrafo()) === 2, 'las dos aprobaciones de tareas perdidas quedan huérfanas; las otras dos, aplicadas una vez cada una (filas del grafo)')
  await cierra(a.s)
} finally {
  await cierra(runtime)
  rmSync(dir, { recursive: true, force: true })
}
di('')
di(fallos.length ? `✗ ${fallos.length} comprobación(es) no se cumplen` : '✓ todas las comprobaciones se cumplen')
if (fallos.length) process.exitCode = 1
