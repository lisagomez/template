/**
 * §8.6 medido en EMULACIÓN local (Miniflare del wrangler pineado): el Oráculo en D1 por binding, una base por tenant.
 * Mide la latencia de `preguntar`, la búsqueda sin acentos, la fuga entre dos bases D1 (y entre prefijos de R2), el
 * Durable Object por tenant y declara el coste «por medir»: la emulación no factura, y una cifra inventada no entra.
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { binding, cargaD1, levantaBorde } from '../borde/index.js'
import { aJwk, firmaJwt } from '../control/tokens.js'
import { enRanura, leeActual, rutas } from '../sync/ranuras.js'
import { EMISOR_IDP, llavesIdp } from './idp-llaves.js'
import { DIR_EVIDENCIA, dirDe, TENANTS } from './tenants.js'

const AUD = 'http://127.0.0.1:7450/borde'
const T = ['t-golfo', 't-centro', 't-norte']
const l = llavesIdp()
const token = (t: string) => firmaJwt(l, { iss: EMISOR_IDP, sub: `analista@${t}`, aud: AUD, tenant: t, celda: TENANTS.find((x) => x.id === t)!.celda, roles: ['analista'], tipo: 'persona', exp: Math.floor(Date.now() / 1000) + 600 })
const borde = await levantaBorde({ tenants: T, jwks: { keys: [aJwk(l)] }, emisor: EMISOR_IDP, aud: AUD, persistencia: mkdtempSync(join(tmpdir(), 't25-borde-')) })
const out: string[] = []
const di = (s: string) => { out.push(s); console.log(s) }
try {
  for (const t of T) {
    const dir = dirDe(t) // t-norte se movió de celda (operación 9): su disco ya no está en `tenants/`
    const c = await cargaD1(await borde.d1(binding(t)), enRanura(rutas(dir).ranura(leeActual(dir)!.version)).oraculoDb)
    di(`D1 ${binding(t)} (por binding, no por la API REST) ← SQLite del Oráculo de ${t}: ${Object.entries(c).map(([k, v]) => `${k} ${v}`).join(' · ')}`)
  }
  const pregunta = (t: string, cuerpo: Record<string, unknown>, tok = token(t)) => borde.fetch('http://borde/preguntar', { method: 'POST', headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) }).then(async (r) => ({ estado: r.status, j: (await r.json()) as { impactos?: { titulo: string }[]; peticiones?: number; error?: string } }))
  di('\n| Tenant | p50 (ms) | p95 (ms) | n |\n|---|---|---|---|')
  for (const t of T) {
    const ms: number[] = []
    for (let i = 0; i < 40; i++) { const t0 = performance.now(); await pregunta(t, { pregunta: i % 2 ? '¿Qué dice la política de descuentos?' : 'conciliación de cancelaciones' }); ms.push(performance.now() - t0) }
    ms.sort((a, b) => a - b)
    di(`| ${t} | ${ms[19]!.toFixed(1)} | ${ms[37]!.toFixed(1)} | 40 |`)
  }
  const sinAcentos = await pregunta('t-golfo', { pregunta: 'conciliacion cancelaciones' })
  di(`\nFTS5 sin acentos: «conciliacion cancelaciones» → ${sinAcentos.j.impactos?.length} impactos; el primero: ${sinAcentos.j.impactos?.[0]?.titulo}`)
  const propia = await pregunta('t-golfo', { pregunta: 'GOLFO-7Q3' })
  const ajenas = await Promise.all(['CENTRO-4K8', 'NORTE-9M1'].map((k) => pregunta('t-golfo', { pregunta: k, tenant: 't-centro' })))
  di(`Fuga entre bases D1: t-golfo busca SU clave → ${propia.j.impactos?.length} · busca las de t-centro y t-norte (con "tenant":"t-centro" en el cuerpo) → ${ajenas.map((a) => a.j.impactos?.length).join(' · ')}`)
  const ajenoTok = await pregunta('t-golfo', { pregunta: 'x' }, token('t-golfo').replace(/.$/, (c) => (c === 'A' ? 'B' : 'A')))
  di(`Token con la firma alterada → HTTP ${ajenoTok.estado}`)
  await borde.fetch('http://borde/artefacto?nombre=radiografia.json', { method: 'PUT', headers: { authorization: `Bearer ${token('t-golfo')}` }, body: '{"sintetico":true}' })
  const listaCentro = (await (await borde.fetch('http://borde/artefactos', { headers: { authorization: `Bearer ${token('t-centro')}` } })).json()) as { claves: string[] }
  const listaGolfo = (await (await borde.fetch('http://borde/artefactos', { headers: { authorization: `Bearer ${token('t-golfo')}` } })).json()) as { claves: string[] }
  di(`R2 por prefijo del tenant: t-golfo ve ${JSON.stringify(listaGolfo.claves)} · t-centro ve ${JSON.stringify(listaCentro.claves)}`)
  const d1 = (await pregunta('t-centro', { pregunta: 'x' })).j.peticiones, d2 = (await pregunta('t-golfo', { pregunta: 'x' })).j.peticiones
  di(`Durable Object por tenant (contador de peticiones): t-centro ${d1} · t-golfo ${d2} — cada uno el suyo`)
  di('Coste por tenant: POR MEDIR — la emulación local no factura D1, Durable Objects ni R2; el paso a una cuenta real es una propuesta (CDC + AISIA), no una cifra.')
} finally { await borde.cierra() }
mkdirSync(DIR_EVIDENCIA, { recursive: true })
writeFileSync(join(DIR_EVIDENCIA, 'borde-8-6.md'), `${out.join('\n')}\n`)
