/**
 * Cloudflare: la referencia de video (un modelo cerrado de terceros del catálogo de Workers AI) y los
 * fotogramas clave (un modelo de imagen alojado por Cloudflare, `@cf/`). Toda llamada pasa por AI
 * Gateway: deja tiempo, estado y costo, y lleva en `cf-aig-metadata` el `task_id` o la escena (máximo
 * 5 claves, docs ai-gateway/observability/custom-metadata). La respuesta trae `cf-aig-log-id`, y el
 * costo se lee de ese registro (`GET …/ai-gateway/gateways/{g}/logs/{id}`). Si el registro no trae
 * costo, es desconocido: el plan no da por cobrada una estimación.
 *
 * Dos rutas (docs ai-gateway/usage/rest-api, leída el 2026-11-28):
 *  - un modelo `@cf/` va por `POST /accounts/{a}/ai/run/{modelo}`, con la entrada como cuerpo. Los fotogramas
 *    están VERIFICADOS así contra la API real el 2026-11-26 (TAR-8, `banco-video sonda`): la imagen vuelve en
 *    JSON y en base64, y el registro trae el costo al terminar;
 *  - un modelo de terceros (`autor/modelo`, como la referencia) va por el punto universal
 *    `POST /accounts/{a}/ai/run` con `{model, input}`, que es la forma que documentan para ellos. Es síncrono:
 *    la conexión espera al video, así que lleva su propio plazo y no el de 90 s de la red. Responde
 *    `{state, result: {video: URL}}` (la página del modelo y su `schema-output.json`), y el video se trae de esa URL.
 *    Se cobra por Unified Billing, con créditos cargados en AI Gateway.
 *
 * ESTADO: la referencia de video, escrita contra esa documentación. La sonda real del 2026-11-28 pagó un video
 * (registro 200) que no se trajo: o la URL no estaba donde se buscaba, o su descarga falló, y el adaptador de entonces
 * no distinguía. Ahora lo distingue, reintenta la descarga y, si aun así no la trae, guarda la respuesta junto al clip.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { DESCONOCIDO, type Costo } from '../tipos.js';
import type { Red } from './red.js';
import { FalloProveedor, type GeneradorImagen, type MotorVideo, type PeticionClip, type RespuestaClip } from './tipos.js';

const BASE = 'https://api.cloudflare.com/client/v4';

export interface OpcionesCloudflare {
  readonly red: Red;
  readonly cuenta: string;
  readonly gateway: string;
  readonly llave: () => string;
  readonly base?: string;
  readonly reloj?: () => number;
  /** Cuánto se espera una llamada de video (síncrona). Por omisión, 10 min. */
  readonly plazoVideoMs?: number;
  /** La pausa entre intentos de descarga de una salida. Por omisión, 3 s. */
  readonly pausaDescargaMs?: number;
}

interface Salida { state?: string; image?: string; video?: string; url?: string; result?: Salida }
interface CuerpoRespuesta extends Salida { success?: boolean; errors?: { message?: string }[] }

/**
 * La salida del modelo, con o sin el sobre de la API v4 de Cloudflare (`{success, result: …}`). La página del modelo
 * da `{state, result: {video}}`; por REST puede llegar envuelta una vez más (2026-11-28: la sonda pagó un video y no
 * lo encontró en `result.video`). Se busca de afuera hacia adentro, como mucho tres niveles.
 */
export function salidaDe(c: CuerpoRespuesta | null, campo: 'image' | 'video'): { valor: string | null; estado: string | null } {
  let estado: string | null = null;
  for (let x: Salida | undefined = c ?? undefined, n = 0; x && n < 3; x = x.result, n += 1) {
    estado = x.state ?? estado;
    const v = x[campo] ?? (n > 0 ? x.url : undefined);
    if (typeof v === 'string' && v) return { valor: v, estado };
  }
  return { valor: null, estado };
}

/** La forma de un JSON (claves y tipos, sin valores): para diagnosticar una respuesta inesperada sin guardar URLs ni datos. */
export function formaDe(x: unknown, n = 0): string {
  if (Array.isArray(x)) return n > 3 ? '[…]' : `[${x.length ? formaDe(x[0], n + 1) : ''}]`;
  if (x && typeof x === 'object') return n > 3 ? '{…}' : `{${Object.entries(x).map(([k, v]) => `${k}:${formaDe(v, n + 1)}`).join(',')}}`;
  return x === null ? 'null' : typeof x;
}

