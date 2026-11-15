/**
 * La puerta de los servicios externos (spec 016, RF-79 a RF-83 y RF-86 a RF-89). Corre en el único proceso que tiene
 * las llaves; antes de cada llamada, en este orden:
 *
 *   1. ¿está encendido para ese negocio? Si no, no sale nada (RF-86).
 *   2. ¿lo que sale es solo el guion o la indicación? Un correo, un teléfono o una dirección web no salen (RF-80).
 *   3. ¿ya se pidió lo mismo? Se devuelve lo guardado por su huella, sin llamar ni gastar (RF-82). La caché es de cada
 *      negocio: lo de uno nunca se le da a otro.
 *   4. ¿cabe en el tope del mes? Si no, no sale y se dice (RF-89). Al 80 %, aviso (RF-88).
 *   5. Se llama, se guarda por huella y se anota en la bitácora: quién, qué servicio, la huella de lo que salió, el costo
 *      y el resultado. Nunca el contenido ni la llave.
 *
 * El costo real, si el servicio no lo dice, queda `null` (nunca cero); para el tope cuenta lo estimado.
 */
import { createHash } from 'node:crypto';
import type { Proporcion } from '../composicion.js';
import { fichaExterna, type ConfigExternos, type IdExterno } from './fichas.js';
import { revisaLoQueSale } from './sale.js';

export type PedidoExterno =
  | { readonly servicio: 'elevenlabs'; readonly inquilino: string; readonly texto: string; readonly toma: number }
  | { readonly servicio: 'openai-imagenes'; readonly inquilino: string; readonly indicacion: string; readonly proporcion: Proporcion }
  | { readonly servicio: 'heygen'; readonly inquilino: string; readonly voz: Uint8Array; readonly segundos: number; readonly proporcion: Proporcion };

/** Lo que eligió el negocio al encenderlo: la voz de ElevenLabs, el avatar de HeyGen. */
export interface OpcionesServicio { readonly voz?: string; readonly avatar?: string }

/** Lo que el almacén dice de un servicio en un negocio. Sin registro, apagado. */
export interface RegistroServicio {
  readonly servicio: IdExterno;
  readonly encendido: boolean;
  readonly opciones: OpcionesServicio;
  /** El que fijó el laboratorio; `null`, el de la configuración. Nunca pasa del de la configuración. */
  readonly topeUsdMes: number | null;
}

export interface PermisosExternos {
  registros(inquilino: string): Promise<readonly RegistroServicio[]>;
}

export interface LineaBitacora {
  readonly cuando: string;
  readonly inquilino: string;
  readonly servicio: IdExterno;
  readonly huella: string | null;
  readonly resultado: 'ok' | 'cache' | 'apagado' | 'no-sale' | 'tope' | 'sin-llave' | 'fallo';
  /** Lo que dijo el servicio que costó; `null` si no lo dice. */
  readonly costeUsd: number | null;
  /** Lo estimado antes de llamar; 0 si no se llamó. */
  readonly estimadoUsd: number;
}

export interface LibroExterno {
  anota(l: LineaBitacora): Promise<void>;
  lineas(inquilino: string, servicio: IdExterno, mes: string): Promise<readonly LineaBitacora[]>;
}

export interface CacheExterna {
  lee(inquilino: string, servicio: IdExterno, huella: string): Promise<Uint8Array | null>;
  guarda(inquilino: string, servicio: IdExterno, huella: string, bytes: Uint8Array): Promise<void>;
}

export type TipoSalida = 'audio/wav' | 'image/png' | 'video/mp4';
export interface SalidaAdaptador { readonly bytes: Uint8Array; readonly costeUsd: number | null }

export interface AdaptadorExterno {
  readonly id: IdExterno;
  /** Tiene llave (y lo que necesite) en este proceso. */
  readonly disponible: boolean;
  readonly tipo: TipoSalida;
  /** Lo que identifica la salida además del pedido: el modelo, el formato. Entra en la huella. */
  readonly fijado: string;
  estima(p: PedidoExterno): number;
  llama(p: PedidoExterno, o: OpcionesServicio, senal?: AbortSignal): Promise<SalidaAdaptador>;
}

