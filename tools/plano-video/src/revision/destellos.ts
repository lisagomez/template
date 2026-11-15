/**
 * Destellos (spec 016, RF-57; WCAG 2.2, criterio 2.3.1, umbral general): un destello es un par de cambios opuestos de
 * luminancia relativa de 10 % o más, con la más oscura por debajo de 0,80. Más de tres en algún segundo no pasa. Se mide
 * en la imagen entera y en cada cuarto (un destello en un rincón también cuenta), sobre cuadros reducidos a gris.
 *
 * Es un tamiz, no una certificación: la luminancia sale del gris de FFmpeg linealizado y el área mínima del criterio se
 * aproxima con los cuartos. Lo calibran clips sintéticos de valor conocido.
 */

/** Luminancia relativa de un gris 0-255 (sRGB a lineal). */
export const lineal = (v: number): number => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };

export const CAMBIO_MINIMO = 0.1;
export const OSCURA_MAXIMA = 0.8;
export const DESTELLOS_MAXIMOS = 3;

/** Los cuadros en que una serie de luminancias cambia de verdad (10 % o más, con la oscura bajo 0,80), alternando. */
export function transiciones(serie: readonly number[]): number[] {
  const t: number[] = [];
  if (serie.length === 0) return t;
  let ref = serie[0]!;
  let sentido: 1 | -1 | 0 = 0;
  for (let i = 1; i < serie.length; i++) {
    const v = serie[i]!;
    const d = v - ref;
    const cuenta = Math.abs(d) >= CAMBIO_MINIMO && Math.min(v, ref) < OSCURA_MAXIMA;
    const nuevo: 1 | -1 = d > 0 ? 1 : -1;
    if (cuenta && nuevo !== sentido) { t.push(i); sentido = nuevo; ref = v; }
    // Mientras sigue en el mismo sentido, el extremo se corre: una subida lenta no es dos subidas.
    else if ((sentido === 1 && v > ref) || (sentido === -1 && v < ref)) ref = v;
  }
  return t;
}

export interface Destellos { readonly maximo: number; readonly segundo: number | null; readonly region: string | null }

/** El máximo de destellos (pares de transiciones) en cualquier ventana de un segundo, y dónde. */
export function cuentaDestellos(regiones: Readonly<Record<string, readonly number[]>>, fps: number): Destellos {
  let peor: Destellos = { maximo: 0, segundo: null, region: null };
  for (const [nombre, serie] of Object.entries(regiones)) {
    const t = transiciones(serie);
    for (let i = 0; i < t.length; i++) {
      let j = i;
      while (j + 1 < t.length && t[j + 1]! - t[i]! < fps) j++;
      const destellos = Math.floor((j - i + 1) / 2);
      if (destellos > peor.maximo) peor = { maximo: destellos, segundo: Math.floor(t[i]! / fps), region: nombre };
    }
  }
  return peor;
}
