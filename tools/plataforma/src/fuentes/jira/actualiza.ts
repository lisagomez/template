/**
 * Spec 021, RF-28 a RF-35, D-1, D-11, D-13 y D-14: actualizar las métricas de Jira de un tenant, a diario o a mano.
 *
 * 1. Toma el cerrojo de la fuente. Si hay otra actualización en curso, no empieza (una de hace más de una hora se da por
 *    muerta). A mano, además, exige 10 minutos desde el último intento (D-11).
 * 2. Renueva el acceso y guarda el refresh token rotado antes de usarlo (D-14). Si Atlassian dice `invalid_grant`, el
 *    tenant queda desconectado, con constancia (RF-38).
 * 3. Lee de Jira solo los proyectos elegidos, dentro del presupuesto de puntos del día, calcula en memoria y descarta los
 *    tickets (D-1).
 * 4. Escribe los agregados con la fila de la fuente bloqueada, y solo si su turno sigue ahí. Si se desconectó mientras
 *    tanto, el borrado gana y no se escribe nada. Lo de un proyecto quitado durante la lectura tampoco se escribe (RF-8).
 *
 * Ante un fallo se conservan los datos anteriores con su antigüedad real (RF-31), y queda el motivo, sin credencial
 * (RF-32).
 */
import { randomUUID } from 'node:crypto'
import { comoRol, type Sesion } from '../../base/tipos.js'
import { cuentaGrupos, soloProyectos, type AlmacenJira } from './almacen.js'
import { configJira } from './cliente.js'
import { renuevaAcceso, Revocado, type DepsConexion, type Quien } from './conexion.js'
import { borraTodo, type Constancia } from './desconecta.js'
import { FALLOS, FalloJira, leeJira, type Cuenta, type Freno, type Lector, type MotivoFallo } from './lector.js'
import { calculaMetricas } from './metricas.js'

export const DESACTUALIZADO_H = 48
export const INTERVALO_MANUAL_MS = 10 * 60_000
export const CERROJO_MUERTO_MS = 60 * 60_000
/**
 * Los puntos de la cuota de Atlassian que un tenant puede gastar en un día (D-13). El laboratorio decidió el
 * 2026-12-02, con lo que midió TAR-20, que un área mediana (4.500 tickets al año) tiene que caber: con la ventana de 6
 * meses gasta 31.744 por actualización, y 36.000 le deja margen. Caben dos por hora de la cuota de partida. Un tenant
 * más grande no se deja elegir lo que no cabe (`proyectos.ts`).
 */
export const PRESUPUESTO_PUNTOS_DIA = 36_000

export interface DepsActualiza extends DepsConexion {
  readonly almacen: AlmacenJira
  readonly espera?: (ms: number) => Promise<void>
  /** El freno compartido por un 429 de cuota global (D-13). */
  readonly freno?: Freno
  readonly presupuesto?: number
}

export type Actualizacion =
  | { readonly estado: 'actualizada'; readonly grupos: number; readonly puntos: number }
  | { readonly estado: 'no-conectada' | 'en-curso' | 'intervalo' | 'descartada' }
  /** Atlassian pidió no volver a llamar hasta `hasta` (RF-34): ni se intenta. */
  | { readonly estado: 'en-espera'; readonly hasta: string }
  | { readonly estado: 'fallo'; readonly motivo: MotivoFallo | 'interno'; readonly mensaje: string }
  | { readonly estado: 'revocada'; readonly constancia: Constancia | null }

interface Fila { readonly proyectos: string[]; readonly zona: string; readonly cloud_id: string; readonly dia: string | null; readonly puntos: number; readonly en_curso: string | null; readonly en_curso_desde: unknown; readonly intento: unknown; readonly espera_hasta: unknown }

/**
 * Los puntos gastados se SUMAN a los del día, nunca se escriben como total: dos operaciones a la vez (una actualización
 * y una lista de proyectos) se perdían una a la otra, y el presupuesto se podía esquivar (hallazgo del revisor fresco).
 */
const SUMA_PUNTOS = 'puntos = case when dia = $DIA::date then puntos + $GASTO else $GASTO end, dia = $DIA::date'
const sumaPuntos = (dia: number, gasto: number) => SUMA_PUNTOS.replaceAll('$DIA', `$${dia}`).replaceAll('$GASTO', `$${gasto}`)

