/**
 * F3 contra el laboratorio vivo: la Agent Card firmada (verificada con la llave publicada) y generada del contrato, el
 * A2A sin credencial, y el recorrido del grafo de soluciones en TRES tenants: error sembrado → huella → tarea A2A →
 * input-required → un agente intenta aprobar (no puede) → una persona aprueba en la sala → aplica → verifica → el
 * grafo aprende → con 3 tenants, regla candidata (borrador sin firmar). Lo ajeno por A2A: «no existe».
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { A2A_VERSION_HEADER, verifyAgentCardSignature } from '@a2a-js/sdk'
import { aSkills } from '../contrato/generadores.js'
import { llaveDeJwk } from '../control/tokens.js'
import { CONTRATOS } from '../contratos/index.js'
import { leeActual, enRanura, rutas } from '../sync/ranuras.js'
import { mcp, tokenDe, tokenDeAgente } from './cliente.js'
import { RECURSO_A2A, RECURSO_MCP } from './servidor.js'
import { dirDe, DIR_LAB, DIR_TOOLS } from './tenants.js'

type Tarea = { id: string; status: { state: string; message?: { parts: { text?: string }[] } }; artifacts?: { name: string; parts: { data: Record<string, unknown> }[] }[] }
const a2a = async (token: string | null, metodo: string, params: object) => {
  const r = await fetch(RECURSO_A2A, { method: 'POST', headers: { 'content-type': 'application/json', [A2A_VERSION_HEADER]: '1.0', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: metodo, params }) })
  const j = (await r.json()) as { result?: { task?: Tarea } & Tarea; error?: { message: string } }
  return { estado: r.status, tarea: (j.result?.task ?? j.result) as Tarea | undefined, error: j.error }
}
const envia = (token: string, datos: object, taskId?: string) => a2a(token, 'SendMessage', { message: { messageId: randomUUID(), contextId: 'ctx-soporte', role: 'ROLE_USER', ...(taskId ? { taskId } : {}), parts: [{ data: datos }] } })
const motivo = (t?: Tarea) => t?.status.message?.parts[0]?.text ?? ''
const art = (t: Tarea | undefined, n: string) => t?.artifacts?.find((a) => a.name === n)?.parts[0]?.data
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))
const lineas: string[] = []
const di = (s: string) => { lineas.push(s); console.log(s) }

const card = (await (await fetch('http://127.0.0.1:7420/.well-known/agent-card.json')).json()) as { skills: { id: string }[]; signatures: unknown[] }
const jwks = (await (await fetch('http://127.0.0.1:7420/.well-known/jwks.json')).json()) as { keys: Record<string, unknown>[] }
let firmaOk = true
try { await verifyAgentCardSignature(async () => llaveDeJwk(jwks.keys[0]!))(card as never) } catch { firmaOk = false }
let alteradaOk = true
try { await verifyAgentCardSignature(async () => llaveDeJwk(jwks.keys[0]!))({ ...card, skills: card.skills.slice(1) } as never) } catch { alteradaOk = false }
const esperadas = Object.values(CONTRATOS).flatMap((c) => aSkills(c)).map((s) => s.id).sort()
di(`Agent Card: ${card.signatures.length} firma(s) · verifica con la llave publicada: ${firmaOk ? 'sí' : 'NO'} · alterada verifica: ${alteradaOk ? 'SÍ (MAL)' : 'no'} · skills = contrato (${esperadas.length}): ${JSON.stringify(card.skills.map((s) => s.id).sort()) === JSON.stringify(esperadas) ? 'sí' : 'NO'} · incluye plataforma.aplicar_solucion: ${card.skills.some((s) => s.id === 'plataforma.aplicar_solucion')}`)
const sin = await a2a(null, 'SendMessage', {})
di(`A2A sin credencial: HTTP ${sin.estado}`)

const tareas: Record<string, string> = {}
for (const t of ['t-golfo', 't-centro', 't-norte']) {
  const dir = dirDe(t) // donde vive HOY (t-norte se movió a pool-1)
  const db = new DatabaseSync(enRanura(rutas(dir).ranura(leeActual(dir)!.version)).oraculoDb)
  db.exec('drop table if exists indice_busqueda'); db.close()
  const cred = JSON.parse(readFileSync(join(DIR_LAB, 'credenciales', `agente-soporte-${t}.json`), 'utf8')) as { id: string; secreto: string }
  const agMcp = (await tokenDeAgente(cred.id, cred.secreto, RECURSO_MCP)).token!
  const agA2a = (await tokenDeAgente(cred.id, cred.secreto, RECURSO_A2A)).token!
  const fallo = await mcp(RECURSO_MCP, agMcp, 'tools/call', { name: 'oraculo_preguntar', arguments: { pregunta: '¿Qué dice la política de descuentos?' } })
  const err = (fallo.cuerpo['result'] as { _meta?: { error?: { codigo: string; huella: string; traza: string; texto: string } } })?._meta?.error
  di(`\n── ${t} · falla sembrada (se pierde el índice FTS) → el agente ve: ${err?.texto} · huella ${err?.huella}`)
  await espera(3500)
  const r1 = await envia(agA2a, { skill: 'plataforma.aplicar_solucion', datos: { huella: err?.huella } })
  const plan = art(r1.tarea, 'plan') as { solucion: string; sha256: string; mensaje: string; ranking: { tenantsVerificados: number }[] } | undefined
  tareas[t] = r1.tarea!.id
  di(`  A2A SendMessage aplicar_solucion → ${r1.tarea?.status.state} · ${motivo(r1.tarea)} · propone ${plan?.solucion} (tenants verificados antes: ${plan?.ranking[0]?.tenantsVerificados ?? 0})`)
  const agenteDecide = await fetch('http://127.0.0.1:7420/sala/decide', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${agA2a}` }, body: JSON.stringify({ mensaje: plan?.mensaje, accion: 'aprobar' }) })
  di(`  el AGENTE intenta aprobar su propio plan en la sala → HTTP ${agenteDecide.status} · ${((await agenteDecide.json()) as { error?: string }).error}`)
  const r2 = await envia(agA2a, { skill: 'plataforma.aplicar_solucion', datos: { huella: err?.huella } }, r1.tarea!.id)
  di(`  el agente insiste sin aprobación → ${r2.tarea?.status.state} · ${motivo(r2.tarea)}`)
  const humano = await tokenDe(`aprobador@${t}`, RECURSO_A2A)
  const dec = (await (await fetch('http://127.0.0.1:7420/sala/decide', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${humano}` }, body: JSON.stringify({ mensaje: plan?.mensaje, accion: 'aprobar' }) })).json()) as { ok: boolean; id?: string }
  di(`  aprobador@${t} (persona) aprueba en la sala el plan ${plan?.sha256.slice(0, 12)} → ${dec.ok ? `aprobación ${dec.id}` : 'NO'}`)
  const r3 = await envia(agA2a, { skill: 'plataforma.aplicar_solucion', datos: { huella: err?.huella } }, r1.tarea!.id)
  const ap = art(r3.tarea, 'aplicacion') as { trace_id: string; sha256: string; aprobacion: string; decididaPor: string; resultado: string; verificaciones: { herramienta: string; ok: boolean }[]; reglasCandidatas: { solucion: string; tenants: number }[] } | undefined
  di(`  el agente vuelve → ${r3.tarea?.status.state} · trace_id ${ap?.trace_id} · sha256 ${ap?.sha256.slice(0, 12)} · aprobación ${ap?.aprobacion} de ${ap?.decididaPor} · ${ap?.resultado} (${ap?.verificaciones.map((v) => `${v.herramienta} ${v.ok ? '✓' : '✗'}`).join(', ')})${ap?.reglasCandidatas.length ? ` · REGLA CANDIDATA: ${ap.reglasCandidatas.map((x) => `${x.solucion} en ${x.tenants} tenants`).join(', ')}` : ''}`)
  const ok = await mcp(RECURSO_MCP, agMcp, 'tools/call', { name: 'oraculo_preguntar', arguments: { pregunta: '¿Qué dice la política de descuentos?' } })
  di(`  después: oraculo_preguntar → ${(ok.cuerpo['result'] as { isError?: boolean })?.isError ? 'sigue fallando' : 'responde con cita'}`)
}
const golfoA2a = (await tokenDeAgente(...(Object.values(JSON.parse(readFileSync(join(DIR_LAB, 'credenciales', 'agente-soporte-t-golfo.json'), 'utf8'))) as [string, string]), RECURSO_A2A)).token!
const ajena = await a2a(golfoA2a, 'GetTask', { id: tareas['t-centro'] })
di(`\nt-golfo pide por A2A la tarea de t-centro (${tareas['t-centro']}) → ${ajena.error?.message ?? 'LA VIO'}`)
mkdirSync(join(DIR_TOOLS, 'plataforma', 'evidencia'), { recursive: true })
writeFileSync(join(DIR_TOOLS, 'plataforma', 'evidencia', 'f3-a2a-grafo.txt'), `${lineas.join('\n')}\n`)
