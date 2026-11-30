/**
 * Funciones especiales del kernel bayesiano: log-gamma, Beta y Gamma incompletas regularizadas y sus
 * cuantiles. Ninguna herramienta del repo las traía (buscado el 2026-11-29: ni `lgamma`, ni Beta
 * incompleta, ni Thompson), así que viven aquí; el azar con semilla NO se copia: se importa del motor de
 * crecimiento-demostrado (`generador`, mulberry32) en `distribuciones.ts`.
 *
 * Fórmulas: Lanczos (g = 7, n = 9) para lnΓ; fracción continua de Lentz para I_x(a, b) y Q(a, x); serie
 * para P(a, x) cuando x < a + 1 (Numerical Recipes, 3.ª ed., §6.1, §6.2 y §6.4). Los cuantiles salen por
 * bisección sobre la CDF: más lentos que Newton, pero monótonos y sin casos raros en las colas.
 */

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
] as const;
const EPS = 3e-14;
const DIMINUTO = 1e-300;
const ITERACIONES = 500;

/** ln Γ(x) para x > 0 (reflexión para x < 0.5). */
export function lnGamma(x: number): number {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGamma(1 - x);
  const z = x - 1;
  let suma = LANCZOS[0];
  for (let i = 1; i < LANCZOS.length; i++) suma += LANCZOS[i]! / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(suma);
}

const noCero = (v: number) => (Math.abs(v) < DIMINUTO ? DIMINUTO : v);

/** Fracción continua de I_x(a, b) por el método de Lentz modificado. */
function fraccionBeta(x: number, a: number, b: number): number {
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 / noCero(1 - (qab * x) / qap);
  let h = d;
  for (let m = 1; m <= ITERACIONES; m++) {
    const m2 = 2 * m;
    const par = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 / noCero(1 + par * d);
    c = noCero(1 + par / c);
    h *= d * c;
    const impar = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 / noCero(1 + impar * d);
    c = noCero(1 + impar / c);
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < EPS) break;
  }
  return h;
}

/** I_x(a, b): la CDF de una Beta(a, b) en x. */
export function betaRegularizada(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const lnFrente = lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x);
  const frente = Math.exp(lnFrente);
  return x < (a + 1) / (a + b + 2) ? (frente * fraccionBeta(x, a, b)) / a : 1 - (frente * fraccionBeta(1 - x, b, a)) / b;
}

function serieGamma(a: number, x: number): number {
  let ap = a;
  let delta = 1 / a;
  let suma = delta;
  for (let n = 0; n < ITERACIONES; n++) {
    ap += 1;
    delta *= x / ap;
    suma += delta;
    if (Math.abs(delta) < Math.abs(suma) * EPS) break;
  }
  return suma * Math.exp(-x + a * Math.log(x) - lnGamma(a));
}

/** Q(a, x) = 1 − P(a, x) por fracción continua (Lentz). */
function fraccionGamma(a: number, x: number): number {
  let b = x + 1 - a;
  let c = 1 / DIMINUTO;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i <= ITERACIONES; i++) {
    const an = -i * (i - a);
    b += 2;
    d = 1 / noCero(an * d + b);
    c = noCero(b + an / c);
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < EPS) break;
  }
  return Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
}

/** P(a, x): la CDF de una Gamma(forma a, tasa 1) en x. */
export function gammaRegularizada(a: number, x: number): number {
  if (x <= 0) return 0;
  return x < a + 1 ? serieGamma(a, x) : 1 - fraccionGamma(a, x);
}

/** Cuantil de una CDF continua y creciente en [lo, hi], por bisección hasta 1e-12 relativo. */
export function cuantilPorBiseccion(cdf: (x: number) => number, p: number, lo: number, hi: number): number {
  if (!(p > 0 && p < 1)) throw new RangeError(`cuantil fuera de (0, 1): ${p}`);
  let a = lo;
  let b = hi;
  for (let i = 0; i < 200 && b - a > 1e-12 * Math.max(1, Math.abs(b)); i++) {
    const m = (a + b) / 2;
    if (cdf(m) < p) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

export function cuantilBeta(p: number, a: number, b: number): number {
  return cuantilPorBiseccion((x) => betaRegularizada(x, a, b), p, 0, 1);
}

/** Cuantil de una Gamma(forma, tasa). */
export function cuantilGamma(p: number, forma: number, tasa: number): number {
  const media = forma / tasa;
  let hi = media + 12 * Math.sqrt(forma) / tasa + 1 / tasa;
  while (gammaRegularizada(forma, hi * tasa) < p) hi *= 2;
  return cuantilPorBiseccion((x) => gammaRegularizada(forma, x * tasa), p, 0, hi);
}
