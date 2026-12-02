/**
 * El frente A2A (SDK @a2a-js/sdk 1.3.0, JSON-RPC, protocolo 1.0) para OTROS agentes. La Agent Card se GENERA del
 * contrato (las mismas herramientas que el MCP, más las solo-A2A) y va FIRMADA (JWS ES256, llave publicada en
 * `/.well-known/jwks.json`). Multitenant: el tenant sale del token (audiencia = este frente) y lo ajeno es
 * indistinguible de lo que no existe. La sala (`/sala`) es donde una PERSONA aprueba o rechaza: un agente no puede.
 * LOCAL: exponerlo a un partner real es gate humano con C3 + C4.
 */
import { AsyncLocalStorage } from 'node:async_hooks'
import { createServer, type Server } from 'node:http'
import type { KeyObject } from 'node:crypto'
import { A2A_CONTENT_TYPE, A2A_PROTOCOL_VERSION, A2A_VERSION_HEADER, Role, TaskState, generateAgentCardSignature, type AgentCard, type Task } from '@a2a-js/sdk'
import { DefaultRequestHandler, JsonRpcTransportHandler, defaultServerCallContextBuilder, type AgentExecutor, type TaskStore } from '@a2a-js/sdk/server'
import type { Base } from '../base/tipos.js'
import { aSkills } from '../contrato/generadores.js'
import { acceso, registra } from '../control/plano.js'
import { aJwk, verificaJwt, type ClaimsT25, type ParLlaves } from '../control/tokens.js'
import { CONTRATOS } from '../contratos/index.js'
import { VERSION_PLATAFORMA } from '../contratos/plataforma.js'
import type { HerramientaContrato } from '../contrato/tipos.js'
import type { Permiso } from '../control/permisos.js'
import { clasificaError, errorVisible } from '../obs/errores.js'
import { sinObs, type Obs, type SpanVivo } from '../obs/traza.js'
import type { DepsActualiza } from '../fuentes/jira/actualiza.js'
import { ejecutaJira, HERRAMIENTAS_JIRA } from '../fuentes/jira/herramientas.js'
import { SOLO_LECTURA } from '../fuentes/jira/reglas.js'
import { aplicaSolucion, decide, proponeSolucion, type Pendiente, type ResultadoTarea, type Sala } from './a2a-solucion.js'
import { aguanta, cuerpo, esObjeto, json } from './http.js'
import type { DestinoTenant } from './mcp-remoto.js'

/** `jira`: la fuente Jira (spec 021). Sus skills se resuelven aquí, con el plano de control, como en el MCP remoto. */
export interface OpcionesA2A { readonly base: Base; readonly emisor: string; readonly recurso: string; readonly llaveIdp: (kid: string) => KeyObject | null; readonly firma: ParLlaves; readonly destino: (t: string) => DestinoTenant | null; readonly sala: Sala; readonly obs?: Obs; readonly jira?: DepsActualiza }

export function tarjeta(recurso: string): AgentCard {
  const skills = Object.values(CONTRATOS).flatMap((c) => aSkills(c))
  return {
    name: 't25-plataforma', description: 'La plataforma de Turno 25 para otros agentes: las herramientas del contrato único y tareas largas con aprobación humana. Local: exponerla es gate humano.',
    supportedInterfaces: [{ url: recurso, protocolBinding: 'JSONRPC', tenant: '', protocolVersion: A2A_PROTOCOL_VERSION }],
    provider: undefined, version: VERSION_PLATAFORMA, capabilities: { streaming: false, pushNotifications: false, extensions: [] },
    securitySchemes: { oauth: { scheme: { $case: 'httpAuthSecurityScheme', value: { description: 'Token del IdP con audiencia = este frente (RFC 8707); el tenant sale del token.', scheme: 'Bearer', bearerFormat: 'JWT' } } } },
    securityRequirements: [{ schemes: { oauth: { list: [] } } }], defaultInputModes: ['application/json'], defaultOutputModes: ['application/json'],
    skills: skills.map((s) => ({ ...s })), signatures: [],
  } as unknown as AgentCard
}

