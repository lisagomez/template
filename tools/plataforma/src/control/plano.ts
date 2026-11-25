/**
 * El plano de control: alta de celdas y tenants, credenciales de agente revocables, break-glass con caducidad, el
 * enrutador `tenant → celda → región` y la bitácora. Lo que siembra o revoca lo corre el laboratorio como dueño; lo
 * que piden las superficies (¿este token puede entrar?, registrar una acción) va por `comoRol` y RLS.
 */
import { randomUUID } from 'node:crypto'
import { comoRol, type Base, type Sesion } from '../base/tipos.js'
import { permisosDe, ROLES, type Permiso } from './permisos.js'
import type { ClaimsT25 } from './tokens.js'

export interface Celda { readonly id: string; readonly region: string; readonly modo: 'pool' | 'silo' | 'en_su_red'; readonly anillo: 'canario' | 'anillo-1' | 'anillo-2' | 'lts' }
export interface AltaTenant { readonly id: string; readonly nombre: string; readonly modo: Celda['modo']; readonly celda: string; readonly rfc: string }
export interface Usuario { readonly id: string; readonly tenant: string; readonly nombre: string; readonly roles: readonly string[] }

export async function siembraCatalogo(base: Base): Promise<void> {
  for (const [rol, permisos] of Object.entries(ROLES)) for (const p of permisos) await base.consulta('insert into t25.permisos_rol (rol, permiso) values ($1, $2) on conflict do nothing', [rol, p])
}

export async function altaCelda(base: Base, c: Celda): Promise<void> {
  await base.consulta('insert into t25.celdas (id, region, modo, anillo) values ($1, $2, $3, $4) on conflict (id) do update set anillo = excluded.anillo', [c.id, c.region, c.modo, c.anillo])
}

export async function altaTenant(base: Base, t: AltaTenant): Promise<void> {
  await base.consulta('insert into t25.tenants (id, nombre, modo, celda_id, rfc) values ($1, $2, $3, $4, $5) on conflict (id) do nothing', [t.id, t.nombre, t.modo, t.celda, t.rfc])
}

export async function altaUsuario(base: Base, u: Usuario): Promise<void> {
  await base.consulta('insert into t25.usuarios (id, tenant_id, nombre, roles) values ($1, $2, $3, $4) on conflict (id) do update set roles = excluded.roles', [u.id, u.tenant, u.nombre, u.roles])
}

export interface Credencial { readonly id: string; readonly tenant: string; readonly tipo: 'agente' | 'breakglass'; readonly sujeto: string; readonly alcance: readonly string[]; readonly caduca: Date }

/** Una credencial de agente (o de break-glass) por tenant y alcance. Su `id` es el `jti` del token que la lleva. */
export async function emiteCredencial(base: Base, c: Omit<Credencial, 'id'> & { motivo?: string }): Promise<Credencial> {
  const id = `cred_${randomUUID()}`
  await base.consulta('insert into t25.credenciales (id, tenant_id, tipo, sujeto, alcance, motivo, caduca) values ($1, $2, $3, $4, $5, $6, $7)', [id, c.tenant, c.tipo, c.sujeto, c.alcance, c.motivo ?? null, c.caduca.toISOString()])
  await registraComoDueno(base, c.tenant, 'plataforma', `credencial:${c.tipo}:emitida`, { id, sujeto: c.sujeto, alcance: c.alcance, caduca: c.caduca.toISOString(), motivo: c.motivo ?? null })
  return { ...c, id }
}

export async function revoca(base: Base, id: string, motivo: string): Promise<void> {
  const r = await base.consulta<{ tenant_id: string }>('update t25.credenciales set revocada = now(), motivo = coalesce(motivo, \'\') || $2 where id = $1 and revocada is null returning tenant_id', [id, ` · revocada: ${motivo}`])
  if (r[0]) await registraComoDueno(base, r[0].tenant_id, 'plataforma', 'credencial:revocada', { id, motivo })
}

export type Acceso =
  | { ok: true; tenant: string; celda: string; region: string; permisos: Set<Permiso> }
  | { ok: false; motivo: 'tenant_inexistente' | 'tenant_de_baja' | 'celda_distinta' | 'credencial_inexistente' | 'credencial_revocada' | 'credencial_caducada' }

/**
 * ¿Este token (ya verificado en firma, audiencia y caducidad) puede entrar HOY? Lo decide el plano de control: el
 * tenant existe y está de alta, su celda es la del token (si el tenant se movió, los tokens viejos dejan de servir),
 * y si es de agente o break-glass, su credencial sigue viva. El break-glass que entra queda en la bitácora.
 */
