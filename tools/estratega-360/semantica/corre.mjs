#!/usr/bin/env node
/**
 * La capa semántica del Estratega 360, de punta a punta, para TODOS los casos del laboratorio (ficticios):
 *
 *   1. compila el motor (`npx tsc -p tools/estratega-360/tsconfig.json`) y regenera las semillas (`genera.mjs`);
 *   2. asegura el entorno Python del lock con hashes (dbt-core, dbt-duckdb, MetricFlow) en
 *      ~/.cache/estratega-360-semantica/venv-<sha12 del lock>; si falta, `uv venv` + `uv pip sync --require-hashes`;
 *   3. `dbt build` sobre un DuckDB que se tira y se crea en cada corrida, y `mf validate-configs`;
 *   4. `mf query` de las métricas del método por caso y año (términos `inicial`, escenario `base`), con el cruce
 *      flujo_operativo (movimientos) = fco (motor), y un resumen.
 *
 * Sin telemetría: DBT_SEND_ANONYMOUS_USAGE_STATS=false y DO_NOT_TRACK=1. Además `mf` (dbt-metricflow 0.15) consulta
 * pypi.org en CADA invocación para avisar de versiones nuevas y no tiene interruptor: se le da un proxy muerto
 * (127.0.0.1:9) y un TMPDIR propio, así la consulta falla en local y nada sale de la máquina.
 *
 * Uso: node tools/estratega-360/semantica/corre.mjs [--sin-regenerar] [--sin-estratega]
 *   E360_DBT_VENV=<venv>   E360_DUCKDB=<archivo .duckdb>
 * Sale con código 1 si algo falla (build, semillas, dbt, validate, consulta o el cruce).
 */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const AQUI = dirname(fileURLToPath(import.meta.url))
const HERRAMIENTA = join(AQUI, '..')
const CACHE = join(homedir(), '.cache', 'estratega-360-semantica')
const LOCK = join(AQUI, 'requirements.lock')
const HUELLA_LOCK = createHash('sha256').update(readFileSync(LOCK)).digest('hex').slice(0, 12)
const VENV = process.env.E360_DBT_VENV ?? join(CACHE, `venv-${HUELLA_LOCK}`)
const DUCKDB = process.env.E360_DUCKDB ?? join(CACHE, 'estratega_360.duckdb')
const bin = (x) => join(VENV, 'bin', x)
const casa = (s) => s.replaceAll(homedir(), '~')
const flag = (f) => process.argv.includes(f)
const sinColor = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')

function corre(cmd, args, o = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 128 * 1024 * 1024, ...o })
  if (r.error) throw r.error
  return { codigo: r.status ?? 1, salida: sinColor(`${r.stdout ?? ''}${r.stderr ?? ''}`) }
}
function exige(cmd, args, o, que) {
  const r = corre(cmd, args, o)
  if (r.codigo !== 0) { console.error(casa(r.salida).slice(-8000)); throw new Error(`${que} falló (código ${r.codigo})`) }
  return r.salida
}

function entorno() {
  if (existsSync(bin('dbt')) && existsSync(bin('mf'))) return 'ya estaba'
  mkdirSync(dirname(VENV), { recursive: true })
  exige('uv', ['venv', '--python', '3.12', VENV], {}, 'crear el entorno Python 3.12')
  exige('uv', ['pip', 'sync', '--python', bin('python'), '--require-hashes', LOCK], {}, 'instalar el lock')
  return 'creado'
}

function semillas() {
  if (flag('--sin-regenerar')) return 'las de semillas/ (sin regenerar)'
  exige('npx', ['--no-install', 'tsc', '-p', join(HERRAMIENTA, 'tsconfig.json')], { cwd: HERRAMIENTA }, 'compilar el motor (npm run build)')
  const args = [join(AQUI, 'genera.mjs'), ...(flag('--sin-estratega') ? ['--sin-estratega'] : [])]
  exige('node', args, { cwd: HERRAMIENTA }, 'genera.mjs')
  const h = JSON.parse(readFileSync(join(AQUI, 'semillas', '_huellas.json'), 'utf8'))
  const filas = Object.values(h.archivos).reduce((a, x) => a + x.filas, 0)
  return `${Object.keys(h.archivos).length} tablas, ${filas} filas, estratega: ${h.estratega ? 'sí' : 'no'}`
}

const leeCsv = (t) => {
  const [cab, ...filas] = t.trim().split(/\r?\n/)
  const cols = cab.split(',')
  return filas.filter(Boolean).map((f) => Object.fromEntries(f.split(',').map((v, i) => [cols[i], v])))
}
const num = (v) => (v === '' || v === undefined || v === 'None' || v === 'nan' ? null : Number(v))

/** Los hallazgos del motor ya reportados (hallazgos/hallazgos_motor.csv): prueba, caso, libro, meses y términos. */
function hallazgos() {
  const t = readFileSync(join(AQUI, 'hallazgos', 'hallazgos_motor.csv'), 'utf8').trim().split(/\r?\n/).slice(1)
  return t.filter(Boolean).map((l) => {
    const [prueba, caso, terminos, libro, desde, hasta] = l.split(',')
    const meses = desde ? (desde === hasta ? desde.slice(0, 7) : `${desde.slice(0, 7)}..${(hasta || '').slice(0, 7)}`) : 'todos los meses'
    return `${prueba} · ${caso} · ${libro || 'todos los libros'} · ${meses}${terminos ? ` · ${terminos}` : ''}`
  })
}