/**
 * El dueño de cada tarea se exige AQUÍ, en el almacén por el que el SDK pasa SIEMPRE (GetTask, CancelTask, continuar con
 * `taskId` o `task_id`…): no en el parseo de los parámetros, que tiene tantas formas como el SDK acepte (hallazgo del
 * revisor fresco: con `task_id` un tenant tomaba la tarea de otro). Sin dueño, o de otro tenant: no existe.
 */
class Tareas implements TaskStore {
  private readonly t = new Map<string, Task>()
  private readonly duenos = new Map<string, string>()
  private readonly tenantActual: () => string | null
  constructor(tenantActual: () => string | null) { this.tenantActual = tenantActual }
  async save(task: Task): Promise<void> {
    const yo = this.tenantActual(); const dueno = this.duenos.get(task.id)
    if (!yo || (dueno && dueno !== yo)) throw new Error('tarea o recurso no encontrado')
    this.duenos.set(task.id, yo)
    this.t.set(task.id, { ...task, history: [] })
  }
  async load(id: string): Promise<Task | undefined> {
    const yo = this.tenantActual()
    return yo && this.duenos.get(id) === yo ? this.t.get(id) : undefined
  }
  async list() { return { tasks: [], nextPageToken: '', pageSize: 0, totalSize: 0 } }
}

/** La herramienta del contrato detrás de una skill `producto.nombre`, o null. */
function herramientaDe(skill: string): HerramientaContrato | null {
  const [producto, ...resto] = skill.split('.')
  if (!producto || !Object.hasOwn(CONTRATOS, producto)) return null // `__proto__`, `constructor`… no son productos (revisor)
  return CONTRATOS[producto]!.herramientas.find((h) => h.nombre === resto.join('.')) ?? null
}

const ESTADO = { input_required: TaskState.TASK_STATE_INPUT_REQUIRED, completed: TaskState.TASK_STATE_COMPLETED, rejected: TaskState.TASK_STATE_REJECTED, failed: TaskState.TASK_STATE_FAILED } as const

function aTask(r: ResultadoTarea, taskId: string, contextId: string, tenant: string): Task {
  const texto = { messageId: `m-${taskId}-${Date.now()}`, contextId, taskId, role: Role.ROLE_AGENT, parts: [{ content: { $case: 'text', value: r.motivo }, metadata: undefined, filename: '', mediaType: 'text/plain' }], metadata: undefined, extensions: [], referenceTaskIds: [] }
  return { id: taskId, contextId, status: { state: ESTADO[r.estado], message: texto, timestamp: new Date().toISOString() }, artifacts: r.artefactos.map((a, i) => ({ artifactId: `${taskId}-${i}`, name: a.nombre, description: '', parts: [{ content: { $case: 'data', value: a.datos }, metadata: undefined, filename: '', mediaType: 'application/json' }], metadata: undefined, extensions: [] })), history: [], metadata: { tenant } } as unknown as Task
}

const rpc = (id: unknown, error: { code: number; message: string }, status = 200) => ({ status, cuerpo: { jsonrpc: '2.0', id: id ?? null, error } })

