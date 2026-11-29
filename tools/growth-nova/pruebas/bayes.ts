/**
 * El kernel bayesiano contra valores cerrados, y su determinismo (L5: misma semilla → mismo posterior).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  betaRegularizada, gammaRegularizada, cuantilBeta, cuantilGamma, lnGamma, actualizaBeta, actualizaGamma, intervalo,
  estima, PRIOR_TASA_DEBIL, decide, repartePorMayorResiduo, muestreador,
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
