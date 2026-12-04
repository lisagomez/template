#!/usr/bin/env node
/**
 * L8 · la capa cuadra. De punta a punta, sobre los datos sintéticos:
 *   1. los CSV reproducen su huella (`capa/datos.json`) y la capa YAML es lo que genera el glosario;
 *   2. `dbt build` (DuckDB en ~/.cache/glosario-meta) y `mf validate-configs` en verde;
 *   3. cada métrica de la capa, por campaña y en total, por el MISMO puerto de MetricFlow que usan el CLI y el lienzo
 *      del Estudio, contra el conteo directo: la fórmula del glosario (`agrega`) sobre las filas del CSV;
 *   4. golfo_norte y el set congelado intactos (git diff vacío y la huella de set-referencia.json).
 *
 *   node tools/glosario-meta/scripts/capa.mjs [--sin-build] [--base <ruta.duckdb>]
 * Exit 0 cuadra · 1 no cuadra o algo falló.
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { agrega, entrada } from '../dist/index.js'
import { enCapa } from './genera.mjs'
import { GLOSARIO } from '../dist/index.js'

const AQUI = import.meta.dirname
const HERR = join(AQUI, '..')
const CAPA = join(HERR, 'capa')
const RAIZ = join(HERR, '..', '..')
const ESTUDIO = join(RAIZ, 'tools', 'estudio-dashboards')
const { aseguraEntorno, puertoMetricFlow, SIN_TELEMETRIA } = await import(join(ESTUDIO, 'dist', 'metricflow', 'index.js'))
const { cargaCatalogo, consultor } = await import(join(ESTUDIO, 'dist', 'index.js'))

const corre = (cmd, args, o = {}) => { const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...o }); return { codigo: r.status ?? 1, salida: `${r.stdout ?? ''}${r.stderr ?? ''}` } }
const exige = (cmd, args, o, que) => { const r = corre(cmd, args, o); if (r.codigo) { console.error(r.salida.slice(-4000)); throw new Error(`${que} falló`) } return r.salida }
export const DUCKDB = join(homedir(), '.cache', 'glosario-meta', 'capa_meta.duckdb')

/** Las filas del CSV sintético como objetos (números como cadenas, igual que Insights). */
export function filasCsv() {
  const [cab, ...resto] = readFileSync(join(CAPA, 'seeds', 'insights_anuncio_dia.csv'), 'utf8').trim().split('\n')
  const cols = cab.split(',')
  return resto.map((l) => { const vs = l.match(/("[^"]*"|[^,]+)/g); return Object.fromEntries(cols.map((c, i) => [c, vs[i]?.replace(/^"|"$/g, '')])) })
}

const igual = (a, b) => (a === null || b === null ? a === b : Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)))

/**
 * Construye y valida un proyecto de capa (`proyecto`, con su DuckDB) y compara cada métrica con el conteo directo.
 * Devuelve el número de discrepancias. La capa real y la contraprueba (una copia sembrada) pasan por aquí.
 */
export async function cuadra({ proyecto = CAPA, duckdb = DUCKDB, sinBuild = false, silencioso = false } = {}) {
  const log = (...a) => { if (!silencioso) console.log(...a) }
  const { dir } = aseguraEntorno()
  mkdirSync(join(homedir(), '.cache', 'glosario-meta'), { recursive: true })
  const env = (target) => ({ PATH: process.env.PATH, HOME: process.env.HOME, DBT_PROFILES_DIR: proyecto, CM_DUCKDB: duckdb, CM_DBT_TARGET: target, ...SIN_TELEMETRIA })
  if (!sinBuild) {
    const dbt = exige(join(dir, 'bin', 'dbt'), ['build', '--no-use-colors'], { cwd: proyecto, env: env('dev') }, 'dbt build').split('\n').filter((l) => /Done\. PASS=/.test(l)).map((l) => l.replace(/^\S+\s+/, '').trim())
    log(`▸ dbt build: ${dbt.join(' ')}`)
  }
  const mf = corre(join(dir, 'bin', 'mf'), ['validate-configs'], { cwd: proyecto, env: env('lectura') })
  const lineaMf = mf.salida.split('\n').map((l) => l.trim()).filter((l) => /validat|error|warning|Success|✔|ERROR/i.test(l)).slice(-6)
  log(`▸ mf validate-configs (código ${mf.codigo}):\n   ${lineaMf.map((l) => l.replace(/^.*✔/, '✔')).join('\n   ')}`)
  if (mf.codigo) throw new Error('mf validate-configs en rojo')

  const puerto = puertoMetricFlow({ proyecto, perfiles: proyecto, entorno: { CM_DUCKDB: duckdb, CM_DBT_TARGET: 'lectura' } })
  let malos = 0
  try {
    const cat = await cargaCatalogo(puerto)
    const x = consultor(puerto, cat)
    const filas = filasCsv()
    const campanas = Object.fromEntries(readFileSync(join(CAPA, 'seeds', 'campanas.csv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split(',')).map(([id, nombre]) => [nombre, id]))
    const ids = GLOSARIO.filter((e) => enCapa(e) === null).map((e) => e.id)
    log(`▸ ${ids.length} métricas de la capa · ${Object.keys(campanas).length} campañas · ${filas.length} filas · MetricFlow contra la fórmula del glosario sobre el CSV`)
    log('   métrica | campaña | MetricFlow | directo | ¿cuadra?')
    for (const id of ids) {
      const e = entrada(id)
      const directo = (fs) => agrega(id, fs.map((f) => Object.fromEntries(e.formula.variables.map((v) => [v.nombre, f[v.nombre]])))).valor
      const total = await x.consulta({ metricas: [id] })
      const vTotal = total.filas[0]?.[0] ?? null
      const dTotal = directo(filas)
      const okT = igual(vTotal === null ? null : Number(vTotal), dTotal)
      if (!okT) malos++
      log(`   ${id} | (total) | ${vTotal} | ${dTotal} | ${okT ? 'sí' : 'NO'}`)
      const por = await x.consulta({ metricas: [id], agrupar: ['campana__campana_nombre'] })
      const col = por.columnas.indexOf(id)
      const colC = por.columnas.indexOf('campana__campana_nombre')
      for (const f of por.filas) {
        const d = directo(filas.filter((r) => r.campaign_id === campanas[f[colC]]))
        const v = f[col] === null ? null : Number(f[col])
        const ok = igual(v, d)
        if (!ok) { malos++; log(`   ${id} | ${f[colC]} | ${v} | ${d} | NO`) }
      }
    }
  } finally {
    await puerto.cierra()
  }
  return malos
}

async function principal() {
  exige('node', [join(AQUI, 'sintetico.mjs')], {}, 'los datos sintéticos (huella)')
  exige('node', [join(AQUI, 'genera.mjs'), '--comprueba'], {}, 'la capa generada desde el glosario')
  console.log('▸ datos sintéticos con su huella · capa YAML = lo que genera el glosario')
  // `--base <ruta>`: otra DuckDB (la prueba usa una temporal para no chocar con un lienzo o un CLI que tengan abierta la
  // compartida en ~/.cache/glosario-meta).
  const i = process.argv.indexOf('--base')
  let malos = await cuadra({ sinBuild: process.argv.includes('--sin-build'), ...(i > 0 ? { duckdb: process.argv[i + 1] } : {}) })
  const golfo = corre('git', ['diff', '--stat', 'HEAD', '--', 'tools/estudio-dashboards/laboratorio/golfo_norte', 'tools/estudio-dashboards/evaluacion', 'tools/estudio-dashboards/src'], { cwd: RAIZ }).salida.trim()
  const [huella, nombre] = readFileSync(join(ESTUDIO, 'evaluacion', 'set-referencia.sha256'), 'utf8').trim().split(/\s+/)
  const real = `sha256:${createHash('sha256').update(readFileSync(join(ESTUDIO, 'evaluacion', nombre))).digest('hex')}`
  console.log(`▸ golfo_norte, evaluación y núcleo del Estudio: git diff ${golfo || '(vacío)'}`)
  console.log(`▸ set congelado ${nombre}: ${real === huella ? 'intacto' : 'CAMBIÓ'} (${real.slice(0, 19)}…)`)
  if (golfo || real !== huella) malos++
  console.log(malos ? `✗ L8 en rojo: ${malos} discrepancia(s)` : '✓ L8 en verde: la capa cuadra con el conteo directo y golfo_norte sigue intacto')
  process.exit(malos ? 1 : 0)
}

if (process.argv[1] && import.meta.filename === process.argv[1]) principal().catch((e) => { console.error(`✗ ${e.message}`); process.exit(1) })
