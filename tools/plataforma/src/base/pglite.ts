/** El adaptador de PGlite (Postgres 17 en WebAssembly, en proceso): el plano de control del laboratorio sin Docker. */
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import type { Base, Sesion } from './tipos.js'

type Consultable = { query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }> }

const TIPOS = { parsers: { 1700: (v: string) => v, 20: (v: string) => v } }
export const DIR_MIGRACIONES = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'migraciones')

export interface BasePglite extends Base { volcado(): Promise<Blob> }

const sesion = (c: Consultable): Sesion => ({
  async consulta<T>(sql: string, params?: readonly unknown[]) {
    return (await c.query(sql, params as unknown[] | undefined)).rows as T[]
  },
})

/** Una base nueva (o en `dataDir` si se da: persiste entre procesos), o la copia de un volcado. */
export async function basePglite(o: { dataDir?: string; desde?: Blob } = {}): Promise<BasePglite> {
  const db = await PGlite.create({ extensions: { pgcrypto }, ...TIPOS, ...(o.dataDir ? { dataDir: o.dataDir } : {}), ...(o.desde ? { loadDataDir: o.desde } : {}) })
  return {
    motor: 'pglite',
    ...sesion(db as unknown as Consultable),
    transaccion: <T>(fn: (s: Sesion) => Promise<T>) => db.transaction((tx) => fn(sesion(tx as unknown as Consultable))) as Promise<T>,
    async ejecuta(sql: string) { await db.exec(sql) },
    async cierra() { await db.close() },
    async volcado() { return (await db.dumpDataDir('none')) as Blob },
  }
}

/** Aplica las migraciones del plano de control en orden. Son idempotentes. */
export async function migra(base: Base, dir = DIR_MIGRACIONES): Promise<string[]> {
  const archivos = readdirSync(dir).filter((a) => /^\d{3}_.*\.sql$/.test(a)).sort()
  for (const a of archivos) await base.ejecuta(readFileSync(join(dir, a), 'utf8'))
  return archivos
}
