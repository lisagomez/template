/**
 * La estación 4 de la lámina (spec 016, RF-56, RF-72 y RF-78): la voz del guion, grabada en la máquina y verificada.
 *
 * - **Frase a frase**: cada frase se sintetiza con la voz local fijada (`voz.json`), se le quita el silencio de las
 *   orillas y se transcribe con el transcriptor fijado. Si la transcripción no dice el guion, se vuelve a grabar (la voz
 *   Piper varía un poco cada vez); si tras los intentos sigue sin decirlo, la estación falla con la frase y lo que se oyó.
 * - **Qué es «dice el guion»**: con el texto normalizado (sin acentos, mayúsculas ni puntuación), ninguna cifra distinta
 *   y, del resto, a lo más una palabra de cada diez distinta (`erroresPermitidos`). Una cifra cambiada no pasa nunca; una
 *   palabra cambiada en una frase de diez o más, sí: eso queda para el crítico y para la persona que aprueba.
 * - **La pista**: una sola, del largo del video, con cada frase en el primer cuadro de su escena. `momentos` dice dónde
 *   empieza y acaba cada una. La voz Piper no sale idéntica dos veces: lo que hace repetible el video es guardar esta
 *   pista con su huella y reusarla, no volver a sintetizar.
 *
 * El motor (`MotorDeVoz`) se inyecta: las pruebas usan uno falso; `cargaMotorDeVoz` abre el de verdad desde `.voz/`.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { z } from 'zod';
import { FPS } from './composicion.js';
import { RAIZ_HERRAMIENTA } from './navegador.js';

export interface Audio { readonly muestras: Float32Array; readonly hz: number }

export interface MotorDeVoz {
  readonly id: string;
  /** `toma`: el número de intento de esa frase (una voz externa guarda cada toma por su huella). */
  sintetiza(texto: string, toma?: number): Promise<Audio>;
  transcribe(a: Audio): Promise<string>;
  /** Lo mismo que `transcribe`, con el instante (s) en que empieza cada token: el audio como datos para animar. */
  transcribeConTiempos?(a: Audio): Promise<TranscripcionConTiempos>;
}

export interface TranscripcionConTiempos { readonly texto: string; readonly tokens: readonly string[]; readonly tiempos: readonly number[] }

const esquemaPeso = z.looseObject({ carpeta: z.string().regex(/^[\w.-]+$/), url: z.string().url(), huella: z.string().regex(/^sha256:[0-9a-f]{64}$/) });
export const esquemaVozFijada = z.looseObject({
  runtime: z.looseObject({ paquetes: z.record(z.string(), z.string().regex(/^\d+\.\d+\.\d+$/)) }),
  voz: esquemaPeso,
  transcriptor: esquemaPeso,
});
export type VozFijada = z.output<typeof esquemaVozFijada>;

export const leeVozFijada = (raiz = RAIZ_HERRAMIENTA): VozFijada => esquemaVozFijada.parse(JSON.parse(readFileSync(join(raiz, 'voz.json'), 'utf8')));

interface Sherpa {
  OfflineTts: new (c: Record<string, unknown>) => { sampleRate: number; generateAsync(p: { text: string; sid: number; speed: number }): Promise<{ samples: Float32Array; sampleRate: number }> };
  OfflineRecognizer: new (c: Record<string, unknown>) => {
    createStream(): { acceptWaveform(o: { samples: Float32Array; sampleRate: number }): void };
    decodeAsync(s: unknown): Promise<unknown>;
    getResult(s: unknown): { text: string; tokens?: string[]; timestamps?: number[] };
  };
}