export async function acceso(base: Base, c: ClaimsT25): Promise<Acceso> {
  const [t] = await base.consulta<{ celda_id: string; baja: string | null; region: string }>('select t.celda_id, t.baja, c.region from t25.tenants t join t25.celdas c on c.id = t.celda_id where t.id = $1', [c.tenant])
  if (!t) return { ok: false, motivo: 'tenant_inexistente' }
  if (t.baja) return { ok: false, motivo: 'tenant_de_baja' }
  if (t.celda_id !== c.celda) return { ok: false, motivo: 'celda_distinta' }
  if (c.tipo !== 'persona') {
    const [cr] = await base.consulta<{ revocada: string | null; caduca: string; tipo: string; alcance: string[] }>('select revocada, caduca, tipo, alcance from t25.credenciales where id = $1 and tenant_id = $2', [c.jti, c.tenant])
    if (!cr || cr.tipo !== c.tipo) return { ok: false, motivo: 'credencial_inexistente' }
    if (cr.revocada) return { ok: false, motivo: 'credencial_revocada' }
    if (new Date(cr.caduca).getTime() <= Date.now()) return { ok: false, motivo: 'credencial_caducada' }
    if (c.tipo === 'breakglass') await registraComoDueno(base, c.tenant, c.sub, 'breakglass:uso', { jti: c.jti })
    // Una credencial no humana puede MENOS que su rol: lo que su alcance diga, y nada que su rol no dé.
    const alcance = new Set(cr.alcance)
    return { ok: true, tenant: c.tenant, celda: t.celda_id, region: t.region, permisos: new Set([...permisosDe(c.roles)].filter((p) => alcance.has(p))) }
  }
  return { ok: true, tenant: c.tenant, celda: t.celda_id, region: t.region, permisos: permisosDe(c.roles) }
}

/** El enrutador: tenant → celda → región. El tenant viene del token; la celda, del plano de control. */
export async function enruta(base: Base, tenant: string): Promise<{ celda: string; region: string; modo: string; anillo: string } | null> {
  const [r] = await base.consulta<{ celda: string; region: string; modo: string; anillo: string }>('select c.id celda, c.region, c.modo, c.anillo from t25.tenants t join t25.celdas c on c.id = t.celda_id where t.id = $1 and t.baja is null', [tenant])
  return r ?? null
}

/** Registrar una acción COMO la superficie que la hizo: la RLS solo deja escribir en la bitácora del tenant del token. */
export async function registra(base: Base, c: ClaimsT25, accion: string, detalle: Record<string, unknown>): Promise<void> {
  await comoRol(base, 't25_superficie', { ...c }, (s) => s.consulta('insert into t25.bitacora (tenant_id, actor, accion, detalle) values ($1, $2, $3, $4)', [c.tenant, c.sub, accion, detalle]))
}

/**
 * Lo que registra la plataforma misma (altas, revocaciones, sync): como dueño, nunca desde una superficie. Acepta una
 * `Sesion` para escribir DENTRO de la transacción de quien llama (mover un tenant: el plano y su rastro, juntos).
 */
export async function registraComoDueno(base: Sesion, tenant: string, actor: string, accion: string, detalle: Record<string, unknown>): Promise<void> {
  await base.consulta('insert into t25.bitacora (tenant_id, actor, accion, detalle) values ($1, $2, $3, $4)', [tenant, actor, accion, detalle])
}

/** Recalcula la cadena de la bitácora de un tenant en SQL. `rota` = la primera fila cuya huella no cuadra. */
export async function verificaCadena(base: Base, tenant: string): Promise<{ ok: boolean; filas: number; rota: number | null }> {
  const filas = await base.consulta<{ n: string; ok: boolean }>(`
    select n, (previo = coalesce(lag(huella) over (order by n), 'genesis')
               and huella = encode(public.digest(previo || '|' || tenant_id || '|' || actor || '|' || accion || '|' || detalle::text || '|' || to_char(en at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US'), 'sha256'), 'hex')) ok
    from t25.bitacora where tenant_id = $1 order by n`, [tenant])
  const rota = filas.find((f) => !f.ok)
  return { ok: !rota, filas: filas.length, rota: rota ? Number(rota.n) : null }
}

/** El secreto de una credencial de agente: se devuelve UNA vez y se guarda solo su sha256. */
export async function secretoDeCredencial(base: Base, id: string): Promise<string> {
  const { createHash, randomBytes } = await import('node:crypto')
  const secreto = randomBytes(32).toString('base64url')
  await base.consulta('update t25.credenciales set secreto_sha256 = $2 where id = $1', [id, createHash('sha256').update(secreto).digest('hex')])
  return secreto
}

export async function fijaPresupuesto(base: Base, tenant: string, clase: string, topeUsd: number): Promise<void> {
  await base.consulta('insert into t25.presupuestos (tenant_id, clase, tope_usd) values ($1, $2, $3) on conflict (tenant_id, clase) do update set tope_usd = excluded.tope_usd', [tenant, clase, topeUsd])
}

export interface FilaGasto { readonly tenant: string; readonly claseTarea: string; readonly tope: number; readonly gastado: number; readonly llamadas: number; readonly sinDato: number }

export async function filaPresupuesto(base: Base, tenant: string, clase: string): Promise<FilaGasto | null> {
  const [f] = await base.consulta<{ tope_usd: string; gastado_usd: string; llamadas: number; sin_dato: number }>('select tope_usd, gastado_usd, llamadas, sin_dato from t25.presupuestos where tenant_id = $1 and clase = $2', [tenant, clase])
  return f ? { tenant, claseTarea: clase, tope: Number(f.tope_usd), gastado: Number(f.gastado_usd), llamadas: f.llamadas, sinDato: f.sin_dato } : null
}

/** Anota el gasto real; sin dato de coste suma la estimación y lo cuenta como `sin_dato` (nunca como cero). */
export async function anotaGasto(base: Base, tenant: string, clase: string, coste: number | null, estimado: number): Promise<void> {
  await base.consulta('update t25.presupuestos set gastado_usd = gastado_usd + $3, llamadas = llamadas + 1, sin_dato = sin_dato + $4 where tenant_id = $1 and clase = $2', [tenant, clase, coste ?? estimado, coste === null ? 1 : 0])
}
