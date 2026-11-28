/**
 * Pruebas de `scripts/lib/cobertura.mjs`, la lógica que usa el gate `verifica:cobertura`. Cada rojo que el gate
 * promete se siembra aquí con una entrada armada a mano y se exige que salga rojo (la prueba de la prueba).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compara, leeLcov, moduloDe, propone, resume } from './lib/cobertura.mjs';

const RAIZ = '/repo';
const LCOV = [
  'TN:', 'SF:/repo/src/features/a/services/x.ts', 'LF:10', 'LH:9', 'end_of_record',
  'SF:/repo/src/lib/y.ts', 'LF:10', 'LH:10', 'end_of_record', '',
].join('\n');
const UNIVERSO = ['src/features/a/services/x.ts', 'src/features/b/services/z.ts', 'src/lib/y.ts', 'src/lib/w.ts'];
const BASE = { tolerancia_pp: 1, archivos_pct: 50, lineas_en_cargados_pct: 95, modulos_con_prueba: ['a'] };

const actual = () => resume(UNIVERSO, leeLcov(LCOV, RAIZ));

test('lee el lcov con rutas relativas a la raíz', () => {
  const m = leeLcov(LCOV, RAIZ);
  assert.deepEqual([...m.keys()], ['src/features/a/services/x.ts', 'src/lib/y.ts']);
  assert.deepEqual(m.get('src/lib/y.ts'), { lineas: 10, cubiertas: 10 });
});

test('un archivo que ninguna prueba carga cuenta como no cargado, no como ausente', () => {
  const a = actual();
  assert.deepEqual(a.archivos, { total: 4, cargados: 2, pct: 50 });
  assert.deepEqual(a.lineas_en_cargados, { total: 20, cubiertas: 19, pct: 95 });
  assert.deepEqual(a.modulos.con_prueba, ['a']);
  assert.deepEqual(a.modulos.sin_prueba, ['b']);
});

test('el módulo sale de src/features/<modulo>/ y lo demás es compartido', () => {
  assert.equal(moduloDe('src/features/auth/x.ts'), 'auth');
  assert.equal(moduloDe('src/lib/x.ts'), '(compartido)');
});

test('igual a la línea base: verde y sin avisos', () => {
  assert.deepEqual(compara(actual(), BASE), { rojos: [], avisos: [] });
});

test('siembra: un archivo nuevo sin prueba baja archivos_pct más que la tolerancia → rojo', () => {
  const a = resume([...UNIVERSO, 'src/lib/nuevo.ts'], leeLcov(LCOV, RAIZ));
  const { rojos } = compara(a, BASE);
  assert.equal(rojos.length, 1);
  assert.match(rojos[0], /archivos cargados/);
});

test('siembra: bajar las líneas cubiertas más que la tolerancia → rojo', () => {
  const a = resume(UNIVERSO, leeLcov(LCOV.replace('LH:9', 'LH:5'), RAIZ));
  assert.match(compara(a, BASE).rojos.join('\n'), /líneas cubiertas/);
});

test('siembra: un módulo que tenía prueba y la pierde → rojo aunque las cifras aguanten', () => {
  const sinA = LCOV.replace('SF:/repo/src/features/a/services/x.ts', 'SF:/repo/src/lib/w.ts');
  const { rojos } = compara(resume(UNIVERSO, leeLcov(sinA, RAIZ)), BASE);
  assert.ok(rojos.some((r) => r.includes('«a»')));
});

test('dentro de la tolerancia: verde', () => {
  assert.deepEqual(compara(actual(), { ...BASE, archivos_pct: 50.9 }).rojos, []);
});

test('subir nunca es rojo: avisa de que la línea base se puede subir', () => {
  const v = compara(actual(), { ...BASE, archivos_pct: 30 });
  assert.deepEqual(v.rojos, []);
  assert.match(v.avisos[0], /se puede subir/);
});

test('--propone devuelve las cifras de hoy en el formato de la línea base', () => {
  assert.deepEqual(propone(actual(), 1), {
    tolerancia_pp: 1, archivos_pct: 50, lineas_en_cargados_pct: 95, modulos_con_prueba: ['a'],
  });
});
