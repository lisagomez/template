/**
 * Cliente A2A de demostración: lee la Agent Card, prueba que sin credencial no entra (401), encarga un documental y
 * sigue la Task por GetTask hasta que espera la aprobación humana (o falla). El secreto se lee de un archivo.
 * Uso: node scripts/documental/cliente-a2a.ts <base> <archivo-credencial> '<encargo-json>' [segundos-entre-consultas]
 */
import { readFile } from 'node:fs/promises'
import { A2A_PROTOCOL_VERSION, A2A_VERSION_HEADER } from '@a2a-js/sdk'

const [base = 'http://localhost:3000', archivo = '', encargo = '{}', cada = '30'] = process.argv.slice(2)
const secreto = (await readFile(archivo, 'utf8')).trim()
const url = `${base}/api/documental/a2a`
const rpc = (cuerpo: unknown, auth = true) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', [A2A_VERSION_HEADER]: A2A_PROTOCOL_VERSION, ...(auth ? { authorization: `Bearer ${secreto}` } : {}) }, body: JSON.stringify(cuerpo) })
const t = () => new Date().toISOString().slice(11, 19)
type Res = { result?: { task?: { id: string; status: { state: string; message?: { parts?: Array<{ text?: string }> } }; artifacts?: Array<{ parts?: Array<{ data?: unknown }> }> }; id?: string; status?: { state: string; message?: { parts?: Array<{ text?: string }> } }; artifacts?: Array<{ parts?: Array<{ data?: unknown }> }> }; error?: { code: number; message: string } }

const card = await fetch(`${base}/api/documental/a2a/.well-known/agent-card.json`).then((r) => r.json()) as { name: string; skills: Array<{ id: string }>; supportedInterfaces: Array<{ url: string }> }
console.log(`${t()} card: ${card.name} · skill ${card.skills[0]?.id} · ${card.supportedInterfaces[0]?.url}`)
const sin = await rpc({ jsonrpc: '2.0', id: 0, method: 'GetTask', params: { id: 'nada-123' } }, false)
console.log(`${t()} sin credencial: HTTP ${sin.status} ${JSON.stringify(await sin.json())}`)
const env = await rpc({ jsonrpc: '2.0', id: 1, method: 'SendMessage', params: { message: { messageId: crypto.randomUUID(), role: 'ROLE_USER', parts: [{ data: JSON.parse(encargo) }] } } })
const r0 = await env.json() as Res
const id = r0.result?.task?.id
console.log(`${t()} SendMessage: HTTP ${env.status} task ${id} · ${r0.result?.task?.status.state} · ${r0.result?.task?.status.message?.parts?.[0]?.text ?? JSON.stringify(r0.error)}`)
if (!id) process.exit(1)
let previo = ''
for (;;) {
  await new Promise((ok) => setTimeout(ok, Number(cada) * 1000))
  const r = await (await rpc({ jsonrpc: '2.0', id: 2, method: 'GetTask', params: { id } })).json() as Res
  const task = r.result?.task ?? r.result
  const estado = task?.status?.state ?? 'desconocido'
  const texto = task?.status?.message?.parts?.[0]?.text ?? ''
  if (`${estado}|${texto}` !== previo) console.log(`${t()} GetTask: ${estado} · ${texto}`)
  previo = `${estado}|${texto}`
  if (/INPUT_REQUIRED|COMPLETED|FAILED|CANCELED|REJECTED/.test(estado)) {
    console.log(`${t()} artefacto: ${JSON.stringify(task?.artifacts?.[0]?.parts?.[0]?.data ?? null)}`)
    break
  }
}
