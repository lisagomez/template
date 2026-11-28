/**
 * Los proveedores simulados: un pod y un Cloudflare de mentira, como servidores HTTP en 127.0.0.1 que
 * hablan EL MISMO protocolo que los reales. Así las pruebas ejercitan los clientes de verdad
 * (`motorPod`, `motorWorkersAi`, `generadorWorkersAi`) sin salir de la máquina ni gastar.
 *
 * Los clips son videos reales (FFmpeg, `testsrc2`) con la duración, el tamaño, los cuadros por
 * segundo y el audio de cada motor según el guion, y llevan el `task_id` y el motor en los metadatos
 * del contenedor, como los dejan algunos programas de inferencia: el empaquetado ciego tiene que
 * quitarlos de verdad. Cada fallo lo pide el guion, por toma e intento: `e01-h-wan-2.2#1`.
 */
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { z } from 'zod';
import { sha256Archivo } from '../medios.js';

const ejecuta = promisify(execFile);

export const FALLOS = ['transitorio', 'definitivo', 'sin_salida', 'duracion', 'cae', 'copia_mala', 'moderacion'] as const;

export const guion = z.object({
  tarifa_usd_hora: z.number().positive(),
  motores: z.record(z.string(), z.object({ fps: z.number().positive(), audio: z.boolean(), pared_s: z.number().nonnegative(), gpu_s: z.number().nonnegative(), vram_max_mb: z.number().nonnegative() })),
  costo_referencia_usd: z.number().nonnegative(),
  costo_fotograma_usd: z.number().nonnegative(),
  fallos: z.record(z.string(), z.enum(FALLOS)).default({}),
  sin_costo: z.array(z.string()).default([]),
  /** Segundos de pod sin clip (arranque, carga de pesos) que la facturación simulada cobra aparte. */
  arranque_s: z.number().nonnegative().default(0),
  nube: z.object({ secure: z.array(z.string()), community: z.array(z.string()) }),
});
export type Guion = z.infer<typeof guion>;
export const leeGuion = (ruta: string): Guion => guion.parse(JSON.parse(readFileSync(ruta, 'utf8')));

const cuerpoDe = async (req: IncomingMessage): Promise<string> => {
  const partes: Buffer[] = [];
  for await (const p of req) partes.push(p as Buffer);
  return Buffer.concat(partes).toString('utf8');
};
const json = (res: ServerResponse, status: number, dato: unknown, extra: Record<string, string> = {}) => {
  res.writeHead(status, { 'content-type': 'application/json', ...extra });
  res.end(JSON.stringify(dato));
};

/** Un video de prueba real, en caché por forma; después se le pegan los metadatos de su clip. */
async function clipBase(cache: string, f: { ancho: number; alto: number; fps: number; dur: number; audio: boolean }): Promise<string> {
  mkdirSync(cache, { recursive: true });
  const ruta = join(cache, `${f.ancho}x${f.alto}-${f.fps}-${f.dur}-${f.audio ? 'a' : 'n'}.mp4`);
  if (existsSync(ruta)) return ruta;
  const audio = f.audio ? ['-f', 'lavfi', '-i', `sine=frequency=440:duration=${f.dur}`] : [];
  const tmp = `${ruta}.${randomUUID().slice(0, 8)}.mp4`;
  await ejecuta('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `testsrc2=size=${f.ancho}x${f.alto}:rate=${f.fps}`, ...audio, '-t', String(f.dur),
    '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', ...(f.audio ? ['-c:a', 'aac'] : []), '-shortest', tmp]);
  if (!existsSync(ruta)) copyFileSync(tmp, ruta);
  rmSync(tmp, { force: true });
  return ruta;
}

async function clipCon(cache: string, destino: string, f: Parameters<typeof clipBase>[1], comentario: string): Promise<void> {
  const base = await clipBase(cache, f);
  await ejecuta('ffmpeg', ['-v', 'error', '-y', '-i', base, '-c', 'copy', '-metadata', `comment=${comentario}`, destino]);
}

