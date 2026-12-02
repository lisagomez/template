/**
 * Spec 021, RF-6 a RF-9: qué proyectos entran. Ninguno entra sin que el admin de datos lo elija, uno nuevo en Jira no
 * entra solo (la actualización solo lee los elegidos), y solo se ofrecen y se aceptan proyectos de Jira Software.
 * Quitar un proyecto borra en el acto sus agregados (RF-8); volver a añadirlo lo copia otra vez desde Jira, en la
 * siguiente actualización.
 */
import { comoRol } from '../../base/tipos.js'
import { permisosDe } from '../../control/permisos.js'
import { conLector, PRESUPUESTO_PUNTOS_DIA, type DepsActualiza } from './actualiza.js'
import { Revocado, type Quien } from './conexion.js'
import { borraTodo } from './desconecta.js'
import { cuentaTickets, FalloJira, leeProyectos } from './lector.js'

/**
 * Los puntos que cuesta en una actualización cada ticket que cuenta `search/approximate-count` (abiertos y terminados
 * en la ventana): medido en TAR-20 contra el simulado, entre 11,8 y 12,2 contando lo fijo de cada actualización.
 */
export const PUNTOS_POR_TICKET = 12

export interface Estimacion { readonly tickets: number; readonly puntos: number; readonly presupuesto: number; readonly cabe: boolean }

export const RECHAZOS_PROYECTOS = {
  'sin-permiso': 'Elegir los proyectos de Jira exige el permiso «datos:ingestar» (admin de datos).',
  'no-conectada': 'Este tenant no tiene Jira conectado.',
  'no-disponible': 'Solo se pueden elegir proyectos de Jira Software que vea la cuenta conectada (RF-9).',
  'revocada': 'Atlassian dice que el acceso ya no vale: el tenant quedó desconectado y hay que volver a conectar.',
  'no-cabe': 'Los proyectos elegidos traen más tickets de los que caben hoy en la cuota de Atlassian de la plataforma: su actualización no terminaría nunca. Elige menos proyectos; cabrán más cuando Atlassian conceda la cuota por cliente.',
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

export type Evaluacion = { readonly ok: true; readonly pedidas: readonly string[]; readonly estimacion: Estimacion } | RechazoProyectos

/**
 * ¿Se pueden elegir estos proyectos? Que sean de Jira Software y los vea la cuenta (RF-9), y que su actualización quepa
 * en el presupuesto del día (D-13): el conteo aproximado de Jira, por lo que cuesta cada ticket. Una sola lectura.
 */
export async function evaluaEleccion(d: DepsActualiza, quien: Quien, claves: readonly string[]): Promise<Evaluacion> {
  if (!permisosDe(quien.roles).has('datos:ingestar')) return rechaza('sin-permiso')
  const pedidas = [...new Set(claves)].sort()
  const [f] = await comoRol(d.base, 't25_superficie', { tenant: quien.tenant, sub: quien.sub, roles: quien.roles }, (s) => s.consulta<{ zona: string }>('select zona from t25.fuentes_jira'))
  if (!f) return rechaza('no-conectada')
  try {
    const r = await conLector(d, quien.tenant, async (l) => {
      const ps = await leeProyectos(l)
      const faltan = pedidas.filter((k) => !ps.some((p) => p.key === k))
      return { faltan, tickets: faltan.length ? 0 : await cuentaTickets(l, pedidas, f.zona) }
    })
    if (r === null) return rechaza('no-conectada')
    if (r.faltan.length) return rechaza('no-disponible', r.faltan)
    const presupuesto = d.presupuesto ?? PRESUPUESTO_PUNTOS_DIA
    const puntos = r.tickets * PUNTOS_POR_TICKET
    return { ok: true, pedidas, estimacion: { tickets: r.tickets, puntos, presupuesto, cabe: puntos <= presupuesto } }
  } catch (e) {
    if (e instanceof Revocado) {
      await borraTodo(d, quien.tenant, 'revocacion', 'plataforma:jira')
      return rechaza('revocada')
    }
    if (e instanceof FalloJira) return rechaza('jira', [e.message])
    throw e
  }
}

const enNumeros = (e: Estimacion) => [`unos ${e.tickets.toLocaleString('es-MX')} tickets`, `unos ${e.puntos.toLocaleString('es-MX')} puntos por actualización`, `presupuesto de ${e.presupuesto.toLocaleString('es-MX')} al día`]

export type Eleccion = { readonly ok: true; readonly proyectos: readonly string[]; readonly quitados: readonly string[]; readonly gruposBorrados: number; readonly estimacion: Estimacion } | RechazoProyectos

/** Fija los proyectos que entran. Lo que se quita se borra en el acto (RF-8); lo que se añade entra en la siguiente actualización. */
export async function eligeProyectos(d: DepsActualiza, quien: Quien, claves: readonly string[]): Promise<Eleccion> {
  const ev = await evaluaEleccion(d, quien, claves)
  if (!ev.ok) return ev
  if (!ev.estimacion.cabe) return rechaza('no-cabe', enNumeros(ev.estimacion))
  const pedidas = ev.pedidas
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
  return { ok: true, proyectos: pedidas, quitados, gruposBorrados, estimacion: ev.estimacion }
}
