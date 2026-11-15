/**
 * Ver el video sin verlo entero (spec 016, RF-52 y RF-53), con el FFmpeg de la máquina sobre el video ya rendido:
 *
 * - la huella de cada cuadro (`framemd5`): dos renders de la misma composición tienen que dar la misma lista;
 * - la huella de cada cuadro con una zona tapada: el borrador y el final, iguales fuera de la marca de borrador;
 * - la hoja de cuadros: doce cuadros repartidos a lo largo de todo el video, en una sola imagen;
 * - lo que mide: ancho, alto, cuadros por segundo, cuántos cuadros y cuántas pistas de sonido (RF-72: solo la voz del guion; hasta que la ponga su estación, ninguna).
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { Zona } from './compila.js';
import { comandoAislado } from './render.js';
import { lineal } from './revision/destellos.js';

const corre = promisify(execFile);
const FFMPEG = 'ffmpeg';
const FFPROBE = 'ffprobe';
const TOPE = 64 * 1024 * 1024;

export interface Medida { readonly ancho: number; readonly alto: number; readonly fps: number; readonly cuadros: number; readonly segundos: number; readonly pistasDeSonido: number }

/**
 * Lo que mide FFprobe. Con `aislado`, sin red y con sus procesos propios (`unshare`): para un archivo que llegó de fuera
 * (el avatar de HeyGen), como la imagen generada.
 */
export async function mide(video: string, o: { readonly aislado?: boolean } = {}): Promise<Medida> {
  const probe = (args: string[]) => {
    if (!o.aislado) return corre(FFPROBE, args, { maxBuffer: TOPE, timeout: 120_000 });
    const c = comandoAislado([FFPROBE, ...args]);
    return corre(c.programa, [...c.args], { maxBuffer: TOPE, timeout: 120_000 });
  };
  const { stdout } = await probe(['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=width,height,r_frame_rate,nb_read_frames:format=duration', '-of', 'json', video]);
  const j = JSON.parse(stdout) as { streams: { width: number; height: number; r_frame_rate: string; nb_read_frames: string }[]; format: { duration: string } };
  const s = j.streams[0]!;
  const [a, b] = s.r_frame_rate.split('/').map(Number);
  const sonido = await probe(['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', video]);
  const pistasDeSonido = sonido.stdout.split('\n').filter((l) => l.trim()).length;
  return { ancho: s.width, alto: s.height, fps: a! / (b || 1), cuadros: Number(s.nb_read_frames), segundos: Number(j.format.duration), pistasDeSonido };
}

/** El sonido del video, mono, a `hz` (16 kHz: lo que oye el transcriptor), como muestras de -1 a 1. */
export async function sonidoDe(video: string, hz = 16_000): Promise<{ readonly muestras: Float32Array; readonly hz: number }> {
  const { stdout } = await corre(FFMPEG, ['-v', 'error', '-nostdin', '-i', video, '-vn', '-ac', '1', '-ar', String(hz), '-f', 'f32le', '-'], { maxBuffer: TOPE, encoding: 'buffer' });
  const b = stdout as unknown as Buffer;
  return { muestras: new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength - (b.byteLength % 4))), hz };
}

/**
 * La luminancia relativa de cada cuadro, en la imagen entera y en sus cuatro cuartos (para los destellos). El video se
 * reduce a 8×8 en gris; cada región es el promedio de sus celdas, linealizado.
 */
export async function lumasDe(video: string): Promise<{ readonly fps: number; readonly regiones: Readonly<Record<string, number[]>> }> {
  const { fps } = await mide(video);
  const { stdout } = await corre(FFMPEG, ['-v', 'error', '-nostdin', '-i', video, '-an', '-vf', 'scale=8:8:flags=area,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: TOPE, encoding: 'buffer' });
  const b = stdout as unknown as Buffer;
  const regiones: Record<string, number[]> = { entera: [], arribaIzquierda: [], arribaDerecha: [], abajoIzquierda: [], abajoDerecha: [] };
  for (let f = 0; f + 64 <= b.length; f += 64) {
    const celda = (x: number, y: number) => lineal(b[f + y * 8 + x]!);
    const promedio = (x0: number, y0: number, x1: number, y1: number) => { let s = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) s += celda(x, y); return s / ((x1 - x0) * (y1 - y0)); };
    regiones.entera!.push(promedio(0, 0, 8, 8));
    regiones.arribaIzquierda!.push(promedio(0, 0, 4, 4)); regiones.arribaDerecha!.push(promedio(4, 0, 8, 4));
    regiones.abajoIzquierda!.push(promedio(0, 4, 4, 8)); regiones.abajoDerecha!.push(promedio(4, 4, 8, 8));
  }
  return { fps, regiones };
}

/** Un cuadro del video, en PNG: la miniatura de la cola de entrega. */
export async function cuadroEn(video: string, segundo: number, salida: string): Promise<void> {
  await corre(FFMPEG, ['-v', 'error', '-nostdin', '-y', '-ss', segundo.toFixed(3), '-i', video, '-frames:v', '1', salida], { maxBuffer: TOPE });
}

async function framemd5(video: string, filtro?: string): Promise<string[]> {
  const { stdout } = await corre(FFMPEG, ['-v', 'error', '-nostdin', '-i', video, ...(filtro ? ['-vf', filtro] : []), '-an', '-f', 'framemd5', '-'], { maxBuffer: TOPE });
  return stdout.split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(',').at(-1)!.trim());
}

