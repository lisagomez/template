/**
 * El vigilante de SLO tras aplicar: arranca el runtime de la ranura NUEVA en su propio proceso, le manda tráfico
 * sintético con concurrencia (lo que el preflight no hace) y mide tasa de error, p95 y la memoria del árbol de
 * procesos (el runtime + sus MetricFlow) contra el presupuesto de la celda. Si algo se quema, el sync revierte solo.
 */
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import type { Release } from '../release/manifiesto.js'

export interface Medicion { readonly solicitudes: number; readonly errores: number; readonly tasaError: number; readonly p95Ms: number; readonly memoriaMb: number; readonly procesos: number }
export interface Veredicto extends Medicion { readonly quemado: boolean; readonly motivos: string[]; readonly slo: Release['runtime']['slo']; readonly presupuestoMb: number }

/** RSS (MB) del árbol de un proceso: él y todos sus descendientes, leído de /proc. */
export function rssArbolMb(pid: number): { mb: number; procesos: number } {
  const hijos = new Map<number, number[]>()
  const rss = new Map<number, number>()
  for (const d of readdirSync('/proc').filter((x) => /^\d+$/.test(x))) {
    try {
      const st = readFileSync(`/proc/${d}/stat`, 'utf8')
      const ppid = Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1])
      hijos.set(ppid, [...(hijos.get(ppid) ?? []), Number(d)])
      const m = readFileSync(`/proc/${d}/status`, 'utf8').match(/VmRSS:\s+(\d+) kB/)
      rss.set(Number(d), m ? Number(m[1]) : 0)
    } catch { /* el proceso terminó mientras se leía */ }
  }
  let kb = 0; let n = 0
  const pila = [pid]
  while (pila.length) { const p = pila.pop()!; kb += rss.get(p) ?? 0; n++; pila.push(...(hijos.get(p) ?? [])) }
  return { mb: Math.round(kb / 1024), procesos: n }
}

const SONDAS = [
  { name: 'consultar_metricas', arguments: { metricas: ['ventas_netas'], agrupar: ['tienda__tienda_nombre'], periodo: { desde: '2026-01', hasta: '2026-09' } } },
  { name: 'consultar_metricas', arguments: { metricas: ['pedidos', 'ticket_promedio'], periodo: { desde: '2025-01', hasta: '2025-09' } } },
  { name: 'oraculo_radiografia', arguments: {} },
  { name: 'oraculo_preguntar', arguments: { pregunta: '¿Cuál es la política de descuentos?' } },
]

export interface RuntimeVivo { readonly url: string; readonly secreto: string; readonly pid: number; detiene(): void }

/** Arranca `servidor.js` de la ranura en HTTP interno y espera su línea de «listo». */
export function arrancaRuntime(dirTenant: string, ranura: string, entorno: Record<string, string> = {}): Promise<RuntimeVivo> {
  const secreto = randomBytes(24).toString('hex')
  const hijo = spawn(process.execPath, [join(ranura, 'productos', 'plataforma', 'dist', 'runtime', 'servidor.js'), '--tenant', dirTenant, '--ranura', ranura, '--puerto', '0'], { env: { ...process.env, ...entorno, T25_SECRETO_INTERNO: secreto }, stdio: ['ignore', 'pipe', 'pipe'] })
  return new Promise((ok, mal) => {
    let err = ''
    hijo.stderr.on('data', (d: Buffer) => { err += d.toString() })
    const rl = createInterface({ input: hijo.stdout })
    rl.once('line', (l) => { try { const m = JSON.parse(l) as { listo: number }; ok({ url: `http://127.0.0.1:${m.listo}`, secreto, pid: hijo.pid!, detiene: () => hijo.kill('SIGTERM') }) } catch { mal(new Error(`runtime: ${l}`)) } })
    hijo.once('exit', (c) => mal(new Error(`el runtime salió (${c}) antes de estar listo: ${err.slice(-600)}`)))
  })
}

async function llama(rt: RuntimeVivo, sonda: (typeof SONDAS)[number], id: number): Promise<{ ok: boolean; ms: number }> {
  const t = performance.now()
  try {
    const r = await fetch(`${rt.url}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-t25-interno': rt.secreto }, body: JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: sonda }), signal: AbortSignal.timeout(10000) })
    const j = (await r.json()) as { result?: { isError?: boolean }; error?: unknown }
    return { ok: r.ok && !j.error && !j.result?.isError, ms: performance.now() - t }
  } catch { return { ok: false, ms: performance.now() - t } }
}

/** Tráfico sintético: `rondas` × las sondas, `concurrencia` a la vez; la memoria se mide al final de cada ronda. */
export async function mide(rt: RuntimeVivo, o: { rondas: number; concurrencia: number }): Promise<Medicion> {
  const tiempos: number[] = []
  let errores = 0; let memoria = 0; let procesos = 0; let id = 0
  for (let r = 0; r < o.rondas; r++) {
    const lote = Array.from({ length: o.concurrencia }, (_, i) => llama(rt, SONDAS[(r + i) % SONDAS.length]!, ++id))
    for (const x of await Promise.all(lote)) { tiempos.push(x.ms); if (!x.ok) errores++ }
    const m = rssArbolMb(rt.pid)
    if (m.mb > memoria) { memoria = m.mb; procesos = m.procesos }
  }
  tiempos.sort((a, b) => a - b)
  return { solicitudes: tiempos.length, errores, tasaError: errores / Math.max(1, tiempos.length), p95Ms: Math.round(tiempos[Math.floor(0.95 * (tiempos.length - 1))] ?? 0), memoriaMb: memoria, procesos }
}

export function juzga(m: Medicion, slo: Release['runtime']['slo'], presupuestoMb: number): Veredicto {
  const motivos: string[] = []
  if (m.tasaError > slo.errorMax) motivos.push(`tasa de error ${(100 * m.tasaError).toFixed(1)} % > ${(100 * slo.errorMax).toFixed(1)} %`)
  if (slo.p95Ms !== null && m.p95Ms > slo.p95Ms) motivos.push(`p95 ${m.p95Ms} ms > ${slo.p95Ms} ms`)
  const tope = Math.min(slo.memoriaMb, presupuestoMb)
  if (m.memoriaMb > tope) motivos.push(`memoria ${m.memoriaMb} MB (${m.procesos} procesos) > presupuesto ${tope} MB de la celda`)
  return { ...m, quemado: motivos.length > 0, motivos, slo, presupuestoMb }
}