export type Respuesta =
  | { readonly ok: true; readonly bytes: Uint8Array; readonly tipo: TipoSalida; readonly huella: string; readonly deCache: boolean; readonly aviso: string | null }
  | { readonly ok: false; readonly codigo: Exclude<LineaBitacora['resultado'], 'ok' | 'cache'>; readonly motivo: string };

export interface EstadoServicio {
  readonly servicio: IdExterno;
  readonly encendido: boolean;
  readonly disponible: boolean;
  readonly topeUsdMes: number;
  readonly gastadoUsdMes: number;
  readonly aviso: string | null;
}

export interface MediosExternos {
  pide(p: PedidoExterno, senal?: AbortSignal): Promise<Respuesta>;
  estado(inquilino: string): Promise<readonly EstadoServicio[]>;
  /** La huella (`sha256:…`) de lo que este negocio tiene guardado de ese pedido, o `null`: lo pregunta el Supervisor. */
  guardado(inquilino: string, servicio: IdExterno, pedido: string): Promise<string | null>;
}

export interface OpcionesPuerta {
  readonly config: ConfigExternos;
  readonly permisos: PermisosExternos;
  readonly libro: LibroExterno;
  readonly cache: CacheExterna;
  readonly adaptadores: readonly AdaptadorExterno[];
  readonly ahora?: () => Date;
}

const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;
export const AVISO_FRACCION = 0.8;
const sha = (b: Uint8Array | string) => createHash('sha256').update(b).digest('hex');
const usd = (n: number) => `US$ ${n.toFixed(2)}`;

/** Lo que sale, como texto, para revisarlo; la voz de HeyGen es audio ya verificado contra el guion. */
function loQueSale(p: PedidoExterno): string | null {
  if (p.servicio === 'elevenlabs') return revisaLoQueSale(p.texto, 400);
  if (p.servicio === 'openai-imagenes') return revisaLoQueSale(p.indicacion, 1200);
  const riff = p.voz.length > 44 && String.fromCharCode(...p.voz.subarray(0, 4)) === 'RIFF';
  if (!riff) return 'a HeyGen solo sale la voz del guion, en WAV';
  if (!(p.segundos > 0 && p.segundos <= 30)) return 'a HeyGen sale a lo más la voz de un video de 30 s';
  return null;
}

/** La huella de un pedido: el servicio, lo fijado (modelo, formato), lo elegido y lo que sale. */
export function huellaDePedido(p: PedidoExterno, fijado: string, o: OpcionesServicio): string {
  const contenido = p.servicio === 'elevenlabs' ? { texto: p.texto, toma: p.toma, voz: o.voz ?? null }
    : p.servicio === 'openai-imagenes' ? { indicacion: p.indicacion, proporcion: p.proporcion }
      : { voz: sha(p.voz), proporcion: p.proporcion, avatar: o.avatar ?? null };
  return sha(JSON.stringify({ servicio: p.servicio, fijado, contenido }));
}

