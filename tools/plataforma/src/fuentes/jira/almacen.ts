/**
 * Spec 021, D-1, RF-8 y RF-36: dónde quedan las métricas de Jira de un tenant. Solo los agregados ya filtrados por el
 * mínimo de 3, nunca los tickets: es lo único que sobrevive a una actualización.
 *
 * La actualización recibe el almacén inyectado. El de carpeta deja un archivo en la carpeta de datos del propio tenant
 * (`<tenant>/fuente/jira/metricas.json`), junto al resto de sus fuentes, y no en el plano de control: así no viajan
 * con él los datos de un tenant que vive en su propia red.
 *
 * La carpeta lleva siempre `vacio.json` (`{}`, sin datos): las vistas de Jira del paquete semántico leen `*.json` al
 * consultar, y DuckDB no acepta un patrón sin archivos. Con él, un tenant sin Jira, o recién desconectado, construye y
 * consulta la capa sin filas en vez de fallar.
 */
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { MetricasJira } from './metricas.js'

export interface Borrado { readonly archivos: number; readonly grupos: number }

export interface AlmacenJira {
  guarda(tenant: string, m: MetricasJira): Promise<void>
  lee(tenant: string): Promise<MetricasJira | null>
  /** Quita lo de unos proyectos y dice cuántos grupos borró (RF-8). */
  quitaProyectos(tenant: string, claves: readonly string[]): Promise<number>
  /** Borra todo lo del tenant (RF-36). */
  borra(tenant: string): Promise<Borrado>
}

export const cuentaGrupos = (m: MetricasJira): number => m.proyectos.length + m.tableros.length + m.sprints.length + m.ciclo.length + m.backlog.length

function filtra(m: MetricasJira, queda: (proyecto: string) => boolean): MetricasJira {
  const f = <T extends { readonly proyecto: string }>(xs: readonly T[]) => xs.filter((x) => queda(x.proyecto))
  return { ...m, proyectos: f(m.proyectos), tableros: f(m.tableros), sprints: f(m.sprints), ciclo: f(m.ciclo), backlog: f(m.backlog) }
}
/** Las métricas de solo unos proyectos. */
export const soloProyectos = (m: MetricasJira, claves: readonly string[]): MetricasJira => filtra(m, (p) => claves.includes(p))
/** Las métricas sin unos proyectos. */
export const sinProyectos = (m: MetricasJira, claves: readonly string[]): MetricasJira => filtra(m, (p) => !claves.includes(p))

const TENANT = /^[a-z0-9][a-z0-9-]{0,62}$/
export const VACIO = 'vacio.json'

/** La carpeta de Jira de un tenant, al lado de la de sus datos (`<tenant>/fuente/datos` → `<tenant>/fuente/jira`). */
export const carpetaJiraDe = (datos: string): string => join(dirname(datos), 'jira')

/** Deja la carpeta con su `vacio.json`, sin tocar lo demás. */
export function aseguraVacio(dir: string): string {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  if (!existsSync(join(dir, VACIO))) writeFileSync(join(dir, VACIO), '{}\n', { mode: 0o600 })
  return dir
}

/** El almacén de carpeta: `dirDe(tenant)` es la carpeta del tenant (en el laboratorio, `dirDe` de `tenants.ts`). */
export function almacenEnCarpeta(dirDe: (tenant: string) => string): AlmacenJira {
  const dir = (t: string) => {
    if (!TENANT.test(t)) throw new Error('id de tenant con forma inesperada')
    return join(dirDe(t), 'fuente', 'jira')
  }
  const archivo = (t: string) => join(dir(t), 'metricas.json')
  const lee = (t: string): MetricasJira | null => (existsSync(archivo(t)) ? (JSON.parse(readFileSync(archivo(t), 'utf8')) as MetricasJira) : null)
  const escribe = (t: string, m: MetricasJira) => {
    aseguraVacio(dir(t))
    const tmp = `${archivo(t)}.${randomUUID()}.tmp`
    writeFileSync(tmp, `${JSON.stringify(m)}\n`, { mode: 0o600 })
    renameSync(tmp, archivo(t))
  }
  return {
    async guarda(t, m) { escribe(t, m) },
    async lee(t) { return lee(t) },
    async quitaProyectos(t, claves) {
      const m = lee(t)
      if (!m || !claves.length) return 0
      const quedan = sinProyectos(m, claves)
      escribe(t, quedan)
      return cuentaGrupos(m) - cuentaGrupos(quedan)
    },
    /** Borra todo lo que hay en la carpeta salvo `vacio.json`, que no lleva datos y la capa necesita. */
    async borra(t) {
      const m = lee(t)
      const otros = existsSync(dir(t)) ? readdirSync(dir(t)).filter((a) => a !== VACIO) : []
      for (const a of otros) rmSync(join(dir(t), a), { recursive: true, force: true })
      aseguraVacio(dir(t))
      return { archivos: otros.length, grupos: m ? cuentaGrupos(m) : 0 }
    },
  }
}
