/**
 * Un servicio del trío como agente A2A real: SDK oficial 1.1.0, JSON-RPC, protocolo 1.0, Agent Card
 * firmada. Mismo patrón y mismas reglas que la pasarela de `ventas-whatsapp`:
 *  - el inquilino sale del token, nunca de la petición;
 *  - lo ajeno y lo que está fuera de propósito responden igual que lo que no existe;
 *  - `ListTasks` no existe: enumeraría tareas de otros.
 *
 * El trabajo largo no vive dentro de la petición: `atiende` responde en el acto y `vista` dice cómo
 * va. Un cliente que cuelga no mata nada.
 *
 * Es LOCAL: escucha en 127.0.0.1. Exponerlo a un partner o a internet es gate humano, con C3 y C4.
 */
import { createHmac, timingSafeEqual, type KeyObject } from 'node:crypto';
import { A2A_CONTENT_TYPE, A2A_PROTOCOL_VERSION, A2A_VERSION_HEADER, Role, TaskState, generateAgentCardSignature } from '@a2a-js/sdk';
import type { AgentCard, Message, Task } from '@a2a-js/sdk';
import { DefaultRequestHandler, JsonRpcTransportHandler, defaultServerCallContextBuilder, validateVersion } from '@a2a-js/sdk/server';
import type { AgentExecutor, ExecutionEventBus, RequestContext, TaskStore } from '@a2a-js/sdk/server';
import { ContratoInvalido } from '../contrato.js';

export interface TokenTrio {
  readonly tenant: string;
  /** El servicio al que abre: un token del Ejecutor no sirve en el Orquestador. */
  readonly servicio: string;
  readonly skills: readonly string[];
  /** Solo un token de persona abre aprobar y decidir. Ningún agente lo tiene. */
  readonly persona?: boolean;
  readonly exp: number;
}

export function emiteToken(secreto: string, t: TokenTrio): string {
  const cuerpo = Buffer.from(JSON.stringify(t)).toString('base64url');
  return `${cuerpo}.${createHmac('sha256', secreto).update(cuerpo).digest('base64url')}`;
}

export function leeToken(secreto: string, token: string, ahora: number): TokenTrio | null {
  const [cuerpo, firma] = token.split('.');
  if (!cuerpo || !firma) return null;
  const [a, b] = [Buffer.from(createHmac('sha256', secreto).update(cuerpo).digest('base64url')), Buffer.from(firma)];
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const t = JSON.parse(Buffer.from(cuerpo, 'base64url').toString('utf8')) as TokenTrio;
    return typeof t.tenant === 'string' && typeof t.servicio === 'string' && Array.isArray(t.skills) && t.exp > ahora ? t : null;
  } catch { return null; }
}

export type EstadoA2A = 'trabajando' | 'espera' | 'completada' | 'fallida' | 'rechazada' | 'cancelada';

export interface ArtefactoA2A { readonly nombre: string; readonly datos: Record<string, unknown> }

export interface RespuestaA2A {
  readonly estado: EstadoA2A;
  readonly motivo?: string;
  readonly artefactos?: readonly ArtefactoA2A[];
}

export interface PeticionA2A {
  readonly inquilino: string;
  readonly skill: string;
  readonly datos: Record<string, unknown>;
  readonly taskId: string;
  readonly contextId: string;
  readonly persona: boolean;
}

export interface ManejadorA2A {
  /** Responde en el acto: el trabajo largo sigue por su cuenta. */
  atiende(p: PeticionA2A): Promise<RespuestaA2A>;
  /** El estado de ahora, para el inquilino dado. `null` si no existe para él. */
  vista(inquilino: string, taskId: string): Promise<RespuestaA2A | null>;
}

export interface SkillA2A { readonly id: string; readonly nombre: string; readonly descripcion: string }

export interface OpcionesServicio {
  readonly nombre: string;
  readonly descripcion: string;
  readonly base: string;
  readonly skills: readonly SkillA2A[];
  readonly manejador: ManejadorA2A;
  readonly secretoTokens: string;
  readonly llaveFirma: KeyObject;
  readonly kid: string;
  readonly reloj?: () => number;
}

const AL_SDK: Readonly<Record<EstadoA2A, TaskState>> = {
  trabajando: TaskState.TASK_STATE_WORKING, espera: TaskState.TASK_STATE_INPUT_REQUIRED, completada: TaskState.TASK_STATE_COMPLETED,
  fallida: TaskState.TASK_STATE_FAILED, rechazada: TaskState.TASK_STATE_REJECTED, cancelada: TaskState.TASK_STATE_CANCELED,
};

export function deEstadoSdk(s: TaskState | undefined): EstadoA2A {
  return (Object.entries(AL_SDK).find(([, v]) => v === s)?.[0] ?? (s === TaskState.TASK_STATE_SUBMITTED ? 'trabajando' : 'fallida')) as EstadoA2A;
}

