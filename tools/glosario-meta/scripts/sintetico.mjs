#!/usr/bin/env node
/**
 * Datos SINTÉTICOS con la forma de Insights (`level=ad`, `time_increment=1`): una fila por anuncio y día, con los
 * campos que la capa del Estudio agrega. Nada sale de una cuenta real: no hay token ni llamada a Meta.
 *
 * Determinista (semilla fija): la huella de cada CSV queda en `capa/datos.json` y `pruebas/capa.ts` exige que el
 * generador la reproduzca. El alcance diario viene en la fila, como lo daría Meta en ese nivel, y la capa NO lo expone
 * como métrica sumable (no es aditivo).
 *
 *   node tools/glosario-meta/scripts/sintetico.mjs [--escribe]    → capa/seeds/*.csv (+ datos.json con --escribe)
 */
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const CAPA = join(import.meta.dirname, '..', 'capa')
export const DESDE = Date.UTC(2026, 8, 1) // 2026-09-01
export const DIAS = 91 // hasta 2026-11-30

function prng(semilla) {
  let a = semilla >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** Cuatro campañas, una por objetivo: cada una mide un TIPO de resultado distinto (no se mezclan). */
export const CAMPANAS = [
  { id: 'c1', nombre: 'Ventas - Catalogo', objetivo: 'OUTCOME_SALES', resultado: 'purchase', presupuesto: 900, ctr: 0.013, cpm: 95, conv: 0.035, ticket: 780 },
  { id: 'c2', nombre: 'Mensajes - WhatsApp', objetivo: 'OUTCOME_ENGAGEMENT', resultado: 'onsite_conversion.messaging_conversation_started_7d', presupuesto: 450, ctr: 0.017, cpm: 60, conv: 0.12, ticket: 0 },
  { id: 'c3', nombre: 'Clientes potenciales - Formulario', objetivo: 'OUTCOME_LEADS', resultado: 'lead', presupuesto: 350, ctr: 0.011, cpm: 70, conv: 0.08, ticket: 0 },
  { id: 'c4', nombre: 'Trafico - Sitio', objetivo: 'OUTCOME_TRAFFIC', resultado: 'landing_page_view', presupuesto: 250, ctr: 0.021, cpm: 45, conv: 0.6, ticket: 0 },
]

const COLUMNAS = ['fila_id', 'date_start', 'campaign_id', 'adset_id', 'ad_id', 'ad_name', 'attribution_setting', 'spend', 'impressions', 'reach', 'clicks', 'inline_link_clicks', 'outbound_clicks', 'landing_page_views', 'purchases', 'purchase_value', 'leads', 'messaging_conversations_started', 'thruplays', 'result_type', 'results']

export function genera() {
  const azar = prng(20261204)
  const filas = []
  for (const c of CAMPANAS) {
    for (const k of [1, 2]) {
      const fuerza = k === 1 ? 1.15 : 0.85
      for (let d = 0; d < DIAS; d++) {
        const fecha = new Date(DESDE + d * 86_400_000).toISOString().slice(0, 10)
        const ruido = () => 0.75 + azar() * 0.5
        const temporada = 1 + 0.25 * Math.sin((d / DIAS) * Math.PI) // sube a mitad del periodo
        const spend = Math.round((c.presupuesto / 2) * fuerza * ruido() * temporada * 100) / 100
        const impressions = Math.round((spend / c.cpm) * 1000 * ruido())
        const reach = Math.round(impressions / (1.2 + azar() * 0.9))
        const clicks = Math.round(impressions * c.ctr * 1.6 * fuerza * ruido())
        const inline = Math.min(clicks, Math.round(impressions * c.ctr * fuerza * ruido()))
        const outbound = Math.round(inline * (0.8 + azar() * 0.15))
        const lpv = Math.round(outbound * (0.7 + azar() * 0.2))
        const conv = (base) => Math.floor(base * c.conv * fuerza * ruido() + azar())
        const purchases = c.resultado === 'purchase' ? conv(lpv) : 0
        const purchaseValue = purchases ? Math.round(purchases * c.ticket * ruido() * 100) / 100 : 0
        const leads = c.resultado === 'lead' ? conv(inline) : 0
        const mensajes = c.resultado.includes('messaging') ? conv(inline) : 0
        const thruplays = Math.round(impressions * 0.04 * ruido())
        const resultados = { purchase: purchases, lead: leads, landing_page_view: lpv }[c.resultado] ?? mensajes
        filas.push([`${c.id}-a${k}-${fecha}`, fecha, c.id, `${c.id}-s${k}`, `${c.id}-a${k}`, `${c.nombre} / anuncio ${k}`, '7d_click_1d_view', spend.toFixed(2), impressions, reach, clicks, inline, outbound, lpv, purchases, purchaseValue.toFixed(2), leads, mensajes, thruplays, c.resultado, resultados])
      }
    }
  }
  const csv = (cols, fs) => `${cols.join(',')}\n${fs.map((f) => f.map((x) => (String(x).includes(',') ? `"${x}"` : x)).join(',')).join('\n')}\n`
  return {
    'insights_anuncio_dia.csv': csv(COLUMNAS, filas),
    'campanas.csv': csv(['campaign_id', 'campaign_name', 'objective', 'result_type'], CAMPANAS.map((c) => [c.id, c.nombre, c.objetivo, c.resultado])),
  }
}

export const huella = (t) => `sha256:${createHash('sha256').update(t).digest('hex')}`

if (process.argv[1] && import.meta.filename === process.argv[1]) {
  const archivos = genera()
  mkdirSync(join(CAPA, 'seeds'), { recursive: true })
  for (const [n, t] of Object.entries(archivos)) writeFileSync(join(CAPA, 'seeds', n), t)
  const datos = { _que_es: 'Huella de los CSV sintéticos que genera scripts/sintetico.mjs (semilla fija). pruebas/capa.ts exige que el generador la reproduzca.', archivos: Object.fromEntries(Object.entries(archivos).map(([n, t]) => [n, { filas: t.trim().split('\n').length - 1, huella: huella(t) }])) }
  const ruta = join(CAPA, 'datos.json')
  const previo = existsSync(ruta) ? readFileSync(ruta, 'utf8') : null
  const nuevo = `${JSON.stringify(datos, null, 1)}\n`
  if (process.argv.includes('--escribe')) writeFileSync(ruta, nuevo)
  else if (previo !== nuevo) { console.error('✗ los CSV no reproducen capa/datos.json (corre con --escribe si el cambio es a propósito)'); process.exit(1) }
  for (const [n, x] of Object.entries(datos.archivos)) console.log(`▸ ${n}: ${x.filas} filas · ${x.huella}`)
}