const iso = (ms: number) => new Date(ms).toISOString()
const dia = (ms: number) => iso(ms).slice(0, 10)
/** Un `timestamptz` de la base (Date o texto) en milisegundos; `null` si no hay. */
const msDe = (v: unknown): number | null => (v === null || v === undefined ? null : new Date(v as string | Date).getTime())
const dormir = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms))
const trabajo = (tenant: string, actor: string) => ({ tenant, sub: actor })
const INTERNO = 'Fallo interno de la plataforma al actualizar. Se conservan los datos anteriores.'

async function tomaCerrojo(d: DepsActualiza, tenant: string, manual: boolean, turno: string, ahora: number): Promise<Fila | Exclude<Actualizacion, { estado: 'actualizada' | 'fallo' | 'revocada' | 'descartada' }>> {
  return comoRol(d.base, 't25_fuentes', trabajo(tenant, 'plataforma:jira'), async (s) => {
    const [f] = await s.consulta<Fila>('select proyectos, zona, cloud_id, dia::text dia, puntos, en_curso, en_curso_desde, intento, espera_hasta from t25.fuentes_jira for update')
    if (!f) return { estado: 'no-conectada' }
    if (f.en_curso && (msDe(f.en_curso_desde) ?? 0) > ahora - CERROJO_MUERTO_MS) return { estado: 'en-curso' }
    const espera = msDe(f.espera_hasta)
    if (espera !== null && espera > ahora) return { estado: 'en-espera', hasta: iso(espera) }
    if (manual && (msDe(f.intento) ?? 0) > ahora - INTERVALO_MANUAL_MS) return { estado: 'intervalo' }
    await s.consulta('update t25.fuentes_jira set en_curso = $1, en_curso_desde = $2, intento = $2', [turno, iso(ahora)])
    return f
  })
}

/** La escritura final: con la fila bloqueada y solo si el turno sigue ahí. */
async function escribe(s: Sesion, d: DepsActualiza, tenant: string, turno: string, metricas: ReturnType<typeof calculaMetricas>, gastado: number, ahora: number, o: OpcionesActualiza): Promise<Actualizacion> {
  const [f] = await s.consulta<{ proyectos: string[] }>('select proyectos from t25.fuentes_jira where en_curso = $1 for update', [turno])
  if (!f) return { estado: 'descartada' }
  const m = soloProyectos(metricas, f.proyectos)
  await d.almacen.guarda(tenant, m)
  await s.consulta(`update t25.fuentes_jira set en_curso = null, en_curso_desde = null, actualizada = $2, error = null, espera_hasta = null, ${sumaPuntos(3, 4)} where en_curso = $1`, [turno, iso(ahora), dia(ahora), gastado])
  await s.consulta('insert into t25.bitacora (tenant_id, actor, accion, detalle) values ($1, $2, $3, $4)', [tenant, o.actor, 'jira:actualizada', { manual: o.manual, grupos: cuentaGrupos(m), puntos: gastado }])
  return { estado: 'actualizada', grupos: cuentaGrupos(m), puntos: gastado }
}

/** Suelta el cerrojo tras un fallo: conserva los datos y `actualizada`, y deja el motivo (RF-31, RF-32). */
async function anotaFallo(d: DepsActualiza, tenant: string, turno: string, gastado: number, ahora: number, motivo: MotivoFallo | 'interno', hasta: number | null, o: OpcionesActualiza): Promise<void> {
  const mensaje = motivo === 'interno' ? INTERNO : FALLOS[motivo]
  await comoRol(d.base, 't25_fuentes', trabajo(tenant, o.actor), async (s) => {
    const r = await s.consulta(`update t25.fuentes_jira set en_curso = null, en_curso_desde = null, error = $2, espera_hasta = $5, ${sumaPuntos(3, 4)} where en_curso = $1 returning 1`, [turno, { motivo, mensaje, en: iso(ahora) }, dia(ahora), gastado, hasta !== null && hasta > ahora ? iso(hasta) : null])
    if (r.length) await s.consulta('insert into t25.bitacora (tenant_id, actor, accion, detalle) values ($1, $2, $3, $4)', [tenant, o.actor, 'jira:actualizacion_fallida', { manual: o.manual, motivo }])
  })
}

export interface OpcionesActualiza { readonly manual: boolean; readonly actor: string }