export interface Simulador { readonly base: string; cierra(): Promise<void> }

function sirve(atiende: (req: IncomingMessage, res: ServerResponse) => Promise<void>): Promise<Simulador> {
  const s = createServer((req, res) => { atiende(req, res).catch((e: unknown) => { if (!res.headersSent) json(res, 500, { error: String(e) }); else res.destroy(); }); });
  return new Promise((ok) => {
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address() as { port: number };
      ok({ base: `http://127.0.0.1:${port}`, cierra: () => new Promise<void>((fin) => { s.close(() => { fin(); }); s.closeAllConnections(); }) });
    });
  });
}

interface TrabajoSim { estado: string; motivo?: string; pared_s?: number; gpu_s?: number; vram_max_mb?: number; sha256?: string; ruta?: string; fallo?: string }

export interface PodSimulado extends Simulador { readonly dir: string; trabajos(): number; paredTotalS(): number }

interface CuerpoTrabajo { task_id: string; intento: number; motor: string; ancho: number; alto: number; duracion_s: number; escena?: string; formato?: string }
interface Pod { readonly o: { guion: Guion; dir: string }; readonly remoto: string; readonly trabajos: Map<string, TrabajoSim>; actividad(enCurso: boolean): void }

/** Genera el clip del trabajo según el guion: un fallo sembrado cambia qué sale. */
async function correTrabajo(p: Pod, id: string, b: CuerpoTrabajo, fallo: string | undefined): Promise<void> {
  const m = p.o.guion.motores[b.motor];
  const t = p.trabajos.get(id)!;
  if (!m || fallo === 'definitivo') { Object.assign(t, { estado: 'fallo', motivo: m ? 'CUDA error: simulado' : `motor desconocido ${b.motor}`, pared_s: m?.pared_s ?? 0 }); p.actividad(false); return; }
  const ruta = join(p.remoto, 'clips', `${id}.mp4`);
  const dur = fallo === 'duracion' ? Math.round(b.duracion_s * 0.6) : b.duracion_s;
  if (fallo !== 'sin_salida') await clipCon(join(p.o.dir, 'cache'), ruta, { ancho: b.ancho, alto: b.alto, fps: m.fps, dur, audio: m.audio }, `task_id=${b.task_id};motor=${b.motor}`);
  Object.assign(t, { estado: 'listo', pared_s: m.pared_s, gpu_s: m.gpu_s, vram_max_mb: m.vram_max_mb, ...(fallo === 'sin_salida' ? {} : { ruta, sha256: await sha256Archivo(ruta) }), fallo });
  p.actividad(false);
}

async function lanzaTrabajo(p: Pod, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const b = JSON.parse(await cuerpoDe(req)) as CuerpoTrabajo;
  const fallo = p.o.guion.fallos[`${b.escena}-${b.formato}-${b.motor}#${b.intento}`];
  if (fallo === 'transitorio') { json(res, 503, { error: 'sin capacidad (simulado)' }); return; }
  const id = `job-${randomUUID().slice(0, 12)}`;
  p.trabajos.set(id, { estado: 'trabajando' });
  p.actividad(true);
  void correTrabajo(p, id, b, fallo);
  json(res, 202, { id });
}

function sirveTrabajo(p: Pod, res: ServerResponse, id: string, clip: boolean): void {
  const t = p.trabajos.get(id);
  if (!t) { json(res, 404, { error: 'no existe' }); return; }
  if (t.fallo === 'cae' && t.estado === 'listo' && !clip) { res.destroy(); return; }
  if (!clip) { const { ruta: _r, fallo: _f, ...vista } = t; json(res, 200, vista); return; }
  if (!t.ruta) { json(res, 404, { error: 'sin clip' }); return; }
  const bytes = readFileSync(t.ruta);
  res.writeHead(200, { 'content-type': 'video/mp4' });
  res.end(t.fallo === 'copia_mala' ? Buffer.concat([bytes, Buffer.from('ruido')]) : bytes);
}

