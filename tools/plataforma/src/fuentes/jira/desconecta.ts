/**
 * Spec 021, RF-36 a RF-38 y D-14: desconectar Jira borra en el acto la credencial, la fuente y las métricas del tenant,
 * y deja una constancia con los conteos de lo borrado, sin contenido. La revocación por Atlassian hace lo mismo, con su
 * propio motivo.
 *
 * El orden importa para que el borrado gane a una actualización en curso: primero la fila de la fuente (que se lleva el
 * secreto en cascada); una actualización que todavía no escribió ya no encuentra su turno y no escribe nada. Después,
 * los agregados de la carpeta del tenant.
 */
import { comoRol, type Base } from '../../base/tipos.js'
import { permisosDe } from '../../control/permisos.js'
import type { AlmacenJira } from './almacen.js'
import type { Quien } from './conexion.js'

export interface Conteos { readonly credenciales: number; readonly proyectos: number; readonly archivos: number; readonly grupos: number }
export interface Constancia { readonly motivo: 'desconexion' | 'revocacion'; readonly en: string; readonly conteos: Conteos }
export interface DepsBorrado { readonly base: Base; readonly almacen: AlmacenJira; readonly reloj?: () => number }

export type Desconexion =
  | { readonly ok: true; readonly constancia: Constancia }
  | { readonly ok: false; readonly motivo: 'sin-permiso' | 'no-conectada'; readonly mensaje: string }

/**
 * Borra todo lo de Jira de un tenant y devuelve la constancia. Si no había nada, no escribe constancia y devuelve `null`.
 * Lo corre el trabajo de plataforma (`t25_fuentes`), atado por la RLS al tenant que borra.
 */
export async function borraTodo(d: DepsBorrado, tenant: string, motivo: Constancia['motivo'], actor: string, nota: Readonly<Record<string, string>> = {}): Promise<Constancia | null> {
  const en = new Date((d.reloj ?? Date.now)()).toISOString()
  const quien = { tenant, sub: actor }
  const base = await comoRol(d.base, 't25_fuentes', quien, async (s) => {
    const [c] = await s.consulta<{ n: number }>('select count(*)::int n from t25_priv.jira_secretos')
    const [f] = await s.consulta<{ proyectos: string[] }>('delete from t25.fuentes_jira returning proyectos')
    return { credenciales: c?.n ?? 0, proyectos: f?.proyectos.length ?? 0, habia: Boolean(f) }
  })
  const archivos = await d.almacen.borra(tenant)
  if (!base.habia && archivos.archivos === 0) return null
  const conteos: Conteos = { credenciales: base.credenciales, proyectos: base.proyectos, archivos: archivos.archivos, grupos: archivos.grupos }
  await comoRol(d.base, 't25_fuentes', quien, async (s) => {
    await s.consulta('insert into t25.jira_constancias (tenant_id, motivo, conteos, en) values ($1, $2, $3, $4)', [tenant, motivo, conteos, en])
    await s.consulta('insert into t25.bitacora (tenant_id, actor, accion, detalle) values ($1, $2, $3, $4)', [tenant, actor, motivo === 'revocacion' ? 'jira:revocada' : 'jira:desconectada', { ...conteos, ...nota }])
  })
  return { motivo, en, conteos }
}

/** El admin de datos desconecta Jira (RF-36, RF-37). `confirmadaPor` queda en la bitácora, junto a los conteos. */
export async function desconecta(d: DepsBorrado, quien: Quien, confirmadaPor?: string): Promise<Desconexion> {
  if (!permisosDe(quien.roles).has('datos:ingestar')) return { ok: false, motivo: 'sin-permiso', mensaje: 'Desconectar Jira exige el permiso «datos:ingestar» (admin de datos).' }
  const constancia = await borraTodo(d, quien.tenant, 'desconexion', quien.sub, confirmadaPor ? { confirmadaPor } : {})
  return constancia ? { ok: true, constancia } : { ok: false, motivo: 'no-conectada', mensaje: 'Este tenant no tiene Jira conectado: no había nada que borrar.' }
}
