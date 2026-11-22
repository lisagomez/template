/**
 * Migraciones del estado del tenant (la base SQLite del Oráculo), en dos fases: EXPAND agrega sin romper a ningún
 * lector; CONTRACT retira lo que ya nadie lee. La regla que hace seguro el ciclo: un contract solo corre si el expand
 * de su objeto se aplicó en un release ANTERIOR. Expand y contract del mismo objeto en un release se rechazan.
 */
import { DatabaseSync } from 'node:sqlite'
import type { Release } from '../release/manifiesto.js'

/** `inicialesSaltadas`: contracts de una instalación desde cero; se ANOTAN como hechos (si no, el release siguiente los ve pendientes). */
export interface Plan { readonly aplicar: Release['migraciones']; readonly saltadas: string[]; readonly rechazo: string | null; readonly inicialesSaltadas?: Release['migraciones'] }

const asegura = (db: DatabaseSync) => db.exec('create table if not exists t25_migraciones (id text primary key, fase text not null, objeto text not null, release text not null, sha256 text not null, en text not null)')

/**
 * `inicial`: instalación desde cero. Ahí un contract cuyo objeto nunca existió no protege a ningún lector —no hay
 * versión anterior—, así que se SALTA (queda registrado como saltado, no como aplicado). En una actualización, el
 * mismo contract sin su expand previo se rechaza.
 */
export function planMigraciones(rutaDb: string, rel: Release, o: { inicial?: boolean } = {}): Plan {
  const db = new DatabaseSync(rutaDb)
  try {
    asegura(db)
    const hechas = db.prepare('select id, fase, objeto, release, sha256 from t25_migraciones').all() as { id: string; fase: string; objeto: string; release: string; sha256: string }[]
    const porId = new Map(hechas.map((h) => [h.id, h]))
    const saltadas: string[] = []
    const aplicar: Release['migraciones'][number][] = []
    const iniciales: Release['migraciones'][number][] = []
    for (const m of rel.migraciones) {
      const h = porId.get(m.id)
      if (h && h.sha256 !== m.sha256) return { aplicar: [], saltadas, rechazo: `${m.id} ya se aplicó con otro contenido: una migración aplicada no se reescribe` }
      if (h) { saltadas.push(m.id); continue }
      aplicar.push(m)
    }
    for (const m of aplicar.filter((x) => x.fase === 'contract')) {
      if (aplicar.some((x) => x.fase === 'expand' && x.objeto === m.objeto)) return { aplicar: [], saltadas, rechazo: `${m.id}: expand y contract de «${m.objeto}» en el mismo release rompen a los lectores de la versión anterior` }
      const previo = hechas.find((x) => x.fase === 'expand' && x.objeto === m.objeto && x.release !== rel.version)
      if (!previo && o.inicial && !hechas.length) { saltadas.push(`${m.id} (instalación inicial: «${m.objeto}» nunca existió)`); iniciales.push(m); continue }
      if (!previo) return { aplicar: [], saltadas, rechazo: `${m.id}: el expand de «${m.objeto}» no se aplicó en un release anterior` }
    }
    const saltarSet = new Set(saltadas.map((x) => x.split(' ')[0]))
    return { aplicar: aplicar.filter((m) => !saltarSet.has(m.id)), saltadas, rechazo: null, inicialesSaltadas: iniciales }
  } finally { db.close() }
}

/** Aplica el plan en una transacción: o todas o ninguna. */
export function aplicaMigraciones(rutaDb: string, rel: Release, plan: Plan, sql: (archivo: string) => string): string[] {
  if (plan.rechazo) throw new Error(plan.rechazo)
  const db = new DatabaseSync(rutaDb)
  try {
    asegura(db)
    db.exec('begin')
    try {
      for (const m of plan.aplicar) {
        db.exec(sql(m.archivo))
        db.prepare('insert into t25_migraciones (id, fase, objeto, release, sha256, en) values (?, ?, ?, ?, ?, ?)').run(m.id, m.fase, m.objeto, rel.version, m.sha256, new Date().toISOString())
      }
      // Un contract saltado en la instalación inicial queda anotado como hecho, con su release y la marca de por qué.
      for (const m of plan.inicialesSaltadas ?? []) db.prepare('insert into t25_migraciones (id, fase, objeto, release, sha256, en) values (?, ?, ?, ?, ?, ?)').run(m.id, m.fase, m.objeto, `${rel.version}+inicial-sin-objeto`, m.sha256, new Date().toISOString())
      db.exec('commit')
    } catch (e) { db.exec('rollback'); throw e }
    return plan.aplicar.map((m) => m.id)
  } finally { db.close() }
}

export function tablas(rutaDb: string): string[] {
  const db = new DatabaseSync(rutaDb, { readOnly: true })
  try { return (db.prepare("select name from sqlite_master where type = 'table' and name like 't25_%' order by name").all() as { name: string }[]).map((r) => r.name) } finally { db.close() }
}
