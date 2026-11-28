/**
 * Las siembras del selector de CI (l06), del sello por gate (l07) y de las poblaciones, como pruebas: cada caso da lo
 * esperado con su regla y se pone rojo sin ella. Lo corre `npm run verifica:gates`, junto a las del runner. Al final,
 * los topes de tiempo del workflow que corre GitHub (CDC del 2026-11-28).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cargaContexto } from './ci/contexto.mjs';
import { casosPoblaciones, casosSello, casosSelector, conDistPara, quitaRegla } from './ci/siembras.mjs';
import { RUTA_GITHUB, TECHO_RESTO_MIN } from './lib/ci.mjs';
import { cargaManifiesto, gatesDelPerfil } from './lib/gates.mjs';
import { selecciona } from './lib/selector.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(raiz);
const ctx = cargaContexto(raiz);

for (const [nombre, delta, ok, regla] of casosSelector(ctx)) {
  test(`selector: ${nombre}`, () => assert.ok(ok(selecciona({ cambiados: delta, ...conDistPara(ctx, regla) }))));
  test(`selector: sin la regla «${regla}», ${nombre} se pone rojo`, () => assert.ok(!ok(selecciona({ cambiados: delta, ...quitaRegla(ctx, regla) }))));
}
for (const [nombre, ok] of [...casosSello(raiz), ...casosPoblaciones()]) test(nombre, () => assert.ok(ok));

/** `timeout-minutes` de cada trabajo del workflow, leído del archivo que corre GitHub (no de la proyección). */
function topesDelWorkflow(yml) {
  const trabajos = yml.slice(yml.indexOf('\njobs:\n') + 7).split(/^(?= {2}[a-z]+:$)/m);
  return Object.fromEntries(trabajos.map((t) => [/^ {2}([a-z]+):$/m.exec(t)?.[1], Number(/^ {4}timeout-minutes: (\d+)$/m.exec(t)?.[1])]));
}
/** Lo que tarda `resto` en el runner de un repo privado (2 vCPU): 9:00 en el #374. */
const RESTO_NORMAL_MIN = 9;

test('workflow: cada trabajo lleva tope, y el de `resto` no pasa del techo', () => {
  const topes = topesDelWorkflow(readFileSync(RUTA_GITHUB, 'utf8'));
  assert.deepEqual(Object.keys(topes).sort(), ['plan', 'resto', 'tools', 'veredicto']);
  for (const [trabajo, min] of Object.entries(topes)) assert.ok(min > 0, `${trabajo} sin timeout-minutes`);
  assert.ok(topes.resto <= TECHO_RESTO_MIN, `resto tiene ${topes.resto} min y el techo es ${TECHO_RESTO_MIN}`);
});

test('workflow: el techo de `resto` deja pasar el gate más largo al límite más lo normal', () => {
  const resto = gatesDelPerfil(cargaManifiesto(raiz), 'validate').filter((g) => g.nombre !== 'prueba:tools');
  const peor = Math.max(...resto.map((g) => g.timeout_s)) / 60;
  assert.ok(TECHO_RESTO_MIN >= peor + RESTO_NORMAL_MIN, `un gate de ${peor} min al límite cortaría a \`resto\` en ${TECHO_RESTO_MIN}`);
});
