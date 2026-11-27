/**
 * Cloudflare: la referencia de video (un modelo cerrado de terceros del catálogo de Workers AI) y los
 * fotogramas clave (un modelo de imagen alojado por Cloudflare, `@cf/`). Toda llamada pasa por AI
 * Gateway: deja tiempo, estado y costo, y lleva en `cf-aig-metadata` el `task_id` o la escena (máximo
 * 5 claves, docs ai-gateway/observability/custom-metadata). La respuesta trae `cf-aig-log-id`, y el
 * costo se lee de ese registro (`GET …/ai-gateway/gateways/{g}/logs/{id}`). Si el registro no trae
 * costo, es desconocido: el plan no da por cobrada una estimación.
 *
 * ESTADO: los fotogramas, VERIFICADOS contra la API real el 2026-11-26 (TAR-8, `banco-video sonda`). La
 * ruta `/accounts/{a}/ai/run/{modelo}` con `cf-aig-gateway-id` pasa por el gateway; la imagen vuelve en
 * JSON y en base64, y el registro trae el costo al terminar la llamada. La referencia de video sigue
 * sin ejecutar: se comprueba en el tramo C con su primer clip.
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
}

interface CuerpoRespuesta { success?: boolean; errors?: { message?: string }[]; result?: { image?: string; video?: string; url?: string } }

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
  async function corre(modelo: string, entrada: Record<string, unknown>, metadatos: Record<string, string | number>) {
    o.red.exige('Workers AI'); // sin bandera de gasto, ni se lee la llave
    const r = await o.red.pide('Workers AI', `${base}/accounts/${o.cuenta}/ai/run/${modelo}`, { method: 'POST', headers: cab(metadatos), body: JSON.stringify(entrada) });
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
  async function bytesDe(c: { bytes: Buffer | null; cuerpo: CuerpoRespuesta | null }, campo: 'image' | 'video'): Promise<Buffer | null> {
    if (c.bytes) return c.bytes;
    const v = c.cuerpo?.result?.[campo] ?? c.cuerpo?.result?.url;
    if (!v) return null;
    if (!/^https?:\/\//.test(v)) return Buffer.from(v, 'base64');
    const r = await o.red.pide('Workers AI (descarga)', v);
    return r.ok ? Buffer.from(await r.arrayBuffer()) : null;
  }
  return { costoDe, corre, bytesDe };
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
      const r = await c.corre(o.modelo, entrada, { task_id: p.taskId, intento: p.intento, escena: p.toma.escena, formato: p.toma.formato });
      const esperaS = (reloj() - inicio) / 1000;
      const costo = await c.costoDe(r.logId);
      const bytes = await c.bytesDe(r, 'video');
      if (!bytes) throw new FalloProveedor('Workers AI no entregó video', { costo, refOrigen: r.logId });
      writeFileSync(destino, bytes);
      return { refOrigen: r.logId, sha256Origen: null, gpuSegundos: null, vramMaxMb: null, esperaS, costo };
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
      const bytes = await c.bytesDe(r, 'image');
      if (!bytes) throw new FalloProveedor('Workers AI no entregó imagen', { costo, refOrigen: r.logId });
      writeFileSync(destino, bytes);
      return { modelo: o.modelo, refOrigen: r.logId, costo };
    },
  };
}
