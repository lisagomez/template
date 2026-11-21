/** JSON-RPC de MCP sobre un runtime: lo comparten el stdio local, el HTTP interno y el MCP remoto de la pool. */
import type { HerramientaMcp } from '../contrato/tipos.js'

export const VERSIONES_MCP = ['2026-07-28', '2025-06-18', '2025-03-26'] as const

export interface Ejecutor {
  herramientas(): readonly HerramientaMcp[]
  ejecuta(nombre: string, args: Record<string, unknown>): Promise<{ content: { type: 'text'; text: string }[]; isError?: boolean }>
}

export interface Peticion { readonly jsonrpc?: unknown; readonly id?: unknown; readonly method?: unknown; readonly params?: unknown }

const ok = (id: unknown, result: unknown) => ({ jsonrpc: '2.0', id, result })
const mal = (id: unknown, code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } })

/**
 * Atiende una petición. `visibles` limita lo que se anuncia Y lo que se ejecuta (el filtro por rol): una herramienta
 * que no está en `visibles` se responde igual que una que no existe.
 */
export async function atiendeMcp(e: Ejecutor, p: Peticion, info: { nombre: string; version: string }, visibles?: ReadonlySet<string>): Promise<Record<string, unknown> | null> {
  const metodo = String(p.method ?? '')
  const lista = e.herramientas().filter((h) => !visibles || visibles.has(h.name))
  if (metodo.startsWith('notifications/')) return null
  switch (metodo) {
    case 'initialize': {
      const pedida = String((p.params as { protocolVersion?: unknown } | undefined)?.protocolVersion ?? '')
      const version = (VERSIONES_MCP as readonly string[]).includes(pedida) ? pedida : VERSIONES_MCP[0]
      return ok(p.id, { protocolVersion: version, capabilities: { tools: { listChanged: false } }, serverInfo: { name: info.nombre, version: info.version } })
    }
    case 'ping': return ok(p.id, {})
    case 'tools/list': return ok(p.id, { tools: lista })
    case 'tools/call': {
      const params = (p.params ?? {}) as { name?: unknown; arguments?: unknown }
      const nombre = String(params.name ?? '')
      if (!lista.some((h) => h.name === nombre)) return mal(p.id, -32602, `herramienta desconocida: ${nombre}`)
      const args = params.arguments && typeof params.arguments === 'object' ? (params.arguments as Record<string, unknown>) : {}
      return ok(p.id, await e.ejecuta(nombre, args))
    }
    default: return mal(p.id, -32601, `método no soportado: ${metodo}`)
  }
}
