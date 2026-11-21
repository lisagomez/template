/**
 * Superficie A2A del estudio documental (solo localhost). Un agente con credencial encarga un documental y sigue la
 * Task larga por GetTask: submitted → working (estación por estación) → input-required (aprobación humana) → completed.
 * Si el guion espera a una persona (input-required con el artefacto `pendientes`), una credencial de PERSONA responde en
 * la misma tarea con {"ediciones": [...]}: solo sobre lo pendiente, y su texto vuelve a pasar por todas las revisiones.
 * Exponerla a un socio o a internet es gate humano con C3 + C4: aquí se rechaza todo lo que no venga de localhost.
 */
import { A2A_PROTOCOL_VERSION, A2A_VERSION_HEADER, Role, TaskState } from '@a2a-js/sdk'
import type { AgentCard, ListTasksResponse, Message, Task } from '@a2a-js/sdk'
import {
  DefaultRequestHandler, JsonRpcTransportHandler, defaultServerCallContextBuilder, validateVersion,
} from '@a2a-js/sdk/server'
import type { AgentExecutor, ExecutionEventBus, RequestContext, TaskStore } from '@a2a-js/sdk/server'
import { z } from 'zod'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { almacenDocumental, lanzaTrabajador, detieneTrabajador } from './estudio.ts'
import type { Tarea } from '../../../../../tools/documental/dist/tareas.js'

const ESTADOS: Record<Tarea['estado'], TaskState> = {
  submitted: TaskState.TASK_STATE_SUBMITTED, working: TaskState.TASK_STATE_WORKING, 'input-required': TaskState.TASK_STATE_INPUT_REQUIRED,
  completed: TaskState.TASK_STATE_COMPLETED, failed: TaskState.TASK_STATE_FAILED, canceled: TaskState.TASK_STATE_CANCELED, rejected: TaskState.TASK_STATE_REJECTED,
}

/** Lo que responde la persona: reescribe o quita (texto vacío) lo pendiente; los hechos, si los cambia, por su id. */
export const esquemaEdiciones = z.object({
  ediciones: z.array(z.object({
    donde: z.string().regex(/^(f\d{1,4}|titulo|tesis|resumen)$/),
    texto: z.string().max(400).refine((s) => !/[<>]/.test(s), 'sin marcado'),
    hechos: z.array(z.string().regex(/^h\d{1,4}$/)).max(8).optional(),
  }).strict()).min(1).max(6),
}).strict()

export const esquemaEncargo = z.object({
  tema: z.string().trim().min(8).max(300).refine((s) => !/[<>]/.test(s), 'sin marcado'),
  idioma: z.literal('es').default('es'),
  minutos: z.number().min(8).max(12).default(10),
  angulo: z.string().trim().max(300).optional(),
  topeUsd: z.number().positive().max(5).default(5),
}).strict()

function mensaje(texto: string, contextId: string, taskId: string): Message {
  return {
    messageId: crypto.randomUUID(), contextId, taskId, role: Role.ROLE_AGENT,
    parts: [{ content: { $case: 'text', value: texto }, metadata: undefined, filename: '', mediaType: 'text/plain' }],
    metadata: undefined, extensions: [], referenceTaskIds: [],
  }
}

/** Nuestra tarea (la escribe el trabajador) vista como Task del protocolo. */
export function comoTask(t: Tarea): Task {
  const progreso = t.pasos.map((p) => `${p.estacion}:${p.estado}`).join(' ')
  const pendientes = t.estado === 'input-required' && t.espera === 'ediciones'
  const artefactos = pendientes
    ? [{ artifactId: `${t.id}-pendientes`, name: 'pendientes', description: 'Frases que el crítico no deja pasar. Una credencial de PERSONA responde en esta tarea con {"ediciones": [{"donde", "texto", "hechos"?}]}: reescribir o quitar (texto vacío).', parts: [{ content: { $case: 'data' as const, value: (t.artefactos ?? {}) as Record<string, unknown> }, metadata: undefined, filename: '', mediaType: 'application/json' }], metadata: undefined, extensions: [] }]
    : t.estado === 'input-required' || t.estado === 'completed'
    ? [{ artifactId: `${t.id}-paquete`, name: 'paquete', description: 'Paquete listo para revisar: lo aprueba una persona por su huella. Publicar en YouTube lo hace esa persona.', parts: [{ content: { $case: 'data' as const, value: { huellaPaquete: t.huellaPaquete ?? null, ...(t.artefactos ?? {}) } }, metadata: undefined, filename: '', mediaType: 'application/json' }], metadata: undefined, extensions: [] }]
    : []
  return {
    id: t.id, contextId: t.contexto,
    status: { state: ESTADOS[t.estado], message: mensaje(`${t.mensaje ?? t.estado} · ${progreso}`, t.contexto, t.id), timestamp: t.actualizada },
    artifacts: artefactos, history: [], metadata: undefined,
  }
}

