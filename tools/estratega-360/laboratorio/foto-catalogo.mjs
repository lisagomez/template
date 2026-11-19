#!/usr/bin/env node
/**
 * Foto del catálogo semántico del Estratega para el tablero del laboratorio: lee la capa (dbt + MetricFlow) por el
 * puerto de `tools/estudio-dashboards` y escribe `laboratorio/catalogo-semantico.json` con las métricas, sus
 * dimensiones y el dominio de las dimensiones categóricas. Requiere la capa construida (`semantica/corre.mjs`).
 *   node tools/estratega-360/laboratorio/foto-catalogo.mjs [ruta.duckdb]
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const AQUI = dirname(fileURLToPath(import.meta.url))
const SEMANTICA = join(AQUI, '..', 'semantica')
const ED = join(AQUI, '..', '..', 'estudio-dashboards', 'dist')
const { cargaCatalogo } = await import(join(ED, 'index.js'))
const { puertoMetricFlow } = await import(join(ED, 'metricflow', 'index.js'))

const lock = readFileSync(join(SEMANTICA, 'requirements.lock'))
const venv = process.env.E360_DBT_VENV ?? join(homedir(), '.cache', 'estratega-360-semantica', `venv-${createHash('sha256').update(lock).digest('hex').slice(0, 12)}`)
const duckdb = process.argv[2] ?? process.env.E360_DUCKDB ?? join(homedir(), '.cache', 'estratega-360-semantica', 'estratega_360.duckdb')
if (!existsSync(join(SEMANTICA, 'target', 'semantic_manifest.json'))) throw new Error('falta semantica/target: corre antes node tools/estratega-360/semantica/corre.mjs')
if (!existsSync(duckdb)) throw new Error(`no existe el almacén ${duckdb}`)

const puerto = puertoMetricFlow({ proyecto: SEMANTICA, perfiles: SEMANTICA, python: join(venv, 'bin', 'python'), entorno: { E360_DUCKDB: duckdb }, tiempoMs: 120000 })
try {
  await puerto.listo
  const crudo = await puerto.catalogo()
  const cat = await cargaCatalogo(puerto, { maxValores: 60 })
  const dominios = Object.fromEntries([...cat.dominios.entries()])
  writeFileSync(join(AQUI, 'catalogo-semantico.json'), JSON.stringify({ version: crudo.version, metricas: crudo.metricas, dominios }, null, 1) + '\n')
  console.log(`catalogo-semantico.json: ${crudo.metricas.length} métricas, ${Object.keys(dominios).length} dominios`)
} finally {
  await puerto.cierra?.()
}
