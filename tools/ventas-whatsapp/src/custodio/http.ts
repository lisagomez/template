/**
 * El protocolo entre la app y el custodio: `POST /v1/<operación>` con JSON y `Authorization: Bearer <credencial>`.
 * El manejador no sabe de Workers ni de Node (el Worker y las pruebas lo envuelven), y su respuesta nunca lleva un
 * token: lo que devuelve la fachada ya viene sin ellos. La credencial de la app pide envíos; la de administración
 * lee el registro y el estado, vuelve a cerrar los sobres y, solo con la puerta de prueba abierta, siembra el token
 * temporal del número de prueba de Meta (`siembra_prueba`; `retira_prueba` lo quita). Ninguna de las dos saca un token.
 */
import { esObjeto, texto } from '../comun/base.js';
import type { ClienteGraph, EventoCapi } from '../meta/graph.js';
import type { BovedaTokens, GraphBsp } from '../bsp/alta.js';
import type { Custodio, FachadaCustodio } from './custodio.js';

/** Una credencial corta se adivina: 32 caracteres como mínimo (`aleatorioBase64url(32)` da 43). */
export const LARGO_MINIMO_CREDENCIAL = 32;

export interface OpcionesManejador {
  custodio: Custodio;
  /** Quién llama → su credencial. El nombre es el `solicitante` del registro de aperturas. */
  credenciales: Record<string, string>;
  /** La credencial de administración, aparte de las de la app. */
  admin?: string;
}

export interface Peticion { ruta: string; autorizacion: string | null; cuerpo: unknown }
export interface Respuesta { status: number; cuerpo: unknown }

const utf8 = new TextEncoder();
/** Compara en tiempo constante respecto del contenido (el largo sí se nota, y por eso hay mínimo). */
function igual(a: string, b: string): boolean {
  const x = utf8.encode(a);
  const y = utf8.encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}

type Args = Record<string, unknown>;
const t = (a: Args, k: string) => texto(a[k]) ?? '';
const OPERACIONES_APP: Record<string, (f: FachadaCustodio, a: Args) => Promise<unknown>> = {
  envia_mensaje: (f, a) => f.graph.enviaMensaje(t(a, 'recurso'), esObjeto(a.cuerpo) ? a.cuerpo : {}),
  marca_leido: (f, a) => f.graph.marcaLeido(t(a, 'recurso'), t(a, 'wamid')),
  crea_qr: (f, a) => f.graph.creaQr(t(a, 'recurso'), t(a, 'mensaje'), a.formato === 'PNG' ? 'PNG' : 'SVG'),
  envia_eventos: (f, a) => f.graph.enviaEventos(t(a, 'recurso'), Array.isArray(a.eventos) ? (a.eventos as EventoCapi[]) : []),
  canjea_codigo: (f, a) => f.bsp.canjeaCodigo(t(a, 'code')),
  suscribe: (f, a) => f.bsp.suscribe(t(a, 'wabaId'), t(a, 'referencia')),
  desuscribe: (f, a) => f.bsp.desuscribe(t(a, 'wabaId'), t(a, 'referencia')),
  comparte_credito: (f, a) => f.bsp.comparteCredito(t(a, 'lineaId'), t(a, 'wabaId'), t(a, 'moneda')),
  registra: (f, a) => f.bsp.registra(t(a, 'phoneNumberId'), t(a, 'pin'), t(a, 'referencia')),
  telefono_de: async (f, a) => (await f.bsp.telefonoDe(t(a, 'phoneNumberId'), t(a, 'referencia'))) ?? null,
  guarda: async (f, a) => { await f.boveda.guarda(t(a, 'wabaId'), t(a, 'referencia')); return true; },
  lee: async (f, a) => (await f.boveda.lee(t(a, 'wabaId'))) ?? null,
  revoca: async (f, a) => { await f.boveda.revoca(t(a, 'wabaId')); return true; },
  seudonimo: (f, a) => f.seudonimo(t(a, 'inquilino'), t(a, 'waId')),
  asocia: async (f, a) => { await f.boveda.asocia?.(t(a, 'wabaId'), Array.isArray(a.recursos) ? a.recursos.filter((r): r is string => typeof r === 'string') : []); return true; },
};
const OPERACIONES_ADMIN: Record<string, (c: Custodio, a: Args) => Promise<unknown>> = {
  aperturas: (c, a) => c.aperturas(texto(a.compartimento)),
  estado: (c) => c.estado(),
  recierra: (c) => c.recierra(),
  siembra_prueba: (c, a) => c.siembraDePrueba('admin', t(a, 'wabaId'), t(a, 'phoneNumberId'), t(a, 'token')),
  retira_prueba: (c, a) => c.retiraPrueba('admin', t(a, 'wabaId')),
};

