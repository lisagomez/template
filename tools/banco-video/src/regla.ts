/**
 * LA REGLA DE DECISIÓN de la spec 018 (RF-32 a RF-35), sellada ANTES de ver un solo clip.
 *
 * Este archivo se sella por su huella SHA-256 en el tramo A y, al revelar, se vuelve a medir: si no es
 * la misma, no se aplica. Por eso no importa nada: lo que se sella es todo lo que decide, y al revelar
 * se carga este mismo archivo (Node le quita los tipos), no una copia compilada.
 *
 * Lectura de la spec que firma el laboratorio en el gate 1 (las tres se dicen en el plan):
 *  - RF-33 recomienda «el motor abierto mejor calificado»: se mira ese, no el segundo. Si el mejor no
 *    cumple, no se busca otro: RF-34 (no adoptar). Con empate en la calificación se miran los
 *    empatados y gana el que cumple; si cumplen los dos, el más barato.
 *  - «A 1 punto o menos»: la referencia menos el abierto, ≤ 1. Si el abierto supera a la referencia,
 *    la distancia es negativa y cumple esa mitad.
 *  - Una cifra que falta (calificación o costo por minuto desconocido) no se adivina: la regla dice
 *    que no puede decidir y por qué. Un costo desconocido no es «menor».
 */

export const VERSION_REGLA = 'spec-018-regla-v1';
export const UMBRAL_PUNTOS = 1;
export const HORIZONTALES = 10;
const EPS = 1e-9;

/** RF-29: los cuatro criterios numéricos de un clip, de 1 a 5. */
export interface CalificacionClip {
  readonly fidelidad: number;
  readonly coherencia: number;
  readonly sin_deformaciones: number;
  readonly calidad: number;
}

/** RF-32: el promedio de los cuatro criterios sobre todos los clips del motor. Sin clips, desconocido. */
export function calificacionDe(clips: readonly CalificacionClip[]): number | null {
  if (clips.length === 0) return null;
  let suma = 0;
  for (const c of clips) {
    for (const v of [c.fidelidad, c.coherencia, c.sin_deformaciones, c.calidad]) {
      if (!Number.isInteger(v) || v < 1 || v > 5) throw new Error(`calificación fuera de 1 a 5: ${v}`);
      suma += v;
    }
  }
  return suma / (clips.length * 4);
}

export interface MotorEnRegla {
  readonly id: string;
  readonly abierto: boolean;
  readonly calificacion: number | null;
  readonly costoPorMinutoUsd: number | null;
}

export interface EntradaRegla {
  readonly motores: readonly MotorEnRegla[];
  /** Escenas horizontales con los tres motores generados: RF-35 pide las 10. */
  readonly horizontalesCompletas: number;
  readonly detenidaPorTope: boolean;
}

export interface Distancia { readonly motor: string; readonly puntos: number | null }

export type Recomendacion =
  | { readonly tipo: 'adoptar'; readonly motor: string; readonly distancias: readonly Distancia[]; readonly razon: string }
  | { readonly tipo: 'no_adoptar'; readonly distancias: readonly Distancia[]; readonly razon: string }
  | { readonly tipo: 'incompleta'; readonly distancias: readonly Distancia[]; readonly razon: string }
  | { readonly tipo: 'sin_veredicto'; readonly distancias: readonly Distancia[]; readonly razon: string };

const redondea = (n: number) => Math.round(n * 1e6) / 1e6;

function distancias(ref: MotorEnRegla, abiertos: readonly MotorEnRegla[]): Distancia[] {
  return abiertos.map((m) => ({
    motor: m.id,
    puntos: ref.calificacion === null || m.calificacion === null ? null : redondea(ref.calificacion - m.calificacion),
  }));
}

/** ¿Cumple un abierto las dos condiciones de RF-33? `null` si le falta una cifra para saberlo. */
function cumple(m: MotorEnRegla, ref: MotorEnRegla): boolean | null {
  if (m.calificacion === null || ref.calificacion === null || m.costoPorMinutoUsd === null || ref.costoPorMinutoUsd === null) return null;
  return ref.calificacion - m.calificacion <= UMBRAL_PUNTOS + EPS && m.costoPorMinutoUsd < ref.costoPorMinutoUsd;
}

function mejores(abiertos: readonly MotorEnRegla[]): MotorEnRegla[] {
  const tope = Math.max(...abiertos.map((m) => m.calificacion ?? -Infinity));
  return abiertos.filter((m) => m.calificacion !== null && Math.abs(m.calificacion - tope) <= EPS);
}

export function aplicaRegla(e: EntradaRegla): Recomendacion {
  const ref = e.motores.find((m) => !m.abierto);
  const abiertos = e.motores.filter((m) => m.abierto);
  if (!ref || abiertos.length === 0) throw new Error('la regla necesita una referencia y al menos un motor abierto');
  const d = distancias(ref, abiertos);
  if (e.detenidaPorTope && e.horizontalesCompletas < HORIZONTALES) {
    return { tipo: 'incompleta', distancias: d, razon: `RF-35: el tope detuvo la prueba con ${e.horizontalesCompletas} de ${HORIZONTALES} escenas horizontales; no hay recomendación` };
  }
  const candidatos = mejores(abiertos);
  if (ref.calificacion === null || candidatos.length === 0) {
    return { tipo: 'sin_veredicto', distancias: d, razon: 'falta la calificación de la referencia o de los abiertos: la regla no puede decidir' };
  }
  const juicios = candidatos.map((m) => ({ m, ok: cumple(m, ref) }));
  if (juicios.some((j) => j.ok === null)) {
    return { tipo: 'sin_veredicto', distancias: d, razon: 'falta un costo por minuto (desconocido): un costo desconocido no es menor, la regla no puede decidir' };
  }
  const cumplen = juicios.filter((j) => j.ok).map((j) => j.m).sort((a, b) => (a.costoPorMinutoUsd ?? 0) - (b.costoPorMinutoUsd ?? 0));
  const [primero, segundo] = cumplen;
  if (!primero) {
    return { tipo: 'no_adoptar', distancias: d, razon: 'RF-34: el abierto mejor calificado no queda a 1 punto o menos de la referencia con un costo por minuto menor' };
  }
  if (segundo && Math.abs((segundo.costoPorMinutoUsd ?? 0) - (primero.costoPorMinutoUsd ?? 0)) <= EPS) {
    return { tipo: 'sin_veredicto', distancias: d, razon: 'empate en calificación y en costo por minuto: decide el laboratorio' };
  }
  return { tipo: 'adoptar', motor: primero.id, distancias: d, razon: 'RF-33: el abierto mejor calificado queda a 1 punto o menos de la referencia y cuesta menos por minuto' };
}
