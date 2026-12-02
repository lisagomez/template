/**
 * Spec 021, RF-6 a RF-9: qué proyectos entran. Ninguno entra sin que el admin de datos lo elija, uno nuevo en Jira no
 * entra solo (la actualización solo lee los elegidos), y solo se ofrecen y se aceptan proyectos de Jira Software.
 * Quitar un proyecto borra en el acto sus agregados (RF-8); volver a añadirlo lo copia otra vez desde Jira, en la
 * siguiente actualización.
 */
import { comoRol } from '../../base/tipos.js'
import { permisosDe } from '../../control/permisos.js'
import { conLector, type DepsActualiza } from './actualiza.js'
import { Revocado, type Quien } from './conexion.js'
import { borraTodo } from './desconecta.js'
import { FalloJira, leeProyectos } from './lector.js'

export const RECHAZOS_PROYECTOS = {
  'sin-permiso': 'Elegir los proyectos de Jira exige el permiso «datos:ingestar» (admin de datos).',
  'no-conectada': 'Este tenant no tiene Jira conectado.',
  'no-disponible': 'Solo se pueden elegir proyectos de Jira Software que vea la cuenta conectada (RF-9).',
  'revocada': 'Atlassian dice que el acceso ya no vale: el tenant quedó desconectado y hay que volver a conectar.',
  'jira': 'No se pudo leer la lista de proyectos de Jira.',
} as const
type MotivoProyectos = keyof typeof RECHAZOS_PROYECTOS
export interface RechazoProyectos { readonly ok: false; readonly motivo: MotivoProyectos; readonly mensaje: string; readonly detalle: readonly string[] }
const rechaza = (motivo: MotivoProyectos, detalle: readonly string[] = []): RechazoProyectos => ({ ok: false, motivo, mensaje: RECHAZOS_PROYECTOS[motivo], detalle })

export interface ProyectoDisponible { readonly clave: string; readonly nombre: string }

/** Los proyectos de Jira Software que ve la cuenta conectada, para que el admin elija (RF-9). */
export async function proyectosDisponibles(d: DepsActualiza, quien: Quien): Promise<{ readonly ok: true; readonly proyectos: readonly ProyectoDisponible[] } | RechazoProyectos> {
  if (!permisosDe(quien.roles).has('datos:ingestar')) return rechaza('sin-permiso')
  try {
    const ps = await conLector(d, quien.tenant, leeProyectos)
    return ps === null ? rechaza('no-conectada') : { ok: true, proyectos: ps.map((p) => ({ clave: p.key, nombre: p.name })) }
  } catch (e) {
    if (e instanceof Revocado) {
      await borraTodo(d, quien.tenant, 'revocacion', 'plataforma:jira')
      return rechaza('revocada')
    }
    if (e instanceof FalloJira) return rechaza('jira', [e.message])
    throw e
  }
}

export type Eleccion = { readonly ok: true; readonly proyectos: readonly string[]; readonly quitados: readonly string[]; readonly gruposBorrados: number } | RechazoProyectos

/** Fija los proyectos que entran. Lo que se quita se borra en el acto (RF-8); lo que se añade entra en la siguiente actualización. */
export async function eligeProyectos(d: DepsActualiza, quien: Quien, claves: readonly string[]): Promise<Eleccion> {
  const pedidas = [...new Set(claves)].sort()
  const disponibles = await proyectosDisponibles(d, quien)
  if (!disponibles.ok) return disponibles
  const faltan = pedidas.filter((k) => !disponibles.proyectos.some((p) => p.clave === k))
  if (faltan.length) return rechaza('no-disponible', faltan)
  const claims = { tenant: quien.tenant, sub: quien.sub, roles: quien.roles }
  const antes = await comoRol(d.base, 't25_superficie', claims, async (s) => {
    const [f] = await s.consulta<{ proyectos: string[] }>('select proyectos from t25.fuentes_jira for update')
    if (!f) return null
    await s.consulta('update t25.fuentes_jira set proyectos = $1', [pedidas])
    return f.proyectos
  })
  if (antes === null) return rechaza('no-conectada')
  const quitados = antes.filter((k) => !pedidas.includes(k))
  const gruposBorrados = await d.almacen.quitaProyectos(quien.tenant, quitados)
  await comoRol(d.base, 't25_superficie', claims, (s) => s.consulta('insert into t25.bitacora (tenant_id, actor, accion, detalle) values ($1, $2, $3, $4)', [quien.tenant, quien.sub, 'jira:proyectos_elegidos', { elegidos: pedidas.length, quitados: quitados.length, gruposBorrados }]))
  return { ok: true, proyectos: pedidas, quitados, gruposBorrados }
}
