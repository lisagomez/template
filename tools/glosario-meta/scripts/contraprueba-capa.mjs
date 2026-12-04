#!/usr/bin/env node
/**
 * Contraprueba de L8: la comparación MetricFlow contra el conteo directo tiene que ponerse ROJA si la capa miente. Se
 * copia la capa a un directorio temporal (la real no se toca) y se siembran dos métricas mal escritas a mano:
 *   - el CTR sin el ×100 (una fórmula que no es la del glosario);
 *   - el ROAS de compra como PROMEDIO de los ROAS de cada fila (la trampa del promedio de razones).
 * Se construye esa copia con su propia DuckDB y se compara igual que la real. Exit 0 si el cuadre CAYÓ (la
 * contraprueba pasó); 1 si la capa mentirosa salió en verde.
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cuadra } from './capa.mjs'

const CAPA = join(import.meta.dirname, '..', 'capa')
const dir = mkdtempSync(join(tmpdir(), 'capa-meta-contraprueba-'))
try {
  cpSync(CAPA, dir, { recursive: true, filter: (r) => !/\/(target|logs)(\/|$)/.test(r) })
  const yml = join(dir, 'models', 'semantic', 'sem_meta.yml')
  let t = readFileSync(yml, 'utf8')
  const antes = t
  t = t.replace('expr: clicks / nullif(impressions, 0) * 100', 'expr: clicks / nullif(impressions, 0)')
  // El ROAS como promedio de los ROAS de cada fila: una medida `average` de la razón por fila.
  t = t.replace(/(  - name: purchase_roas\n[\s\S]*?    type: )derived\n    type_params:\n      expr: [^\n]+\n      metrics:\n(        - name: [^\n]+\n)+/, '$1simple\n    type_params:\n      measure: roas_por_fila\n')
  t = t.replace('    measures:\n', '    measures:\n      - name: roas_por_fila\n        agg: average\n        expr: purchase_value / nullif(spend, 0)\n')
  if (t === antes || !t.includes('roas_por_fila') || t.includes('expr: clicks / nullif(impressions, 0) * 100')) throw new Error('la siembra no se aplicó: el YAML cambió de forma')
  writeFileSync(yml, t)
  console.log('▸ copia sembrada: ctr sin ×100 · purchase_roas = promedio de los ROAS por fila')
  const malos = await cuadra({ proyecto: dir, duckdb: join(dir, 'contraprueba.duckdb') })
  console.log(malos ? `✓ contraprueba de L8: la capa sembrada cae con ${malos} discrepancia(s)` : '✗ la capa sembrada salió en verde: el cuadre no vigila nada')
  process.exitCode = malos ? 0 : 1
} finally {
  rmSync(dir, { recursive: true, force: true })
}
