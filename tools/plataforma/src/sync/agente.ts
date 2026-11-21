/**
 * El agente de sync del tenant: un ciclo, solo SALIENTE (lee el registro, manda un reporte; nadie le escribe). Pasos:
 *   1. el ancla de firmas es la que se fijó al dar de alta (si cambió, no confía en nada);
 *   2. el release del canal verifica (firma, artefactos, ruta de versión);
 *   3. preflight en sombra → informe con veredicto;
 *   4. sin aprobación del admin del tenant SOBRE ESE INFORME, espera;
 *   5. aplica (ranura nueva + puntero atómico) y vigila el SLO con tráfico; si se quema, revierte solo;
 *   6. reporta: solo conteos, huellas y veredictos — ni cifras ni texto del tenant (C4).
 */
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { canonico } from '../contrato/generadores.js'
import { permisosDe } from '../control/permisos.js'
import { llaveDeJwk, verificaJwt } from '../control/tokens.js'
import { leeAncla } from '../release/sshsig.js'
import { estadoCelda, verificaRelease, type Fuente } from '../release/verifica.js'
import type { Release } from '../release/manifiesto.js'
import { aplicaMigraciones, planMigraciones } from './migraciones.js'
import { preflight, type Informe } from './preflight.js'
import { anotaEstado, apunta, enRanura, leeActual, leeConfig, rutas } from './ranuras.js'
import { arrancaRuntime, juzga, mide, type Veredicto } from './slo.js'

export type Estado = 'al_dia' | 'firma_rechazada' | 'preflight_rechazado' | 'esperando_aprobacion' | 'aplicado' | 'revertido' | 'ancla_cambiada' | 'anillo_congelado'

export interface Resultado { readonly estado: Estado; readonly version: string | null; readonly instalada: string | null; readonly motivo?: string; readonly informe?: Informe; readonly slo?: Veredicto }

/** Lo que sale del tenant hacia el plano de control: nada que diga una cifra ni un texto del negocio. */
export interface Reporte { readonly tenant: string; readonly estado: Estado; readonly version: string | null; readonly instalada: string | null; readonly informe: string | null; readonly doradas: { iguales: number; explicadas: number; distintas: number } | null; readonly slo: { quemado: boolean; tasaError: number; p95Ms: number; memoriaMb: number } | null; readonly motivo: string | null; readonly en: string }
export interface Reportero { reporta(r: Reporte): Promise<void> }

const rutaVetados = (d: string) => join(d, 'sync', 'vetados.json')
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex')

/**
 * El motivo que SALE del tenant: los nombres de los pasos que fallaron y nada más. Nunca texto libre del informe: un
 * motivo libre citó una vez la cifra de una dorada (hallazgo del recorrido F1, 2026-11-21), y una cifra del tenant no
 * sale de su red (C4). El detalle completo se queda en el informe local.
 */
export function motivoSaliente(r: Resultado): string | null {
  const i = r.informe
  if (r.estado === 'preflight_rechazado' && i) {
    const p: string[] = []
    if (i.migraciones.rechazo) p.push('migraciones')
    if (i.capa && !i.capa.dbt.ok) p.push('dbt')
    if (i.capa && !i.capa.mf.ok) p.push('metricflow')
    const distintas = i.doradas.filter((x) => x.veredicto === 'distinta').map((x) => x.id)
    if (distintas.length) p.push(`doradas_distintas:${distintas.join(',')}`)
    for (const [prod, c] of Object.entries(i.contrato)) if (!c.cubre || !c.huellaCoincide) p.push(`contrato:${prod}:${c.cambio}`)
    if (i.regresion && !i.regresion.ok) p.push(`regresion:${i.regresion.casos.filter((c) => !c.ok).map((c) => c.id).join(',')}`)
    return p.join(' · ')
  }
  if (r.estado === 'revertido' && r.slo) return `slo:${r.slo.motivos.map((m) => m.split(' ')[0]).join(',')}`
  if (r.estado === 'aplicado' || r.estado === 'esperando_aprobacion' || r.estado === 'anillo_congelado') return r.estado
  return r.motivo ?? null // firma, ancla, versión: texto de la plataforma, sin datos del tenant
}