/** El motor de verdad: `sherpa-onnx-node` desde `.voz/runtime`, la voz y el transcriptor desde `.voz/modelos`. */
export function cargaMotorDeVoz(raiz = RAIZ_HERRAMIENTA, hilos = 2): MotorDeVoz {
  const f = leeVozFijada(raiz);
  const base = join(raiz, '.voz');
  const voz = join(base, 'modelos', f.voz.carpeta);
  const asr = join(base, 'modelos', f.transcriptor.carpeta);
  const falta = [join(base, 'runtime', 'node_modules', 'sherpa-onnx-node'), voz, asr].find((r) => !existsSync(r));
  if (falta) throw new Error('falta la voz local: hay que bajarla una vez con «npm run voz» en la herramienta de video');
  const sherpa = createRequire(join(base, 'runtime', 'package.json'))('sherpa-onnx-node') as Sherpa;
  const onnx = readdirSync(voz).find((x) => x.endsWith('.onnx'));
  if (!onnx) throw new Error('la voz local no trae su modelo .onnx');
  const tts = new sherpa.OfflineTts({ model: { vits: { model: join(voz, onnx), tokens: join(voz, 'tokens.txt'), dataDir: join(voz, 'espeak-ng-data') }, numThreads: hilos, provider: 'cpu', debug: 0 }, maxNumSentences: 1 });
  const rec = new sherpa.OfflineRecognizer({
    featConfig: { sampleRate: 16_000, featureDim: 80 },
    modelConfig: { transducer: { encoder: join(asr, 'encoder.int8.onnx'), decoder: join(asr, 'decoder.int8.onnx'), joiner: join(asr, 'joiner.int8.onnx') }, tokens: join(asr, 'tokens.txt'), numThreads: hilos, provider: 'cpu', modelType: 'nemo_transducer', debug: 0 },
    decodingMethod: 'greedy_search',
  });
  return {
    id: `piper:${f.voz.carpeta.replace(/^vits-piper-/, '')}`,
    async sintetiza(texto) {
      const r = await tts.generateAsync({ text: texto, sid: 0, speed: 1 });
      return { muestras: r.samples, hz: r.sampleRate };
    },
    async transcribe(a) {
      const s = rec.createStream();
      s.acceptWaveform({ samples: a.muestras, sampleRate: a.hz });
      await rec.decodeAsync(s);
      return rec.getResult(s).text.trim();
    },
    async transcribeConTiempos(a) {
      const s = rec.createStream();
      s.acceptWaveform({ samples: a.muestras, sampleRate: a.hz });
      await rec.decodeAsync(s);
      const r = rec.getResult(s);
      return { texto: r.text.trim(), tokens: r.tokens ?? [], tiempos: r.timestamps ?? [] };
    },
  };
}

/** Texto comparable: sin acentos, mayúsculas ni puntuación; las cifras sin separadores de miles. */
export const palabrasDe = (s: string): string[] =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/(\d)[.,](?=\d{3}\b)/g, '$1').replace(/[^\p{L}\p{N}%$ ]+/gu, ' ').split(/\s+/).filter(Boolean);

/** Distancia de edición por palabras. */
export function distancia(a: readonly string[], b: readonly string[]): number {
  let previa = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const fila = [i];
    for (let j = 1; j <= b.length; j++) fila.push(Math.min(previa[j]! + 1, fila[j - 1]! + 1, previa[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)));
    previa = fila;
  }
  return previa[b.length]!;
}

export const erroresPermitidos = (palabras: number): number => Math.floor(palabras / 10);

export interface Comparacion { readonly dice: boolean; readonly errores: number; readonly permitidos: number; readonly cifrasDistintas: readonly string[] }

/**
 * Los números que se dicen con una sola palabra, como cifra. El transcriptor escribe unas veces «un diagnóstico» y otras
 * «1 diagnóstico» para el mismo audio: los dos lados se leen igual. Un número de varias palabras («treinta y cinco») no
 * se junta: si el transcriptor lo escribe «35», no pasa (falla cerrado).
 */
const CIFRA_DE_PALABRA: Readonly<Record<string, string>> = Object.fromEntries([
  ...['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince',
    'dieciseis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiun', 'veintidos', 'veintitres', 'veinticuatro', 'veinticinco',
    'veintiseis', 'veintisiete', 'veintiocho', 'veintinueve'].map((p, n) => [p, String(n)]),
  ['uno', '1'], ['una', '1'], ['veintiuno', '21'], ['veintiuna', '21'], ['treinta', '30'], ['cuarenta', '40'], ['cincuenta', '50'],
  ['sesenta', '60'], ['setenta', '70'], ['ochenta', '80'], ['noventa', '90'], ['cien', '100'], ['mil', '1000'],
]);
const comoCifras = (p: readonly string[]) => p.map((x) => CIFRA_DE_PALABRA[x] ?? x);

/**
 * ¿La transcripción dice el guion? Ninguna cifra distinta y, del resto, a lo más una palabra de cada diez. Un número
 * dicho con palabra cuenta como su cifra, en el guion y en lo oído: «un» y «1» son lo mismo, y «dos» por «tres» es una
 * cifra distinta.
 */
export function comparaConGuion(guion: string, oido: string): Comparacion {
  const g = comoCifras(palabrasDe(guion));
  const o = comoCifras(palabrasDe(oido));
  const cifras = (p: readonly string[]) => p.filter((x) => /\d/.test(x));
  const oidas = new Set(cifras(o));
  const cifrasDistintas = [...cifras(g).filter((c) => !oidas.has(c)), ...cifras(o).filter((c) => !cifras(g).includes(c))];
  const errores = distancia(g, o);
  const permitidos = erroresPermitidos(g.length);
  return { dice: cifrasDistintas.length === 0 && errores <= permitidos, errores, permitidos, cifrasDistintas };
}

/** Quita el silencio de las orillas (por debajo de -45 dBFS), dejando 40 ms de cada lado. */
export function recortaSilencio(a: Audio, umbral = 0.0056): Audio {
  const m = a.muestras;
  let i = 0;
  while (i < m.length && Math.abs(m[i]!) < umbral) i++;
  let j = m.length - 1;
  while (j > i && Math.abs(m[j]!) < umbral) j--;
  const margen = Math.round(0.04 * a.hz);
  return { muestras: m.slice(Math.max(0, i - margen), Math.min(m.length, j + 1 + margen)), hz: a.hz };
}