const mensaje = (texto: string, contextId: string, taskId: string): Message => ({
  messageId: `m-${taskId}`, contextId, taskId, role: Role.ROLE_AGENT,
  parts: [{ content: { $case: 'text', value: texto }, metadata: undefined, filename: '', mediaType: 'text/plain' }],
  metadata: undefined, extensions: [], referenceTaskIds: [],
});

function aTask(r: RespuestaA2A, taskId: string, contextId: string): Task {
  return {
    id: taskId, contextId,
    status: { state: AL_SDK[r.estado], message: r.motivo ? mensaje(r.motivo, contextId, taskId) : undefined, timestamp: new Date().toISOString() },
    artifacts: (r.artefactos ?? []).map((a, i) => ({
      artifactId: `${taskId}-${i}`, name: a.nombre, description: '', metadata: undefined, extensions: [],
      parts: [{ content: { $case: 'data', value: a.datos }, metadata: undefined, filename: '', mediaType: 'application/json' }],
    })),
    history: [], metadata: undefined,
  };
}

/** Sin historial y sin listar. Lo fresco lo pone el servicio antes de cada lectura. */
class AlmacenDeTareas implements TaskStore {
  private readonly tareas = new Map<string, Task>();
  async save(task: Task): Promise<void> { this.tareas.set(task.id, { ...task, history: [] }); }
  async load(taskId: string): Promise<Task | undefined> { return this.tareas.get(taskId); }
  async list() { return { tasks: [], nextPageToken: '', pageSize: 0, totalSize: 0 }; }
  contexto(taskId: string): string { return this.tareas.get(taskId)?.contextId ?? taskId; }
  fija(task: Task): void { this.tareas.set(task.id, task); }
}

function puente(m: ManejadorA2A): AgentExecutor {
  return {
    async execute(rc: RequestContext, bus: ExecutionEventBus): Promise<void> {
      const meta = rc.userMessage.metadata ?? {};
      const parte = rc.userMessage.parts.find((p) => p.content?.$case === 'data');
      const carga = (parte?.content?.$case === 'data' ? parte.content.value : {}) as { skill?: string; datos?: Record<string, unknown> };
      let r: RespuestaA2A;
      try {
        r = await m.atiende({
          inquilino: String(meta.tenantVerificado ?? ''), persona: meta.personaVerificada === true, skill: String(carga.skill ?? ''),
          datos: carga.datos ?? {}, taskId: rc.taskId, contextId: rc.contextId,
        });
      } catch (e) {
        console.error(`[a2a] fallo atendiendo ${String(carga.skill)}: ${e instanceof Error ? e.message : String(e)}`);
        r = { estado: e instanceof ContratoInvalido ? 'rechazada' : 'fallida', motivo: e instanceof ContratoInvalido ? e.message : 'fallo interno' };
      }
      bus.publish({ kind: 'task', data: aTask(r, rc.taskId, rc.contextId) });
      bus.finished();
    },
    async cancelTask(_id: string, bus: ExecutionEventBus): Promise<void> { bus.finished(); },
  };
}

export function tarjeta(o: Pick<OpcionesServicio, 'nombre' | 'descripcion' | 'base' | 'skills'>): AgentCard {
  return {
    name: o.nombre, description: `${o.descripcion} Local: exponerlo es gate humano.`,
    supportedInterfaces: [{ url: `${o.base.replace(/\/$/, '')}/a2a`, protocolBinding: 'JSONRPC', tenant: '', protocolVersion: A2A_PROTOCOL_VERSION }],
    provider: undefined, version: '0.1.0', capabilities: { streaming: false, pushNotifications: false, extensions: [] },
    securitySchemes: { token: { scheme: { $case: 'httpAuthSecurityScheme', value: { description: 'Token con el inquilino y sus skills.', scheme: 'Bearer', bearerFormat: 'HMAC' } } } },
    securityRequirements: [{ schemes: { token: { list: [] } } }], defaultInputModes: ['application/json'], defaultOutputModes: ['application/json'],
    skills: o.skills.map((s) => ({ id: s.id, name: s.nombre, description: s.descripcion, tags: ['trio'], examples: [], inputModes: ['application/json'], outputModes: ['application/json'], securityRequirements: [] })),
    signatures: [],
  } as AgentCard;
}

export const NO_EXISTE = { code: -32001, message: 'tarea o recurso no encontrado' };
const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const rpc = (id: unknown, error: { code: number; message: string }, status = 200) =>
  new Response(JSON.stringify({ jsonrpc: '2.0', id: id ?? null, error }), { status, headers: { 'content-type': A2A_CONTENT_TYPE } });

export interface TrazaA2A { readonly metodo: string; readonly tenant: string; readonly resultado: string }

class ServicioA2A {
  private readonly o: OpcionesServicio;
  private readonly reloj: () => number;
  private readonly card: AgentCard;
  private readonly almacen = new AlmacenDeTareas();
  private readonly transporte: JsonRpcTransportHandler;
  readonly tarjeta: Promise<AgentCard>;
  readonly trazas: TrazaA2A[] = [];