/** La huella de cada cuadro, en orden. */
export const huellasDeCuadros = (video: string): Promise<string[]> => framemd5(video);

/** La huella de cada cuadro con `zona` pintada de negro: lo que queda fuera de ella. */
export const huellasFueraDe = (video: string, z: Zona): Promise<string[]> =>
  framemd5(video, `drawbox=x=${z.x}:y=${z.y}:w=${z.ancho}:h=${z.alto}:color=black:t=fill`);

/**
 * Comparar el borrador y el final fuera de la franja de la marca. El video es H.264, con pérdida: tapar la franja cambia un
 * poco el resto al comprimir, así que la huella exacta no sirve aquí. Se mide la PSNR de cada cuadro con la franja tapada
 * en los dos: medido el 2026-11-12, el mismo video con y sin marca da 54,7 dB en el peor cuadro (ruido de compresión) y
 * un texto cambiado queda muy por debajo (ver la evidencia). Por debajo de `UMBRAL_PSNR_DB`, el contenido cambió.
 */
export const UMBRAL_PSNR_DB = 50;

export async function comparaFueraDe(a: string, b: string, z: Zona): Promise<{ readonly minimo: number; readonly cuadros: number; readonly bajo: readonly number[] }> {
  const tapa = `drawbox=x=${z.x}:y=${z.y}:w=${z.ancho}:h=${z.alto}:color=black:t=fill`;
  const { stdout } = await corre(FFMPEG, ['-v', 'error', '-nostdin', '-i', a, '-i', b, '-lavfi', `[0:v]${tapa}[x];[1:v]${tapa}[y];[x][y]psnr=stats_file=-`, '-f', 'null', '-'], { maxBuffer: TOPE });
  const psnr = stdout.split('\n').map((l) => /psnr_avg:(\S+)/.exec(l)?.[1]).filter((x): x is string => x !== undefined).map((x) => (x === 'inf' ? Infinity : Number(x)));
  return { minimo: Math.min(...psnr), cuadros: psnr.length, bajo: psnr.flatMap((x, i) => (x < UMBRAL_PSNR_DB ? [i] : [])) };
}

/** ¿En qué cuadros difieren dos listas de huellas? Vacío si son el mismo video. */
export function cuadrosDistintos(a: readonly string[], b: readonly string[]): number[] {
  const n = Math.max(a.length, b.length);
  return Array.from({ length: n }, (_, i) => i).filter((i) => a[i] !== b[i]);
}

/** Doce cuadros repartidos de principio a fin (el primero y el último incluidos), en una rejilla de cuatro columnas. */
export async function hojaDeCuadros(video: string, salida: string, cuantos = 12): Promise<number[]> {
  const { cuadros, ancho, alto } = await mide(video);
  const elegidos = [...new Set(Array.from({ length: cuantos }, (_, i) => Math.round((i * (cuadros - 1)) / Math.max(1, cuantos - 1))))];
  const seleccion = elegidos.map((k) => `eq(n\\,${k})`).join('+');
  const columnas = 4;
  const filas = Math.ceil(elegidos.length / columnas);
  const anchoCelda = ancho > alto ? 480 : 270;
  await corre(FFMPEG, ['-v', 'error', '-nostdin', '-y', '-i', video, '-vf', `select='${seleccion}',scale=${anchoCelda}:-2,tile=${columnas}x${filas}:padding=8:color=white`, '-frames:v', '1', '-vsync', 'vfr', salida], { maxBuffer: TOPE });
  return elegidos;
}
