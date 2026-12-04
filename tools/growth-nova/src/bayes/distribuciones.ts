/**
 * Conjugadas del kernel: Beta-Binomial para tasas (lead → cliente, cliente que se queda) y Gamma-Poisson para
 * llegadas (leads por cada mil pesos invertidos en un canal). Todo determinista: el azar sale de `generador`
 * (mulberry32) de crecimiento-demostrado, importado, con la semilla dicha en cada llamada.
 *
 * Un prior SIEMPRE dice de dónde sale: una cita con huella, o «débil» con su motivo. Un posterior con menos
 * observaciones que el mínimo del parámetro no se reporta como medido: dice «no medido» y por qué.
 */
import { generador } from '../../../crecimiento-demostrado/dist/index.js';
import { cuantilBeta, cuantilGamma } from './especiales.js';

export interface Beta { readonly tipo: 'beta'; readonly a: number; readonly b: number }
export interface Gamma { readonly tipo: 'gamma'; readonly forma: number; readonly tasa: number }
export type Distribucion = Beta | Gamma;

export type FuenteDePrior =
  | { readonly tipo: 'cita'; readonly referencia: string; readonly huella: string }
  | { readonly tipo: 'debil'; readonly motivo: string };

export interface Prior { readonly distribucion: Distribucion; readonly fuente: FuenteDePrior }

/** Jeffreys para una tasa: Beta(½, ½). El prior débil por omisión, dicho como tal. */
export const PRIOR_TASA_DEBIL: Prior = {
  distribucion: { tipo: 'beta', a: 0.5, b: 0.5 },
  fuente: { tipo: 'debil', motivo: 'Jeffreys Beta(½, ½): sin dato previo del inquilino ni referencia citada' },
};

/** Para una llegada por unidad de exposición: Gamma(½, 0.001), casi plano en la escala de leads por mil pesos. */
export const PRIOR_LLEGADA_DEBIL: Prior = {
  distribucion: { tipo: 'gamma', forma: 0.5, tasa: 0.001 },
  fuente: { tipo: 'debil', motivo: 'Gamma(½, 0.001): sin dato previo del inquilino ni referencia citada' },
};

/** Beta(a, b) + s éxitos y f fracasos = Beta(a + s, b + f). */
export function actualizaBeta(d: Beta, exitos: number, fracasos: number): Beta {
  if (exitos < 0 || fracasos < 0 || !Number.isInteger(exitos) || !Number.isInteger(fracasos)) throw new RangeError('conteos enteros ≥ 0');
  return { tipo: 'beta', a: d.a + exitos, b: d.b + fracasos };
}

/** Gamma(k, r) + Σx llegadas en una exposición t = Gamma(k + Σx, r + t). */
export function actualizaGamma(d: Gamma, llegadas: number, exposicion: number): Gamma {
  if (llegadas < 0 || !Number.isInteger(llegadas) || exposicion < 0) throw new RangeError('llegadas enteras ≥ 0 y exposición ≥ 0');
  return { tipo: 'gamma', forma: d.forma + llegadas, tasa: d.tasa + exposicion };
}

export const media = (d: Distribucion): number => (d.tipo === 'beta' ? d.a / (d.a + d.b) : d.forma / d.tasa);

export function cuantil(d: Distribucion, p: number): number {
  return d.tipo === 'beta' ? cuantilBeta(p, d.a, d.b) : cuantilGamma(p, d.forma, d.tasa);
}

/** Intervalo creíble de colas iguales: [q((1 − nivel)/2), q((1 + nivel)/2)]. */
export function intervalo(d: Distribucion, nivel = 0.9): readonly [number, number] {
  const cola = (1 - nivel) / 2;
  return [cuantil(d, cola), cuantil(d, 1 - cola)];
}

/**
 * Un muestreador con semilla: uniforme, normal (Box-Muller), Gamma (Marsaglia-Tsang), Beta (dos Gammas) y Poisson
 * (Knuth por trozos de media ≤ TROZO_POISSON: la suma de Poissons independientes es Poisson, así que es exacto con
 * cualquier media; el de Knuth a secas se desborda pasado λ ≈ 745, cuando exp(−λ) ya vale 0 en doble precisión).
 */
export interface Muestreador {
  uniforme(): number;
  normal(): number;
  gamma(forma: number, tasa: number): number;
  beta(a: number, b: number): number;
  poisson(media: number): number;
  muestra(d: Distribucion): number;
}

/** Media de cada trozo del Poisson: exp(−500) ≈ 7e−218 aún se representa. Con media ≤ 500, un solo trozo. */
export const TROZO_POISSON = 500;

export function muestreador(semilla: number): Muestreador {
  const u = generador(semilla);
  const uniforme = () => {
    let x = u();
    while (x === 0) x = u();
    return x;
  };
  const normal = () => Math.sqrt(-2 * Math.log(uniforme())) * Math.cos(2 * Math.PI * uniforme());
  const gammaUno = (forma: number): number => {
    if (forma < 1) return gammaUno(forma + 1) * Math.pow(uniforme(), 1 / forma);
    const d = forma - 1 / 3;
    const c = 1 / Math.sqrt(9 * d);
    for (;;) {
      const x = normal();
      const v = Math.pow(1 + c * x, 3);
      if (v <= 0) continue;
      const w = uniforme();
      if (Math.log(w) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
    }
  };
  const gamma = (forma: number, tasa: number) => gammaUno(forma) / tasa;
  const beta = (a: number, b: number) => {
    const x = gammaUno(a);
    return x / (x + gammaUno(b));
  };
  const knuth = (l: number): number => {
    const limite = Math.exp(-l);
    let k = 0;
    let q = 1;
    do { k += 1; q *= uniforme(); } while (q > limite);
    return k - 1;
  };
  const poisson = (l: number): number => {
    if (!Number.isFinite(l) || l < 0) throw new RangeError('la media de un Poisson es finita y ≥ 0');
    let k = 0;
    let resto = l;
    while (resto > TROZO_POISSON) { k += knuth(TROZO_POISSON); resto -= TROZO_POISSON; }
    return k + knuth(resto);
  };
  const muestra = (d: Distribucion) => (d.tipo === 'beta' ? beta(d.a, d.b) : gamma(d.forma, d.tasa));
  return { uniforme, normal, gamma, beta, poisson, muestra };
}

/** Lo que el kernel reporta de un parámetro: medido con su intervalo, o «no medido» con el motivo. */
export type Estimacion =
  | { readonly estado: 'medido'; readonly media: number; readonly intervalo90: readonly [number, number]; readonly observaciones: number; readonly prior: FuenteDePrior }
  | { readonly estado: 'no_medido'; readonly motivo: string; readonly observaciones: number; readonly prior: FuenteDePrior };

export function estima(prior: Prior, posterior: Distribucion, observaciones: number, minimo: number): Estimacion {
  if (observaciones < minimo) {
    return { estado: 'no_medido', motivo: `${observaciones} observaciones; el mínimo de este parámetro es ${minimo}`, observaciones, prior: prior.fuente };
  }
  return { estado: 'medido', media: media(posterior), intervalo90: intervalo(posterior, 0.9), observaciones, prior: prior.fuente };
}
