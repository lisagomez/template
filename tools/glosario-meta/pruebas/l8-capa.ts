/**
 * L8 · la capa cuadra, dentro de la suite: corre `scripts/capa.mjs` (datos con su huella, capa = lo que genera el
 * glosario, `dbt build`, `mf validate-configs`, MetricFlow contra el conteo directo por campaña y en total, golfo_norte y
 * el set congelado intactos) y `scripts/contraprueba-capa.mjs` (una copia con el CTR sin ×100 y el ROAS como promedio de
 * razones tiene que CAER). Necesita el entorno de MetricFlow pineado del Estudio; sin él la prueba se OMITE —y una
 * omitida no cuenta como verde—, igual que la capa real en las pruebas del Estudio.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { HERR, RAIZ } from './_comun.ts'

const { dirEntorno } = await import(join(RAIZ, 'tools', 'estudio-dashboards', 'dist', 'metricflow', 'index.js')) as { dirEntorno: () => string }
const hayEntorno = existsSync(join(dirEntorno(), 'bin', 'dbt')) && existsSync(join(dirEntorno(), 'bin', 'mf'))
const corre = (script: string, ...args: string[]) => spawnSync('node', [join(HERR, 'scripts', script), ...args], { encoding: 'utf8', timeout: 540_000, maxBuffer: 32 * 1024 * 1024 })

test('L8: MetricFlow = conteo directo sobre los datos sintéticos; golfo_norte y el set congelado intactos', { skip: hayEntorno ? false : 'sin el entorno de MetricFlow del Estudio (uv + lock): la capa no se puede construir aquí' }, () => {
  // Una DuckDB propia: la compartida puede estar abierta por el lienzo o el CLI (un solo escritor).
  const dir = mkdtempSync(join(tmpdir(), 'glosario-capa-'))
  let r
  try { r = corre('capa.mjs', '--base', join(dir, 'capa.duckdb')) } finally { rmSync(dir, { recursive: true, force: true }) }
  const salida = `${r.stdout}${r.stderr}`
  assert.equal(r.status, 0, salida.slice(-3000))
  for (const l of salida.split('\n').filter((x) => /▸|✓|✗/.test(x))) console.log(l)
})

test('L8 (contraprueba): una capa con el CTR mal escrito y el ROAS promediado no cuadra', { skip: hayEntorno ? false : 'sin el entorno de MetricFlow del Estudio' }, () => {
  const r = corre('contraprueba-capa.mjs')
  const salida = `${r.stdout}${r.stderr}`
  assert.equal(r.status, 0, salida.slice(-3000))
  assert.match(salida, /la capa sembrada cae con \d+ discrepancia/)
  console.log(salida.split('\n').filter((x) => /contraprueba|sembrada/.test(x)).join('\n'))
})
