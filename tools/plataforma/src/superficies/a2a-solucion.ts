/**
 * La tarea larga de A2A `plataforma.aplicar_solucion`, en dos tiempos:
 *   1. PROPONE: la huella → la solución con más tenants verificados → un PLAN (pasos + verificación) con su sha256 →
 *      un mensaje en la sala con el bloque «aprobar/rechazar» atado a ESE sha256 → la tarea queda en input-required;
 *   2. APLICA (cuando el agente vuelve sobre la misma tarea): solo si una PERSONA aprobó ese plan EXACTO —el sha256 se
 *      recalcula del plan guardado, así que un plan cambiado después de aprobar no se aplica—; corre los pasos en el
 *      runtime del tenant, verifica, y deja aplicación + verificación en el grafo (con la traza y la aprobación).
 */
import { randomUUID } from 'node:crypto'
import { creaCanal, publica, aprobado, agregaParticipante, registraAprobacion, type EstadoSala } from '../../../sala-a2a/dist/index.js'
import type { Base } from '../base/tipos.js'
import { canonico, sha256 } from '../contrato/generadores.js'
import { propone, promueveCandidatas, registraAplicacion, registraVerificacion } from '../grafo/soluciones.js'
import type { Runbook } from '../grafo/runbooks.js'
import type { DestinoTenant } from './mcp-remoto.js'

export interface Plan { readonly tenant: string; readonly huella: string; readonly solucion: string; readonly nodoSolucion: string; readonly pasos: Runbook['pasos']; readonly verificacion: Runbook['verificacion']; readonly ranking: unknown; readonly tarea: string; readonly incidente: string | null }
export interface Pendiente { readonly plan: Plan; readonly sha256: string; readonly mensaje: string; readonly agente: string }
export type ResultadoTarea = { estado: 'input_required' | 'completed' | 'rejected' | 'failed'; motivo: string; artefactos: { nombre: string; datos: Record<string, unknown> }[] }

export interface Sala { estado: EstadoSala; guarda(): void }

export const huellaPlan = (p: Plan) => sha256(canonico(p))

function canalDe(sala: Sala, tenant: string): string {
  const id = `soluciones-${tenant}`
  if (!sala.estado.canales.some((c) => c.id === id)) sala.estado = creaCanal(sala.estado, { id, tenant, slug: 'soluciones', nombre: 'Soluciones por aplicar', departamento: 'plataforma' })
  return id
}

export async function proponeSolucion(base: Base, sala: Sala, o: { tenant: string; huella: string; tarea: string; agente: string }): Promise<{ pendiente: Pendiente | null; resultado: ResultadoTarea }> {
  const p = await propone(base, o.huella)
  if (!p) return { pendiente: null, resultado: { estado: 'rejected', motivo: `ninguna solución conocida para la huella ${o.huella}`, artefactos: [] } }
  const [inc] = await base.consulta<{ id: string }>("select id from t25.grafo where clase = 'nodo' and tipo = 'incidente' and tenant_id = $1 and huella = $2 order by n desc limit 1", [o.tenant, o.huella])
  const plan: Plan = { tenant: o.tenant, huella: o.huella, solucion: `${p.runbook.id}@${p.runbook.version}`, nodoSolucion: p.nodo, pasos: p.runbook.pasos, verificacion: p.runbook.verificacion, ranking: p.ranking, tarea: o.tarea, incidente: inc?.id ?? null }
  const sha = huellaPlan(plan)
  const mensaje = `msg_${randomUUID().slice(0, 12)}`
  // El canal ANTES de leer `sala.estado`: como argumento, el estado viejo se evaluaba primero y el canal no existía.
  const canal = canalDe(sala, o.tenant)
  sala.estado = publica(sala.estado, { id: mensaje, canal, autor: { tipo: 'agente', id: 't25-plataforma' }, departamento: 'plataforma', cuerpo: `El agente ${o.agente} pide aplicar ${plan.solucion} (${p.runbook.descripcion}) por la huella ${o.huella}. Pasos: ${plan.pasos.map((x) => x.op).join(', ')}.`, bloques: [{ tipo: 'acciones', acciones: ['aprobar', 'rechazar'], sha256: sha, taskId: o.tarea }], creado: new Date().toISOString() })
  sala.guarda()
  return {
    pendiente: { plan, sha256: sha, mensaje, agente: o.agente },
    resultado: { estado: 'input_required', motivo: `esperando la aprobación de una persona en la sala (mensaje ${mensaje}, plan ${sha.slice(0, 12)})`, artefactos: [{ nombre: 'plan', datos: { ...plan, sha256: sha, mensaje } }] },
  }
}

