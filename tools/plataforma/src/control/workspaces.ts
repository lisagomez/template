/**
 * LOS WORKSPACES DE UNA AGENCIA (RF-106 a RF-116).
 *
 * Qué resuelve: cuando el tenant es una agencia que revende, cada cliente suyo es un workspace. El aislamiento entre
 * tenants ya estaba probado, pero dos workspaces COMPARTEN tenant: `tenant_id` solo dejó de bastar, y lo que falta lo
 * ponen la migración 009 y estas funciones.
 *
 * Quién guarda qué, y por qué ahí:
 *
 * - **El workspace sale del token** (RF-108) y si viene como argumento se ignora (RF-109). Por eso aquí no hay una
 *   sola función que reciba un workspace para LEER: leer es `indiceDelToken` y compañía, que preguntan por
 *   `t25_priv.workspace()`. Las funciones de abajo son de ADMINISTRACIÓN — las corre el laboratorio, no una
 *   superficie, y por eso sí nombran el workspace.
 *
 * - **La asignación la decide la base** (RF-114). `t25_priv.asignado` la comprueba dentro de cada política, así que un
 *   token con el workspace de otro cliente de la misma agencia no ve nada aunque el token esté bien firmado.
 *
 * - **Que la persona sea de la agencia lo niega un disparador** (RF-113), no esta capa: una superficie con un bug, o
 *   un agente con la credencial, tampoco lo salta.
 *
 * Lo que este módulo NO hace: cerrar y borrar con constancia (RF-124 a RF-128), cobrar por workspace activo (RF-120) y
 * rechazar consultas que crucen workspaces (RF-118). `cierra` deja el estado puesto y nada más: no apaga análisis.
 */
import { registraComoDueno } from './plano.js'
import { comoRol, type Base } from '../base/tipos.js'

export interface AltaWorkspace {
  readonly id: string
  /** La agencia. Es el tenant (RF-106). */
  readonly tenant: string
  readonly nombre: string
  /** El plazo acordado con el cliente (RF-125). Declarado: nada lo usa todavía. */
  readonly retencionDias: number
}

/** RF-106: da de alta el workspace de un cliente de la agencia. */
export async function altaWorkspace(base: Base, w: AltaWorkspace): Promise<void> {
  await base.consulta(
    `insert into t25.workspaces (id, tenant_id, nombre, retencion_dias) values ($1, $2, $3, $4)
     on conflict (id) do update set nombre = excluded.nombre, retencion_dias = excluded.retencion_dias`,
    [w.id, w.tenant, w.nombre, w.retencionDias],
  )
  await registraComoDueno(base, w.tenant, 'plataforma', 'workspace:alta', { workspace: w.id, nombre: w.nombre, retencionDias: w.retencionDias })
}

/**
 * RF-114 y RF-115: asigna a una persona de la agencia a un workspace, y lo anota con quién lo hizo. Si la persona es
 * de otra agencia, lo niega el disparador (RF-113) y aquí no se escribe ni la bitácora.
 */
export async function asignaPersona(base: Base, a: { workspace: string; usuario: string; por: string }): Promise<void> {
  const r = await base.consulta<{ tenant_id: string }>(
    `insert into t25.workspace_personas (workspace_id, usuario_id, asignado_por) values ($1, $2, $3)
     on conflict (workspace_id, usuario_id) do update set asignado_por = excluded.asignado_por, asignado_en = now()
     returning (select tenant_id from t25.workspaces where id = $1) as tenant_id`,
    [a.workspace, a.usuario, a.por],
  )
  const tenant = r[0]?.tenant_id
  if (tenant !== undefined) {
    await registraComoDueno(base, tenant, a.por, 'workspace:persona:asignada', { workspace: a.workspace, usuario: a.usuario })
  }
}

/** RF-115: quitar también se anota. Quitar nunca necesita permiso extra: cerrar no es abrir. */
export async function quitaPersona(base: Base, a: { workspace: string; usuario: string; por: string }): Promise<void> {
  const r = await base.consulta<{ tenant_id: string }>(
    `delete from t25.workspace_personas where workspace_id = $1 and usuario_id = $2
     returning (select tenant_id from t25.workspaces where id = $1) as tenant_id`,
    [a.workspace, a.usuario],
  )
  const tenant = r[0]?.tenant_id
  if (tenant !== undefined) {
    await registraComoDueno(base, tenant, a.por, 'workspace:persona:quitada', { workspace: a.workspace, usuario: a.usuario })
  }
}

/**
 * RF-124: marca el workspace como cerrado. SOLO el estado — no apaga análisis ni borra nada, que es RF-124 a RF-128 y
 * no está construido. Se deja explícito para que nadie lo confunda con un cierre de verdad.
 */
export async function cierra(base: Base, w: { workspace: string; por: string }): Promise<void> {
  const r = await base.consulta<{ tenant_id: string }>(
    `update t25.workspaces set estado = 'cerrado', cerrado_en = now() where id = $1 and estado = 'activo' returning tenant_id`,
    [w.workspace],
  )
  const tenant = r[0]?.tenant_id
  if (tenant !== undefined) {
    await registraComoDueno(base, tenant, w.por, 'workspace:cerrado', { workspace: w.workspace })
  }
}

export interface WorkspaceVisible { readonly id: string; readonly nombre: string; readonly estado: string }

/**
 * RF-114: los workspaces a los que esta PERSONA entra — el selector, no el workspace en el que está parada. Que
 * devuelva todos los asignados y no solo el del token es deliberado: a los suyos ya tiene acceso, así que enumerarlos
 * no dice nada que no supiera. Lo que RF-116 protege es otra pregunta, «¿existe ESTE?», y ahí uno sin asignar responde
 * cero filas igual que uno inexistente, sin distinguirse.
 */
export async function workspacesDelToken(base: Base, claims: Record<string, unknown>): Promise<readonly WorkspaceVisible[]> {
  return comoRol(base, 't25_superficie', claims, async (s) => {
    const filas = await s.consulta<{ id: string; nombre: string; estado: string }>(
      'select id, nombre, estado from t25.workspaces order by id',
    )
    return filas.map((f) => ({ id: f.id, nombre: f.nombre, estado: f.estado }))
  })
}
