#!/usr/bin/env node
/**
 * L2 · cita o no entra: la prueba de que cada cita del glosario está LITERAL en la página que dice. Baja cada URL
 * citada (variante `.md` de developers.facebook.com, HTML, o Chromium sin sesión para el Centro de ayuda, que es un
 * cascarón JS), la normaliza (espacios, comillas tipográficas, marcas de markdown) y busca cada cita; una cita con
 * recortes «…» se busca por fragmentos, en orden. El resultado (`fuentes/citas.json`) es lo que lee `pruebas/l2-cita.ts`
 * sin red: el verde no depende de la palabra del extractor.
 *
 * Solo lee documentación pública: nada de graph.facebook.com ni tokens.
 *
 *   node tools/glosario-meta/scripts/verifica-citas.mjs [--solo <url>]
 */
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { DIMENSIONES, GLOSARIO } from '../dist/index.js'

const HERR = join(import.meta.dirname, '..')
const SALIDA = join(HERR, 'fuentes', 'citas.json')
const UA = 'Mozilla/5.0 (compatible; glosario-meta/0.1; lectura de documentacion publica)'

/** Lo que se compara: sin marcas, con espacios y comillas normalizados. */
export function normaliza(t) {
  // Primero las entidades (el markdown de Meta trae `&lt;br&gt;` escapado) y después las etiquetas.
  return t
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&#x27;/g, "'").replace(/&#123;/g, '{').replace(/&#125;/g, '}')
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d))).replace(/&amp;/g, '&')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[‘’ʼ]/g, "'").replace(/[“”]/g, '"').replace(/[‐‑‒–—]/g, '-').replace(/ /g, ' ')
    .replace(/\\([_*[\]()#.!-])/g, '$1').replace(/[*`]/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    // Cursivas de markdown (`_texto_`), sin tocar los nombres de campo con guion bajo.
    .replace(/(?<![\w])_(?=\S)(.+?)(?<=\S)_(?![\w])/g, '$1')
    .replace(/\s+/g, ' ').replace(/ ([.,;:!?)])/g, '$1').replace(/\( /g, '(').replace(/ ?- ?/g, '-').trim().toLowerCase()
}

/** ¿Está la cita en el texto? Los recortes («…» o «...») se buscan como fragmentos en orden. */
export function contiene(pagina, cita) {
  const frags = normaliza(cita).split(/\s*(?:…|\.\.\.)\s*/).map((f) => f.trim()).filter((f) => f.length > 0)
  let desde = 0
  for (const f of frags) {
    const i = pagina.indexOf(f, desde)
    if (i < 0) return false
    desde = i + f.length
  }
  return frags.length > 0
}

export function citasDelGlosario() {
  const porUrl = new Map()
  const mete = (c) => { if (!c) return; if (!porUrl.has(c.url)) porUrl.set(c.url, new Set()); porUrl.get(c.url).add(c.texto) }
  for (const e of GLOSARIO) { mete(e.definicion); mete(e.formula?.cita); mete(e.agregacionCita); mete(e.vigencia.cita) }
  for (const d of DIMENSIONES) { mete(d.definicion); mete(d.metricasCita); mete(d.combinableCita); mete(d.sinNivelCita) }
  return porUrl
}

async function bajaTexto(url) {
  const r = await fetch(url, { headers: { 'user-agent': UA } })
  return { ok: r.ok, estado: r.status, texto: r.ok ? await r.text() : '' }
}

let navegador = null
async function renderiza(url) {
  if (!navegador) {
    const require = createRequire(join(HERR, '..', '..', 'package.json'))
    navegador = await require('playwright').chromium.launch()
  }
  const p = await navegador.newPage({ locale: 'en-US', userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' })
  try {
    const r = await p.goto(url, { waitUntil: 'networkidle', timeout: 60_000 })
    await p.waitForTimeout(1500)
    // El Centro de ayuda esconde texto en acordeones: se abren todos antes de leer.
    for (let k = 0; k < 3; k++) {
      const n = await p.$$eval('[aria-expanded="false"]', (els) => { els.forEach((e) => e.click()); return els.length }).catch(() => 0)
      if (!n) break
      await p.waitForTimeout(800)
    }
    return { ok: (r?.status() ?? 0) < 400, estado: r?.status() ?? 0, texto: await p.evaluate(() => document.body?.innerText ?? '') }
  } finally { await p.close() }
}

export async function cierraNavegador() { await navegador?.close(); navegador = null }

/** La página como texto normalizado y cómo se leyó. developers: la URL tal cual y su `.md`; el Centro de ayuda: navegador. */
export async function lee(url) {
  const u = new URL(url)
  const partes = []
  let como = 'html'
  if (/(^|\.)facebook\.com$/.test(u.hostname) && u.hostname !== 'developers.facebook.com' && u.pathname.startsWith('/business/help')) { partes.push(await renderiza(url)); como = 'navegador' }
  else {
    partes.push(await bajaTexto(url))
    if (u.hostname === 'developers.facebook.com' && !u.pathname.endsWith('.md')) {
      const md = new URL(url); md.pathname = `${md.pathname.replace(/\/$/, '')}.md`
      const r = await bajaTexto(md.toString()).catch(() => ({ ok: false, texto: '' }))
      if (r.ok) { partes.push(r); como = 'html+md' }
    }
    if (!partes.some((x) => x.ok)) { partes.push(await renderiza(url)); como = 'navegador' }
  }
  const crudo = partes.filter((x) => x.ok).map((x) => x.texto).join('\n')
  return { como, estado: partes.map((x) => x.estado).join('/'), crudo, texto: normaliza(crudo) }
}

async function principal() {
  const solo = process.argv.includes('--solo') ? process.argv[process.argv.indexOf('--solo') + 1] : null
  const previo = existsSync(SALIDA) ? JSON.parse(readFileSync(SALIDA, 'utf8')) : { paginas: {} }
  const porUrl = citasDelGlosario()
  const paginas = solo ? { ...previo.paginas } : {}
  let malas = 0
  for (const [url, citas] of [...porUrl].sort(([a], [b]) => a.localeCompare(b))) {
    // Con --solo, las demás páginas se quedan como estaban; una que nunca se verificó no entra hasta que se la lea.
    if (solo && url !== solo) { if (!paginas[url] && previo.paginas[url]) paginas[url] = previo.paginas[url]; continue }
    let pagina
    try { pagina = await lee(url) } catch (e) { pagina = { como: 'error', estado: e.message, crudo: '', texto: '' } }
    const lista = [...citas].sort().map((texto) => ({ texto, encontrada: contiene(pagina.texto, texto) }))
    malas += lista.filter((c) => !c.encontrada).length
    paginas[url] = { como: pagina.como, estado: String(pagina.estado), huella: `sha256:${createHash('sha256').update(pagina.crudo).digest('hex')}`, citas: lista }
    console.log(`${lista.every((c) => c.encontrada) ? '✓' : '✗'} ${url} (${pagina.como} ${pagina.estado}) ${lista.filter((c) => c.encontrada).length}/${lista.length}`)
    for (const c of lista.filter((x) => !x.encontrada)) console.log(`    NO ESTÁ: «${c.texto.slice(0, 140)}»`)
  }
  await cierraNavegador()
  // Solo las URLs que el glosario cita hoy: una página que ya nadie cita sale del registro.
  const vigentes = Object.fromEntries(Object.entries(paginas).filter(([u]) => porUrl.has(u)).sort(([a], [b]) => a.localeCompare(b)))
  writeFileSync(SALIDA, `${JSON.stringify({ _que_es: 'Cada cita del glosario buscada LITERAL en su página (scripts/verifica-citas.mjs). La lee pruebas/l2-cita.ts sin red.', consultado: new Date().toISOString().slice(0, 10), paginas: vigentes }, null, 1)}\n`)
  const total = Object.values(vigentes).reduce((s, p) => s + p.citas.length, 0)
  console.log(`▸ ${Object.keys(vigentes).length} páginas · ${total} citas · ${malas} sin encontrar`)
  process.exit(malas ? 1 : 0)
}

if (process.argv[1] && import.meta.filename === process.argv[1]) await principal()
