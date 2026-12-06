/**
 * Trazas OpenTelemetry de punta a punta, sin dependencias: contexto W3C (`traceparent`), spans con las convenciones
 * GenAI (`invoke_agent`, `chat`, `execute_tool`) y MCP (`mcp.method.name`), exportados por OTLP/HTTP JSON a un colector.
 * No es el SDK oficial a propósito: el núcleo y el tenant en su red no cargan dependencias; el protocolo sí es el
 * estándar, así que cualquier backend OTLP lo recibe. Las convenciones GenAI/MCP están en estado Development: se PINEA
 * su versión en `schemaUrl` y en `telemetry.semconv.version`.
 *
 * Contenido APAGADO por diseño: un atributo que no está en la lista blanca se descarta EN LA FUENTE (y se cuenta). Ni
 * argumentos, ni respuestas, ni prompts, ni cifras: si algo así llega a un span, el colector lo vuelve a tirar.
 */
import { AsyncLocalStorage } from 'node:async_hooks'
import { randomBytes } from 'node:crypto'
import { VERSION_PLATAFORMA } from '../contratos/plataforma.js'

export const SEMCONV = '1.37.0'
export const SCHEMA_URL = `https://opentelemetry.io/schemas/${SEMCONV}`

export type Atributo = string | number | boolean
const PERMITIDOS = [/^t25\./, /^gen_ai\.(operation\.name|tool\.name|request\.model|response\.model|usage\.(input|output)_tokens|agent\.name|provider\.name)$/, /^mcp\.(method\.name|protocol\.version)$/, /^(http\.(request\.method|response\.status_code|route)|server\.address|error\.type|db\.system\.name|db\.operation\.name|rpc\.system)$/]
export const permitido = (k: string) => PERMITIDOS.some((p) => p.test(k))

export interface SpanVivo { readonly traceId: string; readonly spanId: string; atributos(a: Record<string, Atributo | null | undefined>): void; error(tipo: string): void }
export interface Obs { span<T>(nombre: string, atributos: Record<string, Atributo | null | undefined>, fn: (cabeceras: Record<string, string>, s: SpanVivo) => Promise<T>, o?: { padre?: string | null; tipo?: 1 | 2 | 3 }): Promise<T> }

const NULO: SpanVivo = { traceId: '', spanId: '', atributos() {}, error() {} }
export const sinObs: Obs = { span: (_n, _a, fn) => fn({}, NULO) }

export interface SpanOtlp { traceId: string; spanId: string; parentSpanId?: string; name: string; kind: number; startTimeUnixNano: string; endTimeUnixNano: string; attributes: { key: string; value: Record<string, unknown> }[]; status: { code: number; message?: string } }

const valor = (v: Atributo) => (typeof v === 'number' ? (Number.isInteger(v) ? { intValue: String(v) } : { doubleValue: v }) : typeof v === 'boolean' ? { boolValue: v } : { stringValue: v })

export function leeTraceparent(h: string | null | undefined): { traceId: string; spanId: string } | null {
  const m = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/.exec(h ?? '')
  return m && !/^0+$/.test(m[1]!) ? { traceId: m[1]!, spanId: m[2]! } : null
}

export interface OpcionesTrazador { readonly servicio: string; readonly colector: string | null; readonly secreto?: string; readonly recurso?: Record<string, Atributo>; readonly loteMs?: number }

/** Un trazador: spans en contexto asíncrono, lote al colector por OTLP/HTTP JSON. `colector: null` = no exporta. */
export function trazador(o: OpcionesTrazador): Obs & { descartados(): number; vacia(): Promise<void> } {
  const ctx = new AsyncLocalStorage<{ traceId: string; spanId: string }>()
  let lote: SpanOtlp[] = []
  let descartados = 0
  const enVuelo = new Set<Promise<void>>()
  const envia = (): void => {
    if (!o.colector || !lote.length) { lote = []; return }
    const spans = lote; lote = []
    const recurso = { 'service.name': o.servicio, 'telemetry.semconv.version': SEMCONV, ...o.recurso }
    const cuerpo = { resourceSpans: [{ resource: { attributes: Object.entries(recurso).map(([key, v]) => ({ key, value: valor(v) })) }, scopeSpans: [{ scope: { name: 't25.plataforma', version: VERSION_PLATAFORMA }, schemaUrl: SCHEMA_URL, spans }] }] }
    const p = fetch(`${o.colector}/v1/traces`, { method: 'POST', headers: { 'content-type': 'application/json', ...(o.secreto ? { 'x-t25-colector': o.secreto } : {}) }, body: JSON.stringify(cuerpo) }).then(() => undefined, () => { /* la traza nunca tumba la petición */ })
    enVuelo.add(p)
    void p.finally(() => enVuelo.delete(p))
  }
  /** Manda el lote y espera también los que el reloj ya tenía en vuelo: al volver, cada span cerrado llegó o falló. */
  const vacia = async () => { envia(); await Promise.all(enVuelo) }
  const reloj = setInterval(envia, o.loteMs ?? 500)
  reloj.unref()
  return {
    descartados: () => descartados,
    vacia,
    async span(nombre, atributos, fn, op = {}) {
      const externo = op.padre !== undefined ? leeTraceparent(op.padre) : null
      const padre = externo ?? ctx.getStore() ?? null
      const traceId = padre?.traceId ?? randomBytes(16).toString('hex')
      const spanId = randomBytes(8).toString('hex')
      const attrs = new Map<string, Atributo>()
      const pon = (a: Record<string, Atributo | null | undefined>) => { for (const [k, v] of Object.entries(a)) { if (v === null || v === undefined) continue; if (permitido(k)) attrs.set(k, v); else descartados++ } }
      pon(atributos)
      let estado: SpanOtlp['status'] = { code: 1 }
      const vivo: SpanVivo = { traceId, spanId, atributos: pon, error: (tipo) => { attrs.set('error.type', tipo); estado = { code: 2, message: tipo } } }
      const inicio = process.hrtime.bigint(); const t0 = BigInt(Date.now()) * BigInt(1_000_000)
      try {
        return await ctx.run({ traceId, spanId }, () => fn({ traceparent: `00-${traceId}-${spanId}-01` }, vivo))
      } catch (e) { vivo.error(e instanceof Error ? e.name : 'Error'); throw e } finally {
        const fin = t0 + (process.hrtime.bigint() - inicio)
        lote.push({ traceId, spanId, ...(padre ? { parentSpanId: padre.spanId } : {}), name: nombre, kind: op.tipo ?? 1, startTimeUnixNano: String(t0), endTimeUnixNano: String(fin), attributes: [...attrs].map(([key, v]) => ({ key, value: valor(v) })), status: estado })
      }
    },
  }
}
