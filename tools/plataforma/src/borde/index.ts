/**
 * `./borde`: levantar el borde de Cloudflare EMULADO (Miniflare del wrangler pineado, en `borde/node_modules`) con
 * una base D1 por tenant cargada desde su Oráculo (SQLite → D1 por binding), y medir §8.6. Subpath aparte: el núcleo
 * no lo importa; si `borde/` no tiene sus dependencias, esto falla claro, no en silencio.
 */
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const DIR_BORDE = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'borde')

interface D1 { exec(sql: string): Promise<unknown>; batch(st: unknown[]): Promise<unknown>; prepare(sql: string): { bind(...v: unknown[]): unknown } }
export interface Borde { fetch(url: string, init?: RequestInit): Promise<Response>; d1(binding: string): Promise<D1>; cierra(): Promise<void> }

export const binding = (tenant: string) => `DB_${tenant.replace(/-/g, '_').toUpperCase()}`

export async function levantaBorde(o: { tenants: readonly string[]; jwks: unknown; emisor: string; aud: string; persistencia: string }): Promise<Borde> {
  const ruta = join(DIR_BORDE, 'node_modules', 'miniflare', 'dist', 'src', 'index.js')
  if (!existsSync(ruta)) throw new Error('el borde no tiene sus dependencias: npm ci en tools/plataforma/borde (wrangler 4.143.1 pineado)')
  const { Miniflare, convertV4MiniflareOptions } = (await import(pathToFileURL(ruta).href)) as { Miniflare: new (o: Record<string, unknown>) => { dispatchFetch(u: string, i?: RequestInit): Promise<Response>; getD1Database(b: string): Promise<D1>; dispose(): Promise<void> }; convertV4MiniflareOptions(o: Record<string, unknown>): Record<string, unknown> }
  // Miniflare 5 (el que pinea wrangler 4.143.1) cambió su esquema; el convertidor oficial traduce el de v4. La
  // telemetría de Miniflare viene ENCENDIDA por defecto: se apaga, nada de este laboratorio sale de la máquina.
  const mf = new Miniflare({ ...convertV4MiniflareOptions({
    modules: true, scriptPath: join(DIR_BORDE, 'worker.mjs'), compatibilityDate: '2026-09-01',
    d1Databases: Object.fromEntries(o.tenants.map((t) => [binding(t), `d1-${t}`])), durableObjects: { COORD: 'Coordinador' }, r2Buckets: ['ARTEFACTOS'],
    bindings: { JWKS: JSON.stringify(o.jwks), EMISOR: o.emisor, AUD: o.aud },
    d1Persist: join(o.persistencia, 'd1'), durableObjectsPersist: join(o.persistencia, 'do'), r2Persist: join(o.persistencia, 'r2'),
  }), telemetry: { enabled: false } })
  return { fetch: (u, i) => mf.dispatchFetch(u, i), d1: (b) => mf.getD1Database(b), cierra: () => mf.dispose() }
}

const COLUMNAS = { documentos: ['id', 'inquilino', 'tipo', 'nombre_archivo', 'resumen'], reglas: ['id', 'inquilino', 'codigo', 'titulo', 'veredicto', 'cita_textual'], indice_busqueda: ['inquilino', 'origen_id', 'tipo', 'titulo', 'contenido', 'origen_archivo'] } as const
const ESQUEMA_D1 = "CREATE TABLE IF NOT EXISTS documentos (id TEXT PRIMARY KEY, inquilino TEXT, tipo TEXT, nombre_archivo TEXT, resumen TEXT); CREATE TABLE IF NOT EXISTS reglas (id TEXT PRIMARY KEY, inquilino TEXT, codigo TEXT, titulo TEXT, veredicto TEXT, cita_textual TEXT); CREATE VIRTUAL TABLE IF NOT EXISTS indice_busqueda USING fts5(inquilino, origen_id, tipo, titulo, contenido, origen_archivo, tokenize='unicode61 remove_diacritics 2');"

