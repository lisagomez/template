/**
 * Las siembras del selector de CI (l06), del sello por gate (l07) y de las poblaciones, como pruebas: cada caso da lo
 * esperado con su regla y se pone rojo sin ella. Lo corre `npm run verifica:gates`, junto a las del runner.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cargaContexto } from './ci/contexto.mjs';
import { casosPoblaciones, casosSello, casosSelector, conDistPara, quitaRegla } from './ci/siembras.mjs';
import { selecciona } from './lib/selector.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(raiz);
const ctx = cargaContexto(raiz);

for (const [nombre, delta, ok, regla] of casosSelector(ctx)) {
  test(`selector: ${nombre}`, () => assert.ok(ok(selecciona({ cambiados: delta, ...conDistPara(ctx, regla) }))));
  test(`selector: sin la regla «${regla}», ${nombre} se pone rojo`, () => assert.ok(!ok(selecciona({ cambiados: delta, ...quitaRegla(ctx, regla) }))));
}
for (const [nombre, ok] of [...casosSello(raiz), ...casosPoblaciones()]) test(nombre, () => assert.ok(ok));
