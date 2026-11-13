/**
 * Los adaptadores de los tres servicios externos, detrás de la puerta: aquí solo se arma la llamada y se lee la
 * respuesta. Lo que decide si sale (encendido, tamiz, caché, tope, bitácora) es de la puerta. Ninguno está medido
 * contra el real; las pruebas van contra un proveedor simulado (`pruebas/externos.ts`).
 *
 * Ningún servicio dice en dinero cuánto costó una llamada: `costeUsd` es `null` y para el tope cuenta lo estimado con el
 * precio declarado en `externos.json`. El cuerpo de una respuesta fallida no se lee (puede reflejar la llave).
 *
 * ElevenLabs: lo aprendido del adaptador del dictado (`tools/dictado/src/nube.ts`, `creaTtsElevenlabs`): PCM a 24 kHz,
 * sin `previous_text`. Aquí sin flujo: la frase entera, que luego se verifica con el transcriptor local.
 */
import type { ConfigExternos } from './fichas.js';
import type { AdaptadorExterno, OpcionesServicio, PedidoExterno, SalidaAdaptador } from './puerta.js';

export interface OpcionesAdaptadores {
  readonly config: ConfigExternos;
  /** Las llaves, leídas del entorno de ESTE proceso por quien lo levanta. Una vacía deja su servicio sin usar. */
  readonly llaves: Partial<Record<'elevenlabs' | 'openai-imagenes' | 'heygen', string | undefined>>;
  /** Para el proveedor simulado: reemplaza la base (y la de subida) de cada servicio. */
  readonly bases?: Partial<Record<'elevenlabs' | 'openai-imagenes' | 'heygen', string>>;
  readonly fetch?: typeof fetch;
  readonly msEspera?: number;
  /** HeyGen genera en segundo plano: cada cuánto se pregunta y hasta cuándo. */
  readonly heygen?: { readonly cadaMs?: number; readonly hastaMs?: number };
}

export class FalloExterno extends Error {
  constructor(readonly codigo: 'llave-invalida' | 'ocupado' | 'rechazado' | 'fallo' | 'sin-red' | 'respuesta-invalida', mensaje: string) {
    super(mensaje);
    this.name = 'FalloExterno';
  }
}

const sinBarra = (s: string) => s.replace(/\/+$/, '');
const conTope = (senal: AbortSignal | undefined, ms: number) => (senal ? AbortSignal.any([senal, AbortSignal.timeout(ms)]) : AbortSignal.timeout(ms));

async function falloDe(r: Response, quien: string): Promise<FalloExterno> {
  await r.body?.cancel().catch(() => undefined);
  if (r.status === 401 || r.status === 403) return new FalloExterno('llave-invalida', `${quien} no reconoce la llave`);
  if (r.status === 429) return new FalloExterno('ocupado', `${quien} está ocupado o sin cuota`);
  if (r.status === 400 || r.status === 422) return new FalloExterno('rechazado', `${quien} rechazó el pedido (${r.status})`);
  return new FalloExterno('fallo', `${quien} respondió ${r.status}`);
}

async function pide(f: typeof fetch, url: string, init: RequestInit, quien: string): Promise<Response> {
  let r: Response;
  try {
    r = await f(url, init);
  } catch (e) {
    (init.signal as AbortSignal | undefined)?.throwIfAborted();
    throw new FalloExterno('sin-red', `no se pudo conectar con ${quien}${e instanceof Error && e.name === 'TimeoutError' ? ' a tiempo' : ''}`);
  }
  if (!r.ok) throw await falloDe(r, quien);
  return r;
}

const MAXIMO_BYTES = { audio: 8 * 1024 * 1024, imagen: 24 * 1024 * 1024, video: 200 * 1024 * 1024 };
async function bytesDe(r: Response, maximo: number, quien: string): Promise<Uint8Array> {
  const largo = Number(r.headers.get('content-length') ?? 0);
  if (largo > maximo) {
    await r.body?.cancel().catch(() => undefined);
    throw new FalloExterno('respuesta-invalida', `${quien} devolvió más de ${Math.round(maximo / 1048576)} MB`);
  }
  const b = new Uint8Array(await r.arrayBuffer());
  if (b.length > maximo) throw new FalloExterno('respuesta-invalida', `${quien} devolvió más de ${Math.round(maximo / 1048576)} MB`);
  return b;
}