export function reporteDe(tenant: string, r: Resultado): Reporte {
  const d = r.informe?.doradas
  return {
    tenant, estado: r.estado, version: r.version, instalada: r.instalada, informe: r.informe?.sha256 ?? null,
    doradas: d ? { iguales: d.filter((x) => x.veredicto === 'igual').length, explicadas: d.filter((x) => x.veredicto === 'explicada').length, distintas: d.filter((x) => x.veredicto === 'distinta').length } : null,
    slo: r.slo ? { quemado: r.slo.quemado, tasaError: r.slo.tasaError, p95Ms: r.slo.p95Ms, memoriaMb: r.slo.memoriaMb } : null,
    motivo: motivoSaliente(r), en: new Date().toISOString(),
  }
}

/** La aprobación: un JWT del IdP del tenant, de alguien con `release:aprobar`, para ESTE release y ESTE informe. */
export function verificaAprobacion(dirTenant: string, version: string, informe: Informe): { ok: true; quien: string } | { ok: false; motivo: string } {
  const ruta = rutas(dirTenant).aprobacion(version)
  if (!existsSync(ruta)) return { ok: false, motivo: 'sin aprobación' }
  const cfg = leeConfig(dirTenant)
  const llave = llaveDeJwk(cfg.idp.jwk)
  const v = verificaJwt(readFileSync(ruta, 'utf8').trim(), { llave: (k) => (k === cfg.idp.jwk['kid'] ? llave : null), emisor: cfg.idp.emisor, audiencia: `t25-sync:${cfg.tenant}` })
  if (!v.ok) return { ok: false, motivo: `aprobación inválida: ${v.motivo}` }
  const c = v.claims as typeof v.claims & { release?: string; informe?: string }
  if (c.tenant !== cfg.tenant) return { ok: false, motivo: 'la aprobación es de otro tenant' }
  if (!permisosDe(c.roles).has('release:aprobar')) return { ok: false, motivo: `${c.sub} no tiene release:aprobar` }
  if (c.release !== version || c.informe !== informe.sha256) return { ok: false, motivo: 'la aprobación es de otro release o de otro informe' }
  return { ok: true, quien: c.sub }
}

/** Promueve la sombra a ranura: el estado se vuelve a copiar de la ranura viva (pudo cambiar) y se re-migra. */
function promueve(dirTenant: string, rel: Release, sql: (a: string) => string, actual: string | null): string {
  const sombra = rutas(dirTenant).sombra(rel.version)
  const destino = rutas(dirTenant).ranura(rel.version)
  rmSync(destino, { recursive: true, force: true })
  mkdirSync(dirname(destino), { recursive: true })
  renameSync(sombra, destino)
  if (actual) {
    const r = enRanura(destino)
    rmSync(r.oraculoHome, { recursive: true, force: true })
    cpSync(enRanura(actual).oraculoHome, r.oraculoHome, { recursive: true })
    aplicaMigraciones(r.oraculoDb, rel, planMigraciones(r.oraculoDb, rel, { inicial: false }), sql)
  }
  return destino
}

export interface OpcionesCiclo { readonly fuente: Fuente; readonly reportero?: Reportero; readonly vigilancia?: { rondas: number; concurrencia: number }; readonly version?: string }

