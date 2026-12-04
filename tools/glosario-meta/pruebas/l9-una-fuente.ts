/**
 * L9 · una sola fuente. Por el camino de los consumidores: se leen los fuentes de pymes-marketing y ventas-whatsapp
 * tal como los compila su build, y ninguno calcula en línea ROAS, CTR, CPC, CPM, costo por resultado (o por venta, o
 * por conversación) ni frecuencia; los que antes los calculaban importan el glosario. La siembra mete un ROAS en línea
 * en una copia de un archivo real del consumidor y exige que el detector la encuentre.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { RAIZ, usoActual } from './_comun.ts'
import { detecta, hallazgos } from '../scripts/detector.mjs'

const CONSUMIDORES = ['tools/pymes-marketing/src', 'tools/ventas-whatsapp/src']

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
