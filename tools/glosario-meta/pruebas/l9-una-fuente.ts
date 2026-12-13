/**
 * L9 · una sola fuente. Por el camino de los consumidores: se leen los fuentes de pymes-marketing y ventas-whatsapp
 * tal como los compila su build, y ninguno calcula en línea ROAS, CTR, CPC, CPM, costo por resultado (o por venta, o
 * por conversación) ni frecuencia; los que antes los calculaban importan el glosario. La siembra mete un ROAS en línea
 * en una copia de un archivo real del consumidor y exige que el detector la encuentre.
 *
 * Desde el CDC del 2026-12-13, en todo el repo: el detector recorre cada `tools/<x>/src` (menos el propio glosario,
 * que es la fuente) y cada `src/features/<x>`, y lo que encuentra fuera de los consumidores tiene que estar en
 * `fuentes/l9-excepciones.json` con su motivo. Una excepción que ya no caza nada también da rojo.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { json, RAIZ, usoActual } from './_comun.ts'
import { detecta, hallazgos } from '../scripts/detector.mjs'

const CONSUMIDORES = ['tools/pymes-marketing/src', 'tools/ventas-whatsapp/src']

interface Hallazgo { readonly archivo: string; readonly linea: number; readonly que: string; readonly codigo: string }
interface Excepcion { readonly archivo: string; readonly codigo: string; readonly motivo: string }
const excepciones = (): Excepcion[] => json<{ excepciones: Excepcion[] }>('fuentes/l9-excepciones.json').excepciones

/** Cada `tools/<x>/src` (menos el glosario) y cada `src/features/<x>`: lo que el repo compila. */
export function rutasDelRepo(): string[] {
  const tools = readdirSync(join(RAIZ, 'tools')).filter((t) => t !== 'glosario-meta' && existsSync(join(RAIZ, 'tools', t, 'src'))).map((t) => `tools/${t}/src`)
  const features = readdirSync(join(RAIZ, 'src/features')).filter((f) => statSync(join(RAIZ, 'src/features', f)).isDirectory()).map((f) => `src/features/${f}`)
  return [...tools, ...features].sort()
}

/** Lo que el detector encuentra y ninguna excepción cubre, y las excepciones que ya no cubren nada. */
export function contraExcepciones(h: readonly Hallazgo[], ex: readonly Excepcion[]) {
  const cubre = (e: Excepcion, x: Hallazgo) => e.archivo === x.archivo && e.codigo === x.codigo
  return {
    sinExcepcion: h.filter((x) => !ex.some((e) => cubre(e, x))).map((x) => `${x.archivo}:${x.linea} ${x.que} · ${x.codigo}`),
    sobran: ex.filter((e) => !h.some((x) => cubre(e, x))).map((e) => `${e.archivo} · ${e.codigo}`),
  }
}

test('L9: ningún consumidor calcula en línea una cifra de Meta', () => {
  const h = detecta(RAIZ, CONSUMIDORES) as { archivo: string; linea: number; que: string; codigo: string }[]
  assert.deepEqual(h.map((x) => `${x.archivo}:${x.linea} ${x.que} · ${x.codigo}`), [])
  console.log(`L9: ${CONSUMIDORES.join(' y ')} sin fórmulas de Meta en línea`)
})

test('L9: cada archivo que antes calculaba una cifra de Meta ahora importa el glosario', () => {
  const archivos = [...new Set(usoActual().formulas.filter((f) => f.entrada && CONSUMIDORES.some((c) => f.archivo.startsWith(c))).map((f) => f.archivo))]
  assert.ok(archivos.length >= 4, `uso-actual lista ${archivos.length} archivos de consumidores`)
  for (const a of archivos) assert.match(readFileSync(join(RAIZ, a), 'utf8'), /from '(\.\.\/)+glosario-meta\/dist\/index\.js'/, `${a} no importa el glosario`)
  console.log(`L9: ${archivos.length} archivos importan el glosario: ${archivos.join(', ')}`)
})

test('L9 (siembra): un ROAS en línea sembrado en una copia del tablero se detecta', () => {
  const tablero = 'tools/ventas-whatsapp/src/atribucion/tablero.ts'
  const sembrado = `${readFileSync(join(RAIZ, tablero), 'utf8')}\nexport const roasEnLinea = (ingresos: number, gasto: number) => { const roas = ingresos / gasto; return roas }\n`
  const h = detecta(RAIZ, [tablero], () => sembrado) as { que: string }[]
  assert.ok(h.some((x) => x.que.includes('roas')), JSON.stringify(h))
  assert.ok(hallazgos('const ctr = clics / impresiones').length > 0)
  assert.ok(hallazgos('frecuencia: Math.max(...fs.map((f) => f.frecuencia ?? 0))').length > 0)
})

test('L9: en todo tools/*/src y src/features/*, cada cifra de Meta en línea es una excepción con su motivo', () => {
  const rutas = rutasDelRepo()
  assert.ok(rutas.length >= 60 && rutas.includes('tools/growth-nova/src') && rutas.includes('src/features/cerebro-anuncios'), `rutas: ${rutas.length}`)
  const ex = excepciones()
  for (const e of ex) assert.ok(e.motivo.trim().length >= 40, `${e.archivo}: una excepción sin motivo no es una excepción`)
  const h = detecta(RAIZ, rutas) as Hallazgo[]
  const { sinExcepcion, sobran } = contraExcepciones(h, ex)
  assert.deepEqual(sinExcepcion, [], 'una cifra de Meta se calcula en línea: impórtala del glosario, o léela y declárala en fuentes/l9-excepciones.json con su motivo')
  assert.deepEqual(sobran, [], 'una excepción ya no caza nada: bórrala de fuentes/l9-excepciones.json')
  assert.ok(!h.some((x) => CONSUMIDORES.some((c) => x.archivo.startsWith(c))), 'los consumidores no tienen excepciones')
  console.log(`L9: ${rutas.length} carpetas del repo, ${h.length} hallazgos, todos con su excepción (${ex.length})`)
})

test('L9 (siembra): fuera de los consumidores, un CTR en línea sin excepción se caza, y una excepción de más también', () => {
  const tablero = 'tools/growth-nova/src/laboratorio/tablero-cerebro.ts'
  const sembrado = `${readFileSync(join(RAIZ, tablero), 'utf8')}\nexport const ctrEnLinea = (f: { clics: number; impresiones: number }) => ({ ctr: f.clics / f.impresiones })\n`
  const h = detecta(RAIZ, [tablero], () => sembrado) as Hallazgo[]
  assert.ok(contraExcepciones(h, excepciones()).sinExcepcion.some((x) => x.includes('ctr')), JSON.stringify(h))
  const real = detecta(RAIZ, rutasDelRepo()) as Hallazgo[]
  const deMas = [...excepciones(), { archivo: tablero, codigo: 'const ctr = clics / impresiones', motivo: 'una excepción que no caza nada' }]
  assert.deepEqual(contraExcepciones(real, deMas).sobran, [`${tablero} · const ctr = clics / impresiones`])
  const sinUna = excepciones().slice(1)
  assert.equal(contraExcepciones(real, sinUna).sinExcepcion.length, 1)
})