export function servidorA2A(o: OpcionesA2A): Server {
  const card = tarjeta(o.recurso)
  const firmada = generateAgentCardSignature(o.firma.privada, { alg: 'ES256', kid: o.firma.kid, typ: 'JOSE' })(card)
  const pendientes = new Map<string, Pendiente>()
  // La aplicación en curso de cada tarea. Dos peticiones a la vez sobre la misma tarea aprobada aplicaban DOS veces con
  // una sola aprobación: la tarea sigue en input-required hasta que la primera termina (revisor fresco, 2026-11-25).
  const enCurso = new Map<string, Promise<ResultadoTarea>>()
  const obs = o.obs ?? sinObs
  // El token de ESTA petición llega al ejecutor por el contexto asíncrono, nunca por una variable compartida: dos
  // peticiones concurrentes de tenants distintos no pueden cruzarse.
  type Peticion = { claims: ClaimsT25; permisos: ReadonlySet<Permiso>; traceId: string; cab: Record<string, string>; span: SpanVivo }
  const peticion = new AsyncLocalStorage<Peticion>()
  const tareas = new Tareas(() => peticion.getStore()?.claims.tenant ?? null)

  /** Lo que decide la tarea. Puede lanzar (el runtime caído, una respuesta que no es JSON): lo ataja `execute`. */
  async function resuelve(ctx: Peticion, taskId: string, datos: { skill?: string; datos?: Record<string, unknown> }): Promise<ResultadoTarea> {
    const c = ctx.claims
    let r: ResultadoTarea
    const d = o.destino(c.tenant)
    const h = herramientaDe(String(datos.skill ?? ''))
    // El permiso se comprueba AQUÍ: el runtime confía en la superficie (hallazgo del revisor fresco: por A2A un agente
    // o un auditor llamaban a oraculo_sql, y oraculo_confirmar_freno era alcanzable).
    const negado = !h && String(datos.skill ?? '').startsWith('plataforma.jira_') ? SOLO_LECTURA
      : !h || (h.superficies && !h.superficies.includes('a2a')) ? `la skill ${String(datos.skill)} no existe por A2A`
      : !ctx.permisos.has(h.permiso as Permiso) ? `tu rol no tiene ${h.permiso}`
        : h.efecto === 'destructiva' && h.nombre !== 'aplicar_solucion' && c.tipo !== 'persona' ? 'una herramienta destructiva no la llama un agente por A2A: pide plataforma.aplicar_solucion y espera a una persona en la sala'
          : null
    if (negado) r = { estado: 'rejected', motivo: negado, artefactos: [] }
    else if (!d) r = { estado: 'failed', motivo: 'el tenant no tiene runtime en su celda', artefactos: [] }
    else if (h && HERRAMIENTAS_JIRA.has(h.nombre)) r = await jira(ctx, d, h.nombre, datos.datos ?? {})
    else if (datos.skill === 'plataforma.aplicar_solucion') {
      const previo = pendientes.get(taskId)
      if (previo && previo.plan.tenant !== c.tenant) r = { estado: 'rejected', motivo: 'tarea o recurso no encontrado', artefactos: [] }
      else if (previo) {
        // Se toma ANTES del primer `await`: la segunda petición espera el resultado de la primera, no aplica otra vez.
        let curso = enCurso.get(taskId)
        if (!curso) {
          curso = aplicaSolucion(o.base, o.sala, previo, d, ctx).then((x) => { if (x.estado !== 'input_required') pendientes.delete(taskId); return x }).finally(() => enCurso.delete(taskId))
          enCurso.set(taskId, curso)
        }
        r = await curso
      }
      else {
        const p = await proponeSolucion(o.base, o.sala, { tenant: c.tenant, huella: String(datos.datos?.['huella'] ?? ''), tarea: taskId, agente: c.sub })
        if (p.pendiente) pendientes.set(taskId, p.pendiente)
        r = p.resultado
      }
    } else {
      const nombre = String(datos.skill ?? '').split('.').slice(1).join('.')
      const res = (await (await fetch(`${d.url}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-t25-interno': d.secreto, ...ctx.cab }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: nombre, arguments: datos.datos ?? {} } }) })).json()) as { result?: { isError?: boolean; content?: { text: string }[] }; error?: { message: string } }
      r = res.error || res.result?.isError ? { estado: 'failed', motivo: res.error?.message ?? res.result?.content?.[0]?.text ?? 'error', artefactos: [] } : { estado: 'completed', motivo: 'hecho', artefactos: [{ nombre, datos: { texto: res.result?.content?.[0]?.text ?? '' } }] }
    }
    await registra(o.base, c, `a2a:${datos.skill ?? 'desconocida'}`, { tarea: taskId, estado: r.estado })
    return r
  }

  /** ¿El contrato instalado en el tenant trae esta herramienta? Las `jira_*` llegan por release, como todas. */
  async function anunciada(d: DestinoTenant, cab: Record<string, string>, nombre: string): Promise<boolean> {
    const r = (await (await fetch(`${d.url}/mcp`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-t25-interno': d.secreto, ...cab }, body: JSON.stringify({ jsonrpc: '2.0', id: 0, method: 'tools/list' }) })).json()) as { result?: { tools?: { name: string }[] } }
    return (r.result?.tools ?? []).some((t) => t.name === nombre)
  }
  async function jira(ctx: Peticion, d: DestinoTenant, nombre: string, entrada: Record<string, unknown>): Promise<ResultadoTarea> {
    if (!o.jira) return { estado: 'failed', motivo: 'La fuente Jira no está configurada en esta pool.', artefactos: [] }
    if (!(await anunciada(d, ctx.cab, nombre))) return { estado: 'rejected', motivo: `la skill plataforma.${nombre} no existe por A2A`, artefactos: [] }
    const s = await ejecutaJira(o.jira, ctx.claims, ctx.permisos, nombre, entrada)
    return s.error ? { estado: 'failed', motivo: String(s.datos['error'] ?? 'error'), artefactos: [] } : { estado: 'completed', motivo: 'hecho', artefactos: [{ nombre, datos: s.datos }] }
  }
  const ejecutor: AgentExecutor = {
    async execute(rc, bus) {
      const ctx = peticion.getStore()!
      let skill = ''
      let r: ResultadoTarea
      try {
        const parte = rc.userMessage.parts.find((p) => p?.content?.$case === 'data')
        const datos = (parte?.content?.$case === 'data' ? parte.content.value : {}) as { skill?: string; datos?: Record<string, unknown> }
        skill = String(datos.skill ?? '')
        r = await resuelve(ctx, rc.taskId, datos)
      } catch (e) {
        // `execute` no lanza nunca: si lanzara, el SDK escribiría `Agent execution error: <mensaje>` en el ESTADO de la
        // tarea, que sale al agente (revisor, N19). Sale el error t25 (código y traza); la huella, a la traza.
        const mensaje = e instanceof Error ? e.message : String(e)
        const cl = clasificaError(skill, mensaje); const ev = errorVisible(cl.area, cl.n, skill, mensaje, ctx.traceId)
        ctx.span.error(ev.codigo); ctx.span.atributos({ 't25.error.codigo': ev.codigo, 't25.error.huella': ev.huella })
        r = { estado: 'failed', motivo: ev.texto, artefactos: [] }
      }
      bus.publish({ kind: 'task', data: aTask(r, rc.taskId, rc.contextId, ctx.claims.tenant) })
      bus.finished()
    },
    async cancelTask(taskId, bus) { pendientes.delete(taskId); bus.publish({ kind: 'statusUpdate', data: { taskId, contextId: '', status: { state: TaskState.TASK_STATE_CANCELED, message: undefined, timestamp: new Date().toISOString() }, metadata: undefined } } as never); bus.finished() },
  }
  const transporte = new JsonRpcTransportHandler(new DefaultRequestHandler(card, tareas, ejecutor))
  const verifica = (h: string | undefined) => { const t = (h ?? '').replace(/^Bearer\s+/i, ''); return t ? verificaJwt(t, { llave: o.llaveIdp, emisor: o.emisor, audiencia: o.recurso }) : null }

  return createServer(aguanta(async (req, res) => {
    const url = new URL(req.url ?? '/', o.recurso)
    if (url.pathname === '/.well-known/agent-card.json') return json(res, 200, await firmada)
    if (url.pathname === '/.well-known/jwks.json') return json(res, 200, { keys: [aJwk(o.firma)] })
    const v = verifica(req.headers.authorization)
    if (!v?.ok) return json(res, 401, { jsonrpc: '2.0', id: null, error: { code: -32001, message: `no autenticado${v ? `: ${v.motivo}` : ''}` } }, { 'www-authenticate': `Bearer resource_metadata="${url.origin}/.well-known/agent-card.json"` })
    const a = await acceso(o.base, v.claims)
    if (!a.ok) return json(res, 403, { error: a.motivo })
    const c = v.claims
    if (url.pathname === '/sala/decide' && req.method === 'POST') {
      // Solo una PERSONA con solucion:aplicar decide; un agente nunca (la sala lo rechaza igual: doble candado).
      if (c.tipo !== 'persona' || !a.permisos.has('solucion:aplicar')) return json(res, 403, { error: 'solo una persona con solucion:aplicar decide en la sala' })
      let b: { mensaje?: string; accion?: 'aprobar' | 'rechazar' }
      try { b = JSON.parse(await cuerpo(req)) as typeof b } catch { return json(res, 400, { error: 'cuerpo inválido' }) }
      // `null`, un número o una lista son JSON válido y no son un objeto: 400, no una caída (revisor, M1 b).
      if (!esObjeto(b)) return json(res, 400, { error: 'el cuerpo tiene que ser un objeto' })
      const r = decide(o.sala, { sub: c.sub, tenant: c.tenant }, String(b.mensaje ?? ''), b.accion === 'rechazar' ? 'rechazar' : 'aprobar')
      if (r.ok) await registra(o.base, c, `sala:${b.accion}`, { mensaje: b.mensaje })
      return json(res, r.ok ? 200 : 400, r)
    }
    if (url.pathname !== new URL(o.recurso).pathname || req.method !== 'POST') return json(res, 404, {})
    let p: Record<string, unknown>
    try { p = JSON.parse(await cuerpo(req)) as Record<string, unknown> } catch { return json(res, 400, rpc(null, { code: -32700, message: 'JSON inválido' }).cuerpo) }
    if (!esObjeto(p)) return json(res, 400, rpc(null, { code: -32600, message: 'la petición JSON-RPC tiene que ser un objeto' }).cuerpo)
    const metodo = String(p['method'] ?? '')
    if (metodo === 'ListTasks') return json(res, 200, rpc(p['id'], { code: -32601, message: 'método no disponible' }).cuerpo)
    await obs.span('invoke_agent t25-plataforma', { 'gen_ai.operation.name': 'invoke_agent', 'gen_ai.agent.name': 't25-plataforma', 'rpc.system': 'jsonrpc', 't25.tenant': c.tenant, 't25.credencial': c.tipo === 'persona' ? 'persona' : c.jti }, async (cab, s) => {
      const cabeceras: Record<string, string> = {}
      for (const [k, val] of Object.entries(req.headers)) if (typeof val === 'string') cabeceras[k] = val
      const ctx = defaultServerCallContextBuilder({ extensions: undefined, user: undefined, headers: cabeceras, requestedVersion: String(req.headers[A2A_VERSION_HEADER.toLowerCase()] ?? '') || undefined })
      try {
        const r = await peticion.run({ claims: c, permisos: a.permisos, traceId: s.traceId, cab, span: s }, () => transporte.handle(p as never, ctx))
        // El SDK devuelve un fallo interno DENTRO del resultado, con el texto de la excepción: no sale (revisor, N16).
        const e = (r as { error?: { code?: number } }).error
        json(res, 200, e?.code === -32603 ? rpc(p['id'], { code: -32603, message: 'fallo interno' }).cuerpo : r, { 'content-type': A2A_CONTENT_TYPE })
      } catch (e) {
        const m = JsonRpcTransportHandler.mapToJSONRPCError(e)
        json(res, 200, rpc(p['id'], { code: m.code, message: m.code === -32603 ? 'fallo interno' : m.message }).cuerpo)
      }
    }, { padre: String(req.headers['traceparent'] ?? ''), tipo: 2 })
  }))
}