  constructor(o: OpcionesServicio) {
    this.o = o;
    this.reloj = o.reloj ?? Date.now;
    this.card = tarjeta(o);
    this.transporte = new JsonRpcTransportHandler(new DefaultRequestHandler(this.card, this.almacen, puente(o.manejador)));
    this.tarjeta = generateAgentCardSignature(o.llaveFirma, { alg: 'ES256', kid: o.kid, typ: 'JOSE' })(this.card);
  }

  /** Trae el estado de ahora al almacén. `false` si para este inquilino no existe. */
  private async refresca(tenant: string, id: string): Promise<boolean> {
    const v = await this.o.manejador.vista(tenant, id);
    if (!v) return false;
    this.almacen.fija(aTask(v, id, this.almacen.contexto(id)));
    return true;
  }

  /** Deja pasar solo lo del inquilino del token y sus skills. Todo lo demás es «no existe». */
  private async autoriza(cuerpo: Record<string, unknown>, t: TokenTrio): Promise<{ code: number; message: string } | null> {
    const metodo = String(cuerpo.method ?? '');
    const params = esObjeto(cuerpo.params) ? cuerpo.params : {};
    const pedido = typeof params.tenant === 'string' && params.tenant ? params.tenant : t.tenant;
    if (pedido !== t.tenant || t.servicio !== this.o.nombre) return NO_EXISTE;
    if (metodo === 'ListTasks' || metodo === 'CancelTask') return { code: -32601, message: 'metodo no disponible' };
    if (metodo === 'GetTask') return (await this.refresca(t.tenant, String(params.id ?? ''))) ? null : NO_EXISTE;
    if (metodo !== 'SendMessage' || !esObjeto(params.message)) return null;
    const m = params.message;
    const partes = Array.isArray(m.parts) ? m.parts : [];
    const datos = partes.map((p) => (esObjeto(p) && esObjeto(p.data) ? p.data : null)).find(Boolean) as Record<string, unknown> | undefined;
    if (!t.skills.includes(String(datos?.skill ?? ''))) return NO_EXISTE;
    if (typeof m.taskId === 'string' && m.taskId && !(await this.refresca(t.tenant, m.taskId))) return NO_EXISTE;
    m.metadata = { ...(esObjeto(m.metadata) ? m.metadata : {}), tenantVerificado: t.tenant, personaVerificada: t.persona === true };
    return null;
  }

  private async transporta(cuerpo: Record<string, unknown>, request: Request): Promise<Response> {
    const cabeceras: Record<string, string> = {};
    request.headers.forEach((v, k) => { cabeceras[k] = v; });
    const ctx = defaultServerCallContextBuilder({ extensions: undefined, user: undefined, headers: cabeceras, requestedVersion: request.headers.get(A2A_VERSION_HEADER)?.slice(0, 32) || undefined });
    validateVersion(ctx.requestedVersion, this.card, 'JSONRPC');
    return new Response(JSON.stringify(await this.transporte.handle(cuerpo, ctx)), { headers: { 'content-type': A2A_CONTENT_TYPE } });
  }

  private async rpc(request: Request): Promise<Response> {
    let cuerpo: Record<string, unknown> = {};
    try { const c: unknown = await request.json(); if (esObjeto(c)) cuerpo = c; } catch { return rpc(null, { code: -32700, message: 'el cuerpo no es JSON' }); }
    const token = leeToken(this.o.secretoTokens, (request.headers.get('authorization') ?? '').replace(/^Bearer /, ''), this.reloj());
    if (!token) return rpc(cuerpo.id, { code: -32001, message: 'no autenticado' }, 401);
    const traza = (resultado: string) => this.trazas.push({ metodo: String(cuerpo.method ?? ''), tenant: token.tenant, resultado });
    const negado = await this.autoriza(cuerpo, token);
    if (negado) { traza(negado === NO_EXISTE ? 'no_existe' : 'cerrado'); return rpc(cuerpo.id, negado); }
    try {
      const r = await this.transporta(cuerpo, request);
      traza('ok');
      return r;
    } catch (e) {
      const m = JsonRpcTransportHandler.mapToJSONRPCError(e);
      traza(`error ${m.code}`);
      return rpc(cuerpo.id, m.code === -32603 ? { code: -32603, message: 'fallo interno' } : { code: m.code, message: m.message });
    }
  }

  readonly atiende = async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/.well-known/agent-card.json')) return new Response(JSON.stringify(await this.tarjeta), { headers: { 'content-type': 'application/json' } });
    if (url.pathname === '/salud') return new Response(JSON.stringify({ ok: true, servicio: this.o.nombre, pid: process.pid }), { headers: { 'content-type': 'application/json' } });
    if (url.pathname !== '/a2a' || request.method !== 'POST') return new Response('no encontrado', { status: 404 });
    return this.rpc(request);
  };
}

export const creaServicioA2A = (o: OpcionesServicio) => new ServicioA2A(o);
