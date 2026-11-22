/**
 * Leer las superficies tal como CORREN, no como dicen los archivos: el `tools/list` de un servidor MCP por stdio
 * (spawn real + JSON-RPC) y el `--help` de un CLI. La prueba de contrato compara esto con lo que genera el contrato.
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { HerramientaMcp } from './tipos.js'

export interface Proceso { readonly comando: string; readonly args: readonly string[]; readonly cwd?: string; readonly env?: Record<string, string> }

const casaTemporal = () => mkdtempSync(join(tmpdir(), 't25-casa-'))

/** Manda mensajes JSON-RPC por stdin y devuelve las respuestas con `id`, en orden. Corta a los `ms` milisegundos. */
export function rpcStdio(p: Proceso, mensajes: readonly Record<string, unknown>[], ms = 15000): Promise<Record<string, unknown>[]> {
  return new Promise((resolve, reject) => {
    const hijo = spawn(p.comando, [...p.args], { cwd: p.cwd, env: { ...process.env, ORACULO_HOME: casaTemporal(), ...p.env }, stdio: ['pipe', 'pipe', 'ignore'] })
    const respuestas: Record<string, unknown>[] = []
    const esperadas = mensajes.filter((m) => 'id' in m).length
    let buffer = ''
    const reloj = setTimeout(() => { hijo.kill(); reject(new Error(`sin respuesta en ${ms} ms (${respuestas.length}/${esperadas})`)) }, ms)
    hijo.stdout.on('data', (d: Buffer) => {
      buffer += d.toString('utf8')
      let i: number
      while ((i = buffer.indexOf('\n')) >= 0) {
        const linea = buffer.slice(0, i).trim()
        buffer = buffer.slice(i + 1)
        if (!linea) continue
        try { const r = JSON.parse(linea) as Record<string, unknown>; if ('id' in r) respuestas.push(r) } catch { /* no es JSON-RPC */ }
        if (respuestas.length >= esperadas) { clearTimeout(reloj); hijo.kill(); resolve(respuestas) }
      }
    })
    hijo.on('error', (e) => { clearTimeout(reloj); reject(e) })
    for (const m of mensajes) hijo.stdin.write(`${JSON.stringify(m)}\n`)
  })
}

const INICIO = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't25-prueba-de-contrato', version: '0.1.0' } } }

/** El `tools/list` que anuncia de verdad un servidor MCP por stdio. */
export async function toolsListReal(p: Proceso): Promise<Partial<HerramientaMcp>[]> {
  const r = await rpcStdio(p, [INICIO, { jsonrpc: '2.0', method: 'notifications/initialized' }, { jsonrpc: '2.0', id: 2, method: 'tools/list' }])
  const lista = (r.find((x) => x.id === 2)?.result as { tools?: Partial<HerramientaMcp>[] } | undefined)?.tools
  if (!lista) throw new Error('el servidor no respondió tools/list')
  return lista
}

/** La salida de un CLI (stdout + stderr): la ayuda, tal cual la ve quien la pide. */
export function salidaCli(p: Proceso): string {
  const r = spawnSync(p.comando, [...p.args], { cwd: p.cwd, env: { ...process.env, ORACULO_HOME: casaTemporal(), ...p.env }, encoding: 'utf8' })
  return `${r.stdout ?? ''}${r.stderr ?? ''}`
}