/** Nombre de tabla o columna seguro para interpolar en SQL: nunca pasa un valor armado antes sin pasar por aquí. */
export function identificador(nombre: string): string {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(nombre)) throw new Error(`identificador SQL inválido: ${nombre}`)
  return nombre
}

/** Copia lo que el Oráculo lee para responder (documentos, reglas, índice FTS5) de su SQLite a la D1 del tenant. */
/** La normalización de `borde/worker.mjs` (la del Oráculo): minúsculas, sin acentos, palabras de 2+ letras, en OR. */
export const consultaFts = (q: string) => q.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((p) => p.length >= 2).map((p) => `"${p}"`).join(' OR ')

/** RF-49: lo que responde el Oráculo FUERA del borde (SQLite en Node) a cada pregunta, con la consulta del Worker. */
export function titulosLocales(rutaSqlite: string, preguntas: readonly string[]): string[][] {
  const db = new DatabaseSync(rutaSqlite, { readOnly: true })
  try {
    const st = db.prepare('select titulo from indice_busqueda where indice_busqueda match ? order by rank limit 5')
    return preguntas.map((q) => { const f = consultaFts(q); return f ? (st.all(f) as { titulo: string }[]).map((x) => x.titulo) : [] })
  } finally { db.close() }
}

export async function cargaD1(d1: D1, rutaSqlite: string): Promise<Record<string, number>> {
  await d1.exec(ESQUEMA_D1)
  const src = new DatabaseSync(rutaSqlite, { readOnly: true })
  const cuentas: Record<string, number> = {}
  try {
    for (const [tabla, cols] of Object.entries(COLUMNAS)) {
      await d1.exec(`DELETE FROM ${identificador(tabla)};`)
      const filas = src.prepare(`SELECT ${cols.map(identificador).join(', ')} FROM ${identificador(tabla)}`).all() as Record<string, unknown>[]
      for (let i = 0; i < filas.length; i += 50) {
        await d1.batch(filas.slice(i, i + 50).map((f) => d1.prepare(`INSERT INTO ${identificador(tabla)} (${cols.map(identificador).join(', ')}) VALUES (${cols.map((_, k) => `?${k + 1}`).join(', ')})`).bind(...cols.map((c) => f[c] ?? null))))
      }
      cuentas[tabla] = filas.length
    }
  } finally { src.close() }
  return cuentas
}

export const literal = (v: unknown): string => (v === null || v === undefined ? 'NULL' : typeof v === 'number' || typeof v === 'bigint' ? String(v) : `'${String(v).replace(/'/g, "''")}'`)

/**
 * Lo mismo que `cargaD1`, como un archivo SQL para una D1 REMOTA (`wrangler d1 execute --remote --file`): en una
 * cuenta real no hay binding desde aquí, y abrir un endpoint de carga en el Worker sería superficie nueva.
 */
export function sqlCarga(rutaSqlite: string): { sql: string; cuentas: Record<string, number> } {
  const src = new DatabaseSync(rutaSqlite, { readOnly: true })
  const lineas = [ESQUEMA_D1]
  const cuentas: Record<string, number> = {}
  try {
    for (const [tabla, cols] of Object.entries(COLUMNAS)) {
      lineas.push(`DELETE FROM ${identificador(tabla)};`)
      const filas = src.prepare(`SELECT ${cols.map(identificador).join(', ')} FROM ${identificador(tabla)}`).all() as Record<string, unknown>[]
      for (const f of filas) lineas.push(`INSERT INTO ${identificador(tabla)} (${cols.map(identificador).join(', ')}) VALUES (${cols.map((c) => literal(f[c])).join(', ')});`)
      cuentas[tabla] = filas.length
    }
  } finally { src.close() }
  return { sql: `${lineas.join('\n')}\n`, cuentas }
}