function salud(p: Pod, res: ServerResponse): void {
  const rl = join(p.o.dir, 'latido.json');
  const latido = existsSync(rl) ? (JSON.parse(readFileSync(rl, 'utf8')) as { cuando?: string }).cuando ?? null : null;
  // La preparación del simulado es instantánea: está «listo» desde que levanta, con sus pesos de mentira.
  json(res, 200, { latido, fase: 'listo', motivo: null, codigo: null, ...(JSON.parse(readFileSync(join(p.o.dir, 'actividad.json'), 'utf8')) as object) });
}

/** El pod: mismo protocolo que `motorPod`. Escribe `actividad.json` como el servidor real, para el vigilante. */
export async function levantaPodSimulado(o: { guion: Guion; dir: string; token: string; motores?: readonly string[] }): Promise<PodSimulado> {
  const remoto = join(o.dir, 'remoto');
  mkdirSync(join(remoto, 'clips'), { recursive: true });
  mkdirSync(join(remoto, 'pesos'), { recursive: true });
  for (const m of o.motores ?? Object.keys(o.guion.motores)) writeFileSync(join(remoto, 'pesos', `${m}.safetensors`), `pesos simulados de ${m}`); // solo los motores que viven en el pod
  const p: Pod = { o, remoto, trabajos: new Map(), actividad: (en_curso) => writeFileSync(join(o.dir, 'actividad.json'), JSON.stringify({ en_curso, ultima: new Date().toISOString() })) };
  p.actividad(false);
  const sim = await sirve(async (req, res) => {
    if (req.headers.authorization !== `Bearer ${o.token}`) { json(res, 401, { error: 'token' }); return; }
    const url = new URL(req.url ?? '/', 'http://x');
    const mt = /^\/trabajos\/([^/]+)(\/clip)?$/.exec(url.pathname);
    if (req.method === 'POST' && url.pathname === '/trabajos') await lanzaTrabajo(p, req, res);
    else if (req.method === 'GET' && mt) sirveTrabajo(p, res, mt[1] ?? '', Boolean(mt[2]));
    else if (req.method === 'GET' && url.pathname === '/salud') salud(p, res);
    else if (url.pathname === '/archivos') await archivos(req, res, url, remoto);
    else json(res, 404, { error: 'ruta desconocida' });
  });
  return { ...sim, dir: o.dir, trabajos: () => p.trabajos.size, paredTotalS: () => [...p.trabajos.values()].reduce((n, t) => n + (t.pared_s ?? 0), 0) };
}

async function archivos(req: IncomingMessage, res: ServerResponse, url: URL, remoto: string): Promise<void> {
  if (req.method === 'DELETE') {
    const ruta = url.searchParams.get('ruta') ?? '';
    if (ruta.includes('..') || !existsSync(join(remoto, ruta))) { json(res, 404, { error: 'no existe' }); return; }
    rmSync(join(remoto, ruta));
    res.writeHead(204).end();
    return;
  }
  const lista = [];
  for (const clase of ['pesos', 'clips'] as const) {
    for (const a of readdirSync(join(remoto, clase)).sort()) {
      lista.push({ ruta: `${clase}/${a}`, sha256: await sha256Archivo(join(remoto, clase, a)), clase: clase === 'clips' ? 'clip' : 'pesos' });
    }
  }
  json(res, 200, lista);
}

export interface LlamadaCloudflare { readonly modelo: string; readonly gateway: string | null; readonly metadatos: Record<string, unknown>; readonly entrada: Record<string, unknown> }
export interface CloudflareSimulado extends Simulador { llamadas(): readonly LlamadaCloudflare[] }

