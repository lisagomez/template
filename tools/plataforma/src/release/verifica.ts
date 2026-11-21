/**
 * Lo que hace el tenant ANTES de tocar nada: verificar el puntero del canal (firma, que no haya caducado), el
 * manifiesto (firma contra el ancla, esquema), cada artefacto (sha256 y tamaño) y la ruta de versión (nunca hacia
 * atrás, y desde un instalado que el release admita). Leer no escribe: si algo falla, el tenant sigue como estaba.
 */
import { createHash } from 'node:crypto'
import { comparaVersion, esquemaCelda, esquemaPuntero, esquemaRelease, type Canal, type Puntero, type Release } from './manifiesto.js'
import { verificaSshsig, type Firmante } from './sshsig.js'

export const NS_RELEASE = 't25-release'
export const NS_CANAL = 't25-canal'
/**
 * El estado de una celda se firma bajo el namespace del estado de DISTRIBUCIÓN (`t25-canal`): crear uno propio exigiría
 * editar el ancla, y un ancla editada deja a todos los tenants en `ancla_cambiada`. La separación de dominios la dan
 * el esquema (`t25.celda/v1`, que se exige) y la ruta: un puntero de canal no pasa por estado de celda ni al revés.
 */
export const NS_CELDA = NS_CANAL

/** El estado firmado de la celda. Sin archivo: no congelada. Con archivo mal firmado o caducado: se trata como congelada. */
export async function estadoCelda(f: Fuente, celda: string, ancla: readonly Firmante[], ahora = new Date()): Promise<{ congelada: boolean; motivo: string; desde?: string }> {
  const [b, sig] = await Promise.all([f.lee(`celdas/${celda}.json`), f.lee(`celdas/${celda}.json.sig`)])
  if (!b) return { congelada: false, motivo: 'sin estado publicado' }
  const v = sig ? verificaSshsig(b, sig.toString(), ancla, NS_CELDA) : { ok: false as const, motivo: 'sin firma' }
  if (!v.ok) return { congelada: true, motivo: `estado de celda sin firma válida (${v.motivo}): ante la duda, congelada` }
  const e = esquemaCelda.safeParse(JSON.parse(b.toString()))
  if (!e.success || new Date(e.data.expira).getTime() <= ahora.getTime()) return { congelada: true, motivo: 'estado de celda fuera de esquema o caducado: ante la duda, congelada' }
  return { congelada: e.data.congelada, motivo: e.data.motivo, desde: e.data.desde }
}

/** Cómo lee el tenant el registro: de un directorio (laboratorio) o por HTTP a través de la única salida. */
export interface Fuente { lee(ruta: string): Promise<Buffer | null> }

export type Rechazo = { ok: false; paso: 'puntero' | 'firma' | 'esquema' | 'artefacto' | 'version'; motivo: string }
export type Verificado = { ok: true; puntero: Puntero; release: Release; bytes: Buffer; principal: string; artefactos: Map<string, Buffer> }

const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex')

async function puntero(f: Fuente, canal: Canal, ancla: readonly Firmante[], ahora: Date): Promise<Puntero | Rechazo> {
  const [p, firma] = await Promise.all([f.lee(`canales/${canal}.json`), f.lee(`canales/${canal}.json.sig`)])
  if (!p || !firma) return { ok: false, paso: 'puntero', motivo: `el canal ${canal} no está publicado` }
  const v = verificaSshsig(p, firma.toString(), ancla, NS_CANAL)
  if (!v.ok) return { ok: false, paso: 'puntero', motivo: v.motivo }
  const r = esquemaPuntero.safeParse(JSON.parse(p.toString()))
  if (!r.success) return { ok: false, paso: 'puntero', motivo: 'puntero fuera de esquema' }
  if (new Date(r.data.expira).getTime() <= ahora.getTime()) return { ok: false, paso: 'puntero', motivo: `el puntero de ${canal} caducó el ${r.data.expira}: un canal congelado no se sigue` }
  return r.data
}

export async function verificaRelease(f: Fuente, o: { canal: Canal; ancla: readonly Firmante[]; instalado: string | null; ahora?: Date; version?: string }): Promise<Verificado | Rechazo> {
  const p = await puntero(f, o.canal, o.ancla, o.ahora ?? new Date())
  if ('ok' in p) return p
  const version = o.version ?? p.version
  const [bytes, firma] = await Promise.all([f.lee(`releases/${version}/release.json`), f.lee(`releases/${version}/release.json.sig`)])
  if (!bytes || !firma) return { ok: false, paso: 'firma', motivo: `falta release.json o su firma para ${version}` }
  const v = verificaSshsig(bytes, firma.toString(), o.ancla, NS_RELEASE)
  if (!v.ok) return { ok: false, paso: 'firma', motivo: v.motivo }
  if (!o.version && sha(bytes) !== p.release) return { ok: false, paso: 'firma', motivo: 'el manifiesto no es el que fija el puntero del canal' }
  const r = esquemaRelease.safeParse(JSON.parse(bytes.toString()))
  if (!r.success) return { ok: false, paso: 'esquema', motivo: r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ') }
  const rel = r.data
  if (o.instalado && comparaVersion(rel.version, o.instalado) <= 0) return { ok: false, paso: 'version', motivo: `${rel.version} no es posterior al instalado ${o.instalado}: nunca hacia atrás` }
  if (o.instalado && rel.minimoInstalado && comparaVersion(o.instalado, rel.minimoInstalado) < 0) return { ok: false, paso: 'version', motivo: `desde ${o.instalado} no se llega a ${rel.version} (mínimo ${rel.minimoInstalado})` }
  const lista = [...Object.values(rel.productos).map((x) => x.artefacto), rel.semantica.artefacto, rel.sbom, rel.procedencia, ...rel.migraciones.map((m) => ({ archivo: m.archivo, sha256: m.sha256, bytes: -1 }))]
  const artefactos = new Map<string, Buffer>()
  for (const a of lista) {
    const b = await f.lee(`releases/${version}/${a.archivo}`)
    if (!b) return { ok: false, paso: 'artefacto', motivo: `falta ${a.archivo}` }
    if (sha(b) !== a.sha256 || (a.bytes >= 0 && b.length !== a.bytes)) return { ok: false, paso: 'artefacto', motivo: `${a.archivo} no es el que fija el manifiesto firmado` }
    artefactos.set(a.archivo, b)
  }
  return { ok: true, puntero: p, release: rel, bytes, principal: v.principal, artefactos }
}
