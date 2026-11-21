/**
 * La narración: cada frase se graba con la voz local, el transcriptor local la escucha y se compara con el guion
 * (ninguna cifra distinta; del resto, una palabra de cada diez); si no lo dice, se regraba hasta tres veces.
 * El transcriptor da el instante de cada palabra: con eso la imagen se enciende cuando se dice.
 * El motor (Piper + Parakeet de plano-video) llega inyectado; aquí no se baja ni se elige ninguno.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { textoParaVoz } from '../cifras.js';
import { huella, wav16 } from './archivos.js';
import type { Colocacion } from '../composicion.js';
import type { Guion, Palabra } from '../tipos.js';

export interface AudioMono { readonly muestras: Float32Array; readonly hz: number }

export interface MotorVoz {
  readonly id: string;
  sintetiza(texto: string, toma?: number): Promise<AudioMono>;
  transcribeConTiempos?(a: AudioMono): Promise<{ texto: string; tokens: readonly string[]; tiempos: readonly number[] }>;
}

export interface Comparacion { readonly dice: boolean; readonly errores: number; readonly permitidos: number; readonly cifrasDistintas: readonly string[] }
export type Compara = (guion: string, oido: string) => Comparacion;
export type Recorta = (a: AudioMono) => AudioMono;

export interface FraseDeVoz {
  readonly frase: string;
  readonly audio: AudioMono;
  readonly duracion: number;
  readonly oido: string;
  readonly tomas: number;
  readonly comparacion: Comparacion;
  readonly palabras: readonly Palabra[];
}

export type Grabacion = { readonly ok: true; readonly frases: readonly FraseDeVoz[] } | { readonly ok: false; readonly frase: string; readonly motivo: string };

/** Palabras con su instante a partir de los tokens del transcriptor (un token con espacio delante abre palabra). */
export function palabrasDeTokens(tokens: readonly string[], tiempos: readonly number[], duracion: number): Palabra[] {
  const crudas: Array<{ t0: number; texto: string }> = [];
  let abre = true;
  tokens.forEach((tk, i) => {
    const t = tiempos[i] ?? 0;
    const limpio = tk.trim();
    if (!limpio) { abre = true; return; }
    if (tk.startsWith(' ') || abre || crudas.length === 0) crudas.push({ t0: t, texto: limpio });
    else crudas[crudas.length - 1]!.texto += limpio;
    abre = false;
  });
  return crudas
    .filter((w) => /[\p{L}\d]/u.test(w.texto))
    .map((w, i, a) => ({ t0: w.t0, t1: a[i + 1]?.t0 ?? duracion, texto: w.texto.replace(/[.,;:!?¡¿"]+$/u, '') }));
}

/** PCM16 mono de un WAV escrito por `wav16`. */
function leeWav16(b: Buffer): AudioMono {
  const hz = b.readUInt32LE(24);
  const n = (b.length - 44) / 2;
  const muestras = new Float32Array(n);
  for (let i = 0; i < n; i++) muestras[i] = b.readInt16LE(44 + i * 2) / 32768;
  return { muestras, hz };
}

interface Guardada { oido: string; tokens: string[]; tiempos: number[]; tomas: number; comparacion: Comparacion }

/** La voz no sale idéntica dos veces: la toma verificada se guarda por la huella de (voz, texto) y se reusa. */
async function deCache(dir: string | undefined, clave: string, id: string): Promise<FraseDeVoz | null> {
  if (!dir) return null;
  try {
    const meta = JSON.parse(await readFile(join(dir, `${clave}.json`), 'utf8')) as Guardada;
    const audio = leeWav16(await readFile(join(dir, `${clave}.wav`)));
    const duracion = audio.muestras.length / audio.hz;
    return { frase: id, audio, duracion, oido: meta.oido, tomas: meta.tomas, comparacion: meta.comparacion, palabras: palabrasDeTokens(meta.tokens, meta.tiempos, duracion) };
  } catch { return null; }
}

async function grabaUna(texto: string, id: string, motor: MotorVoz, compara: Compara, recorta: Recorta, intentos: number, cache?: string): Promise<FraseDeVoz | string> {
  if (!motor.transcribeConTiempos) return 'el motor de voz no da tiempos por palabra';
  const clave = huella(`${motor.id}|${textoParaVoz(texto)}`).slice(7, 39);
  const previa = await deCache(cache, clave, id);
  if (previa) return previa;
  let ultimo = '';
  for (let toma = 1; toma <= intentos; toma++) {
    const audio = recorta(await motor.sintetiza(textoParaVoz(texto), toma));
    const oido = await motor.transcribeConTiempos(audio);
    const comparacion = compara(textoParaVoz(texto), oido.texto);
    const duracion = audio.muestras.length / audio.hz;
    if (comparacion.dice) {
      if (cache) {
        await mkdir(cache, { recursive: true });
        await writeFile(join(cache, `${clave}.wav`), wav16(audio.muestras, audio.hz));
        await writeFile(join(cache, `${clave}.json`), JSON.stringify({ oido: oido.texto, tokens: oido.tokens, tiempos: oido.tiempos, tomas: toma, comparacion }));
        const releida = await deCache(cache, clave, id);
        if (releida) return releida;
      }
      return { frase: id, audio, duracion, oido: oido.texto, tomas: toma, comparacion, palabras: palabrasDeTokens(oido.tokens, oido.tiempos, duracion) };
    }
    ultimo = `toma ${toma}: ${comparacion.errores}/${comparacion.permitidos} errores, cifras distintas: ${comparacion.cifrasDistintas.join(', ') || 'ninguna'} («${oido.texto.slice(0, 80)}»)`;
  }
  return ultimo;
}

/** Graba el guion entero; se detiene en la primera frase que no se dice bien tras tres tomas (falla cerrado). */
export async function grabaGuion(g: Guion, motor: MotorVoz, compara: Compara, recorta: Recorta, alAvanzar?: (n: number, total: number) => void, intentos = 3, cache?: string): Promise<Grabacion> {
  const frases: FraseDeVoz[] = [];
  for (const [i, f] of g.frases.entries()) {
    const r = await grabaUna(f.texto, f.id, motor, compara, recorta, intentos, cache);
    if (typeof r === 'string') return { ok: false, frase: f.id, motivo: r };
    frases.push(r);
    alAvanzar?.(i + 1, g.frases.length);
  }
  return { ok: true, frases };
}

/** La pista de voz completa (mono, a la frecuencia de la voz) y las palabras en tiempo absoluto. */
export function armaPistaDeVoz(frases: readonly FraseDeVoz[], col: Colocacion): { muestras: Float32Array; hz: number; palabras: Palabra[] } {
  const hz = frases[0]?.audio.hz ?? 22050;
  const muestras = new Float32Array(Math.ceil(col.duracion * hz));
  const palabras: Palabra[] = [];
  for (const tf of col.frases) {
    const f = frases.find((x) => x.frase === tf.frase);
    if (!f) throw new Error(`falta la voz de ${tf.frase}`);
    muestras.set(f.audio.muestras.subarray(0, Math.max(0, muestras.length - Math.round(tf.t0 * hz))), Math.round(tf.t0 * hz));
    for (const p of f.palabras) palabras.push({ t0: tf.t0 + p.t0, t1: tf.t0 + p.t1, texto: p.texto });
  }
  return { muestras, hz, palabras };
}

/**
 * La regla de la narración del documental sobre la de plano-video: las cifras siguen exactas; en palabras se tolera
 * un error por cada nombre propio de la frase (una voz es_MX no pronuncia «Kjeld Kirk Kristiansen») más uno de margen.
 */
export function comparaNarracion(base: Compara): Compara {
  // «80 %», «80%» y «80 por ciento» son la misma cifra: se normalizan antes de comparar (el valor sigue exacto).
  const pct = (t: string) => t.replace(/(\d)\s*%/g, '$1 por ciento');
  return (guionCrudo, oidoCrudo) => {
    const guion = pct(guionCrudo), oido = pct(oidoCrudo);
    const c = base(guion, oido);
    if (c.dice || c.cifrasDistintas.length > 0) return c;
    const nombres = guion.split(/\s+/).slice(1).filter((w) => /^[A-ZÁÉÍÓÚÑ][\p{L}'’-]+/u.test(w)).length;
    const permitidos = c.permitidos + nombres + 1;
    return c.errores <= permitidos ? { ...c, dice: true, permitidos } : { ...c, permitidos };
  };
}
