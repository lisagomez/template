/**
 * Las consultas doradas del tenant: cifras que el tenant ya conoce y que un release no puede mover sin decir por qué.
 * El valor esperado se fija UNA vez, al dar de alta al tenant, con un conteo DIRECTO sobre sus CSV (`directo.py` del
 * Estudio: SQL propio, sin dbt ni marts), así que una coincidencia no puede venir de compartir un error de modelado.
 */
import { spawnSync } from 'node:child_process'
import { falloProceso } from '../base/proceso.js'
import type { ConsultaSemantica, Puerto } from './capa.js'

const P = (a: number) => ({ desde: `${a}-01`, hasta: `${a}-09` })

export interface DefDorada { readonly id: string; readonly texto: string; readonly consulta: ConsultaSemantica; readonly directo: string }

export const DORADAS: readonly DefDorada[] = [
  { id: 'ventas_2025', texto: 'Ventas netas ene–sep 2025', consulta: { metricas: ['ventas_netas'], periodo: P(2025) }, directo: 'ventas_2025' },
  { id: 'ventas_2026', texto: 'Ventas netas ene–sep 2026', consulta: { metricas: ['ventas_netas'], periodo: P(2026) }, directo: 'ventas_2026' },
  { id: 'margen_2026', texto: 'Margen bruto % ene–sep 2026', consulta: { metricas: ['margen_bruto_pct'], periodo: P(2026) }, directo: 'margen_2026' },
  { id: 'pedidos_2026', texto: 'Pedidos completados ene–sep 2026', consulta: { metricas: ['pedidos'], periodo: P(2026) }, directo: 'pedidos_2026' },
  { id: 'ticket_2026', texto: 'Ticket promedio ene–sep 2026', consulta: { metricas: ['ticket_promedio'], periodo: P(2026) }, directo: 'ticket_2026' },
  { id: 'ecommerce_2026', texto: 'Participación e-commerce % ene–sep 2026', consulta: { metricas: ['participacion_ecommerce_pct'], periodo: P(2026) }, directo: 'ecommerce_pct_2026' },
]

export interface DoradasTenant { readonly tenant: string; readonly datos: string; readonly fijadas: string; readonly esperadas: Record<string, number> }

/** Corre el conteo directo sobre los CSV del tenant con el Python pineado. */
export function conteoDirecto(python: string, directoPy: string, datos: string): Record<string, number> {
  const r = spawnSync(python, ['-I', directoPy, datos], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
  if (r.status !== 0) throw new Error(`directo.py falló: ${falloProceso(r, python)}`)
  return JSON.parse(r.stdout) as Record<string, number>
}

export function fijaDoradas(tenant: string, datos: string, huellaDatos: string, directo: Record<string, number>): DoradasTenant {
  const esperadas = Object.fromEntries(DORADAS.map((d) => {
    const v = directo[d.directo]
    if (typeof v !== 'number') throw new Error(`el conteo directo no trae ${d.directo}`)
    return [d.id, v]
  }))
  return { tenant, datos: huellaDatos, fijadas: new Date().toISOString(), esperadas }
}

export interface FilaDorada { readonly id: string; readonly texto: string; readonly esperado: number; readonly obtenido: number | null; readonly igual: boolean; readonly explicacion: string | null; readonly veredicto: 'igual' | 'explicada' | 'distinta' }

const valor = (r: { columnas: readonly string[]; filas: readonly (readonly unknown[])[] }, metrica: string): number | null => {
  const i = r.columnas.indexOf(metrica)
  const v = i >= 0 ? r.filas[0]?.[i] : null
  return typeof v === 'number' ? v : v === null || v === undefined ? null : Number(v)
}

/** Misma cifra (tolerancia relativa 1e-6) o diferencia explicada en el release; si no, `distinta` y el preflight para. */
export async function evaluaDoradas(puerto: Puerto, doradas: DoradasTenant, explicaciones: Readonly<Record<string, string>>): Promise<FilaDorada[]> {
  const filas: FilaDorada[] = []
  for (const d of DORADAS) {
    const esperado = doradas.esperadas[d.id]!
    let obtenido: number | null = null
    try { obtenido = valor(await puerto.consulta(d.consulta), d.consulta.metricas[0]!) } catch { obtenido = null }
    const igual = obtenido !== null && Math.abs(obtenido - esperado) <= 1e-6 * Math.max(1, Math.abs(esperado))
    const explicacion = explicaciones[d.id] ?? null
    filas.push({ id: d.id, texto: d.texto, esperado, obtenido, igual, explicacion, veredicto: igual ? 'igual' : explicacion ? 'explicada' : 'distinta' })
  }
  return filas
}