/** Un WAV PCM16 mono con lo que llega crudo (PCM16LE). */
export function wavDePcm16(pcm: Uint8Array, hz: number): Uint8Array {
  const d = new DataView(new ArrayBuffer(44));
  const ascii = (o: number, s: string) => { for (let i = 0; i < s.length; i++) d.setUint8(o + i, s.charCodeAt(i)); };
  ascii(0, 'RIFF'); d.setUint32(4, 36 + pcm.length, true); ascii(8, 'WAVE'); ascii(12, 'fmt ');
  d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, hz, true);
  d.setUint32(28, hz * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); ascii(36, 'data'); d.setUint32(40, pcm.length, true);
  const w = new Uint8Array(44 + pcm.length);
  w.set(new Uint8Array(d.buffer), 0);
  w.set(pcm, 44);
  return w;
}

const esPng = (b: Uint8Array) => b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
const esMp4 = (b: Uint8Array) => b.length > 12 && String.fromCharCode(...b.subarray(4, 8)) === 'ftyp';
const ID_VOZ = /^[A-Za-z0-9]{8,40}$/;
const ID_AVATAR = /^[A-Za-z0-9_-]{4,80}$/;
const DIMENSION = { '9:16': { width: 720, height: 1280 }, '16:9': { width: 1280, height: 720 } } as const;
const TAMANO = { '9:16': '1024x1536', '16:9': '1536x1024' } as const;