/** Una actualización de un tenant. La pide el admin de datos (`manual`) o la diaria. */
export async function actualizaJira(d: DepsActualiza, tenant: string, o: OpcionesActualiza): Promise<Actualizacion> {
  const reloj = d.reloj ?? Date.now
  const ahora = reloj()
  const turno = randomUUID()
  const f = await tomaCerrojo(d, tenant, o.manual, turno, ahora)
  if ('estado' in f) return f
  const cuenta: Cuenta = { puntos: f.dia === dia(ahora) ? f.puntos : 0, tope: d.presupuesto ?? PRESUPUESTO_PUNTOS_DIA }
  const inicial = cuenta.puntos
  try {
    const acceso = await renuevaAcceso(d, tenant)
    // Se desconectó en medio, o otro proceso rotó el token a la vez: en el segundo caso la fila sigue ahí, y el cerrojo
    // lo suelta el `finally`.
    if (acceso === null) return { estado: 'descartada' }
    const l: Lector = { f: d.fetch ?? fetch, config: configJira(d.config), acceso, cloudId: f.cloud_id, cuenta, freno: d.freno ?? { hasta: 0 }, reloj, espera: d.espera ?? dormir }
    const metricas = calculaMetricas(await leeJira(l, f.proyectos, f.zona))
    return await comoRol(d.base, 't25_fuentes', trabajo(tenant, o.actor), (s) => escribe(s, d, tenant, turno, metricas, cuenta.puntos - inicial, ahora, o))
  } catch (e) {
    if (e instanceof Revocado) return { estado: 'revocada', constancia: await borraTodo(d, tenant, 'revocacion', 'plataforma:jira') }
    await anotaFallo(d, tenant, turno, cuenta.puntos - inicial, ahora, e instanceof FalloJira ? e.motivo : 'interno', e instanceof FalloJira ? e.hasta : null, o)
    if (!(e instanceof FalloJira)) throw e
    return { estado: 'fallo', motivo: e.motivo, mensaje: e.message }
  } finally {
    await sueltaCerrojo(d, tenant, turno, o.actor)
  }
}

/**
 * Toda salida de una actualización suelta el cerrojo de su turno, también la que nadie ha escrito todavía: soltarlo en
 * cada `return` dejó una sin soltar (0.8.1), y el tenant quedó «en curso» una hora. Si ya lo soltó `escribe` o
 * `anotaFallo`, o la fila se borró o es de otra conexión, no toca nada. Si la base no responde, no tapa el resultado ni
 * el error de arriba: el cerrojo caduca solo (`CERROJO_MUERTO_MS`).
 */
async function sueltaCerrojo(d: DepsActualiza, tenant: string, turno: string, actor: string): Promise<void> {
  try {
    await comoRol(d.base, 't25_fuentes', trabajo(tenant, actor), (s) => s.consulta('update t25.fuentes_jira set en_curso = null, en_curso_desde = null where en_curso = $1', [turno]))
  } catch {
    // El respaldo es la caducidad del cerrojo: ver arriba.
  }
}

/**
 * La diaria (RF-28): actualiza, uno tras otro, los tenants a los que ya les tocó su hora fija de hoy (D-13). Un 429 de
 * cuota global frena a todos los que siguen (`freno` compartido).
 */
export async function actualizaDiarias(d: DepsActualiza): Promise<{ readonly tenant: string; readonly resultado: Actualizacion }[]> {
  const ahora = (d.reloj ?? Date.now)()
  const tocan = await comoRol(d.base, 't25_fuentes', trabajo('', 'plataforma:jira-diaria'), (s) => s.consulta<{ t: string }>('select t25_priv.jira_tocan($1) t', [iso(ahora)]))
  const comun = { ...d, freno: d.freno ?? { hasta: 0 } }
  const out: { tenant: string; resultado: Actualizacion }[] = []
  for (const { t } of tocan) out.push({ tenant: t, resultado: await actualizaJira(comun, t, { manual: false, actor: 'plataforma:jira-diaria' }) })
  return out
}

/**
 * Un lector de la API para una consulta suelta (la lista de proyectos), con el mismo presupuesto del día que las
 * actualizaciones: pedir la lista una y otra vez también gasta la cuota de todos (O4).
 */