/** El protocolo guarda lo que publica el ejecutor; el progreso real lo escribe el trabajador en el almacén. */
export class AlmacenDeEncargos implements TaskStore {
  async save(task: Task): Promise<void> {
    if (task.status?.state === TaskState.TASK_STATE_CANCELED) {
      const t = await almacenDocumental().lee(task.id)
      if (t && t.estado !== 'canceled') await almacenDocumental().estado(task.id, 'canceled', 'cancelada por quien la encargó')
      detieneTrabajador(task.id)
    }
  }
  async load(taskId: string): Promise<Task | undefined> {
    if (!/^[A-Za-z0-9_-]{6,80}$/.test(taskId)) return undefined
    const t = await almacenDocumental().lee(taskId)
    return t ? comoTask(t) : undefined
  }
  /** ListTasks está cerrado en este agente: cada quien consulta su tarea por id. */
  async list(): Promise<ListTasksResponse> {
    return { tasks: [], nextPageToken: '', pageSize: 0, totalSize: 0 }
  }
}

function encargoDe(contexto: RequestContext): unknown {
  for (const p of contexto.userMessage.parts) {
    const c = p.content
    if (c?.$case === 'data') return c.value
    if (c?.$case === 'text') { try { return JSON.parse(c.value) } catch { return { tema: c.value } } }
  }
  return null
}

export class EjecutorDocumental implements AgentExecutor {
  private readonly quien: { nombre: string; rol: string }
  constructor(quien: { nombre: string; rol: string }) { this.quien = quien }

  /** Un mensaje sobre una tarea que ya existe: solo cuenta si espera ediciones y quien escribe es una persona. */
  private async continua(contexto: RequestContext, bus: ExecutionEventBus): Promise<void> {
    const almacen = almacenDocumental()
    const t = await almacen.lee(contexto.taskId)
    const responde = (tarea: Tarea, texto: string) => { bus.publish({ kind: 'task', data: { ...comoTask(tarea), status: { ...comoTask(tarea).status!, message: mensaje(texto, tarea.contexto, tarea.id) } } }); bus.finished() }
    if (!t) { bus.finished(); return }
    if (t.estado !== 'input-required' || t.espera !== 'ediciones') return responde(t, 'esta tarea no espera ediciones (la aprobación del paquete va por /api/documental/aprobacion)')
    if (this.quien.rol !== 'persona') return responde(t, 'solo una credencial de PERSONA edita el guion: un agente no escribe lo que el documental afirma')
    const r = esquemaEdiciones.safeParse(encargoDe(contexto))
    const pend = ((t.artefactos ?? {}) as { pendientes?: Array<{ donde: string }>; vuelta?: number })
    const fuera = r.success ? r.data.ediciones.filter((e) => !pend.pendientes?.some((p) => p.donde === e.donde)) : []
    if (!r.success || fuera.length) return responde(t, r.success ? `solo se edita lo pendiente: ${fuera.map((e) => e.donde).join(', ')} no lo está` : `ediciones inválidas: ${r.error.issues.map((i) => i.path.join('.') || i.message).join('; ').slice(0, 300)}`)
    const vuelta = pend.vuelta ?? 1
    await mkdir(almacen.carpetaDe(t.id), { recursive: true })
    await writeFile(join(almacen.carpetaDe(t.id), `ediciones-${vuelta}.json`), JSON.stringify({ vuelta, pendientes: pend.pendientes, ediciones: r.data.ediciones, quien: this.quien.nombre, cuando: new Date().toISOString() }, null, 2))
    const sigue = await almacen.estado(t.id, 'working', `${this.quien.nombre} editó ${r.data.ediciones.length} frase(s): el estudio sigue`, { espera: undefined })
    bus.publish({ kind: 'task', data: comoTask(sigue) })
    bus.finished()
    lanzaTrabajador(t.id)
  }

  async execute(contexto: RequestContext, bus: ExecutionEventBus): Promise<void> {
    if (contexto.task) return this.continua(contexto, bus)
    const r = esquemaEncargo.safeParse(encargoDe(contexto))
    if (!r.success) {
      bus.publish({ kind: 'task', data: { id: contexto.taskId, contextId: contexto.contextId, status: { state: TaskState.TASK_STATE_REJECTED, message: mensaje(`encargo inválido: ${r.error.issues.map((i) => i.path.join('.') + ' ' + i.message).join('; ')}`, contexto.contextId, contexto.taskId), timestamp: new Date().toISOString() }, artifacts: [], history: [], metadata: undefined } })
      bus.finished()
      return
    }
    const t = await almacenDocumental().creaTarea(contexto.taskId, contexto.contextId, r.data, this.quien.nombre)
    const trabajando = await almacenDocumental().estado(t.id, 'working', 'en cola: el estudio arranca')
    bus.publish({ kind: 'task', data: comoTask(trabajando) })
    bus.finished()
    lanzaTrabajador(t.id)
  }