const rechazado = (sala: Sala, tarea: string, sha: string) => sala.estado.aprobaciones.find((a) => a.taskId === tarea && a.sha256 === sha && a.accion === 'rechazar') ?? null

export async function aplicaSolucion(base: Base, sala: Sala, p: Pendiente, d: DestinoTenant, traza: { traceId: string; cab: Record<string, string> }): Promise<ResultadoTarea> {
  const sha = huellaPlan(p.plan)
  if (sha !== p.sha256) return { estado: 'rejected', motivo: 'el plan guardado no es el que se aprobó: su sha256 cambió', artefactos: [] }
  if (rechazado(sala, p.plan.tarea, sha)) return { estado: 'rejected', motivo: 'una persona rechazó el plan en la sala', artefactos: [] }
  const ap = aprobado(sala.estado, p.plan.tarea, sha)
  if (!ap) return { estado: 'input_required', motivo: `sin aprobación humana para el plan ${sha.slice(0, 12)}: nada se aplica`, artefactos: [] }
  const cab = { 'content-type': 'application/json', 'x-t25-interno': d.secreto, ...traza.cab }
  const pasos: Record<string, unknown>[] = []
  const verifs: { herramienta: string; ok: boolean }[] = []
  const registra = (ok: boolean, extra: Record<string, unknown> = {}) => registraAplicacion(base, { tenant: p.plan.tenant, solucion: p.plan.nodoSolucion, incidente: p.plan.incidente, agente: p.agente, aprobacion: ap.id, aprobadaPor: ap.decididaPor, sha256: sha, traza: traza.traceId, tarea: p.plan.tarea })
    .then(async (apl) => ({ apl, ver: await registraVerificacion(base, apl, p.plan.tenant, ok, { verificaciones: verifs, traza: traza.traceId, ...extra }) }))
  try {
    for (const paso of p.plan.pasos) pasos.push((await (await fetch(`${d.url}/mantenimiento`, { method: 'POST', headers: cab, body: JSON.stringify({ op: paso.op }) })).json()) as Record<string, unknown>)
    for (const v of p.plan.verificacion) {
      const r = (await (await fetch(`${d.url}/mcp`, { method: 'POST', headers: cab, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: v.herramienta, arguments: v.args } }) })).json()) as { result?: { isError?: boolean; content?: { text: string }[] } }
      verifs.push({ herramienta: v.herramienta, ok: !r.result?.isError && (r.result?.content?.[0]?.text ?? '').includes(v.espera) })
    }
  } catch (e) {
    // El paso pudo correr en el runtime aunque su respuesta no se lea: queda en el grafo como aplicación INTERRUMPIDA,
    // verificada en falso, y la excepción sigue su camino (el agente recibe el error t25, N19). Sin el texto de la
    // excepción en el grafo. Solo una caída del proceso deja un paso sin rastro (revisor fresco, 2026-11-25).
    await registra(false, { interrumpida: true, pasosConRespuesta: pasos.length })
    throw e
  }
  const ok = verifs.every((x) => x.ok)
  const { apl, ver } = await registra(ok)
  const nuevas = await promueveCandidatas(base)
  return {
    estado: ok ? 'completed' : 'failed', motivo: ok ? `aplicada y verificada ${p.plan.solucion}` : 'aplicada, pero la verificación falló',
    artefactos: [{ nombre: 'aplicacion', datos: { trace_id: traza.traceId, huella: p.plan.huella, solucion: p.plan.solucion, sha256: sha, aprobacion: ap.id, decididaPor: ap.decididaPor, resultado: ok ? 'verificada' : 'fallida', verificaciones: verifs, pasos, grafo: { aplicacion: apl, verificacion: ver }, reglasCandidatas: nuevas } }],
  }
}

/** Una persona decide en la sala, a SU nombre (el principal sale del token, no del cuerpo). */
export function decide(sala: Sala, persona: { sub: string; tenant: string }, mensaje: string, accion: 'aprobar' | 'rechazar'): { ok: true; id: string } | { ok: false; motivo: string } {
  try {
    sala.estado = agregaParticipante(sala.estado, persona.tenant, persona.sub)
    const m = sala.estado.mensajes.find((x) => x.id === mensaje)
    if (!m || m.tenant !== persona.tenant) return { ok: false, motivo: 'no existe el mensaje' }
    const id = `apr_${randomUUID().slice(0, 12)}`
    sala.estado = registraAprobacion(sala.estado, { principal: { tipo: 'humano', id: persona.sub } }, { id, mensaje, accion, decidida: new Date().toISOString() })
    sala.guarda()
    return { ok: true, id }
  } catch (e) { return { ok: false, motivo: e instanceof Error ? e.message : String(e) } }
}

