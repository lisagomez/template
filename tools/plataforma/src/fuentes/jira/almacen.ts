/**
 * Spec 021, D-1, RF-8 y RF-36: dónde quedan las métricas de Jira de un tenant. Solo los agregados ya filtrados por el
 * mínimo de 3, nunca los tickets: es lo único que sobrevive a una actualización.
 *
 * La actualización recibe el almacén inyectado. El de carpeta deja un archivo en la carpeta de datos del propio tenant
 * (`<tenant>/fuente/jira/metricas.json`), junto al resto de sus fuentes, y no en el plano de control: así no viajan
 * con él los datos de un tenant que vive en su propia red.
 */
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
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

/** Las métricas de solo unos proyectos. */
export function soloProyectos(m: MetricasJira, claves: readonly string[]): MetricasJira {
  const queda = <T extends { readonly proyecto: string }>(xs: readonly T[]) => xs.filter((x) => claves.includes(x.proyecto))
  return { ...m, proyectos: queda(m.proyectos), tableros: queda(m.tableros), sprints: queda(m.sprints), ciclo: queda(m.ciclo), backlog: queda(m.backlog) }
}

const TENANT = /^[a-z0-9][a-z0-9-]{0,62}$/

/** El almacén de carpeta: `dirDe(tenant)` es la carpeta del tenant (en el laboratorio, `dirDe` de `tenants.ts`). */
export function almacenEnCarpeta(dirDe: (tenant: string) => string): AlmacenJira {
  const dir = (t: string) => {
    if (!TENANT.test(t)) throw new Error('id de tenant con forma inesperada')
    return join(dirDe(t), 'fuente', 'jira')
  }
  const archivo = (t: string) => join(dir(t), 'metricas.json')
  const lee = (t: string): MetricasJira | null => (existsSync(archivo(t)) ? (JSON.parse(readFileSync(archivo(t), 'utf8')) as MetricasJira) : null)
  const escribe = (t: string, m: MetricasJira) => {
    mkdirSync(dir(t), { recursive: true, mode: 0o700 })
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
      const quedan = soloProyectos(m, [...new Set([...m.proyectos, ...m.tableros, ...m.sprints, ...m.ciclo, ...m.backlog].map((g) => g.proyecto))].filter((p) => !claves.includes(p)))
      escribe(t, quedan)
      return cuentaGrupos(m) - cuentaGrupos(quedan)
    },
    async borra(t) {
      const m = lee(t)
      const archivos = existsSync(dir(t)) ? readdirSync(dir(t), { recursive: true }).length : 0
      rmSync(dir(t), { recursive: true, force: true })
      return { archivos, grupos: m ? cuentaGrupos(m) : 0 }
    },
  }
}
