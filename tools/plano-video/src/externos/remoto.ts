/**
 * El proceso de medios por HTTP local: el servidor corre en el único proceso con las llaves y atiende a la galería, que
 * no las tiene. Solo en 127.0.0.1 y con un secreto compartido que el que levanta los dos procesos les da al arrancar.
 *
 *   POST /pide            un pedido (JSON) → los bytes (200) o por qué no salió (409, JSON)
 *   GET  /estado/<negocio> cómo está cada servicio para ese negocio
 *   GET  /guardado/<negocio>/<servicio>/<pedido>  la huella de lo guardado de ese pedido (lo pregunta el Supervisor)
 */
import { timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import type { IdExterno } from './fichas.js';
import type { EstadoServicio, MediosExternos, PedidoExterno, Respuesta, TipoSalida } from './puerta.js';

const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;
const MAXIMO_CUERPO = 16 * 1024 * 1024;
const proporcion = z.enum(['9:16', '16:9']);
const inquilino = z.string().regex(SLUG);
const esquemaPedido = z.discriminatedUnion('servicio', [
  z.object({ servicio: z.literal('elevenlabs'), inquilino, texto: z.string().min(1).max(2000), toma: z.number().int().min(1).max(9) }),
  z.object({ servicio: z.literal('openai-imagenes'), inquilino, indicacion: z.string().min(1).max(4000), proporcion }),
  z.object({ servicio: z.literal('heygen'), inquilino, vozB64: z.string().min(1).max(12_000_000), segundos: z.number().positive().max(60), proporcion }),
]);

const iguales = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

async function cuerpo(req: IncomingMessage): Promise<string | null> {
  const partes: Buffer[] = [];
  let total = 0;
  for await (const p of req) {
    total += (p as Buffer).length;
    if (total > MAXIMO_CUERPO) return null;
    partes.push(p as Buffer);
  }
  return Buffer.concat(partes).toString('utf8');
}

const json = (res: ServerResponse, estado: number, o: unknown) => {
  res.writeHead(estado, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(o));
};

/** El manejador del proceso de medios. */
export function atiendeMedios(medios: MediosExternos, secreto: string) {
  if (secreto.length < 32) throw new Error('el secreto del proceso de medios es demasiado corto');
  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const auth = req.headers.authorization ?? '';
    if (!auth.startsWith('Bearer ') || !iguales(auth.slice(7), secreto)) return json(res, 401, { error: 'sin permiso' });
    const url = new URL(req.url ?? '/', 'http://medios');
    try {
      const est = /^\/estado\/([a-z0-9][a-z0-9-]{0,62})$/.exec(url.pathname);
      if (req.method === 'GET' && est) return json(res, 200, await medios.estado(est[1]!));
      const gu = /^\/guardado\/([a-z0-9][a-z0-9-]{0,62})\/(elevenlabs|openai-imagenes|heygen)\/([0-9a-f]{64})$/.exec(url.pathname);
      if (req.method === 'GET' && gu) return json(res, 200, { huella: await medios.guardado(gu[1]!, gu[2] as IdExterno, gu[3]!) });
      if (req.method !== 'POST' || url.pathname !== '/pide') return json(res, 404, { error: 'no existe' });
      const texto = await cuerpo(req);
      if (texto === null) return json(res, 413, { error: 'el pedido pesa demasiado' });
      const p = esquemaPedido.safeParse(JSON.parse(texto));
      if (!p.success) return json(res, 400, { error: 'pedido inválido' });
      const d = p.data;
      const pedido: PedidoExterno = d.servicio === 'heygen'
        ? { servicio: 'heygen', inquilino: d.inquilino, voz: new Uint8Array(Buffer.from(d.vozB64, 'base64')), segundos: d.segundos, proporcion: d.proporcion }
        : d;
      const r = await medios.pide(pedido);
      if (!r.ok) return json(res, 409, { codigo: r.codigo, motivo: r.motivo });
      res.writeHead(200, { 'content-type': r.tipo, 'cache-control': 'no-store', 'x-huella': r.huella, 'x-de-cache': String(r.deCache), ...(r.aviso ? { 'x-aviso': encodeURIComponent(r.aviso) } : {}) });
      res.end(r.bytes);
    } catch {
      // Sin detalle: puede llevar rutas o lo que devolvió un servicio.
      if (!res.headersSent) json(res, 500, { error: 'el proceso de medios falló' });
    }
  };
}

const esquemaEstado = z.array(z.object({
  servicio: z.enum(['elevenlabs', 'openai-imagenes', 'heygen']), encendido: z.boolean(), disponible: z.boolean(),
  topeUsdMes: z.number(), gastadoUsdMes: z.number(), aviso: z.string().nullable(),
}));
const esquemaNo = z.object({ codigo: z.enum(['apagado', 'no-sale', 'tope', 'sin-llave', 'fallo']), motivo: z.string().max(600) });

/** La galería habla con el proceso de medios por aquí. No tiene ninguna llave. */
export function clienteMedios(o: { readonly base: string; readonly secreto: string; readonly fetch?: typeof fetch }): MediosExternos {
  const f = o.fetch ?? fetch;
  const base = o.base.replace(/\/+$/, '');
  const cab = { authorization: `Bearer ${o.secreto}` };
  return {
    async estado(inq) {
      if (!SLUG.test(inq)) throw new Error('el negocio no tiene un identificador válido');
      const r = await f(`${base}/estado/${inq}`, { headers: cab, signal: AbortSignal.timeout(10_000) });
      if (!r.ok) throw new Error(`el proceso de medios respondió ${r.status}`);
      return esquemaEstado.parse(await r.json()) as EstadoServicio[];
    },
    async guardado(inq, servicio, pedido) {
      if (!SLUG.test(inq) || !/^[0-9a-f]{64}$/.test(pedido)) return null;
      const r = await f(`${base}/guardado/${inq}/${servicio}/${pedido}`, { headers: cab, signal: AbortSignal.timeout(10_000) });
      if (!r.ok) throw new Error(`el proceso de medios respondió ${r.status}`);
      return z.object({ huella: z.string().regex(/^sha256:[0-9a-f]{64}$/).nullable() }).parse(await r.json()).huella;
    },
    async pide(p, senal): Promise<Respuesta> {
      const cuerpo = p.servicio === 'heygen'
        ? { servicio: p.servicio, inquilino: p.inquilino, vozB64: Buffer.from(p.voz).toString('base64'), segundos: p.segundos, proporcion: p.proporcion }
        : p;
      let r: Response;
      try {
        r = await f(`${base}/pide`, { method: 'POST', headers: { ...cab, 'content-type': 'application/json' }, body: JSON.stringify(cuerpo), ...(senal ? { signal: senal } : {}) });
      } catch {
        return { ok: false, codigo: 'fallo', motivo: 'el proceso de medios no responde' };
      }
      if (r.status === 409) return { ok: false, ...esquemaNo.parse(await r.json()) };
      if (!r.ok) return { ok: false, codigo: 'fallo', motivo: `el proceso de medios respondió ${r.status}` };
      const huella = r.headers.get('x-huella') ?? '';
      if (!/^[0-9a-f]{64}$/.test(huella)) return { ok: false, codigo: 'fallo', motivo: 'el proceso de medios no dijo la huella' };
      const aviso = r.headers.get('x-aviso');
      return { ok: true, bytes: new Uint8Array(await r.arrayBuffer()), tipo: (r.headers.get('content-type') ?? '') as TipoSalida, huella, deCache: r.headers.get('x-de-cache') === 'true', aviso: aviso ? decodeURIComponent(aviso) : null };
    },
  };
}
