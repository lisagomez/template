/**
 * Mezcla y máster: la voz manda (la música baja sola debajo de ella por compresión en cadena lateral), los efectos caen
 * en su cuadro, y todo se normaliza a −14 LUFS integrados con pico verdadero ≤ −1,5 dBTP en dos pasadas.
 */
import { join } from 'node:path';
import { exige } from './archivos.js';

const FILTRO_MEZCLA = [
  '[0:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[voz][llave]',
  '[1:a]volume=0.5[mus]',
  '[mus][llave]sidechaincompress=threshold=0.02:ratio=9:attack=15:release=380[musb]',
  '[2:a]volume=0.85[efe]',
  '[voz][musb][efe]amix=inputs=3:duration=first:normalize=0',
].join(';');

interface MedidaLoudnorm { input_i: string; input_tp: string; input_lra: string; input_thresh: string; target_offset: string }

/** Mezcla voz, música y efectos y la normaliza; devuelve la ruta del AAC 48 kHz. */
export async function mezclaAudio(voz: string, musica: string, efectos: string, carpeta: string): Promise<string> {
  const crudo = join(carpeta, 'mezcla.wav');
  await exige('ffmpeg', ['-loglevel', 'error', '-y', '-i', voz, '-i', musica, '-i', efectos, '-filter_complex', FILTRO_MEZCLA, '-ar', '48000', '-c:a', 'pcm_f32le', crudo]);
  const p1 = await exige('ffmpeg', ['-hide_banner', '-nostats', '-i', crudo, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-']);
  const json = p1.stderr.slice(p1.stderr.lastIndexOf('{'), p1.stderr.lastIndexOf('}') + 1);
  const m = JSON.parse(json) as MedidaLoudnorm;
  const af = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true,alimiter=limit=0.68:attack=2:release=60:level=false,aresample=48000`;
  const salida = join(carpeta, 'audio.m4a');
  await exige('ffmpeg', ['-loglevel', 'error', '-y', '-i', crudo, '-af', af, '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', salida]);
  return salida;
}

/** Une el video (sin audio) con la mezcla. Una pista de video y una de audio, nada más. */
export async function unaMaster(video: string, audio: string, salida: string): Promise<void> {
  await exige('ffmpeg', ['-loglevel', 'error', '-y', '-i', video, '-i', audio, '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', '-map_metadata', '-1', salida]);
}

/** Short 9:16 derivado: el prólogo re-encuadrado sobre fondo difuminado, con su propio audio. */
export async function haceShort(master: string, segundos: number, salida: string): Promise<void> {
  const fc = '[0:v]split=2[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=24:2,eq=brightness=-0.12[f];[b]scale=1080:-2[c];[f][c]overlay=(W-w)/2:(H-h)/2[v]';
  await exige('ffmpeg', ['-loglevel', 'error', '-y', '-t', String(segundos), '-i', master, '-filter_complex', fc, '-map', '[v]', '-map', '0:a:0', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', salida]);
}
