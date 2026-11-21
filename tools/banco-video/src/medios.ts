/**
 * Lo que se mide de un clip, medido aquí y no creído: duración, tamaño, cuadros por segundo y si
 * lleva audio. Y lo único que se le hace antes de enseñarlo: quitarle el audio (RF-25) y los
 * metadatos del contenedor, sin recodificar el video (se presenta como salió).
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { promisify } from 'node:util';

const ejecuta = promisify(execFile);

export interface Medida {
  readonly duracion_s: number | null;
  readonly ancho: number | null;
  readonly alto: number | null;
  readonly fps: number | null;
  readonly audio: boolean | null;
}

export const SIN_MEDIDA: Medida = { duracion_s: null, ancho: null, alto: null, fps: null, audio: null };

const fraccion = (s: string | undefined): number | null => {
  if (!s) return null;
  const [n, d] = s.split('/').map(Number);
  return n !== undefined && d ? Math.round((n / d) * 1000) / 1000 : null;
};

interface SalidaProbe { streams?: { codec_type?: string; width?: number; height?: number; avg_frame_rate?: string; r_frame_rate?: string }[]; format?: { duration?: string } }

/** Mide con ffprobe. Un archivo que ffprobe no lee no es un video: lanza. */
export async function mide(ruta: string): Promise<Medida> {
  const { stdout } = await ejecuta('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,avg_frame_rate,r_frame_rate:format=duration', '-of', 'json', ruta]);
  const p = JSON.parse(stdout) as SalidaProbe;
  const video = p.streams?.find((s) => s.codec_type === 'video');
  if (!video) throw new Error('sin pista de video');
  const duracion = Number(p.format?.duration);
  return {
    duracion_s: Number.isFinite(duracion) ? Math.round(duracion * 1000) / 1000 : null,
    ancho: video.width ?? null,
    alto: video.height ?? null,
    fps: fraccion(video.avg_frame_rate) ?? fraccion(video.r_frame_rate),
    audio: (p.streams ?? []).some((s) => s.codec_type === 'audio'),
  };
}

/** Mide una imagen (un fotograma): solo ancho y alto. */
export async function mideImagen(ruta: string): Promise<{ ancho: number; alto: number }> {
  const { stdout } = await ejecuta('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'json', ruta]);
  const s = (JSON.parse(stdout) as SalidaProbe).streams?.[0];
  if (!s?.width || !s.height) throw new Error('no es una imagen legible');
  return { ancho: s.width, alto: s.height };
}

/** RF-25: copia el video sin su audio y sin metadatos del contenedor. La pista de video no se toca. */
export async function quitaAudio(entrada: string, salida: string): Promise<void> {
  await ejecuta('ffmpeg', ['-v', 'error', '-y', '-i', entrada, '-map', '0:v:0', '-c:v', 'copy', '-an', '-map_metadata', '-1', '-map_chapters', '-1', '-fflags', '+bitexact', salida]);
}

export function sha256Archivo(ruta: string): Promise<string> {
  return new Promise((ok, no) => {
    const h = createHash('sha256');
    createReadStream(ruta).on('data', (d) => h.update(d)).on('error', no).on('end', () => { ok(`sha256:${h.digest('hex')}`); });
  });
}

/** RF-16: ¿la duración se aparta más del 10 % de la pedida? */
export const duracionFuera = (medida: number | null, pedida: number, tolerancia: number) => medida === null || Math.abs(medida - pedida) > pedida * tolerancia;
