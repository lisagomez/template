/**
 * El disco de un tenant. Cada release instalado vive en su RANURA (`ranuras/<version>/`) con sus productos, su capa
 * semántica y una copia de su estado; `actual.json` dice cuál corre. Aplicar = construir la ranura nueva y cambiar
 * el puntero con un `rename` atómico; revertir = volver a apuntar a la anterior, que nunca se tocó.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export interface ConfigTenant {
  readonly tenant: string
  readonly celda: string
  readonly modo: 'pool' | 'silo' | 'en_su_red'
  readonly canal: 'lab' | 'canario' | 'estable' | 'lts'
  /** sha256 del ancla de firmas fijada al dar de alta: si el ancla cambia, el sync no confía en nada. */
  readonly anclaSha256: string
  readonly ancla: string
  /** Llave pública (JWK) del IdP del tenant y su emisor: con ellas se verifica la aprobación del admin. */
  readonly idp: { readonly emisor: string; readonly jwk: Record<string, unknown> }
  readonly rfc: string
  /** Presupuesto de la celda para el runtime de este tenant (por medir en E1; aquí, el del laboratorio). */
  readonly presupuesto: { readonly memoriaMb: number }
}

export interface Actual { readonly version: string; readonly ranura: string; readonly desde: string; readonly anterior: string | null }

export const rutas = (dir: string) => ({
  config: join(dir, 'config.json'),
  actual: join(dir, 'actual.json'),
  fuente: join(dir, 'fuente'),
  datos: join(dir, 'fuente', 'datos'),
  oraculoFuente: join(dir, 'fuente', 'oraculo'),
  overlay: join(dir, 'overlay'),
  doradas: join(dir, 'doradas.json'),
  indice: join(dir, 'indice.json'),
  tableros: join(dir, 'tableros'),
  ranura: (v: string) => join(dir, 'ranuras', v),
  sombra: (v: string) => join(dir, 'sombra', v),
  informe: (v: string) => join(dir, 'sync', 'informes', `${v}.json`),
  aprobacion: (v: string) => join(dir, 'sync', 'aprobaciones', `${v}.jwt`),
  estado: join(dir, 'sync', 'estado.jsonl'),
})

/** Lo que vive dentro de una ranura. */
export const enRanura = (r: string) => ({
  productos: join(r, 'productos'),
  oraculo: join(r, 'productos', 'oraculo-empresarial'),
  estudio: join(r, 'productos', 'estudio-dashboards'),
  plataforma: join(r, 'productos', 'plataforma'),
  semantica: join(r, 'semantica'),
  warehouse: join(r, 'warehouse.duckdb'),
  oraculoHome: join(r, 'oraculo'),
  oraculoDb: join(r, 'oraculo', 'empresa.sqlite'),
  estudioAlmacen: join(r, 'estudio'),
  release: join(r, 'release.json'),
})

export const leeConfig = (dir: string): ConfigTenant => JSON.parse(readFileSync(rutas(dir).config, 'utf8')) as ConfigTenant
export const leeActual = (dir: string): Actual | null => (existsSync(rutas(dir).actual) ? (JSON.parse(readFileSync(rutas(dir).actual, 'utf8')) as Actual) : null)

/** Cambia el puntero con `rename`: quien lea `actual.json` ve el viejo o el nuevo, nunca uno a medias. */
export function apunta(dir: string, a: Actual): void {
  const tmp = `${rutas(dir).actual}.tmp`
  writeFileSync(tmp, `${JSON.stringify(a, null, 1)}\n`)
  renameSync(tmp, rutas(dir).actual)
}

export function anotaEstado(dir: string, e: Record<string, unknown>): void {
  mkdirSync(join(dir, 'sync'), { recursive: true })
  writeFileSync(rutas(dir).estado, `${JSON.stringify({ en: new Date().toISOString(), ...e })}\n`, { flag: 'a' })
}
