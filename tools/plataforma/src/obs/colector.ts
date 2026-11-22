/**
 * El colector local (OTLP/HTTP JSON, `/v1/traces`): recibe spans, vuelve a aplicar la lista blanca (defensa en
 * profundidad: lo que un emisor mal hecho mande de más, se tira y se cuenta), los guarda en JSONL y arma el árbol de
 * una traza. En modo `agregado` (el del tenant en su red) no guarda spans: solo conteos, duraciones y huellas, que son
 * lo único que sube al laboratorio (C4).
 */
import { timingSafeEqual } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { dirname } from 'node:path'
import { cuerpo, json } from '../superficies/http.js'
import { permitido, type SpanOtlp } from './traza.js'

export interface Guardado extends SpanOtlp { readonly servicio: string }

/**
 * `secreto`: quien manda spans tiene que traerlo en `x-t25-colector` (hallazgo del revisor fresco: sin él, cualquiera en
 * la máquina sembraba incidentes en el grafo de cualquier tenant). Un cuerpo inválido es un 400, nunca una caída: el
 * colector comparte proceso con el IdP, el MCP y el A2A del laboratorio.
 */
export function servidorColector(o: { archivo: string; modo?: 'completo' | 'agregado'; secreto: string }): Server & { descartados: () => number } {
  // Un secreto vacío comparado con una cabecera vacía da «igual»: sin secreto de verdad, el colector no arranca (revisor).
  if (o.secreto.length < 16) throw new Error('el colector necesita un secreto de 16+ caracteres')
  mkdirSync(dirname(o.archivo), { recursive: true })
  let descartados = 0
  const s = createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/v1/traces') return json(res, 404, {})
    const dado = Buffer.from(String(req.headers['x-t25-colector'] ?? '')); const esperado = Buffer.from(o.secreto)
    if (dado.length !== esperado.length || !timingSafeEqual(dado, esperado)) return json(res, 401, { error: 'sin el secreto del colector' })
    let d
    try { d = JSON.parse(await cuerpo(req, 8 * 1024 * 1024)) as { resourceSpans: { resource: { attributes: { key: string; value: { stringValue?: string } }[] }; scopeSpans: { spans: SpanOtlp[] }[] }[] }
    } catch { return json(res, 400, { error: 'cuerpo OTLP inválido' }) }
    try { escribe(d) } catch { return json(res, 400, { error: 'cuerpo OTLP con forma inesperada' }) }
    json(res, 200, { partialSuccess: {} })
  })
  /** Un JSON válido con forma inesperada tumbaba el proceso (revisor): cualquier fallo de forma es un 400 arriba. */
  function escribe(d: { resourceSpans?: { resource: { attributes: { key: string; value: { stringValue?: string } }[] }; scopeSpans: { spans: SpanOtlp[] }[] }[] }): void {
    for (const rs of d.resourceSpans ?? []) {
      const servicio = rs.resource.attributes.find((a) => a.key === 'service.name')?.value.stringValue ?? 'desconocido'
      for (const ss of rs.scopeSpans) for (const sp of ss.spans) {
        const limpios = sp.attributes.filter((a) => (permitido(a.key) ? true : (descartados++, false)))
        const fila = o.modo === 'agregado'
          ? { servicio, name: sp.name, traceId: sp.traceId, ms: Number(BigInt(sp.endTimeUnixNano) - BigInt(sp.startTimeUnixNano)) / 1e6, status: sp.status.code }
          : { ...sp, attributes: limpios, servicio }
        appendFileSync(o.archivo, `${JSON.stringify(fila)}\n`)
      }
    }
  }
  return Object.assign(s, { descartados: () => descartados })
}

export function leeSpans(archivo: string): Guardado[] {
  return existsSync(archivo) ? readFileSync(archivo, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l) as Guardado) : []
}

const attr = (s: Guardado, k: string) => { const v = s.attributes.find((a) => a.key === k)?.value; return v ? Object.values(v)[0] : undefined }

/** El árbol de una traza, indentado: servicio, span, duración y atributos clave. */
export function arbol(spans: readonly Guardado[], traceId: string): string {
  const de = spans.filter((s) => s.traceId === traceId)
  const hijos = (id: string | undefined) => de.filter((s) => s.parentSpanId === id).sort((a, b) => (BigInt(a.startTimeUnixNano) < BigInt(b.startTimeUnixNano) ? -1 : 1))
  const ids = new Set(de.map((s) => s.spanId))
  const raices = de.filter((s) => !s.parentSpanId || !ids.has(s.parentSpanId))
  const out: string[] = []
  const pinta = (s: Guardado, n: number) => {
    const ms = (Number(BigInt(s.endTimeUnixNano) - BigInt(s.startTimeUnixNano)) / 1e6).toFixed(1)
    const claves = ['gen_ai.operation.name', 'gen_ai.tool.name', 'mcp.method.name', 't25.tenant', 'gen_ai.request.model', 'db.system.name', 'error.type'].map((k) => [k, attr(s, k)]).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${String(k).split('.').pop()}=${v}`)
    out.push(`${'  '.repeat(n)}└ [${s.servicio}] ${s.name} · ${ms} ms${claves.length ? ` · ${claves.join(' ')}` : ''}${s.status.code === 2 ? ' · ERROR' : ''}`)
    for (const h of hijos(s.spanId)) pinta(h, n + 1)
  }
  for (const r of raices) pinta(r, 0)
  return out.join('\n')
}
