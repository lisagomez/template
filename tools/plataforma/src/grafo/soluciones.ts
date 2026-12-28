/**
 * El grafo de soluciones aplicadas. Todo se AGREGA (nunca se edita): un incidente con su huella, la solución que se
 * propuso, su aplicación (tenant, agente, aprobación humana, sha256 del plan aprobado, traza) y la verificación con
 * evidencia. Con 3+ tenants verificados, la solución pasa a CANDIDATA a regla: un borrador para el laboratorio, nunca
 * una regla firmada.
 */
import { randomUUID } from 'node:crypto'
import type { Base } from '../base/tipos.js'
import { RUNBOOKS, type Runbook } from './runbooks.js'

const id = (p: string) => `${p}_${randomUUID().slice(0, 12)}`

async function nodo(base: Base, tipo: string, o: { huella?: string | null; tenant?: string | null; datos?: Record<string, unknown>; id?: string }): Promise<string> {
  const nid = o.id ?? id(tipo.slice(0, 3))
  await base.consulta('insert into t25.grafo (clase, id, tipo, huella, tenant_id, datos) values ($1, $2, $3, $4, $5, $6) on conflict (id) do nothing', ['nodo', nid, tipo, o.huella ?? null, o.tenant ?? null, o.datos ?? {}])
  return nid
}

async function arista(base: Base, tipo: string, desde: string, hasta: string, datos: Record<string, unknown> = {}): Promise<void> {
  await base.consulta('insert into t25.grafo (clase, id, tipo, desde, hasta, datos) values ($1, $2, $3, $4, $5, $6)', ['arista', id('ari'), tipo, desde, hasta, datos])
}

/** La solución como nodo: una por (runbook@versión, huella). Idempotente. */
export async function siembraSolucion(base: Base, r: Runbook): Promise<string> {
  return nodo(base, 'solucion', { id: `sol_${r.id}_${r.version}_${r.huella}`, huella: r.huella, datos: { solucion: `${r.id}@${r.version}`, descripcion: r.descripcion } })
}

/** Un incidente por (tenant, huella, traza): llega desde las trazas (atributo `t25.error.huella`). */
export async function registraIncidente(base: Base, i: { tenant: string; huella: string; codigo: string; traza: string }): Promise<string> {
  const [ya] = await base.consulta<{ id: string }>("select id from t25.grafo where clase = 'nodo' and tipo = 'incidente' and tenant_id = $1 and huella = $2 and datos ->> 'traza' = $3", [i.tenant, i.huella, i.traza])
  if (ya) return ya.id
  return nodo(base, 'incidente', { huella: i.huella, tenant: i.tenant, datos: { codigo: i.codigo, traza: i.traza } })
}

export interface Ranking { readonly solucion: string; readonly aplicaciones: number; readonly verificadas: number; readonly tenantsVerificados: number }

export async function ranking(base: Base, huella: string): Promise<Ranking[]> {
  const filas = await base.consulta<{ solucion: string; aplicaciones: string; verificadas: string; tenants_verificados: string }>('select * from t25_priv.ranking_soluciones($1)', [huella])
  return filas.map((f) => ({ solucion: f.solucion, aplicaciones: Number(f.aplicaciones), verificadas: Number(f.verificadas), tenantsVerificados: Number(f.tenants_verificados) }))
}

/** La solución propuesta para una huella: la de más tenants verificados; sin historia, la del catálogo. */
export async function propone(base: Base, huella: string): Promise<{ runbook: Runbook; nodo: string; ranking: Ranking[] } | null> {
  for (const r of RUNBOOKS.filter((x) => x.huella === huella)) await siembraSolucion(base, r)
  const rk = await ranking(base, huella)
  const mejor = rk[0]
  const rb = RUNBOOKS.find((r) => mejor && mejor.solucion === `sol_${r.id}_${r.version}_${r.huella}`)
  return rb && mejor ? { runbook: rb, nodo: mejor.solucion, ranking: rk } : null
}

export interface Aplicacion { readonly tenant: string; readonly solucion: string; readonly incidente: string | null; readonly agente: string; readonly aprobacion: string; readonly aprobadaPor: string; readonly sha256: string; readonly traza: string; readonly tarea: string }

export async function registraAplicacion(base: Base, a: Aplicacion): Promise<string> {
  const ap = await nodo(base, 'aplicacion', { tenant: a.tenant, datos: { agente: a.agente, aprobacion: a.aprobacion, aprobadaPor: a.aprobadaPor, sha256: a.sha256, traza: a.traza, tarea: a.tarea } })
  await arista(base, 'aplicada_en', a.solucion, ap)
  if (a.incidente) await arista(base, 'resuelve', ap, a.incidente)
  return ap
}

