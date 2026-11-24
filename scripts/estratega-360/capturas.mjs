#!/usr/bin/env node
/**
 * Recorrido Playwright del lienzo /laboratorio-estratega-360: cada vista a 1360 px en claro y a 390 px en oscuro,
 * con los errores de consola contados, y el tablero con agente: una instrucción entendida y aplicada, y una métrica
 * fuera de catálogo rechazada. Las capturas van a docs/goals/estratega-360-capturas/.
 *   node scripts/estratega-360/capturas.mjs http://localhost:3001
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { guardaCaptura } from '../lib/captura.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const SALIDA = join(RAIZ, 'docs', 'goals', 'estratega-360-capturas')
const BASE = (process.argv[2] ?? 'http://localhost:3001') + '/laboratorio-estratega-360'
mkdirSync(SALIDA, { recursive: true })

const PANTALLAS = [
  ['entrevista', 'red-dental'], ['relojes', 'red-dental'], ['propuestas', 'red-dental'],
  ['estructura', 'red-dental'], ['tablero', 'taller-cocinas'], ['cumplimiento', 'taller-cocinas'],
]
const MODOS = [{ id: 'claro-1360', ancho: 1360, alto: 900, esquema: 'light' }, { id: 'oscuro-390', ancho: 390, alto: 844, esquema: 'dark' }]

// el primer arranque de la capa ya visto (igual que scripts/banco/recorrido.mjs): si no, su diálogo tapa el lienzo
const GUIA = ['capa:laboratorio:capa/laboratorio/laboratorio/capa/primer-arranque', JSON.stringify({ version: 1, terminado: true, paso: 4, nivel: 'lo-importante', voz: false })]

async function pagina(navegador, modo, errores) {
  const ctx = await navegador.newContext({ viewport: { width: modo.ancho, height: modo.alto }, colorScheme: modo.esquema })
  await ctx.addInitScript(([k, v]) => { try { localStorage.setItem(k, v) } catch { /* sin almacenamiento */ } }, GUIA)
  const p = await ctx.newPage()
  p.on('console', (m) => { if (m.type() === 'error') errores.push(`${modo.id}: ${m.text()}`) })
  p.on('pageerror', (e) => errores.push(`${modo.id}: ${e.message}`))
  return { ctx, p }
}

async function tablero(navegador, errores) {
  const { ctx, p } = await pagina(navegador, MODOS[0], errores)
  await p.goto(`${BASE}?vista=tablero&caso=red-dental`, { waitUntil: 'networkidle', timeout: 180000 })
  await p.fill('[data-prueba="instruccion"]', 'muestra flujo operativo y ebitda por libro en 2028')
  await p.click('[data-prueba="entender"]')
  await p.waitForSelector('[data-prueba="entendido"]')
  await p.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(SALIDA, 'tablero-entendido-claro-1360.webp')))
  const entendido = await p.textContent('[data-prueba="entendido"]')
  await p.click('[data-prueba="aplicar"]')
  await p.waitForTimeout(300)
  await p.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(SALIDA, 'tablero-aplicado-claro-1360.webp')))
  await p.fill('[data-prueba="instruccion"]', 'muestra nps por libro')
  await p.click('[data-prueba="entender"]')
  await p.click('[data-prueba="aplicar"]')
  await p.waitForSelector('[data-prueba="rechazo"]')
  const rechazo = await p.textContent('[data-prueba="rechazo"]')
  await p.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(SALIDA, 'tablero-rechazo-claro-1360.webp')))
  await ctx.close()
  return { entendido, rechazo }
}

const navegador = await chromium.launch()
const errores = []
const hechas = []
for (const modo of MODOS) {
  const { ctx, p } = await pagina(navegador, modo, errores)
  for (const [vista, caso] of PANTALLAS) {
    await p.goto(`${BASE}?vista=${vista}&caso=${caso}`, { waitUntil: 'networkidle', timeout: 180000 })
    await p.waitForSelector(`[data-prueba="vista-${vista}"]`)
    const archivo = `${vista}-${caso}-${modo.id}.webp`
    await p.screenshot({ fullPage: true }).then((b) => guardaCaptura(b, join(SALIDA, archivo)))
    const anchoDoc = await p.evaluate(() => document.documentElement.scrollWidth)
    hechas.push({ archivo, desbordeHorizontal: anchoDoc > modo.ancho + 1 })
  }
  await ctx.close()
}
const t = await tablero(navegador, errores)
await navegador.close()
const informe = { base: BASE, capturas: hechas, tablero: t, erroresDeConsola: errores }
writeFileSync(join(SALIDA, 'recorrido.json'), JSON.stringify(informe, null, 1) + '\n')
console.log(JSON.stringify({ capturas: hechas.length + 3, erroresDeConsola: errores.length, desbordes: hechas.filter((h) => h.desbordeHorizontal).map((h) => h.archivo), tablero: t }, null, 1))
process.exit(errores.length ? 1 : 0)
