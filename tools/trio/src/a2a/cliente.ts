/**
 * El lado cliente: antes de delegar descarga la Agent Card y verifica su firma. Una tarjeta falsa o
 * alterada no recibe ni una tarea.
 *
 * Un plazo agotado o una conexión caída no dicen que el otro lado esté caído: son
 * `SinEstadoConfirmado`, y así se reportan.
 */
import { Role, type AgentCard, type AgentCardSignatureVerifier, type Task } from '@a2a-js/sdk';
import { ClientFactory, ClientFactoryOptions, JsonRpcTransportFactory, type Client } from '@a2a-js/sdk/client';
import { SinEstadoConfirmado } from '../errores.js';
import { deEstadoSdk, type EstadoA2A } from './servicio.js';

export interface OpcionesCliente {
  readonly urlTarjeta: string;
  readonly token: (inquilino: string) => string;
  readonly verificador: AgentCardSignatureVerifier;
  readonly fetch?: typeof fetch;
  readonly plazoMs?: number;
}

export interface VistaTarea {
  readonly id: string;
  readonly contextId: string;
  readonly estado: EstadoA2A;
  readonly motivo: string | null;
  readonly artefactos: Readonly<Record<string, Record<string, unknown>>>;
}

export class TarjetaNoConfiable extends Error {
  override readonly name = 'TarjetaNoConfiable';
}

export class NoExiste extends Error {
  override readonly name = 'NoExiste';
}

export interface ClienteA2A {
  envia(inquilino: string, skill: string, datos: Record<string, unknown>, o?: { taskId?: string; contextId?: string }): Promise<VistaTarea>;
  lee(inquilino: string, id: string): Promise<VistaTarea>;
}

function vistaDe(t: Task): VistaTarea {
  const parte = t.status?.message?.parts.find((p) => p.content?.$case === 'text');
  const artefactos: Record<string, Record<string, unknown>> = {};
  for (const a of t.artifacts) {
    const p = a.parts.find((x) => x.content?.$case === 'data');
    if (p?.content?.$case === 'data') artefactos[a.name] = p.content.value as Record<string, unknown>;
  }
  return { id: t.id, contextId: t.contextId, estado: deEstadoSdk(t.status?.state), motivo: parte?.content?.$case === 'text' ? parte.content.value : null, artefactos };
}

function traduce(e: unknown): Error {
  const x = e instanceof Error ? e : new Error(String(e));
  const texto = `${x.name} ${x.message}`;
  if (/no encontrado|not found|-32001/i.test(texto)) return new NoExiste('tarea o recurso no encontrado');
  if (/abort|timeout|fetch failed|ECONNREFUSED|ECONNRESET|socket|network/i.test(texto)) return new SinEstadoConfirmado(x.message.slice(0, 120));
  return x;
}

export async function tarjetaVerificada(url: string, f: typeof fetch, verificador: AgentCardSignatureVerifier): Promise<AgentCard> {
  let r: Response;
  try { r = await f(url); } catch (e) { throw traduce(e); }
  if (!r.ok) throw new TarjetaNoConfiable(`no se pudo leer la Agent Card (${r.status})`);
  const card = (await r.json()) as AgentCard;
  try { await verificador(card); } catch { throw new TarjetaNoConfiable('la firma de la Agent Card no verifica: no se delega'); }
  return card;
}

export function creaClienteA2A(o: OpcionesCliente): ClienteA2A {
  const f = o.fetch ?? fetch;
  const plazoMs = o.plazoMs ?? 30_000;
  let card: Promise<AgentCard> | null = null;
  const clientes = new Map<string, Promise<Client>>();

  function clienteDe(inquilino: string): Promise<Client> {
    const previo = clientes.get(inquilino);
    if (previo) return previo;
    card ??= tarjetaVerificada(o.urlTarjeta, f, o.verificador).catch((e: unknown) => { card = null; throw e; });
    const conToken: typeof fetch = (entrada, init) => {
      const cabeceras = new Headers(init?.headers);
      cabeceras.set('authorization', `Bearer ${o.token(inquilino)}`);
      return f(entrada, { ...init, headers: cabeceras, signal: AbortSignal.timeout(plazoMs) });
    };
    const fabrica = new ClientFactory(ClientFactoryOptions.createFrom(ClientFactoryOptions.default, { transports: [new JsonRpcTransportFactory({ fetchImpl: conToken })] }));
    const nuevo = card.then((c) => fabrica.createFromAgentCard(c));
    nuevo.catch(() => { clientes.delete(inquilino); });
    clientes.set(inquilino, nuevo);
    return nuevo;
  }

  return {
    async envia(inquilino, skill, datos, op = {}) {
      try {
        const cliente = await clienteDe(inquilino);
        const r = await cliente.sendMessage({
          tenant: inquilino,
          message: {
            messageId: crypto.randomUUID(), contextId: op.contextId ?? '', taskId: op.taskId ?? '', role: Role.ROLE_USER,
            parts: [{ content: { $case: 'data', value: { skill, datos } }, metadata: undefined, filename: '', mediaType: 'application/json' }],
            metadata: undefined, extensions: [], referenceTaskIds: [],
          },
          configuration: undefined, metadata: undefined,
        });
        if (!('status' in r)) throw new Error('el agente respondió con un mensaje, se esperaba una tarea');
        return vistaDe(r as Task);
      } catch (e) { throw traduce(e); }
    },
    async lee(inquilino, id) {
      try {
        const cliente = await clienteDe(inquilino);
        return vistaDe(await cliente.getTask({ tenant: inquilino, id, historyLength: 0 }));
      } catch (e) { throw traduce(e); }
    },
  };
}