const CONSULTA = {
  metricas: ['ingreso_contratado', 'ebitda_consolidado', 'margen_ebitda_consolidado_pct', 'fco', 'flujo_operativo', 'flujo_operativo_red', 'tasa_cobranza_neta', 'conversion_a_caja'],
  por: ['corrida__caso_id', 'metric_time__year'],
  donde: "{{ Dimension('corrida__terminos') }} = 'inicial' and {{ Dimension('corrida__escenario') }} = 'base'",
}

function consulta(env, carpeta) {
  const archivo = join(carpeta, 'resumen.csv')
  exige(bin('mf'), ['query', '--metrics', CONSULTA.metricas.join(','), '--group-by', CONSULTA.por.join(','), '--where', CONSULTA.donde,
    '--order', CONSULTA.por.join(','), '--csv', archivo], { cwd: AQUI, env }, 'mf query')
  return leeCsv(readFileSync(archivo, 'utf8')).map((f) => ({ caso: f.corrida__caso_id, anio: f.metric_time__year.slice(0, 4), ...Object.fromEntries(CONSULTA.metricas.map((m) => [m, num(f[m])])) }))
}

const millones = (x) => (x === null ? '—' : (x / 1e6).toFixed(2).padStart(8))
const pct = (x, escala = 100) => (x === null ? '—' : `${(x * escala).toFixed(1)} %`.padStart(9))

function imprime(filas) {
  console.log('\n  inicial · base — millones de MXN por año, consolidado (todos sus libros, sin intercompañía)')
  console.log(`  ${'caso'.padEnd(15)} año   ${'IC'.padStart(8)} ${'EBITDA'.padStart(8)} ${'margen'.padStart(9)} ${'flujo op'.padStart(8)} ${'cobranza'.padStart(9)} ${'conv caja'.padStart(9)}`)
  for (const f of filas) {
    console.log(`  ${f.caso.padEnd(15)} ${f.anio}  ${millones(f.ingreso_contratado)} ${millones(f.ebitda_consolidado)} ${pct(f.margen_ebitda_consolidado_pct, 1)} ${millones(f.flujo_operativo_red)} ${pct(f.tasa_cobranza_neta)} ${pct(f.conversion_a_caja)}`)
  }
  const distintos = filas.filter((f) => Math.abs((f.flujo_operativo ?? 0) - (f.fco ?? 0)) > 0.01)
  console.log(`\n  cruce de relojes: flujo_operativo (Σ movimientos) = fco (motor) en ${filas.length - distintos.length} de ${filas.length} filas caso-año`)
  return distintos
}

function principal() {
  const t0 = Date.now()
  console.log(`▸ semillas: ${semillas()}`)
  console.log(`▸ entorno dbt + MetricFlow: ${entorno()} (${casa(VENV)})`)
  mkdirSync(dirname(DUCKDB), { recursive: true })
  for (const x of [DUCKDB, `${DUCKDB}.wal`]) rmSync(x, { force: true })
  const tmp = mkdtempSync(join(tmpdir(), 'e360-semantica-'))
  const proxyMuerto = 'http://127.0.0.1:9'
  const env = {
    PATH: process.env.PATH, HOME: process.env.HOME, LANG: process.env.LANG ?? 'C.UTF-8', TMPDIR: tmp,
    DBT_PROFILES_DIR: AQUI, E360_DUCKDB: DUCKDB, DBT_SEND_ANONYMOUS_USAGE_STATS: 'false', DO_NOT_TRACK: '1',
    HTTPS_PROXY: proxyMuerto, HTTP_PROXY: proxyMuerto, https_proxy: proxyMuerto, http_proxy: proxyMuerto, NO_PROXY: '', no_proxy: '',
  }
  try {
    const dbt = exige(bin('dbt'), ['build', '--no-use-colors'], { cwd: AQUI, env }, 'dbt build')
    for (const l of dbt.split('\n').filter((x) => /Found \d+ models|WARN \d+ |Done\. PASS=/.test(x))) console.log(`  dbt  ${l.replace(/^\S+\s+/, '').trim()}`)
    const mf = exige(bin('mf'), ['validate-configs'], { cwd: AQUI, env }, 'mf validate-configs')
    const pasos = mf.split('\n').filter((l) => l.includes('✔')).map((l) => `✔${l.split('✔').pop()}`.trim())
    pasos.forEach((l) => console.log(`  mf   ${l}`))
    if (/ERRORS: [1-9]|FUTURE_ERRORS: [1-9]/.test(mf)) throw new Error('mf validate-configs reporta errores')
    const sm = JSON.parse(readFileSync(join(AQUI, 'target', 'semantic_manifest.json'), 'utf8'))
    console.log(`▸ capa semántica: ${sm.semantic_models.length} modelos semánticos, ${sm.metrics.length} métricas`)
    const h = hallazgos()
    console.log(`▸ hallazgos del motor reportados (hallazgos_motor.csv): ${h.length}`)
    h.forEach((x) => console.log(`    · ${x}`))
    const distintos = imprime(consulta(env, tmp))
    if (distintos.length) throw new Error(`flujo_operativo ≠ fco en: ${distintos.map((f) => `${f.caso} ${f.anio}`).join(', ')}`)
    console.log(`\n▸ verde · ${casa(DUCKDB)} · ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
}

try { principal() } catch (e) { console.error(`✗ ${e.message}`); process.exit(1) }
