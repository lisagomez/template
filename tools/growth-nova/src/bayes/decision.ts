/**
 * Decidir bajo incertidumbre, sin modelo de lenguaje:
 *  - Thompson por lotes (Russo, Van Roy et al., «A Tutorial on Thompson Sampling», 2018): la probabilidad de que
 *    cada canal sea el mejor, estimada con M muestras del posterior, reparte el presupuesto del siguiente periodo;
 *  - pérdida esperada (Stucchio, «Bayesian A/B Testing at VWO», 2015): E[max θ − θ_c]. Si la menor queda bajo
 *    el umbral que el experimento declara, se decide; si no, se sigue probando con el reparto de Thompson.
 *
 * θ_c = λ_c · p_c: clientes nuevos por cada mil pesos (leads por mil pesos × conversión lead → cliente).
 * El reparto sale en centavos enteros por mayor residuo: suma exactamente el presupuesto.
 */
import { media, muestreador, type Beta, type Gamma } from './distribuciones.js';

export interface PosteriorDeCanal {
  readonly canal: string;
  readonly conversion: Beta;
  readonly llegada: Gamma;
}

export interface Experimento {
  readonly id: string;
  /** Pérdida esperada (clientes por mil pesos) por debajo de la cual se decide. Declarado con su fuente. */
  readonly umbral: number;
  readonly fuenteDelUmbral: string;
  readonly muestras: number;
  readonly semilla: number;
}

export interface FilaDeDecision {
  readonly canal: string;
  readonly media: number;
  readonly probMejor: number;
  readonly perdidaEsperada: number;
  readonly asignacionCentavos: number;
}

export type Decision =
  | { readonly tipo: 'decidido'; readonly canal: string; readonly filas: readonly FilaDeDecision[]; readonly porque: string }
  | { readonly tipo: 'explorar'; readonly filas: readonly FilaDeDecision[]; readonly porque: string };

/** Reparte `total` centavos según `pesos` (≥ 0) por mayor residuo. Suma exacta; empate por orden. */
export function repartePorMayorResiduo(total: number, pesos: readonly number[]): number[] {
  if (!Number.isInteger(total) || total < 0) throw new RangeError('el total va en centavos enteros ≥ 0');
  const suma = pesos.reduce((a, b) => a + b, 0);
  if (suma <= 0) return pesos.map(() => 0);
  const exactos = pesos.map((p) => (p / suma) * total);
  const base = exactos.map(Math.floor);
  let falta = total - base.reduce((a, b) => a + b, 0);
  const orden = exactos.map((x, i) => ({ i, r: x - Math.floor(x) })).sort((x, y) => y.r - x.r || x.i - y.i);
  for (const { i } of orden) {
    if (falta <= 0) break;
    base[i]! += 1;
    falta -= 1;
  }
  return base;
}

/** Muestras de θ por canal: matriz [muestra][canal]. */
function muestrasDeTheta(canales: readonly PosteriorDeCanal[], m: number, semilla: number): number[][] {
  const s = muestreador(semilla);
  const filas: number[][] = [];
  for (let k = 0; k < m; k++) filas.push(canales.map((c) => s.muestra(c.llegada) * s.muestra(c.conversion)));
  return filas;
}

export function decide(canales: readonly PosteriorDeCanal[], e: Experimento, presupuestoCentavos: number): Decision {
  if (canales.length < 2) throw new RangeError('decidir pide al menos dos canales');
  const filasTheta = muestrasDeTheta(canales, e.muestras, e.semilla);
  const mejores = canales.map(() => 0);
  const perdidas = canales.map(() => 0);
  for (const fila of filasTheta) {
    const max = Math.max(...fila);
    mejores[fila.indexOf(max)]! += 1;
    fila.forEach((t, i) => { perdidas[i]! += max - t; });
  }
  const prob = mejores.map((n) => n / e.muestras);
  const asign = repartePorMayorResiduo(presupuestoCentavos, prob);
  const filas: FilaDeDecision[] = canales.map((c, i) => ({
    canal: c.canal, media: media(c.llegada) * media(c.conversion), probMejor: prob[i]!, perdidaEsperada: perdidas[i]! / e.muestras, asignacionCentavos: asign[i]!,
  }));
  const menor = filas.reduce((a, b) => (b.perdidaEsperada < a.perdidaEsperada ? b : a));
  if (menor.perdidaEsperada < e.umbral) {
    return { tipo: 'decidido', canal: menor.canal, filas, porque: `pérdida esperada de ${menor.canal} = ${menor.perdidaEsperada.toFixed(4)} < umbral ${e.umbral} (${e.fuenteDelUmbral})` };
  }
  return { tipo: 'explorar', filas, porque: `la menor pérdida esperada (${menor.canal}: ${menor.perdidaEsperada.toFixed(4)}) no baja del umbral ${e.umbral}: se sigue probando con el reparto de Thompson` };
}
