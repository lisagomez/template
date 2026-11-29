/**
 * El kernel aplicado a la ADQUISICIÓN del inquilino: posteriores por canal desde lo observado en el expediente,
 * la decisión del siguiente periodo (Thompson + pérdida esperada) y la meta con intervalo creíble.
 *
 *  - Conversión lead → cliente: Beta(½ + clientes, ½ + leads − clientes), con el prior de Jeffreys dicho «débil».
 *  - Leads por mil pesos: Gamma(½ + leads, 0.001 + gasto en miles), prior débil dicho.
 *  - El umbral de la pérdida esperada es el 2 % del θ del mejor canal (Stucchio, 2015: el «umbral de cuidado» se
 *    fija en valor, no en p); el experimento lo declara con su fuente.
 *  - Un evento de la operación (gasto, leads y clientes de un canal en un periodo) actualiza el posterior: la
 *    siguiente decisión cambia cuando la evidencia cambia.
 */
import { actualizaBeta, actualizaGamma, estima, media, muestreador, PRIOR_LLEGADA_DEBIL, PRIOR_TASA_DEBIL, type Beta, type Estimacion, type Gamma } from './distribuciones.js';
import { decide, type Decision, type PosteriorDeCanal } from './decision.js';
import type { CanalObservado } from '../expediente/campos.js';

export const MINIMO_LEADS_CONVERSION = 10;
export const MINIMO_MILES_LLEGADA = 1;
export const UMBRAL_RELATIVO = 0.02;
export const FUENTE_UMBRAL = 'Stucchio, «Bayesian A/B Testing at VWO» (2015): ε como fracción (2 %) del valor esperado del mejor';

export interface EventoDeCanal { readonly canal: string; readonly gastoCentavos: number; readonly leads: number; readonly clientes: number; readonly periodo: string }

export function posterioresDe(canales: readonly CanalObservado[]): PosteriorDeCanal[] {
  return canales.map((c) => ({
    canal: c.canal,
    conversion: actualizaBeta(PRIOR_TASA_DEBIL.distribucion as Beta, c.clientes, c.leads - c.clientes),
    llegada: actualizaGamma(PRIOR_LLEGADA_DEBIL.distribucion as Gamma, c.leads, c.gastoCentavos / 100_000),
  }));
}

export function aplicaEvento(post: readonly PosteriorDeCanal[], ev: EventoDeCanal): PosteriorDeCanal[] {
  if (!post.some((p) => p.canal === ev.canal)) throw new Error(`evento de un canal desconocido: ${ev.canal}`);
  return post.map((p) => (p.canal !== ev.canal ? p : {
    canal: p.canal, conversion: actualizaBeta(p.conversion, ev.clientes, ev.leads - ev.clientes), llegada: actualizaGamma(p.llegada, ev.leads, ev.gastoCentavos / 100_000),
  }));
}

export interface EstimacionDeCanal {
  readonly canal: string;
  readonly conversion: Estimacion;
  readonly llegada: Estimacion;
  readonly thetaMedia: number;
}

/** Lo que el kernel reporta de cada canal: medido con su intervalo, o «no medido» con su motivo. */
export function estimaCanales(post: readonly PosteriorDeCanal[]): EstimacionDeCanal[] {
  return post.map((p) => {
    const leads = Math.round(p.conversion.a + p.conversion.b - 1);
    const miles = p.llegada.tasa - 0.001;
    return {
      canal: p.canal,
      conversion: estima(PRIOR_TASA_DEBIL, p.conversion, leads, MINIMO_LEADS_CONVERSION),
      llegada: estima(PRIOR_LLEGADA_DEBIL, p.llegada, miles, MINIMO_MILES_LLEGADA),
      thetaMedia: media(p.llegada) * media(p.conversion),
    };
  });
}

export function decideCanales(post: readonly PosteriorDeCanal[], presupuestoCentavos: number, semilla: number): Decision & { readonly umbral: number } {
  const mejor = Math.max(...post.map((p) => media(p.llegada) * media(p.conversion)));
  const umbral = Math.round(UMBRAL_RELATIVO * mejor * 1e6) / 1e6;
  return { ...decide(post, { id: 'reparto-de-adquisicion', umbral, fuenteDelUmbral: FUENTE_UMBRAL, muestras: 4000, semilla }, presupuestoCentavos), umbral };
}

/**
 * La meta del siguiente periodo: clientes nuevos con el reparto dado, como intervalo creíble del 90 % del
 * predictivo posterior (θ ~ posterior, clientes ~ Poisson(λ·gasto)·Binomial(p)). Enteros: así se escriben.
 */
export function metaDeClientes(post: readonly PosteriorDeCanal[], reparto: readonly { canal: string; asignacionCentavos: number }[], semilla: number, muestras = 4000): { readonly p05: number; readonly mediana: number; readonly p95: number } {
  const s = muestreador(semilla);
  const poisson = (l: number) => { const lim = Math.exp(-l); let k = 0; let q = 1; do { k += 1; q *= s.uniforme(); } while (q > lim); return k - 1; };
  const totales: number[] = [];
  for (let i = 0; i < muestras; i++) {
    let n = 0;
    for (const r of reparto) {
      const p = post.find((x) => x.canal === r.canal)!;
      const leads = poisson(s.muestra(p.llegada) * (r.asignacionCentavos / 100_000));
      const conv = s.muestra(p.conversion);
      for (let j = 0; j < leads; j++) if (s.uniforme() < conv) n += 1;
    }
    totales.push(n);
  }
  totales.sort((a, b) => a - b);
  const q = (x: number) => totales[Math.min(totales.length - 1, Math.floor(x * totales.length))]!;
  return { p05: q(0.05), mediana: q(0.5), p95: q(0.95) };
}