/** Workers AI detrás de AI Gateway: corre el modelo, deja su registro y lo sirve por id. */
export async function levantaCloudflareSimulado(o: { guion: Guion; dir: string; motorReferencia: string }): Promise<CloudflareSimulado> {
  const registros = new Map<string, number | null>();
  const llamadas: LlamadaCloudflare[] = [];
  let base = '';
  const sim = await sirve(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://x');
    const log = /\/ai-gateway\/gateways\/[^/]+\/logs\/([^/]+)$/.exec(url.pathname);
    if (req.method === 'GET' && log) { json(res, 200, { result: { cost: registros.get(log[1] ?? '') ?? null } }); return; }
    const video = /^\/videos\/(log-[0-9a-f-]+\.mp4)$/.exec(url.pathname);
    if (req.method === 'GET' && video) { res.writeHead(200, { 'content-type': 'video/mp4' }); res.end(readFileSync(join(o.dir, video[1] ?? ''))); return; }
    // `@cf/` con el modelo en la ruta; un tercero solo por el punto universal, con `{model, input}` (como lo documenta Cloudflare)
    const enRuta = /^\/accounts\/[^/]+\/ai\/run\/(@cf\/.+)$/.exec(url.pathname);
    const universal = /^\/accounts\/[^/]+\/ai\/run$/.test(url.pathname);
    if (req.method !== 'POST' || (!enRuta && !universal)) { json(res, 404, { success: false, errors: [{ message: 'ruta desconocida' }] }); return; }
    const cuerpo = JSON.parse(await cuerpoDe(req)) as Record<string, unknown>;
    const modelo = enRuta ? decodeURIComponent(enRuta[1] ?? '') : String(cuerpo.model ?? '');
    const entrada = (enRuta ? cuerpo : cuerpo.input ?? {}) as Record<string, unknown>;
    const metadatos = JSON.parse(String(req.headers['cf-aig-metadata'] ?? '{}')) as Record<string, unknown>;
    llamadas.push({ modelo, gateway: (req.headers['cf-aig-gateway-id'] as string | undefined) ?? null, metadatos, entrada });
    const logId = `log-${randomUUID().slice(0, 12)}`;
    if (modelo.startsWith('@cf/')) { await imagen(res, o, entrada, logId, registros); return; }
    const clave = `${String(metadatos.escena)}-${String(metadatos.formato)}-${o.motorReferencia}#${String(metadatos.intento)}`;
    const fallo = o.guion.fallos[clave];
    registros.set(logId, o.guion.sin_costo.includes(clave) ? null : fallo === 'transitorio' ? 0 : o.guion.costo_referencia_usd);
    if (fallo === 'transitorio') { json(res, 503, { success: false, errors: [{ message: 'sin capacidad (simulado)' }] }, { 'cf-aig-log-id': logId }); return; }
    if (fallo === 'moderacion') { json(res, 400, { success: false, errors: [{ message: 'rechazada por la moderación del proveedor (simulado)' }] }, { 'cf-aig-log-id': logId }); return; }
    const m = o.guion.motores[o.motorReferencia];
    const formato = String(metadatos.formato) === 'v' ? { ancho: 720, alto: 1280 } : { ancho: 1280, alto: 720 };
    const dur = fallo === 'duracion' ? 3 : Number(entrada.duration ?? 5);
    const ruta = join(o.dir, `${logId}.mp4`);
    await clipCon(join(o.dir, 'cache'), ruta, { ...formato, fps: m?.fps ?? 24, dur, audio: m?.audio ?? true }, `task_id=${String(metadatos.task_id)};motor=${o.motorReferencia}`);
    json(res, 200, { state: 'Completed', result: { video: `${base}/videos/${logId}.mp4` } }, { 'cf-aig-log-id': logId });
  });
  base = sim.base;
  return { ...sim, llamadas: () => llamadas };
}

async function imagen(res: ServerResponse, o: { guion: Guion; dir: string }, entrada: Record<string, unknown>, logId: string, registros: Map<string, number | null>): Promise<void> {
  const ruta = join(o.dir, `${logId}.png`);
  mkdirSync(o.dir, { recursive: true });
  await ejecuta('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=c=0x336699:s=${Number(entrada.width)}x${Number(entrada.height)}`, '-frames:v', '1', ruta]);
  registros.set(logId, o.guion.costo_fotograma_usd);
  json(res, 200, { success: true, result: { image: readFileSync(ruta).toString('base64') } }, { 'cf-aig-log-id': logId });
}
