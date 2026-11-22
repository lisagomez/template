#!/usr/bin/env node
/**
 * El proceso del runtime de un tenant. Dos modos:
 *   --stdio            MCP por stdio: el agente del cliente en su máquina (Claude, Codex, Gemini). Los datos no salen.
 *   --puerto <n|0>     HTTP interno en 127.0.0.1 con secreto (`T25_SECRETO_INTERNO`): lo usan el vigilante de SLO y
 *                      el MCP remoto de la pool. Nunca se expone: no autentica personas, solo al componente de al lado.
 * Lee la ranura de `actual.json` (o `--ranura`), su `release.json` (cuántos procesos de MetricFlow) y el config del tenant.
 */
import { createServer } from 'node:http'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { join } from 'node:path'
import { timingSafeEqual } from 'node:crypto'
import type { Release } from '../release/manifiesto.js'
import { enRanura, leeActual, rutas } from '../sync/ranuras.js'
import { atiendeMcp, type Peticion } from './rpc.js'
import { abreRuntime } from './tenant.js'
import { trazador } from '../obs/traza.js'
import { OPERACIONES, reconstruyeIndice } from './mantenimiento.js'
import { clasificaError, errorVisible } from '../obs/errores.js'

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : undefined }
const dirTenant = arg('tenant')
if (!dirTenant) { console.error('falta --tenant <dir>'); process.exit(2) }
const ranura = arg('ranura') ?? (() => { const a = leeActual(dirTenant); if (!a) { console.error('el tenant no tiene release instalado'); process.exit(3) } return rutas(dirTenant).ranura(a.version) })()
const rel = JSON.parse(readFileSync(enRanura(ranura).release, 'utf8')) as Release
const dirTableros = rutas(dirTenant).tableros
const tableros = existsSync(dirTableros) ? Object.fromEntries(readdirSync(dirTableros).filter((a) => a.endsWith('.json')).map((a) => [a.slice(0, -5), JSON.parse(readFileSync(join(dirTableros, a), 'utf8'))])) : {}
const tenantId = dirTenant.replace(/\/$/, '').split('/').pop() ?? ''
const obs = trazador({ servicio: 't25-runtime', colector: process.env['T25_COLECTOR'] && process.env['T25_COLECTOR_SECRETO'] ? process.env['T25_COLECTOR'] : null, secreto: process.env['T25_COLECTOR_SECRETO'] ?? '', recurso: { 't25.tenant': arg('tenant')!.split('/').pop() ?? '', 't25.release': rel.version } })
const rt = await abreRuntime(ranura, { obs, datos: arg('datos') ?? rutas(dirTenant).datos, procesos: Number(arg('procesos') ?? rel.runtime.metricflow.procesos), tableros, corte: '2026-09' })
const info = { nombre: `t25-tenant`, version: rel.version }

const cierra = async () => { await rt.cierra(); process.exit(0) }
process.on('SIGTERM', () => void cierra())
process.on('SIGINT', () => void cierra())

if (process.argv.includes('--stdio')) {
  const rl = createInterface({ input: process.stdin })
  // Las respuestas en vuelo se esperan al cerrar stdin: un cliente que manda todo y cierra no pierde ninguna.
  const enVuelo = new Set<Promise<void>>()
  rl.on('line', (l) => {
    if (!l.trim()) return
    let p: Peticion
    try { p = JSON.parse(l) as Peticion } catch { process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } })}\n`); return }
    const t = atiendeMcp(rt, p, info).then((r) => { if (r) process.stdout.write(`${JSON.stringify(r)}\n`) }).finally(() => enVuelo.delete(t))
    enVuelo.add(t)
  })
  rl.on('close', () => { void Promise.all(enVuelo).then(cierra) })
} else {
  const secreto = Buffer.from(process.env['T25_SECRETO_INTERNO'] ?? '')
  if (secreto.length < 16) { console.error('T25_SECRETO_INTERNO ausente o corto: el HTTP interno no arranca sin él'); process.exit(2) }
  const servidor = createServer(async (req, res) => {
    const dado = Buffer.from(String(req.headers['x-t25-interno'] ?? ''))
    const autorizado = dado.length === secreto.length && timingSafeEqual(dado, secreto)
    if (req.url === '/salud') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, version: rel.version, pid: process.pid })); return }
    if (autorizado && req.method === 'POST' && req.url === '/mantenimiento') {
      // Lista cerrada de operaciones: un runbook pide una de estas, nunca un comando libre.
      let c = ''; for await (const x of req) c += x
      const op = String((JSON.parse(c) as { op?: unknown }).op ?? '')
      if (!(OPERACIONES as readonly string[]).includes(op)) { res.writeHead(400); res.end(JSON.stringify({ error: `operación desconocida: ${op}` })); return }
      const r = await obs.span(`mantenimiento ${op}`, { 't25.operacion': op, 't25.tenant': tenantId }, async () => reconstruyeIndice(enRanura(ranura).oraculoDb), { padre: String(req.headers['traceparent'] ?? ''), tipo: 2 })
      res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, op, ...r })); return
    }
    if (!autorizado || req.method !== 'POST' || req.url !== '/mcp') { res.writeHead(autorizado ? 404 : 401); res.end(); return }
    let cuerpo = ''
    for await (const c of req) cuerpo += c
    const p = JSON.parse(cuerpo) as Peticion & { params?: { name?: unknown } }
    const herramienta = String(p.params?.name ?? '')
    const r = await obs.span(p.method === 'tools/call' ? `execute_tool ${herramienta}` : `mcp ${String(p.method)}`, { 'gen_ai.operation.name': p.method === 'tools/call' ? 'execute_tool' : null, 'gen_ai.tool.name': herramienta || null, 'mcp.method.name': String(p.method), 't25.release': rel.version, 't25.tenant': tenantId }, async (_c, s) => {
      const x = await atiendeMcp(rt, p, info)
      const res2 = x?.['result'] as { isError?: boolean; content?: { text: string }[] } | undefined
      if (res2?.isError) {
        // El error que verá la persona: código, huella y traza. La huella va al grafo de soluciones.
        const c = clasificaError(herramienta, res2.content?.[0]?.text ?? '')
        const e = errorVisible(c.area, c.n, herramienta, res2.content?.[0]?.text ?? '', s.traceId)
        s.error(e.codigo)
        s.atributos({ 't25.error.codigo': e.codigo, 't25.error.huella': e.huella })
        return { ...x, result: { ...res2, _meta: { error: e } } }
      }
      return x
    }, { padre: String(req.headers['traceparent'] ?? ''), tipo: 2 })
    res.writeHead(r ? 200 : 202, { 'content-type': 'application/json' })
    res.end(r ? JSON.stringify(r) : '')
  })
  servidor.listen(Number(arg('puerto') ?? 0), '127.0.0.1', () => {
    const a = servidor.address()
    process.stdout.write(`${JSON.stringify({ listo: typeof a === 'object' && a ? a.port : null, version: rel.version, pid: process.pid })}\n`)
  })
}
