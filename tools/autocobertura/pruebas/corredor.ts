import assert from 'node:assert/strict';
import { test } from 'node:test';
import { entornoLimpio, leeLcov, mide, resumenDeFallas } from '../dist/index.js';
import { BUENA, CORTA, EQUIVOCADA, PRUEBA, RUTA, temporal, workspace } from './_ayuda.ts';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

test('mide: en verde, con la cobertura del módulo y nada escrito en el workspace', async () => {
  const dir = workspace(BUENA);
  const m = await mide(dir, PRUEBA, RUTA);
  assert.equal(m.verde, true, resumenDeFallas(m));
  assert.deepEqual(m.corridas.map((c) => c.fase), ['encierro', 'cobertura']);
  assert.equal(m.corridas[1]?.pasaron, 2);
  assert.equal(m.cobertura?.lineas.pct, 100);
  assert.equal(m.cobertura?.funciones.pct, 100);
  assert.deepEqual(readdirSync(join(dir, 'src/features/demo')).sort(), ['pruebas', 'services']);
});

test('mide: una prueba que falla no llega a cobertura y el resumen lo dice', async () => {
  const m = await mide(workspace(EQUIVOCADA), PRUEBA, RUTA);
  assert.equal(m.verde, false);
  assert.equal(m.corridas.length, 1);
  assert.equal(m.cobertura, null);
  assert.match(resumenDeFallas(m), /fase encierro: exit 1, 1 pasaron, 1 fallaron/);
  assert.match(resumenDeFallas(m), /failing tests/);
});

test('mide: cobertura parcial se mide, no se redondea a verde', async () => {
  const m = await mide(workspace(CORTA), PRUEBA, RUTA);
  assert.equal(m.verde, true);
  assert.equal(m.cobertura?.funciones.pct, 50);
});

test('mide: en el encierro la prueba no escribe disco ni lanza procesos', async () => {
  const fuera = join(temporal(), 'escapo.txt');
  const escribe = `import assert from 'node:assert/strict'\nimport { test } from 'node:test'\nimport { writeFileSync } from 'node:fs'\nimport '../services/calculo.ts'\ntest('escapa', () => { writeFileSync(${JSON.stringify(fuera)}, 'x'); assert.equal(1, 1) })\n`;
  const m = await mide(workspace(escribe), PRUEBA, RUTA);
  assert.equal(m.verde, false);
  assert.match(m.corridas[0]?.salida ?? '', /ERR_ACCESS_DENIED/);
  assert.equal(existsSync(fuera), false);
  const lanza = `import assert from 'node:assert/strict'\nimport { test } from 'node:test'\nimport { execFileSync } from 'node:child_process'\ntest('lanza', () => { execFileSync('true'); assert.equal(1, 1) })\n`;
  assert.equal((await mide(workspace(lanza), PRUEBA, RUTA)).verde, false);
});

test('mide: el entorno del padre no llega a la prueba', async () => {
  process.env.AUTOCOBERTURA_LLAVE_DE_PRUEBA = 'secreta';
  try {
    const lee = `import assert from 'node:assert/strict'\nimport { test } from 'node:test'\nimport '../services/calculo.ts'\ntest('sin llave', () => { assert.equal(process.env.AUTOCOBERTURA_LLAVE_DE_PRUEBA, undefined) })\n`;
    assert.equal((await mide(workspace(lee), PRUEBA, RUTA)).verde, true);
    assert.equal(entornoLimpio().AUTOCOBERTURA_LLAVE_DE_PRUEBA, undefined);
  } finally {
    delete process.env.AUTOCOBERTURA_LLAVE_DE_PRUEBA;
  }
});

test('mide: una prueba que no termina se corta al tope', async () => {
  const cuelga = `import assert from 'node:assert/strict'\nimport { test } from 'node:test'\ntest('cuelga', async () => { await new Promise(() => { setInterval(() => {}, 1000) }); assert.equal(1, 1) })\n`;
  const antes = Date.now();
  const m = await mide(workspace(cuelga), PRUEBA, RUTA, 1_500);
  assert.equal(m.verde, false);
  assert.equal(m.corridas[0]?.agotada, true);
  assert.ok(Date.now() - antes < 10_000);
});

test('leeLcov: sin registro del módulo es null, no cero', () => {
  assert.equal(leeLcov('', RUTA), null);
  assert.equal(leeLcov('TN:\nSF:otro.ts\nLF:2\nLH:2\nend_of_record\n', RUTA), null);
  const c = leeLcov(`TN:\nSF:${RUTA}\nFNF:2\nFNH:1\nBRF:0\nBRH:0\nDA:1,1\nDA:2,0\nLF:2\nLH:1\nend_of_record\n`, RUTA);
  assert.deepEqual(c, { lineas: { total: 2, cubiertas: 1, pct: 50 }, ramas: { total: 0, cubiertas: 0, pct: 100 }, funciones: { total: 2, cubiertas: 1, pct: 50 }, sinCubrir: [2] });
});
