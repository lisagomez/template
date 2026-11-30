/**
 * QA del máster, con ojos: ffprobe, sonoridad (EBU R128), destellos (WCAG 2.3.1), hoja de cuadros y sincronía
 * imagen-sonido con los scripts de god-animation (`hoja.sh`, `sincronia.py`), que se leen de la skill sin tocarlos.
 */
import { join } from 'node:path';
import { corre, exige } from './archivos.js';

export interface Sonda {
  readonly ancho: number; readonly alto: number; readonly fps: number; readonly duracion: number;
  readonly videoCodec: string; readonly audioCodec: string; readonly audioHz: number; readonly pistasVideo: number; readonly pistasAudio: number;
}

interface Stream { codec_type: string; codec_name: string; width?: number; height?: number; r_frame_rate?: string; sample_rate?: string }

export async function sonda(ruta: string): Promise<Sonda & { crudo: unknown }> {
  const r = await exige('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', ruta]);
  const j = JSON.parse(r.stdout) as { streams: Stream[]; format: { duration: string } };
  const v = j.streams.filter((s) => s.codec_type === 'video'), a = j.streams.filter((s) => s.codec_type === 'audio');
  const [num, den] = String(v[0]?.r_frame_rate ?? '0/1').split('/').map(Number);
  return {
    ancho: v[0]?.width ?? 0, alto: v[0]?.height ?? 0, fps: (num ?? 0) / (den || 1), duracion: Number(j.format.duration),
    videoCodec: v[0]?.codec_name ?? '', audioCodec: a[0]?.codec_name ?? '', audioHz: Number(a[0]?.sample_rate ?? 0),
    pistasVideo: v.length, pistasAudio: a.length, crudo: j,
  };
}

export interface Sonoridad { readonly integradaLufs: number; readonly picoVerdaderoDbtp: number; readonly rangoLu: number }

export async function sonoridad(ruta: string): Promise<Sonoridad> {
  const r = await corre('ffmpeg', ['-hide_banner', '-nostats', '-i', ruta, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const resumen = r.stderr.slice(r.stderr.lastIndexOf('Summary:'));
  const num = (re: RegExp) => Number(resumen.match(re)?.[1] ?? NaN);
  return { integradaLufs: num(/I:\s+(-?[\d.]+) LUFS/), picoVerdaderoDbtp: num(/Peak:\s+(-?[\d.]+) dBFS/), rangoLu: num(/LRA:\s+(-?[\d.]+) LU/) };
}

/**
 * Destellos (WCAG 2.3.1): como mucho 3 destellos por segundo. Un destello es un par de cambios opuestos de luminancia
 * media de ≥ 10 % del rango. Medición simplificada sobre la luminancia media del cuadro (declarada así en el reporte).
 */
export async function destellos(ruta: string): Promise<{ maxPorSegundo: number; segundo: number }> {
  const r = await exige('ffmpeg', ['-hide_banner', '-nostats', '-i', ruta, '-vf', 'scale=320:-2,signalstats,metadata=print:key=lavfi.signalstats.YAVG', '-f', 'null', '-']);
  const y = [...r.stderr.matchAll(/YAVG=([\d.]+)/g)].map((m) => Number(m[1]));
  const cambios: number[] = [];
  for (let i = 1; i < y.length; i++) if (Math.abs(y[i]! - y[i - 1]!) >= 25.5) cambios.push(i);
  let max = 0, seg = 0;
  for (let i = 0; i < cambios.length; i++) {
    const n = cambios.filter((c) => c >= cambios[i]! && c < cambios[i]! + 30).length / 2;
    if (n > max) { max = n; seg = cambios[i]! / 30; }
  }
  return { maxPorSegundo: max, segundo: Math.round(seg * 10) / 10 };
}

export interface Sincronia { readonly cortesPorMinuto: number; readonly cortes: number; readonly picoX: number; readonly desfaseMs: number; readonly crudo: string }

/** `sincronia.py` de god-animation, con su entorno virtual (con python3 a secas falla). */
export async function sincronia(ruta: string, estante: string, venvPython: string): Promise<Sincronia> {
  const r = await exige(venvPython, [join(estante, 'scripts', 'sincronia.py'), ruta], { maxMs: 900_000 });
  const t = r.stdout;
  return {
    cortesPorMinuto: Number(t.match(/([\d.]+) cortes\/min/)?.[1] ?? NaN), cortes: Number(t.match(/cortes (\d+)/)?.[1] ?? NaN),
    picoX: Number(t.match(/pico de ataque ([\d.]+)x/)?.[1] ?? NaN), desfaseMs: Number(t.match(/a ([+-]?\d+) ms/)?.[1] ?? NaN), crudo: t.trim(),
  };
}

/** `hoja.sh` de god-animation: 30 cuadros equiespaciados en una hoja JPG. */
export async function hojaDeCuadros(ruta: string, estante: string, salida: string): Promise<string> {
  const r = await exige('bash', [join(estante, 'scripts', 'hoja.sh'), ruta, salida]);
  return r.stdout.trim();
}

/** Cuadros sueltos a tamaño completo, sacados del máster mismo (lo que se ve es lo que se entrega). */
export async function cuadrosDelMaster(ruta: string, instantes: readonly number[], carpeta: string): Promise<string[]> {
  const out: string[] = [];
  for (const [i, t] of instantes.entries()) {
    const p = join(carpeta, `cuadro-${i + 1}-${t.toFixed(1)}s.png`);
    await exige('ffmpeg', ['-loglevel', 'error', '-y', '-ss', String(t), '-i', ruta, '-frames:v', '1', p]);
    out.push(p);
  }
  return out;
}
