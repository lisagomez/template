/**
 * La capa semántica de UN tenant: el paquete base del release + el overlay del tenant, construido con dbt sobre SUS
 * datos y validado con MetricFlow. El Estudio se carga de la ranura que se está probando (import dinámico de su
 * `dist`), así que el preflight valida el código que va a correr, no el que corre hoy.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { aseguraVacio, carpetaJiraDe } from '../fuentes/jira/almacen.js'

export interface ConsultaSemantica { readonly metricas: readonly string[]; readonly agrupar?: readonly string[]; readonly periodo?: { readonly desde: string; readonly hasta: string } }
export interface ResultadoSemantico { readonly columnas: readonly string[]; readonly filas: readonly (readonly (string | number | boolean | null)[])[]; readonly sql: string | null; readonly ms: number }
export interface Puerto { consulta(c: ConsultaSemantica): Promise<ResultadoSemantico>; cierra?(): Promise<void> | void; listo: Promise<number> }

interface ModuloMetricFlow {
  puertoMetricFlow(o: { proyecto: string; perfiles: string; entorno: Record<string, string>; procesos?: number; tiempoMs?: number }): Puerto
  dirEntorno(lock?: string): string
  SIN_TELEMETRIA: Record<string, string>
}

export const cargaMetricFlow = async (dirEstudio: string): Promise<ModuloMetricFlow> =>
  (await import(pathToFileURL(join(dirEstudio, 'dist', 'metricflow', 'index.js')).href)) as ModuloMetricFlow

/** Extrae el paquete base y pone encima el overlay. El overlay solo AGREGA bajo `models/overlay/`: la base no se edita. */
export function componeProyecto(paqueteTgz: string, overlay: string | null, destino: string): { overlay: string[] } {
  mkdirSync(destino, { recursive: true })
  execFileSync('tar', ['-xzf', paqueteTgz, '-C', destino])
  const agregados: string[] = []
  if (overlay && existsSync(overlay)) {
    for (const a of readdirSync(overlay, { recursive: true, withFileTypes: true }).filter((x) => x.isFile())) {
      const rel = relative(overlay, join(a.parentPath, a.name))
      if (!rel.startsWith('models/overlay/')) throw new Error(`overlay: ${rel} está fuera de models/overlay/ — la base no se edita en el tenant`)
      if (existsSync(join(destino, rel))) throw new Error(`overlay: ${rel} ya existe en el paquete base`)
      cpSync(join(overlay, rel), join(destino, rel))
      agregados.push(rel)
    }
  }
  return { overlay: agregados.sort() }
}

export interface EntornoCapa { readonly datos: string; readonly duckdb: string }

/**
 * La carpeta de Jira del tenant (spec 021), al lado de sus datos y con su `vacio.json`: las vistas de Jira del paquete
 * la leen al consultar. Un paquete sin vistas de Jira la ignora.
 */
const jiraDe = (e: EntornoCapa) => aseguraVacio(carpetaJiraDe(e.datos))
const entornoDbt = (mf: ModuloMetricFlow, e: EntornoCapa, objetivo: 'dev' | 'lectura') => ({ ...process.env, ...mf.SIN_TELEMETRIA, GN_DATOS: e.datos, GN_DUCKDB: e.duckdb, GN_JIRA: jiraDe(e), GN_DBT_TARGET: objetivo })

export interface Construccion { readonly dbt: { ok: boolean; resumen: string; ms: number }; readonly mf: { ok: boolean; resumen: string; ms: number } }

/** `dbt build` (modelos + pruebas de dbt) y `mf validate-configs`, con el venv pineado del Estudio de la ranura. */
export async function construyeCapa(dirEstudio: string, proyecto: string, e: EntornoCapa): Promise<Construccion> {
  const mf = await cargaMetricFlow(dirEstudio)
  const bin = join(mf.dirEntorno(join(dirEstudio, 'semantica', 'requirements.lock')), 'bin')
  const corre = (cmd: string, args: string[]) => {
    const t = performance.now()
    const r = spawnSync(join(bin, cmd), args, { cwd: proyecto, env: entornoDbt(mf, e, 'dev'), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    return { r, ms: Math.round(performance.now() - t), salida: `${r.stdout ?? ''}${r.stderr ?? ''}` }
  }
  const dbt = corre('dbt', ['build', '--no-use-colors', '--profiles-dir', proyecto])
  const lineaDbt = dbt.r.error ? `no arrancó ${join(bin, 'dbt')}: ${dbt.r.error.message} — falta el entorno Python del lock; lo provisiona el alta del tenant (el preflight no lo crea: en su red el venv va montado read-only)` : dbt.salida.split('\n').find((l) => /Done\. PASS=/.test(l))?.replace(/^\S+\s+/, '').trim() ?? dbt.salida.slice(-400)
  const v = dbt.r.status === 0 ? corre('mf', ['validate-configs']) : null
  const lineaMf = v ? (v.salida.match(/(Successfully validated[^\n]*|ERROR[^\n]*)/)?.[0] ?? v.salida.slice(-300)).trim() : 'no se corrió: dbt falló'
  return { dbt: { ok: dbt.r.status === 0, resumen: lineaDbt, ms: dbt.ms }, mf: { ok: v?.r.status === 0, resumen: lineaMf, ms: v?.ms ?? 0 } }
}

/** Un MetricFlow caliente sobre la capa ya construida (perfil de solo lectura). */
export async function abrePuerto(dirEstudio: string, proyecto: string, e: EntornoCapa, procesos = 1): Promise<Puerto> {
  const mf = await cargaMetricFlow(dirEstudio)
  return mf.puertoMetricFlow({ proyecto, perfiles: proyecto, entorno: { GN_DATOS: e.datos, GN_DUCKDB: e.duckdb, GN_JIRA: jiraDe(e), GN_DBT_TARGET: 'lectura' }, procesos })
}

/** El manifiesto semántico que dejó dbt (`target/semantic_manifest.json`): la base del diff semántico. */
export const manifiestoSemantico = (proyecto: string): Record<string, unknown> => JSON.parse(readFileSync(join(proyecto, 'target', 'semantic_manifest.json'), 'utf8')) as Record<string, unknown>