export async function conLector<T>(d: DepsActualiza, tenant: string, fn: (l: Lector) => Promise<T>): Promise<T | null> {
  const reloj = d.reloj ?? Date.now
  const ahora = reloj()
  const [f] = await comoRol(d.base, 't25_fuentes', trabajo(tenant, 'plataforma:jira'), (s) => s.consulta<Pick<Fila, 'cloud_id' | 'dia' | 'puntos' | 'espera_hasta'>>('select cloud_id, dia::text dia, puntos, espera_hasta from t25.fuentes_jira'))
  if (!f) return null
  const espera = msDe(f.espera_hasta)
  if (espera !== null && espera > ahora) throw new FalloJira('limite', espera)
  const acceso = await renuevaAcceso(d, tenant)
  if (acceso === null) return null
  const cuenta: Cuenta = { puntos: f.dia === dia(ahora) ? f.puntos : 0, tope: d.presupuesto ?? PRESUPUESTO_PUNTOS_DIA }
  const inicial = cuenta.puntos
  let hasta: number | null = null
  try {
    return await fn({ f: d.fetch ?? fetch, config: configJira(d.config), acceso, cloudId: f.cloud_id, cuenta, freno: d.freno ?? { hasta: 0 }, reloj, espera: d.espera ?? dormir })
  } catch (e) {
    if (e instanceof FalloJira) hasta = e.hasta
    throw e
  } finally {
    const esperaNueva = hasta !== null && hasta > ahora ? iso(hasta) : null
    await comoRol(d.base, 't25_fuentes', trabajo(tenant, 'plataforma:jira'), (s) => s.consulta(`update t25.fuentes_jira set ${sumaPuntos(1, 2)}, espera_hasta = coalesce($3::timestamptz, espera_hasta)`, [dia(ahora), cuenta.puntos - inicial, esperaNueva]))
  }
}

export interface EstadoJira {
  readonly conectada: boolean
  readonly proyectos: readonly string[]
  /** La última actualización correcta (RF-30): `null` si todavía no hubo ninguna. */
  readonly actualizada: string | null
  readonly antiguedadHoras: number | null
  /** Más de 48 h desde la última actualización correcta (RF-33). */
  readonly desactualizada: boolean
  readonly enCurso: boolean
  /** El último fallo, con su motivo y sin credencial (RF-32). Se borra con la siguiente actualización correcta. */
  readonly error: { readonly motivo: string; readonly mensaje: string; readonly en: string } | null
  /** Hasta cuándo pidió Atlassian que no se le llame (RF-34), si sigue en el futuro. */
  readonly esperaHasta: string | null
  /** La constancia de la última desconexión, si ahora no está conectada y quien pregunta es admin de datos. */
  readonly constancia: Constancia | null
}

/** El estado de la fuente, por superficie y con `datos:leer`: la RLS solo deja ver el del propio tenant. */
export async function estadoJira(d: { readonly base: DepsActualiza['base']; readonly reloj?: () => number }, quien: Quien): Promise<EstadoJira> {
  const ahora = (d.reloj ?? Date.now)()
  return comoRol(d.base, 't25_superficie', { tenant: quien.tenant, sub: quien.sub, roles: quien.roles }, async (s) => {
    const [f] = await s.consulta<{ proyectos: string[]; actualizada: unknown; en_curso: string | null; en_curso_desde: unknown; error: EstadoJira['error']; espera_hasta: unknown }>('select proyectos, actualizada, en_curso, en_curso_desde, error, espera_hasta from t25.fuentes_jira')
    if (!f) {
      const [c] = await s.consulta<{ motivo: Constancia['motivo']; conteos: Constancia['conteos']; en: unknown }>('select motivo, conteos, en from t25.jira_constancias order by n desc limit 1')
      return { conectada: false, proyectos: [], actualizada: null, antiguedadHoras: null, desactualizada: false, enCurso: false, error: null, esperaHasta: null, constancia: c ? { motivo: c.motivo, conteos: c.conteos, en: iso(msDe(c.en) ?? 0) } : null }
    }
    const actualizada = msDe(f.actualizada)
    const horas = actualizada === null ? null : (ahora - actualizada) / 3_600_000
    return {
      conectada: true, proyectos: f.proyectos, actualizada: actualizada === null ? null : iso(actualizada), antiguedadHoras: horas,
      desactualizada: horas !== null && horas > DESACTUALIZADO_H,
      enCurso: Boolean(f.en_curso) && (msDe(f.en_curso_desde) ?? 0) > ahora - CERROJO_MUERTO_MS,
      error: f.error, constancia: null,
      esperaHasta: (msDe(f.espera_hasta) ?? 0) > ahora ? iso(msDe(f.espera_hasta) ?? 0) : null,
    }
  })
}
