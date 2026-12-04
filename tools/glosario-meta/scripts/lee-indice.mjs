#!/usr/bin/env node
/**
 * La foto del enlace (L1): el índice de developers.facebook.com/docs (productos) y las secciones de cada `llms.txt`
 * que publica Meta, tal como estaban el día de la consulta. Es la REFERENCIA contra la que `pruebas/l1-enlace.ts`
 * exige que toda sección tenga fila en `fuentes/mapa.json` (cubierta o descartada con su motivo).
 *
 * Es el único script con red de la herramienta, y solo lee documentación pública: nada de graph.facebook.com ni
 * tokens. Las pruebas leen la foto, no la red.
 *
 *   node tools/glosario-meta/scripts/lee-indice.mjs            → reescribe fuentes/indice.json
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

const AQUI = import.meta.dirname
// Meta responde 400 a un User-Agent que no empieza por «Mozilla/5.0» (medido el 2026-12-04).
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; glosario-meta/0.1; lectura de documentacion publica)' }
const BASE = 'https://developers.facebook.com'
const limpia = (t) => t.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;|&#039;/g, "'").replace(/&quot;/g, '"')
const lee = async (url) => { const r = await fetch(url, { headers: UA }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.text() }

const html = await lee(`${BASE}/docs`)
const productos = new Map()
for (const m of html.matchAll(/class="_3els" href="([^"]+)"[^>]*>([^<]+)<\/a>/g)) {
  // Los enlaces externos pasan por l.facebook.com con una firma `h=` que cambia en cada lectura: se guarda el destino
  // real, sin firma ni parámetros de campaña, para que la foto sea estable.
  const crudo = limpia(m[1])
  const real = crudo.startsWith('https://l.facebook.com/l.php') ? decodeURIComponent(new URL(crudo).searchParams.get('u') ?? crudo) : crudo
  const destino = real.split('?')[0].replace(/^https:\/\/developers\.facebook\.com/, '').replace(/\/$/, '')
  if (!productos.has(destino)) productos.set(destino, limpia(m[2]).trim())
}

const raiz = limpia(await lee(`${BASE}/llms.txt`))
const indices = [...new Set([...raiz.matchAll(/https:\/\/developers\.facebook\.com\/documentation\/[^)\s]*llms\.txt/g)].map((m) => m[0]))]
const llms = {}
for (const u of indices) {
  const t = limpia(await lee(u))
  const secciones = [...t.matchAll(/^###\s+(.+)$/gm)].map((m) => m[1].trim())
  llms[u.replace(BASE, '')] = { enlaces: (t.match(/^- \[/gm) ?? []).length, secciones }
}

const salida = {
  consultado: new Date().toISOString().slice(0, 10),
  docs: [...productos].map(([destino, nombre]) => ({ nombre, destino })).sort((a, b) => a.destino.localeCompare(b.destino)),
  llms,
}
writeFileSync(join(AQUI, '..', 'fuentes', 'indice.json'), `${JSON.stringify(salida, null, 1)}\n`)
console.log(`▸ /docs: ${salida.docs.length} destinos · ${Object.keys(llms).length} llms.txt · ${Object.values(llms).reduce((s, x) => s + x.secciones.length, 0)} secciones · ${Object.values(llms).reduce((s, x) => s + x.enlaces, 0)} enlaces`)
