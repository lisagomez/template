/**
 * El ÍNDICE DE APLICACIONES POR TENANT (RF-60 a RF-65, RF-68 de la enmienda del 2026-12-04).
 *
 * Qué resuelve: el release firmado es el MISMO para todos los tenants de un canal (RF-64). Lo que distingue a un
 * cliente de otro es su índice: qué aplicaciones recibe, con qué versión del release, qué módulos tiene encendidos y
 * con qué alcance. Nada de esto cambia el artefacto que se despliega — por eso se puede probar una sola vez en sombra
 * y aplicarlo a todos.
 *
 * Lo que NO decide este módulo: quién puede cambiar el índice (RF-69 a RF-71, la fase de los ajustes), el cobro
 * (RF-67) ni qué dice el informe de preflight (RF-66). Y encender un módulo que actúa sin una persona o que saca datos
 * de la máquina de quien los produce exige la aprobación del admin del tenant (RF-65): la niega el DISPARADOR de la
 * base, no estas funciones, así que una superficie con un bug tampoco la salta.
 */
import { comoRol, type Base } from '../base/tipos.js'

export interface Aplicacion {
  readonly id: string
  readonly nombre: string
  /** Consume el paquete semántico: un cambio de ese paquete la TOCA aunque su versión no se mueva (RF-66). */
  readonly usaSemantica?: boolean
}
export interface Modulo {
  readonly aplicacion: string
  readonly id: string
  readonly nombre: string
  /** Actúa sin una persona: exige aprobación del admin para encenderse (RF-65). */
  readonly sinPersona?: boolean
  /** Saca datos de la máquina de quien los produce: exige aprobación del admin para encenderse (RF-65, C4). */
  readonly sacaDatos?: boolean
}
/** `workspace` ausente o `''` = el tenant mismo, sin workspace: los tenants directos siguen igual (RF-106). */
export interface EntradaIndice { readonly tenant: string; readonly workspace?: string; readonly aplicacion: string; readonly version: string; readonly alcance: string }
export interface ModuloDelTenant { readonly aplicacion: string; readonly modulo: string; readonly encendido: boolean; readonly aprobadoPor: string | null }

/** El catálogo de aplicaciones y módulos. Común a toda la plataforma: no dice nada de ningún cliente. */
export async function siembraAplicaciones(base: Base, apps: readonly Aplicacion[], modulos: readonly Modulo[]): Promise<void> {
  for (const a of apps) {
    await base.consulta('insert into t25.aplicaciones (id, nombre, usa_semantica) values ($1, $2, $3) on conflict (id) do update set nombre = excluded.nombre, usa_semantica = excluded.usa_semantica', [a.id, a.nombre, a.usaSemantica ?? false])
  }
  for (const m of modulos) {
    await base.consulta(
      `insert into t25.modulos (aplicacion_id, id, nombre, sin_persona, saca_datos) values ($1, $2, $3, $4, $5)
       on conflict (aplicacion_id, id) do update set nombre = excluded.nombre, sin_persona = excluded.sin_persona, saca_datos = excluded.saca_datos`,
      [m.aplicacion, m.id, m.nombre, m.sinPersona ?? false, m.sacaDatos ?? false],
    )
  }
}

/** RF-60: da de alta (o actualiza) lo que un tenant recibe de una aplicación. */
export async function ponEnIndice(base: Base, e: EntradaIndice): Promise<void> {
  await base.consulta(
    `insert into t25.indice (tenant_id, workspace_id, aplicacion_id, version, alcance) values ($1, $2, $3, $4, $5)
     on conflict (tenant_id, workspace_id, aplicacion_id) do update set version = excluded.version, alcance = excluded.alcance`,
    [e.tenant, e.workspace ?? '', e.aplicacion, e.version, e.alcance],
  )
}

/**
 * Enciende o apaga un módulo del tenant. `aprobadoPor` es el admin que lo aprueba; sin él, la base niega encender un
 * módulo que actúa sin persona o que saca datos (RF-65). Apagar nunca necesita aprobación: cerrar no es abrir.
 */
export async function ponModulo(
  base: Base,
  m: { tenant: string; workspace?: string; aplicacion: string; modulo: string; encendido: boolean; aprobadoPor?: string },
): Promise<void> {
  const aprobado = m.encendido ? (m.aprobadoPor ?? null) : null
  await base.consulta(
    `insert into t25.indice_modulos (tenant_id, workspace_id, aplicacion_id, modulo_id, encendido, aprobado_por, aprobado_en)
     values ($1, $2, $3, $4, $5, $6, case when $6::text is null then null else now() end)
     on conflict (tenant_id, workspace_id, aplicacion_id, modulo_id)
       do update set encendido = excluded.encendido, aprobado_por = excluded.aprobado_por, aprobado_en = excluded.aprobado_en`,
    [m.tenant, m.workspace ?? '', m.aplicacion, m.modulo, m.encendido, aprobado],
  )
}

/** RF-60 y RF-62: el índice que ve una superficie. El tenant sale del token; lo ajeno no llega. */
export async function indiceDelToken(base: Base, claims: Record<string, unknown>): Promise<readonly EntradaIndice[]> {
  return comoRol(base, 't25_superficie', claims, async (s) => {
    const filas = await s.consulta<{ tenant_id: string; workspace_id: string; aplicacion_id: string; version: string; alcance: string }>(
      'select tenant_id, workspace_id, aplicacion_id, version, alcance from t25.indice order by aplicacion_id',
    )
    return filas.map((f) => ({ tenant: f.tenant_id, workspace: f.workspace_id, aplicacion: f.aplicacion_id, version: f.version, alcance: f.alcance }))
  })
}

/** Los módulos del tenant del token, con quién aprobó los que lo exigían. */
export async function modulosDelToken(base: Base, claims: Record<string, unknown>): Promise<readonly ModuloDelTenant[]> {
  return comoRol(base, 't25_superficie', claims, async (s) => {
    const filas = await s.consulta<{ aplicacion_id: string; modulo_id: string; encendido: boolean; aprobado_por: string | null }>(
      'select aplicacion_id, modulo_id, encendido, aprobado_por from t25.indice_modulos order by aplicacion_id, modulo_id',
    )
    return filas.map((f) => ({ aplicacion: f.aplicacion_id, modulo: f.modulo_id, encendido: f.encendido, aprobadoPor: f.aprobado_por }))
  })
}

/** RF-67 (la base del cobro, sin cobrar): lo que un tenant tiene ENCENDIDO. Lo apagado no se cobra. */
export async function encendidoDe(base: Base, tenant: string): Promise<readonly { aplicacion: string; modulo: string }[]> {
  return base.consulta<{ aplicacion: string; modulo: string }>(
    `select aplicacion_id as aplicacion, modulo_id as modulo from t25.indice_modulos
     where tenant_id = $1 and encendido order by aplicacion_id, modulo_id`,
    [tenant],
  )
}

/**
 * La instantánea del índice que viaja AL TENANT: el preflight corre en su red, donde no hay plano de control. Lleva su
 * fecha para que el informe pueda decir de cuándo es: una instantánea vieja es un dato, no un detalle.
 */
export interface IndiceInstantanea {
  readonly tenant: string
  readonly tomada: string
  readonly aplicaciones: readonly { aplicacion: string; alcance: string; encendidos: readonly string[]; usaSemantica: boolean }[]
}