export async function registraVerificacion(base: Base, aplicacion: string, tenant: string, ok: boolean, evidencia: Record<string, unknown>): Promise<string> {
  const v = await nodo(base, 'verificacion', { tenant, datos: { ok, ...evidencia } })
  await arista(base, 'verificada', aplicacion, v)
  return v
}

/** Soluciones con 3+ tenants verificados que aún no son candidatas: se agregan como nodo `regla` en estado candidata. */
export async function promueveCandidatas(base: Base, minimo = 3): Promise<{ solucion: string; tenants: number; regla: string }[]> {
  const out: { solucion: string; tenants: number; regla: string }[] = []
  for (const r of RUNBOOKS) {
    const sol = `sol_${r.id}_${r.version}_${r.huella}`
    const rk = (await ranking(base, r.huella)).find((x) => x.solucion === sol)
    if (!rk || rk.tenantsVerificados < minimo) continue
    const regla = `regla_${r.id}_${r.version}`
    const [ya] = await base.consulta('select 1 from t25.grafo where id = $1', [regla])
    if (ya) continue
    await nodo(base, 'regla', { id: regla, huella: r.huella, datos: { estado: 'candidata', solucion: `${r.id}@${r.version}`, tenants: rk.tenantsVerificados, firma: null } })
    await arista(base, 'promovida_a', sol, regla)
    out.push({ solucion: `${r.id}@${r.version}`, tenants: rk.tenantsVerificados, regla })
  }
  return out
}

/** La clave de equivalencia de una cápsula (spec 022, RF-19): `sha256:` y 64 hex, sin texto del cliente. */
const RE_CLAVE = /^sha256:[0-9a-f]{64}$/

export interface CapsulaVerificada {
  readonly tenant: string
  readonly clave: string
  /** `false` cuando el cliente la revirtió o dejó de valer: no se edita la marca anterior, se agrega otra. */
  readonly ok: boolean
  /** Hasta cuándo vale la evidencia (ISO); después no cuenta. `null` = sin caducidad. */
  readonly caduca?: string | null
}

/**
 * La capa de un cliente avisa que verificó (o ya no) una cápsula con esa clave (spec 022, RF-18). Solo la clave y el
 * ok: ni la cápsula ni su evidencia salen de la capa. Un tenant que no existe o está de baja no avisa.
 */
export async function registraCapsulaVerificada(base: Base, a: CapsulaVerificada): Promise<string> {
  if (!RE_CLAVE.test(a.clave)) throw new Error('clave inválida: sha256:<64 hex>, sin texto del cliente')
  if (a.caduca != null && Number.isNaN(Date.parse(a.caduca))) throw new Error('caduca inválida: una fecha ISO')
  const [t] = await base.consulta<{ baja: string | null }>('select baja from t25.tenants where id = $1', [a.tenant])
  if (!t) throw new Error(`tenant inexistente: ${a.tenant}`)
  if (t.baja) throw new Error(`tenant de baja: ${a.tenant}`)
  return nodo(base, 'capsula_verificada', { huella: a.clave, tenant: a.tenant, datos: { ok: a.ok, caduca: a.caduca ?? null } })
}

/** La regla de tres: cuántos clientes tienen verificada una cápsula con esa clave. Solo el número (RF-18). */
export async function clientesConCapsula(base: Base, clave: string): Promise<number> {
  if (!RE_CLAVE.test(clave)) throw new Error('clave inválida: sha256:<64 hex>')
  const [f] = await base.consulta<{ n: string }>('select t25_priv.clientes_con_capsula($1) n', [clave])
  return Number(f?.n ?? 0)
}

/** Recalcula la cadena completa en SQL. `rota` = la primera fila que no cuadra. */
export async function verificaCadenaGrafo(base: Base): Promise<{ ok: boolean; filas: number; rota: number | null }> {
  const f = await base.consulta<{ n: string; ok: boolean }>(`select n, (previo = coalesce(lag(cadena) over (order by n), 'genesis') and cadena = encode(public.digest(previo || '|' || clase || '|' || id || '|' || tipo || '|' || coalesce(desde, '') || '|' || coalesce(hasta, '') || '|' || coalesce(huella, '') || '|' || coalesce(tenant_id, '') || '|' || datos::text, 'sha256'), 'hex')) ok from t25.grafo order by n`)
  const rota = f.find((x) => !x.ok)
  return { ok: !rota, filas: f.length, rota: rota ? Number(rota.n) : null }
}