export function creaAdaptadores(o: OpcionesAdaptadores): AdaptadorExterno[] {
  const f = o.fetch ?? fetch;
  const ms = o.msEspera ?? 60_000;
  const c = o.config.servicios;
  const llave = (id: keyof OpcionesAdaptadores['llaves']) => (o.llaves[id] ?? '').trim();

  const elevenlabs: AdaptadorExterno = {
    id: 'elevenlabs', tipo: 'audio/wav', disponible: llave('elevenlabs').length > 0, fijado: `${c.elevenlabs.modelo}|${c.elevenlabs.formato}`,
    estima: (p) => (p.servicio === 'elevenlabs' ? (p.texto.length / 1000) * c.elevenlabs.precio.usdPorMilCaracteres : 0),
    async llama(p: PedidoExterno, op: OpcionesServicio, senal?: AbortSignal): Promise<SalidaAdaptador> {
      if (p.servicio !== 'elevenlabs') throw new Error('pedido de otro servicio');
      if (!op.voz || !ID_VOZ.test(op.voz)) throw new FalloExterno('rechazado', 'falta elegir la voz de ElevenLabs');
      const base = sinBarra(o.bases?.elevenlabs ?? c.elevenlabs.base);
      const r = await pide(f, `${base}/v1/text-to-speech/${encodeURIComponent(op.voz)}?output_format=${c.elevenlabs.formato}`, {
        method: 'POST', headers: { 'xi-api-key': llave('elevenlabs'), 'content-type': 'application/json', accept: 'audio/pcm' },
        body: JSON.stringify({ text: p.texto, model_id: c.elevenlabs.modelo, voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
        signal: conTope(senal, ms),
      }, 'ElevenLabs');
      const pcm = await bytesDe(r, MAXIMO_BYTES.audio, 'ElevenLabs');
      if (pcm.length < 2 || pcm.length % 2) throw new FalloExterno('respuesta-invalida', 'ElevenLabs no devolvió audio PCM de 16 bits');
      return { bytes: wavDePcm16(pcm, 24_000), costeUsd: null };
    },
  };

  const imagenes: AdaptadorExterno = {
    id: 'openai-imagenes', tipo: 'image/png', disponible: llave('openai-imagenes').length > 0, fijado: `${c['openai-imagenes'].modelo}|${c['openai-imagenes'].calidad}|png`,
    estima: () => c['openai-imagenes'].precio.usdPorImagen,
    async llama(p: PedidoExterno, _op: OpcionesServicio, senal?: AbortSignal): Promise<SalidaAdaptador> {
      if (p.servicio !== 'openai-imagenes') throw new Error('pedido de otro servicio');
      const base = sinBarra(o.bases?.['openai-imagenes'] ?? c['openai-imagenes'].base);
      const r = await pide(f, `${base}/v1/images/generations`, {
        method: 'POST', headers: { authorization: `Bearer ${llave('openai-imagenes')}`, 'content-type': 'application/json' },
        body: JSON.stringify({ model: c['openai-imagenes'].modelo, prompt: p.indicacion, size: TAMANO[p.proporcion], quality: c['openai-imagenes'].calidad, n: 1, output_format: 'png' }),
        signal: conTope(senal, Math.max(ms, 120_000)),
      }, 'OpenAI');
      const j = (await r.json().catch(() => null)) as { data?: { b64_json?: unknown }[] } | null;
      const b64 = j?.data?.[0]?.b64_json;
      if (typeof b64 !== 'string' || b64.length > (MAXIMO_BYTES.imagen * 4) / 3) throw new FalloExterno('respuesta-invalida', 'OpenAI no devolvió una imagen');
      const png = new Uint8Array(Buffer.from(b64, 'base64'));
      if (!esPng(png)) throw new FalloExterno('respuesta-invalida', 'OpenAI no devolvió un PNG');
      return { bytes: png, costeUsd: null };
    },
  };

  const hg = c.heygen;
  const heygen: AdaptadorExterno = {
    id: 'heygen', tipo: 'video/mp4', disponible: llave('heygen').length > 0, fijado: `v2|avatar|${DIMENSION['9:16'].width}`,
    estima: (p) => (p.servicio === 'heygen' ? (Math.max(p.segundos, 1) / 60) * hg.precio.usdPorMinuto : 0),
    async llama(p: PedidoExterno, op: OpcionesServicio, senal?: AbortSignal): Promise<SalidaAdaptador> {
      if (p.servicio !== 'heygen') throw new Error('pedido de otro servicio');
      if (!op.avatar || !ID_AVATAR.test(op.avatar)) throw new FalloExterno('rechazado', 'falta elegir el avatar de HeyGen');
      const base = sinBarra(o.bases?.heygen ?? hg.base);
      const subida = sinBarra(o.bases?.heygen ?? hg.subida);
      const cab = { 'x-api-key': llave('heygen') };
      const s = await pide(f, `${subida}/v1/asset`, { method: 'POST', headers: { ...cab, 'content-type': 'audio/x-wav' }, body: Buffer.from(p.voz), signal: conTope(senal, ms) }, 'HeyGen');
      const asset = ((await s.json().catch(() => null)) as { data?: { id?: unknown } } | null)?.data?.id;
      if (typeof asset !== 'string' || !/^[\w-]{4,80}$/.test(asset)) throw new FalloExterno('respuesta-invalida', 'HeyGen no devolvió el audio subido');
      const g = await pide(f, `${base}/v2/video/generate`, {
        method: 'POST', headers: { ...cab, 'content-type': 'application/json' },
        body: JSON.stringify({ video_inputs: [{ character: { type: 'avatar', avatar_id: op.avatar, avatar_style: 'normal' }, voice: { type: 'audio', audio_asset_id: asset } }], dimension: DIMENSION[p.proporcion] }),
        signal: conTope(senal, ms),
      }, 'HeyGen');
      const id = ((await g.json().catch(() => null)) as { data?: { video_id?: unknown } } | null)?.data?.video_id;
      if (typeof id !== 'string' || !/^[\w-]{4,80}$/.test(id)) throw new FalloExterno('respuesta-invalida', 'HeyGen no devolvió el video pedido');
      const hasta = Date.now() + (o.heygen?.hastaMs ?? 15 * 60_000);
      for (;;) {
        senal?.throwIfAborted();
        const e = await pide(f, `${base}/v1/video_status.get?video_id=${encodeURIComponent(id)}`, { headers: cab, signal: conTope(senal, ms) }, 'HeyGen');
        const d = ((await e.json().catch(() => null)) as { data?: { status?: unknown; video_url?: unknown } } | null)?.data;
        if (d?.status === 'failed') throw new FalloExterno('fallo', 'HeyGen no pudo hacer el video');
        if (d?.status === 'completed' && typeof d.video_url === 'string') return { bytes: await descarga(d.video_url, senal), costeUsd: null };
        if (Date.now() > hasta) throw new FalloExterno('fallo', 'HeyGen no terminó a tiempo');
        await new Promise((r) => setTimeout(r, o.heygen?.cadaMs ?? 5000));
      }
    },
  };

  /** Solo se baja de los dominios de HeyGen (o del simulado): la dirección la escribe el servicio, no nosotros. */
  async function descarga(url: string, senal?: AbortSignal): Promise<Uint8Array> {
    let u: URL;
    try { u = new URL(url); } catch { throw new FalloExterno('respuesta-invalida', 'HeyGen devolvió una dirección que no es'); }
    const simulado = o.bases?.heygen ? new URL(o.bases.heygen).host === u.host : false;
    const permitido = simulado || (u.protocol === 'https:' && hg.descargaDe.some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`)));
    if (!permitido) throw new FalloExterno('respuesta-invalida', `HeyGen pidió bajar el video de ${u.hostname}, que no es suyo`);
    const r = await pide(f, u.href, { signal: conTope(senal, Math.max(ms, 120_000)), redirect: 'error' }, 'HeyGen');
    const mp4 = await bytesDe(r, MAXIMO_BYTES.video, 'HeyGen');
    if (!esMp4(mp4)) throw new FalloExterno('respuesta-invalida', 'HeyGen no devolvió un MP4');
    return mp4;
  }

  return [elevenlabs, imagenes, heygen];
}
