/**
 * Hechos en tensión: pares del expediente que, dichos por separado, se contradicen. Uno dice «el primero» y otro «la
 * segunda»; uno «los cuatro» y otro «el 70 %». Los dos son ciertos en su alcance, y el guion que cita uno solo afirma
 * algo falso. Medido el 2026-11-20 sobre el caché de tres corridas: el par de Knudstorp salió en las 6 llamadas del
 * crítico y el de los parques en 4, y sobre los 74 hechos del expediente de LEGO estos dos son los únicos que detecta.
 *
 * Determinista: el par comparte un nombre propio que no es el de todo el expediente (la empresa misma) y lleva marcas que
 * chocan. No juzga cuál tiene razón: avisa al guionista para que no presente uno como si fuera toda la verdad.
 */
import type { Expediente } from './tipos.js';

export interface Tension {
  readonly a: string;
  readonly b: string;
  readonly motivo: string;
  readonly nombres: readonly string[];
}

const SIN_LETRA_ANTES = '(?<![\\p{L}\\d])';
const SIN_LETRA_DESPUES = '(?![\\p{L}\\d])';
const NOMBRE = /(?<![\p{L}\d])\p{Lu}[\p{L}]{3,}/gu;
/** Palabras con mayúscula que no son nombres: el inicio de frase. */
const NO_NOMBRES = new Set(['Hacia', 'Tras', 'Durante', 'Según', 'Desde', 'Para', 'Cuando', 'Entre', 'Aunque', 'Hasta', 'Este', 'Esta', 'Antes', 'Después', 'Luego']);
const PRIMERO = new RegExp(`${SIN_LETRA_ANTES}primer[oa]?${SIN_LETRA_DESPUES}`, 'iu');
const DESPUES = new RegExp(`${SIN_LETRA_ANTES}(?:segund|tercer|cuart)\\p{L}*`, 'iu');
const PARTE = /\d+\s?%/u;
const TODO = new RegExp(`${SIN_LETRA_ANTES}(?:todos|todas|íntegr\\p{L}*|el total|los (?:dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|\\d+))${SIN_LETRA_DESPUES}`, 'iu');

function nombresDeHecho(texto: string): Set<string> {
  return new Set([...texto.matchAll(NOMBRE)].map((m) => m[0]).filter((w) => !NO_NOMBRES.has(w)));
}

function motivoDeChoque(a: string, b: string): string | null {
  const cruza = (x: RegExp, y: RegExp) => (x.test(a) && y.test(b)) || (x.test(b) && y.test(a));
  if (cruza(PRIMERO, DESPUES)) return 'uno dice «el primero» y el otro «el segundo» (o después)';
  if (cruza(PARTE, TODO)) return 'uno habla del todo y el otro de una parte';
  return null;
}

/** Los pares en tensión, en el orden del expediente. Un nombre que sale en más del 20 % de los hechos no cuenta. */
export function hechosEnTension(x: Expediente): Tension[] {
  const nombres = x.hechos.map((h) => nombresDeHecho(h.texto));
  const veces = new Map<string, number>();
  for (const ns of nombres) for (const n of ns) veces.set(n, (veces.get(n) ?? 0) + 1);
  const comun = (n: string) => (veces.get(n) ?? 0) > Math.max(3, x.hechos.length * 0.2);
  const out: Tension[] = [];
  for (let i = 0; i < x.hechos.length; i++) {
    for (let j = i + 1; j < x.hechos.length; j++) {
      const compartidos = [...nombres[i]!].filter((n) => nombres[j]!.has(n) && !comun(n));
      if (!compartidos.length) continue;
      const motivo = motivoDeChoque(x.hechos[i]!.texto, x.hechos[j]!.texto);
      if (motivo) out.push({ a: x.hechos[i]!.id, b: x.hechos[j]!.id, motivo, nombres: compartidos });
    }
  }
  return out;
}
