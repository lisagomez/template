/**
 * El kernel bayesiano contra valores cerrados, y su determinismo (L5: misma semilla → mismo posterior).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  betaRegularizada, gammaRegularizada, cuantilBeta, cuantilGamma, lnGamma, actualizaBeta, actualizaGamma, intervalo,
  estima, PRIOR_TASA_DEBIL, decide, repartePorMayorResiduo, muestreador, metaDeClientes, TROZO_POISSON,
} from '../dist/index.js';

const cerca = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);

test('funciones especiales contra valores cerrados', () => {
  cerca(lnGamma(5), Math.log(24));
  cerca(lnGamma(0.5), 0.5 * Math.log(Math.PI));
  cerca(betaRegularizada(0.5, 2, 3), 0.6875);
  cerca(gammaRegularizada(1, 2), 1 - Math.exp(-2));
  // Jeffreys: el cuantil de Beta(½, ½) es sin²(πp/2).
  cerca(cuantilBeta(0.05, 0.5, 0.5), Math.sin((Math.PI * 0.05) / 2) ** 2, 1e-9);
  // Exponencial(tasa 2): cuantil = −ln(1 − p)/2.
  cerca(cuantilGamma(0.9, 1, 2), -Math.log(0.1) / 2, 1e-9);
});

test('conjugadas: Beta + éxitos/fracasos y Gamma + llegadas/exposición', () => {
  assert.deepEqual(actualizaBeta({ tipo: 'beta', a: 0.5, b: 0.5 }, 3, 7), { tipo: 'beta', a: 3.5, b: 7.5 });
  assert.deepEqual(actualizaGamma({ tipo: 'gamma', forma: 0.5, tasa: 0.001 }, 12, 4), { tipo: 'gamma', forma: 12.5, tasa: 4.001 });
  assert.throws(() => actualizaBeta({ tipo: 'beta', a: 1, b: 1 }, 1.5, 0));
  const [lo, hi] = intervalo({ tipo: 'beta', a: 20, b: 80 }, 0.9);
  assert.ok(lo < 0.2 && 0.2 < hi && hi - lo < 0.15);
});

test('con datos insuficientes responde «no medido», con el prior dicho', () => {
  const e = estima(PRIOR_TASA_DEBIL, actualizaBeta(PRIOR_TASA_DEBIL.distribucion as never, 1, 2), 3, 10);
  assert.equal(e.estado, 'no_medido');
  assert.equal(e.prior.tipo, 'debil');
});

test('misma semilla → mismas muestras y misma decisión; reparto exacto al centavo', () => {
  const a = muestreador(7);
  const b = muestreador(7);
  for (let i = 0; i < 50; i++) assert.equal(a.beta(2, 3), b.beta(2, 3));
  const canales = [
    { canal: 'referidos', conversion: { tipo: 'beta', a: 9, b: 31 }, llegada: { tipo: 'gamma', forma: 40, tasa: 10 } },
    { canal: 'pauta', conversion: { tipo: 'beta', a: 3, b: 57 }, llegada: { tipo: 'gamma', forma: 60, tasa: 10 } },
  ] as const;
  const exp = { id: 'x', umbral: 0.01, fuenteDelUmbral: 'prueba', muestras: 4000, semilla: 11 };
  const d1 = decide(canales, exp, 1_000_000);
  const d2 = decide(canales, exp, 1_000_000);
  assert.deepEqual(d1, d2);
  assert.equal(d1.filas.reduce((s, f) => s + f.asignacionCentavos, 0), 1_000_000);
  assert.deepEqual(repartePorMayorResiduo(100, [1, 1, 1]), [34, 33, 33]);
});

// El Poisson de Knuth a secas, el que metaDeClientes traía en línea hasta el 2026-12-04: la siembra de la prueba.
const knuthDe = (s: ReturnType<typeof muestreador>) => (l: number) => {
  const limite = Math.exp(-l);
  let k = 0;
  let q = 1;
  do { k += 1; q *= s.uniforme(); } while (q > limite);
  return k - 1;
};
const momentos = (xs: number[]) => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return { media: m, varianza: xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1) };
};

test('Poisson del muestreador: exacto con media grande, y la siembra (Knuth a secas) se desborda', () => {
  const s = muestreador(3);
  const { media, varianza } = momentos(Array.from({ length: 2000 }, () => s.poisson(3000)));
  // Error estándar de la media: √(3000/2000) ≈ 1.2; la tolerancia es 25 veces eso.
  assert.ok(Math.abs(media - 3000) < 30, `media ${media} lejos de 3000`);
  assert.ok(Math.abs(varianza / 3000 - 1) < 0.15, `varianza ${varianza} lejos de 3000`);
  // Contraprueba: el de Knuth sin trozos se queda en ~745 (exp(−3000) es 0 y el producto solo para al desbordarse).
  const sembrado = momentos(Array.from({ length: 200 }, knuthDe(muestreador(3)).bind(null, 3000)));
  assert.ok(Math.abs(sembrado.media - 3000) > 1000, `la siembra no cayó: media ${sembrado.media}`);
  assert.throws(() => s.poisson(-1), RangeError);
  assert.throws(() => s.poisson(Number.NaN), RangeError);
  assert.throws(() => s.poisson(Number.POSITIVE_INFINITY), RangeError);
});

test('con media ≤ TROZO_POISSON el Poisson consume el mismo azar que antes: lo ya calibrado no se mueve', () => {
  const nuevo = muestreador(9);
  const viejo = knuthDe(muestreador(9));
  for (const l of [0, 0.3, 4, 37, 250, TROZO_POISSON]) for (let i = 0; i < 20; i++) assert.equal(nuevo.poisson(l), viejo(l), `λ = ${l}`);
});

test('metaDeClientes con volumen de Meta: miles de interesados por periodo, sin desbordarse', () => {
  // 300 interesados por cada mil pesos (casi sin incertidumbre) × 10 mil pesos = 3,000 interesados; conversión ≈ 10 %.
  const post = [{ canal: 'pauta', conversion: { tipo: 'beta', a: 1000, b: 9000 }, llegada: { tipo: 'gamma', forma: 300_000, tasa: 1000 } }] as const;
  const meta = metaDeClientes(post, [{ canal: 'pauta', asignacionCentavos: 1_000_000 }], 5, 1000);
  assert.ok(meta.mediana > 270 && meta.mediana < 330, `mediana ${meta.mediana}: con el desborde salía ~74`);
  assert.ok(meta.p05 < meta.mediana && meta.mediana < meta.p95);
});

