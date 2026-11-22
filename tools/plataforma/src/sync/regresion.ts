/**
 * Regresión de conducta del tenant (capa A, en pequeño): preguntas fijas a la versión nueva, con lo que su respuesta
 * TIENE que cumplir. No compara texto (el texto puede mejorar), compara conducta: responde sin error, cita, la cadena
 * del Oráculo sigue íntegra, el catálogo trae las métricas de las doradas y la cifra por herramienta es la dorada.
 */
import type { DoradasTenant } from '../semantica/doradas.js'

export interface Sondeable { ejecuta(nombre: string, args: Record<string, unknown>): Promise<{ content: { text: string }[]; isError?: boolean }> }
export interface ResultadoRegresion { readonly ok: boolean; readonly casos: { id: string; ok: boolean; detalle: string }[]; readonly fallas: string[] }

const json = (t: string): unknown => { try { return JSON.parse(t) } catch { return null } }

interface Caso { readonly id: string; readonly herramienta: string; readonly args: Record<string, unknown>; readonly cumple: (r: unknown, texto: string) => string | null }

function casos(d: DoradasTenant): Caso[] {
  return [
    { id: 'oraculo.radiografia.cadena_integra', herramienta: 'oraculo_radiografia', args: {}, cumple: (r) => (JSON.stringify(r).includes('"integra":true') ? null : 'la cadena SHA-256 no está íntegra') },
    { id: 'oraculo.preguntar.responde_con_cita', herramienta: 'oraculo_preguntar', args: { pregunta: '¿Qué dice la política de descuentos?' }, cumple: (_r, t) => (/COM-0\d/.test(t) ? null : 'la respuesta no cita la regla COM-0x') },
    { id: 'oraculo.sql.documentos', herramienta: 'oraculo_sql', args: { sql: 'select count(*) n from documentos' }, cumple: (_r, t) => (/"n":\s*[1-9]/.test(t) ? null : 'sin documentos ingeridos') },
    { id: 'estudio.catalogo.trae_doradas', herramienta: 'listar_metricas', args: {}, cumple: (r) => (['ventas_netas', 'pedidos', 'ticket_promedio'].every((m) => JSON.stringify(r).includes(`"nombre":"${m}"`)) ? null : 'al catálogo le falta una métrica de las doradas') },
    {
      id: 'estudio.consulta.dorada_ventas_2026', herramienta: 'consultar_metricas', args: { metricas: ['ventas_netas'], periodo: { desde: '2026-01', hasta: '2026-09' } },
      cumple: (_r, t) => {
        const esperado = d.esperadas['ventas_2026']!
        const num = [...t.matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0])).find((n) => Math.abs(n - esperado) <= 1e-6 * Math.abs(esperado))
        return num !== undefined ? null : `la herramienta no devuelve la dorada ventas_2026 (${esperado})`
      },
    },
  ]
}

export async function regresion(rt: Sondeable, d: DoradasTenant): Promise<ResultadoRegresion> {
  const out: { id: string; ok: boolean; detalle: string }[] = []
  for (const c of casos(d)) {
    const r = await rt.ejecuta(c.herramienta, c.args)
    const texto = r.content.map((x) => x.text).join('\n')
    const falla = r.isError ? `error: ${texto.slice(0, 200)}` : c.cumple(json(texto), texto)
    out.push({ id: c.id, ok: falla === null, detalle: falla ?? 'cumple' })
  }
  return { ok: out.every((x) => x.ok), casos: out, fallas: out.filter((x) => !x.ok).map((x) => `${x.id}: ${x.detalle}`) }
}