/** El primer instante entre `desde` y `hasta` (segundos) en que algo suena por encima de -40 dBFS, o `null`. */
export function primerSonido(a: Audio, desde: number, hasta: number, umbral = 0.01): number | null {
  const ventana = Math.max(1, Math.round(0.01 * a.hz));
  for (let i = Math.max(0, Math.round(desde * a.hz)); i + ventana <= Math.min(a.muestras.length, Math.round(hasta * a.hz)); i += ventana) {
    let suma = 0;
    for (let j = i; j < i + ventana; j++) suma += a.muestras[j]! * a.muestras[j]!;
    if (Math.sqrt(suma / ventana) > umbral) return i / a.hz;
  }
  return null;
}

/** Un tramo de un audio, en segundos. */
export const tramo = (a: Audio, desde: number, hasta: number): Audio => ({ muestras: a.muestras.slice(Math.round(desde * a.hz), Math.round(hasta * a.hz)), hz: a.hz });

export interface FraseGrabada {
  readonly texto: string;
  readonly audio: Audio;
  readonly segundos: number;
  readonly oido: string;
  readonly comparacion: Comparacion;
  readonly intentos: number;
}

export type ResultadoGrabacion = { readonly ok: true; readonly frases: readonly FraseGrabada[] } | { readonly ok: false; readonly motivo: string };

/** Graba cada frase y la verifica; hasta `intentos` por frase. */
export async function grabaFrases(textos: readonly string[], motor: MotorDeVoz, intentos = 3): Promise<ResultadoGrabacion> {
  const frases: FraseGrabada[] = [];
  for (const [i, texto] of textos.entries()) {
    let ultima: FraseGrabada | null = null;
    for (let n = 1; n <= intentos; n++) {
      const audio = recortaSilencio(await motor.sintetiza(texto, n));
      const oido = await motor.transcribe(audio);
      ultima = { texto, audio, segundos: audio.muestras.length / audio.hz, oido, comparacion: comparaConGuion(texto, oido), intentos: n };
      if (ultima.comparacion.dice) break;
    }
    if (!ultima!.comparacion.dice) {
      const c = ultima!.comparacion;
      return { ok: false, motivo: `la frase ${i + 1} no se oye como el guion tras ${intentos} intentos: se oyó «${ultima!.oido.slice(0, 160)}»${c.cifrasDistintas.length ? ` (cifras distintas: ${c.cifrasDistintas.join(', ')})` : ` (${c.errores} palabras distintas; se permiten ${c.permitidos})`}` };
    }
    frases.push(ultima!);
  }
  return { ok: true, frases };
}

export interface Momento { readonly frase: number; readonly escena: number; readonly inicio: number; readonly fin: number }

export interface Pista {
  readonly wav: Uint8Array;
  readonly huella: string;
  readonly segundos: number;
  readonly momentos: readonly Momento[];
}

/** Una pista mono del largo del video, con la frase `i` en el primer cuadro de la escena `i`. */
export function armaPista(frases: readonly FraseGrabada[], iniciosDeEscena: readonly number[], duracion: number): Pista {
  if (frases.length !== iniciosDeEscena.length) throw new Error('cada frase va en su escena: no coinciden en número');
  const hz = frases[0]?.audio.hz ?? 22_050;
  if (frases.some((f) => f.audio.hz !== hz)) throw new Error('las frases no tienen la misma frecuencia');
  const total = Math.round(duracion * hz);
  const pista = new Float32Array(total);
  const momentos: Momento[] = [];
  frases.forEach((f, i) => {
    const desde = Math.round(iniciosDeEscena[i]! * hz);
    if (desde + f.audio.muestras.length > total) throw new Error(`la frase ${i + 1} no cabe antes de que acabe el video`);
    pista.set(f.audio.muestras, desde);
    const inicio = Math.round(iniciosDeEscena[i]! * FPS) / FPS;
    momentos.push({ frase: i + 1, escena: i + 1, inicio, fin: Math.round((iniciosDeEscena[i]! + f.segundos) * 1000) / 1000 });
  });
  const wav = wavMono16(pista, hz);
  return { wav, huella: `sha256:${createHash('sha256').update(wav).digest('hex')}`, segundos: total / hz, momentos };
}

/** WAV PCM de 16 bits, mono. */
export function wavMono16(m: Float32Array, hz: number): Uint8Array {
  const datos = m.length * 2;
  const b = Buffer.alloc(44 + datos);
  b.write('RIFF', 0); b.writeUInt32LE(36 + datos, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(hz, 24); b.writeUInt32LE(hz * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(datos, 40);
  for (let i = 0; i < m.length; i++) b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(m[i]! * 32767))), 44 + i * 2);
  return new Uint8Array(b);
}