  async cancelTask(taskId: string, bus: ExecutionEventBus): Promise<void> {
    detieneTrabajador(taskId)
    bus.publish({ kind: 'statusUpdate', data: { taskId, contextId: '', status: { state: TaskState.TASK_STATE_CANCELED, message: undefined, timestamp: new Date().toISOString() }, metadata: undefined } })
    bus.finished()
  }
}

export function tarjetaDocumental(base: string): AgentCard {
  const raiz = base.replace(/\/$/, '')
  return {
    name: 'estudio-documental',
    description: 'Produce documentales de negocios de 8 a 12 min en español a partir de un tema: hechos citados, guion verificado, voz local, animación por código y QA. Entrega un paquete para que una persona lo apruebe; nunca publica.',
    supportedInterfaces: [{ url: `${raiz}/api/documental/a2a`, protocolBinding: 'JSONRPC', tenant: '', protocolVersion: A2A_PROTOCOL_VERSION }],
    provider: undefined, version: '0.1.0',
    capabilities: { streaming: false, pushNotifications: false, extensions: [] },
    securitySchemes: { credencial: { scheme: { $case: 'httpAuthSecurityScheme', value: { description: 'Credencial de agente del estudio (Bearer). La da el laboratorio; se guarda solo su huella.', scheme: 'Bearer', bearerFormat: 'doc_ag_…' } } } },
    securityRequirements: [{ schemes: { credencial: { list: [] } } }],
    defaultInputModes: ['application/json', 'text/plain'], defaultOutputModes: ['application/json'],
    skills: [{ id: 'documental-de-negocios', name: 'Documental de negocios', description: 'Encargo: {"tema": "...", "minutos": 10, "angulo"?: "..."}. Tarea larga: consulta su progreso con GetTask. Si espera ediciones (artefacto pendientes), responde una PERSONA en la misma tarea con {"ediciones": [...]}.', tags: ['video', 'documental', 'youtube'], examples: ['{"tema":"Cómo LEGO estuvo a punto de quebrar y cómo se salvó","minutos":10}'], inputModes: ['application/json'], outputModes: ['application/json'], securityRequirements: [] }],
    signatures: [],
  }
}

const respuesta = (cuerpo: unknown, estado = 200) => new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'content-type': 'application/json' } })
const errorRpc = (id: unknown, code: number, message: string, estado = 200) => respuesta({ jsonrpc: '2.0', id: id ?? null, error: { code, message } }, estado)

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1', 'localhost'])

/** Solo desde esta máquina: Host local y, si hay X-Forwarded-For (Next lo pone en desarrollo), solo direcciones de loopback. */
export function esLocal(request: Request): boolean {
  const host = (request.headers.get('host') ?? '').replace(/:\d+$/, '')
  const reenviado = (request.headers.get('x-forwarded-for') ?? '').split(',').map((x) => x.trim()).filter(Boolean)
  return ['localhost', '127.0.0.1', '[::1]'].includes(host) && reenviado.every((x) => LOOPBACK.has(x))
}

export async function atiendeDocumental(request: Request): Promise<Response> {
  let cuerpo: Record<string, unknown> = {}
  try {
    if (!esLocal(request)) return errorRpc(null, -32001, 'el estudio documental solo atiende en localhost', 403)
    const quien = await almacenDocumental().quien(request.headers.get('authorization')?.replace(/^Bearer\s+/i, ''))
    if (!quien) return errorRpc(null, -32001, 'credencial ausente, inválida o revocada', 401)
    cuerpo = JSON.parse(await request.text()) as Record<string, unknown>
    if (cuerpo.method === 'ListTasks') return errorRpc(cuerpo.id, -32601, 'método no disponible en este agente')
    const ctx = defaultServerCallContextBuilder({ extensions: undefined, user: undefined, headers: Object.fromEntries(request.headers), requestedVersion: request.headers.get(A2A_VERSION_HEADER)?.slice(0, 16) || undefined })
    const tarjeta = tarjetaDocumental(new URL(request.url).origin)
    validateVersion(ctx.requestedVersion, tarjeta, 'JSONRPC')
    const manejador = new JsonRpcTransportHandler(new DefaultRequestHandler(tarjeta, new AlmacenDeEncargos(), new EjecutorDocumental(quien)))
    const r = await manejador.handle(cuerpo, ctx)
    if (typeof (r as { [Symbol.asyncIterator]?: unknown })[Symbol.asyncIterator] === 'function') return errorRpc(cuerpo.id, -32004, 'este agente no responde en flujo: consulta con GetTask')
    return respuesta(r)
  } catch (error) {
    const m = JsonRpcTransportHandler.mapToJSONRPCError(error)
    return errorRpc(cuerpo.id, typeof m.code === 'number' && m.code !== -32603 ? m.code : -32603, typeof m.code === 'number' && m.code !== -32603 ? m.message : 'fallo interno del estudio')
  }
}