export function manejadorCustodio(o: OpcionesManejador): (p: Peticion) => Promise<Respuesta> {
  const todas = [...Object.values(o.credenciales), ...(o.admin ? [o.admin] : [])];
  if (todas.length === 0) throw new Error('el custodio necesita al menos una credencial');
  if (todas.some((c) => c.length < LARGO_MINIMO_CREDENCIAL)) throw new Error(`cada credencial del custodio lleva ${LARGO_MINIMO_CREDENCIAL} caracteres como mínimo`);
  const quien = (autorizacion: string | null): { app: string } | { admin: true } | null => {
    const dada = autorizacion?.startsWith('Bearer ') ? autorizacion.slice(7) : '';
    let app: string | null = null;
    for (const [nombre, cred] of Object.entries(o.credenciales)) if (igual(dada, cred)) app = nombre;
    const esAdmin = o.admin !== undefined && igual(dada, o.admin);
    return app ? { app } : esAdmin ? { admin: true } : null;
  };
  return async (p) => {
    const m = /^\/v1\/([a-z_]+)$/.exec(p.ruta);
    if (!m) return { status: 404, cuerpo: { error: 'no existe' } };
    const q = quien(p.autorizacion);
    if (!q) return { status: 401, cuerpo: { error: 'no autorizado' } };
    const op = m[1]!;
    const args: Args = esObjeto(p.cuerpo) ? p.cuerpo : {};
    const deApp = Object.hasOwn(OPERACIONES_APP, op) ? OPERACIONES_APP[op] : undefined;
    const deAdmin = Object.hasOwn(OPERACIONES_ADMIN, op) ? OPERACIONES_ADMIN[op] : undefined;
    try {
      if ('app' in q && deApp) return { status: 200, cuerpo: { valor: await deApp(o.custodio.para(q.app), args) } };
      if ('admin' in q && deAdmin) return { status: 200, cuerpo: { valor: await deAdmin(o.custodio, args) } };
    } catch (e) {
      return { status: 422, cuerpo: { error: e instanceof Error ? e.message : 'falló la operación' } };
    }
    return { status: deApp || deAdmin ? 403 : 404, cuerpo: { error: deApp || deAdmin ? 'esa credencial no hace esa operación' : 'no existe' } };
  };
}

type Fetch = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ status: number; json(): Promise<unknown> }>;

/** La app habla con el custodio por aquí: los mismos `ClienteGraph`, `GraphBsp` y `BovedaTokens`, sin un token. */
export function clienteDelCustodio(o: { url: string; credencial: string; fetch: Fetch }): { graph: ClienteGraph; bsp: GraphBsp; boveda: BovedaTokens; seudonimo(inquilino: string, waId: string): Promise<string> } {
  const pide = async (op: string, args: Args): Promise<{ ok: true; valor: unknown } | { ok: false; error: string }> => {
    try {
      const r = await o.fetch(`${o.url.replace(/\/$/, '')}/v1/${op}`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${o.credencial}` }, body: JSON.stringify(args) });
      const c = await r.json().catch(() => null);
      if (r.status === 200 && esObjeto(c) && 'valor' in c) return { ok: true, valor: c.valor };
      return { ok: false, error: (esObjeto(c) ? texto(c.error) : undefined) ?? `el custodio respondió ${r.status}` };
    } catch {
      return { ok: false, error: 'el custodio no responde' };
    }
  };
  const valor = async <T>(op: string, args: Args, siFalla: T): Promise<T> => { const r = await pide(op, args); return r.ok ? (r.valor as T) : siFalla; };
  const conError = async <T>(op: string, args: Args, siFalla: (error: string) => T): Promise<T> => { const r = await pide(op, args); return r.ok ? (r.valor as T) : siFalla(r.error); };
  const exige = async (op: string, args: Args) => { const r = await pide(op, args); if (!r.ok) throw new Error(r.error); };
  return {
    graph: {
      enviaMensaje: (recurso, cuerpo) => conError('envia_mensaje', { recurso, cuerpo }, (error) => ({ ok: false, codigo: 0, error })),
      marcaLeido: (recurso, wamid) => valor('marca_leido', { recurso, wamid }, false),
      creaQr: (recurso, mensaje, formato) => conError('crea_qr', { recurso, mensaje, formato }, (error) => ({ ok: false, error })),
      enviaEventos: (recurso, eventos) => conError('envia_eventos', { recurso, eventos }, (error) => ({ ok: false, codigo: 0, error })),
    },
    bsp: {
      canjeaCodigo: (code) => conError('canjea_codigo', { code }, (error) => ({ ok: false, error })),
      suscribe: (wabaId, referencia) => conError('suscribe', { wabaId, referencia }, (error) => ({ ok: false, error })),
      desuscribe: (wabaId, referencia) => valor('desuscribe', { wabaId, referencia }, { ok: false }),
      comparteCredito: (lineaId, wabaId, moneda) => conError('comparte_credito', { lineaId, wabaId, moneda }, (error) => ({ ok: false, error })),
      registra: (phoneNumberId, pin, referencia) => conError('registra', { phoneNumberId, pin, referencia }, (error) => ({ ok: false, codigo: 0, error })),
      telefonoDe: async (phoneNumberId, referencia) => (await valor<string | null>('telefono_de', { phoneNumberId, referencia }, null)) ?? undefined,
    },
    /** Sin respuesta del custodio, falla: la cadena lo anota como `cliente:sin-seudonimo`, nunca con el teléfono. */
    async seudonimo(inquilino, waId) {
      const r = await pide('seudonimo', { inquilino, waId });
      if (!r.ok || typeof r.valor !== 'string') throw new Error(r.ok ? 'seudónimo inválido' : r.error);
      return r.valor;
    },
    boveda: {
      guarda: (wabaId, referencia) => exige('guarda', { wabaId, referencia }),
      lee: async (wabaId) => (await valor<string | null>('lee', { wabaId }, null)) ?? undefined,
      revoca: (wabaId) => exige('revoca', { wabaId }),
      asocia: (wabaId, recursos) => exige('asocia', { wabaId, recursos }),
    },
  };
}