export async function ciclo(dirTenant: string, o: OpcionesCiclo): Promise<Resultado> {
  const cfg = leeConfig(dirTenant)
  const actual = leeActual(dirTenant)
  const instalada = actual?.version ?? null
  const fin = async (r: Resultado) => { anotaEstado(dirTenant, { ...reporteDe(cfg.tenant, r) }); await o.reportero?.reporta(reporteDe(cfg.tenant, r)); return r }
  const anclaBytes = readFileSync(cfg.ancla)
  if (sha(anclaBytes) !== cfg.anclaSha256) return fin({ estado: 'ancla_cambiada', version: null, instalada, motivo: 'el ancla de firmas no es la fijada al dar de alta: un ancla no se edita para que algo pase' })
  const v = await verificaRelease(o.fuente, { canal: cfg.canal, ancla: leeAncla(anclaBytes.toString()), instalado: instalada, ...(o.version ? { version: o.version } : {}) })
  if (!v.ok) {
    if (v.paso === 'version' && /no es posterior/.test(v.motivo)) return { estado: 'al_dia', version: instalada, instalada }
    return fin({ estado: 'firma_rechazada', version: null, instalada, motivo: `${v.paso}: ${v.motivo}` })
  }
  // Error budget: con la celda congelada solo entra un arreglo. El agente no puede saltarse esto: el estado va firmado.
  const vista = join(dirTenant, 'sync', 'celda-vista.json')
  let celda = await estadoCelda(o.fuente, cfg.celda, leeAncla(anclaBytes.toString()))
  // Un estado de celda que ya se vio y DESAPARECE del registro no vuelve a «no congelada»: falla cerrada (revisor fresco).
  const previa = existsSync(vista) ? (JSON.parse(readFileSync(vista, 'utf8')) as { desde?: string }) : null
  if (celda.motivo === 'sin estado publicado' && previa) celda = { congelada: true, motivo: 'el estado firmado de la celda desapareció del registro: ante la duda, congelada' }
  // Un estado firmado MÁS VIEJO que el ya visto es un replay (un espejo sirviendo el «en verde» de antes): congelada.
  // Formato anterior sin `desde`: si lo visto decía congelada y ahora llega «en verde», no se puede descartar un replay.
  else if (previa && !previa.desde && (previa as { congelada?: boolean }).congelada === true && !celda.congelada) celda = { congelada: true, motivo: 'lo visto decía congelada y no trae fecha para descartar un replay: ante la duda, congelada' }
  else if (celda.desde && previa?.desde && celda.desde < previa.desde) celda = { congelada: true, motivo: `estado de celda del ${celda.desde}, más viejo que el ya visto (${previa.desde}): replay, ante la duda congelada` }
  else if (celda.desde) { mkdirSync(join(dirTenant, 'sync'), { recursive: true }); writeFileSync(vista, JSON.stringify({ visto: new Date().toISOString(), desde: celda.desde, congelada: celda.congelada })) }
  if (celda.congelada && v.release.tipo !== 'arreglo') return fin({ estado: 'anillo_congelado', version: v.release.version, instalada, motivo: `anillo congelado: ${celda.motivo} · ${v.release.version} no es un arreglo` })
  const vetados = existsSync(rutaVetados(dirTenant)) ? (JSON.parse(readFileSync(rutaVetados(dirTenant), 'utf8')) as string[]) : []
  if (vetados.includes(v.release.version)) return { estado: 'revertido', version: v.release.version, instalada, motivo: `${v.release.version} se revirtió por SLO y queda vetada: no se reintenta sin un release nuevo` }
  const informeRuta = rutas(dirTenant).informe(v.release.version)
  const previo = existsSync(informeRuta) ? (JSON.parse(readFileSync(informeRuta, 'utf8')) as Informe) : null
  const informe = previo && existsSync(rutas(dirTenant).sombra(v.release.version)) ? previo : await preflight(dirTenant, v)
  if (informe.veredicto === 'rechazado') return fin({ estado: 'preflight_rechazado', version: v.release.version, instalada, motivo: informe.motivos.join(' · '), informe })
  const ap = verificaAprobacion(dirTenant, v.release.version, informe)
  if (!ap.ok) return fin({ estado: 'esperando_aprobacion', version: v.release.version, instalada, motivo: ap.motivo, informe })
  const sql = (a: string) => v.artefactos.get(a)!.toString('utf8')
  const ranuraVieja = actual ? rutas(dirTenant).ranura(actual.version) : null
  const nueva = promueve(dirTenant, v.release, sql, ranuraVieja)
  apunta(dirTenant, { version: v.release.version, ranura: nueva, desde: new Date().toISOString(), anterior: instalada })
  const rt = await arrancaRuntime(dirTenant, nueva)
  let slo: Veredicto
  try { slo = juzga(await mide(rt, o.vigilancia ?? { rondas: 6, concurrencia: 4 }), v.release.runtime.slo, cfg.presupuesto.memoriaMb) } finally { rt.detiene() }
  if (slo.quemado && actual) {
    apunta(dirTenant, { ...actual, desde: new Date().toISOString() })
    writeFileSync(rutaVetados(dirTenant), `${JSON.stringify([...vetados, v.release.version])}\n`)
    return fin({ estado: 'revertido', version: v.release.version, instalada: actual.version, motivo: `SLO quemado tras aplicar: ${slo.motivos.join('; ')} · aprobado por ${ap.quien}`, informe, slo })
  }
  return fin({ estado: 'aplicado', version: v.release.version, instalada: v.release.version, motivo: `aprobado por ${ap.quien}${slo.quemado ? ` · SLO quemado sin versión anterior a la que volver: ${slo.motivos.join('; ')}` : ''}`, informe, slo })
}

export const huellaReporte = (r: Reporte) => sha(canonico(r))
