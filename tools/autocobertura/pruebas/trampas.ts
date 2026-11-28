import assert from 'node:assert/strict';
import { test } from 'node:test';
import { revisaPrueba } from '../dist/index.js';
import { BUENA, IMPORTA, TRAMPOSA } from './_ayuda.ts';

test('revisaPrueba: la prueba limpia pasa, con sus cuentas', () => {
  assert.deepEqual(revisaPrueba(BUENA, IMPORTA), { motivos: [], pruebas: 2, aserciones: 4 });
});

test('revisaPrueba: cada trampa cae con su motivo', () => {
  const casos: readonly [string, RegExp][] = [
    [TRAMPOSA, /salta o aísla/],
    [`${BUENA}test('x', { skip: true }, () => { assert.equal(1, 1) })\n`, /opción skip/],
    [`${BUENA}test('y', (t) => { t.skip('luego'); assert.equal(1, 1) })\n`, /t\.skip/],
    [`import { writeFileSync } from 'node:fs'\n${BUENA}`, /node:fs/],
    [`import { exec } from 'node:child_process'\n${BUENA}`, /red, procesos/],
    [`${BUENA}test('red', async () => { await fetch('https://x.test'); assert.equal(1, 1) })\n`, /sale a la red/],
    [`${BUENA}test('env', () => { assert.equal(process.env.LLAVE, undefined) })\n`, /toca el proceso/],
    [`${BUENA}test('eval', () => { assert.equal(eval('1'), 1) })\n`, /en caliente/],
    [`${BUENA}test('imp', async () => { await import('node:os'); assert.equal(1, 1) })\n`, /importa en caliente/],
    [`${BUENA}test('nada', () => { assert.ok(true) })\n`, /trivial/],
    [`${BUENA}test('mismo', () => { const x = suma(1, 1); assert.equal(x, x) })\n`, /consigo mismo/],
    [`import { mock } from 'node:test/mock'\n${BUENA}`, /fuera de lo permitido/],
    [BUENA.replace(IMPORTA, '../services/otro.ts'), /no importa el módulo/],
    [`${BUENA}test('sin', () => { suma(1, 2) })\ntest('sin2', () => { suma(1, 2) })\ntest('sin3', () => { suma(1, 2) })\n`, /no afirma nada/],
    ["import { test } from 'node:test'\nimport '../services/calculo.ts'\n", /ninguna prueba/],
  ];
  for (const [texto, motivo] of casos) {
    const r = revisaPrueba(texto, IMPORTA);
    assert.ok(r.motivos.some((m) => motivo.test(m)), `esperaba ${motivo}, salió ${JSON.stringify(r.motivos)}`);
  }
});