export function creaPuerta(o: OpcionesPuerta): MediosExternos {
  const ahora = o.ahora ?? (() => new Date());
  const adaptador = (id: IdExterno) => o.adaptadores.find((a) => a.id === id);
  const registro = async (inquilino: string, id: IdExterno): Promise<RegistroServicio> =>
    (await o.permisos.registros(inquilino)).find((r) => r.servicio === id) ?? { servicio: id, encendido: false, opciones: {}, topeUsdMes: null };
  const tope = (r: RegistroServicio) => Math.min(r.topeUsdMes ?? Infinity, o.config.servicios[r.servicio].topeUsdMes);
  const gastado = async (inquilino: string, id: IdExterno, mes: string) =>
    (await o.libro.lineas(inquilino, id, mes)).reduce((s, l) => s + (l.resultado === 'ok' || l.resultado === 'fallo' ? (l.costeUsd ?? l.estimadoUsd) : 0), 0);
  const avisoDe = (nombre: string, g: number, t: number) => (g >= AVISO_FRACCION * t ? `${nombre} lleva ${usd(g)} de su tope de ${usd(t)} este mes` : null);

  return {
    async pide(p, senal) {
      if (!SLUG.test(p.inquilino)) throw new Error('el negocio no tiene un identificador válido');
      const cuando = ahora().toISOString();
      const ficha = fichaExterna(p.servicio);
      const anota = (resultado: LineaBitacora['resultado'], huella: string | null, costeUsd: number | null = null, estimadoUsd = 0) =>
        o.libro.anota({ cuando, inquilino: p.inquilino, servicio: p.servicio, huella, resultado, costeUsd, estimadoUsd });
      const no = async (codigo: Exclude<LineaBitacora['resultado'], 'ok' | 'cache'>, motivo: string, huella: string | null = null): Promise<Respuesta> => {
        await anota(codigo, huella);
        return { ok: false, codigo, motivo };
      };
      const r = await registro(p.inquilino, p.servicio);
      if (!r.encendido) return no('apagado', `${ficha.nombre} está apagado para este negocio: ${ficha.sinEl}`);
      const malo = loQueSale(p);
      if (malo) return no('no-sale', `no sale a ${ficha.nombre}: ${malo}`);
      const a = adaptador(p.servicio);
      if (!a) return no('sin-llave', `${ficha.nombre} no está instalado en este servidor`);
      const huella = huellaDePedido(p, a.fijado, r.opciones);
      const guardado = await o.cache.lee(p.inquilino, p.servicio, huella);
      if (guardado) {
        await anota('cache', huella);
        return { ok: true, bytes: guardado, tipo: a.tipo, huella, deCache: true, aviso: null };
      }
      if (!a.disponible) return no('sin-llave', `${ficha.nombre} no tiene llave en este servidor`, huella);
      const t = tope(r);
      const g = await gastado(p.inquilino, p.servicio, cuando.slice(0, 7));
      const estimado = a.estima(p);
      if (g + estimado > t + 1e-9) return no('tope', `${ficha.nombre} llegó a su tope del mes (${usd(g)} de ${usd(t)}): ${ficha.sinEl}`, huella);
      let salida: SalidaAdaptador;
      try {
        salida = await a.llama(p, r.opciones, senal);
      } catch (e) {
        await anota('fallo', huella, null, estimado);
        return { ok: false, codigo: 'fallo', motivo: `${ficha.nombre} falló: ${e instanceof Error ? e.message : 'sin detalle'}` };
      }
      await o.cache.guarda(p.inquilino, p.servicio, huella, salida.bytes);
      await anota('ok', huella, salida.costeUsd, estimado);
      return { ok: true, bytes: salida.bytes, tipo: a.tipo, huella, deCache: false, aviso: avisoDe(ficha.nombre, g + (salida.costeUsd ?? estimado), t) };
    },
    async guardado(inquilino, servicio, pedido) {
      if (!SLUG.test(inquilino) || !/^[0-9a-f]{64}$/.test(pedido)) return null;
      const b = await o.cache.lee(inquilino, servicio, pedido);
      return b ? `sha256:${sha(b)}` : null;
    },
    async estado(inquilino) {
      if (!SLUG.test(inquilino)) throw new Error('el negocio no tiene un identificador válido');
      const mes = ahora().toISOString().slice(0, 7);
      const registros = await o.permisos.registros(inquilino);
      return Promise.all((Object.keys(o.config.servicios) as IdExterno[]).map(async (id) => {
        const r = registros.find((x) => x.servicio === id) ?? { servicio: id, encendido: false, opciones: {}, topeUsdMes: null };
        const g = await gastado(inquilino, id, mes);
        const t = tope(r);
        return { servicio: id, encendido: r.encendido, disponible: adaptador(id)?.disponible ?? false, topeUsdMes: t, gastadoUsdMes: Math.round(g * 1e4) / 1e4, aviso: avisoDe(fichaExterna(id).nombre, g, t) };
      }));
    },
  };
}
