#!/usr/bin/env node
/**
 * Recorrido Playwright del lienzo /laboratorio-estratega-360: cada vista a 1360 px en claro y a 390 px en oscuro,
 * con los errores de consola contados, y el tablero con agente: una instrucción entendida y aplicada, y una métrica
 * fuera de catálogo rechazada. Y los escenarios del taller (spec 017, TAR-31): sin pesos no recomienda; con los pesos
 * de TAR-29 recomienda la que aguanta y explica la falla plantada; con un peso a medias dice qué falta. Las capturas van
 * a docs/goals/estratega-360-capturas/.
 *   node scripts/estratega-360/capturas.mjs http://localhost:3001 [--solo-escenarios]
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

/** Espera a que el cálculo en el navegador termine (listo o error) y devuelve el estado. */
const calculado = async (p) => { await p.waitForSelector('[data-prueba="escenarios-estado"]:not([data-estado="calculando"])', { timeout: 180000 }); return p.getAttribute('[data-prueba="escenarios-estado"]', 'data-estado') }
/** La vista entera: la página tiene su propio contenedor con scroll, así que se agranda la ventana antes de capturar. */
const captura = async (p, opciones) => { const v = p.viewportSize(); await p.setViewportSize({ width: v.width, height: 3200 }); await p.locator('[data-prueba="escenarios"]').screenshot(opciones); await p.setViewportSize(v) }
const exige = (ok, texto) => { if (!ok) throw new Error(`escenarios: ${texto}`) }

// espera a la carga, no a la red en reposo: el widget de dictado consulta /api/dictado sin parar y la red nunca descansa
async function escenarios(navegador, errores) {
  const url = `${BASE}?vista=escenarios&caso=taller-cocinas`
  const PESOS = 'base:40,conservador:20,agresivo:20,sin-estudio:20'
  const fuera = {}
  let { ctx, p } = await pagina(navegador, MODOS[0], errores)
  await p.goto(url, { waitUntil: 'load', timeout: 180000 })
  exige(await calculado(p) === 'listo', 'sin pesos no terminó')
  fuera.sinPesos = { recomendada: await p.getAttribute('[data-prueba="recomendada"]', 'data-opcion'), porque: await p.textContent('[data-prueba="porque"]') }
  exige(fuera.sinPesos.recomendada === 'ninguna' && /Sin pesos no hay recomendación/.test(fuera.sinPesos.porque), 'sin pesos recomendó algo')
  await captura(p, { path: join(SALIDA, 'escenarios-sin-pesos-taller-cocinas-claro-1360.png') })
  await p.goto(`${url}&pesos=${PESOS}`, { waitUntil: 'load', timeout: 180000 })
  exige(await calculado(p) === 'listo', 'con pesos no terminó')
  fuera.conPesos = { recomendada: await p.getAttribute('[data-prueba="recomendada"]', 'data-opcion'), frenteAHoy: await p.textContent('[data-prueba="frente-a-hoy"]'), opciones: await p.locator('[data-prueba^="opcion-"]').count() }
  exige(fuera.conPesos.recomendada === 'aguanta', `con los pesos de TAR-29 recomendó ${fuera.conPesos.recomendada}`)
  exige(/En sin-estudio \(Falla plantada/.test(fuera.conPesos.frenteAHoy ?? ''), 'no explicó la falla plantada')
  exige(fuera.conPesos.opciones >= 2 && fuera.conPesos.opciones <= 3, `${fuera.conPesos.opciones} opciones a la vista`)
  await captura(p, { path: join(SALIDA, 'escenarios-con-pesos-taller-cocinas-claro-1360.png') })
  // un peso a medias: el núcleo no lo adivina
  for (const e of ['conservador', 'agresivo', 'sin-estudio']) await p.fill(`[data-prueba="peso-${e}"]`, '')
  await p.click('[data-prueba="calcular"]')
  exige(await calculado(p) === 'error', 'un peso a medias no dio error')
  fuera.pesosParciales = await p.textContent('[data-prueba="escenarios-estado"]')
  exige(/faltan los pesos de: conservador, agresivo, sin-estudio/.test(fuera.pesosParciales ?? ''), 'el error no dice qué peso falta')
  await ctx.close();
  ({ ctx, p } = await pagina(navegador, MODOS[1], errores))
  await p.goto(`${url}&pesos=${PESOS}`, { waitUntil: 'load', timeout: 180000 })
  exige(await calculado(p) === 'listo', 'en oscuro a 390 no terminó')
  await captura(p, { path: join(SALIDA, 'escenarios-con-pesos-taller-cocinas-oscuro-390.png') })
  await ctx.close()
  return fuera
}

const navegador = await chromium.launch()
const errores = []
if (process.argv.includes('--solo-escenarios')) {
  const e = await escenarios(navegador, errores)
  await navegador.close()
  writeFileSync(join(SALIDA, 'escenarios-recorrido.json'), JSON.stringify({ base: BASE, escenarios: e, erroresDeConsola: errores }, null, 1) + '\n')
  console.log(JSON.stringify({ escenarios: e, erroresDeConsola: errores }, null, 1))
  process.exit(errores.length ? 1 : 0)
}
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
const esc = await escenarios(navegador, errores)
await navegador.close()
const informe = { base: BASE, capturas: hechas, tablero: t, escenarios: esc, erroresDeConsola: errores }
writeFileSync(join(SALIDA, 'recorrido.json'), JSON.stringify(informe, null, 1) + '\n')
console.log(JSON.stringify({ capturas: hechas.length + 7, erroresDeConsola: errores.length, desbordes: hechas.filter((h) => h.desbordeHorizontal).map((h) => h.archivo), tablero: t }, null, 1))
process.exit(errores.length ? 1 : 0)