/** `@cf/autor/modelo` lo aloja Cloudflare; `autor/modelo` es de un tercero. */
export const esDeTerceros = (modelo: string) => !modelo.startsWith('@cf/');

function cliente(o: OpcionesCloudflare) {
  const base = o.base ?? BASE;
  // `cf-aig-collect-log-payload: false`: el registro guarda tiempo, estado y costo, no el cuerpo (ni la
  // descripción ni el fotograma): un dato menos fuera del perímetro (docs ai-gateway/observability/logging).
  const cab = (metadatos: Record<string, string | number>) => ({
    authorization: `Bearer ${o.llave()}`, 'content-type': 'application/json',
    'cf-aig-gateway-id': o.gateway, 'cf-aig-metadata': JSON.stringify(metadatos), 'cf-aig-collect-log-payload': 'false',
  });
  /** El costo de una llamada, del registro de AI Gateway. Sin registro o sin costo: desconocido. */
  async function costoDe(logId: string | null): Promise<Costo> {
    if (!logId) return { ...DESCONOCIDO };
    try {
      const r = await o.red.pide('AI Gateway', `${base}/accounts/${o.cuenta}/ai-gateway/gateways/${o.gateway}/logs/${logId}`, { headers: { authorization: `Bearer ${o.llave()}` } });
      const d = (await r.json()) as { result?: { cost?: number | null } };
      const usd = d.result?.cost;
      return typeof usd === 'number' ? { usd, origen: 'registro_pasarela', ref: logId } : { ...DESCONOCIDO };
    } catch {
      return { ...DESCONOCIDO };
    }
  }
  async function corre(modelo: string, entrada: Record<string, unknown>, metadatos: Record<string, string | number>, plazoMs?: number) {
    o.red.exige('Workers AI'); // sin bandera de gasto, ni se lee la llave
    const [ruta, envio] = esDeTerceros(modelo) ? [`${base}/accounts/${o.cuenta}/ai/run`, { model: modelo, input: entrada }] : [`${base}/accounts/${o.cuenta}/ai/run/${modelo}`, entrada];
    const r = await o.red.pide('Workers AI', ruta, { method: 'POST', headers: cab(metadatos), body: JSON.stringify(envio), ...(plazoMs ? { signal: AbortSignal.timeout(plazoMs) } : {}) });
    const logId = r.headers.get('cf-aig-log-id');
    const tipo = r.headers.get('content-type') ?? '';
    if (!r.ok) {
      const d = tipo.includes('json') ? ((await r.json()) as CuerpoRespuesta) : null;
      throw new FalloProveedor(`Workers AI respondió ${r.status}: ${d?.errors?.[0]?.message ?? 'sin motivo'}`, { costo: await costoDe(logId), refOrigen: logId });
    }
    const bytes = tipo.includes('json') ? null : Buffer.from(await r.arrayBuffer());
    const cuerpo = bytes ? null : ((await r.json()) as CuerpoRespuesta);
    return { logId, bytes, cuerpo };
  }
  /**
   * Los bytes de la salida, o por qué no. Dos fallos distintos que antes daban el mismo error (la sonda del
   * 2026-11-28 no supo cuál fue): la respuesta no trae la salida (se dice su forma) o la descarga falla (se dice el
   * código y el dominio, nunca la ruta ni la firma de la URL). Una descarga se intenta hasta tres veces.
   */
  async function bytesDe(c: { bytes: Buffer | null; cuerpo: CuerpoRespuesta | null }, campo: 'image' | 'video'): Promise<{ bytes: Buffer | null; motivo: string }> {
    if (c.bytes) return { bytes: c.bytes, motivo: '' };
    const v = salidaDe(c.cuerpo, campo).valor;
    if (!v) return { bytes: null, motivo: `la respuesta no trae ${campo === 'video' ? 'el video' : 'la imagen'} (forma ${formaDe(c.cuerpo).slice(0, 400)})` };
    if (!/^https?:\/\//.test(v)) return { bytes: Buffer.from(v, 'base64'), motivo: '' };
    let ultimo = '';
    for (let i = 0; i < DESCARGAS; i += 1) {
      if (i) await new Promise((r) => { setTimeout(r, o.pausaDescargaMs ?? 3_000); });
      try {
        const r = await o.red.pide('Workers AI (descarga)', v);
        if (r.ok) return { bytes: Buffer.from(await r.arrayBuffer()), motivo: '' };
        ultimo = `HTTP ${r.status}`;
      } catch (e) {
        ultimo = e instanceof Error ? `${e.name}: ${e.message.split(v).join('<url>')}` : 'error';
      }
    }
    return { bytes: null, motivo: `la descarga desde ${new URL(v).host} falló ${DESCARGAS} veces (la última: ${ultimo.slice(0, 200)})` };
  }
  return { costoDe, corre, bytesDe };
}

const DESCARGAS = 3;

/**
 * Una salida pagada que no se pudo traer: la respuesta se guarda TAL CUAL junto al clip (0600, nunca se imprime),
 * para bajar el video después sin volver a pagarlo. Devuelve si se guardó.
 */
function guardaRespuesta(destino: string, r: { logId: string | null; cuerpo: CuerpoRespuesta | null; bytes: Buffer | null }): boolean {
  try {
    writeFileSync(`${destino}.respuesta.json`, JSON.stringify({ cf_aig_log_id: r.logId, cuerpo: r.cuerpo, bytes: r.bytes?.length ?? null }), { mode: 0o600 });
    return true;
  } catch {
    return false;
  }
}

/** La referencia (RF-9, RF-14): si el modelo no admite fotograma, va desde la descripción y se marca. */
export function motorWorkersAi(o: OpcionesCloudflare & { readonly id: string; readonly modelo: string; readonly aceptaFotograma: boolean }): MotorVideo {
  const c = cliente(o);
  const reloj = o.reloj ?? Date.now;
  return {
    id: o.id,
    aceptaFotograma: o.aceptaFotograma,
    async genera(p: PeticionClip, destino: string): Promise<RespuestaClip> {
      const inicio = reloj();
      const entrada: Record<string, unknown> = { prompt: p.prompt, duration: p.duracionS, seed: p.semilla, ...p.parametros };
      if (p.fotograma && o.aceptaFotograma) entrada.image = `data:image/png;base64,${readFileSync(p.fotograma.ruta).toString('base64')}`;
      const r = await c.corre(o.modelo, entrada, { task_id: p.taskId, intento: p.intento, escena: p.toma.escena, formato: p.toma.formato }, o.plazoVideoMs ?? 600_000);
      const esperaS = (reloj() - inicio) / 1000;
      const costo = await c.costoDe(r.logId);
      const { estado } = salidaDe(r.cuerpo, 'video');
      if (estado && estado !== 'Completed') throw new FalloProveedor(`Workers AI no completó el video (state: ${estado})`, { costo, refOrigen: r.logId });
      const d = await c.bytesDe(r, 'video');
      if (!d.bytes) {
        const guardada = guardaRespuesta(destino, r);
        throw new FalloProveedor(`Workers AI no entregó el video: ${d.motivo}; la respuesta ${guardada ? 'quedó guardada junto al clip (0600)' : 'no se pudo guardar'}`, { costo, refOrigen: r.logId });
      }
      writeFileSync(destino, d.bytes);
      return { refOrigen: r.logId, sha256Origen: null, gpuSegundos: null, vramMaxMb: null, esperaS, costo, ...(r.cuerpo ? { formaRespuesta: formaDe(r.cuerpo).slice(0, 400) } : {}) };
    },
  };
}

/** Los fotogramas clave: solo modelos `@cf/` (alojados por Cloudflare): la descripción no pasa a un tercero. */
export function generadorWorkersAi(o: OpcionesCloudflare & { readonly modelo: string }): GeneradorImagen {
  if (!o.modelo.startsWith('@cf/')) throw new Error(`los fotogramas van con un modelo alojado por Cloudflare (@cf/), no con ${o.modelo}`);
  const c = cliente(o);
  return {
    modelo: o.modelo,
    async genera(p, destino) {
      const r = await c.corre(o.modelo, { prompt: p.prompt, width: p.ancho, height: p.alto, seed: p.semilla }, { escena: p.escena, formato: p.formato });
      const costo = await c.costoDe(r.logId);
      const d = await c.bytesDe(r, 'image');
      if (!d.bytes) throw new FalloProveedor(`Workers AI no entregó imagen: ${d.motivo}`, { costo, refOrigen: r.logId });
      writeFileSync(destino, d.bytes);
      return { modelo: o.modelo, refOrigen: r.logId, costo };
    },
  };
}
