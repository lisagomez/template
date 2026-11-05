/** L13: cada chequeo se pone rojo. L20: un ejemplo no es una cifra. Y el control: sin siembra, todo pasa. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHEQUEOS, INFIRMABLES } from '../dist/index.js';
import { copia, escena, juzga, reglas, type Escena } from './_ayuda.ts';
import { SIEMBRAS } from './_siembras.ts';

const bases = new Map<string, Promise<Escena>>();
const base = (b: readonly [string, string | null, 'descubre' | 'compara' | 'decide']) => {
  const k = b.join('/');
  if (!bases.has(k)) bases.set(k, escena(...b));
  return bases.get(k)!;
};

test('control: las páginas sin sembrar pasan todos los chequeos', async () => {
  for (const b of [['turno-25', 'despachos-contables', 'descubre'], ['turno-25', 'cedis-y-distribuidoras', 'compara'], ['turno-25', null, 'descubre'], ['faro-textil', 'restaurantes', 'decide'], ['nogal-y-sal', 'comedores-de-oficina', 'compara']] as const) {
    const v = await juzga(await base(b));
    assert.equal(v.veredicto, 'aprobado', `${b.join('/')}: ${JSON.stringify(v.hallazgos.slice(0, 3))}`);
    assert.equal(v.gates.length, Object.keys(CHEQUEOS).length);
  }
});

for (const s of SIEMBRAS) {
  test(`siembra en ${s.regla}: ${s.que}`, async () => {
    const e = copia(await base(s.base));
    const o = s.aplica(e) ?? {};
    const v = await juzga(e, o);
    assert.equal(v.veredicto, 'rechazado');
    const gate = v.gates.find((g) => g.regla === s.regla);
    assert.notEqual(gate?.estado, 'paso', `${s.regla} no la cazó: ${JSON.stringify(v.gates.filter((g) => g.estado !== 'paso'))}`);
  });
}

test('todos los chequeos tienen al menos una siembra', () => {
  const sembrados = new Set(SIEMBRAS.map((s) => s.regla));
  assert.deepEqual(Object.keys(CHEQUEOS).filter((c) => !sembrados.has(c)), []);
});

test('el vocabulario declarado del nicho no cuenta como cifra, y una cifra de verdad sí', async () => {
  const conEstandar = await escena('turno-25', 'cedis-y-distribuidoras', 'descubre', { 'hero.bajada': 'Cajas con su código GS1-128 y tarimas revueltas en el andén.' });
  assert.equal((await juzga(conEstandar)).veredicto, 'aprobado');
  const conCifra = await escena('turno-25', 'cedis-y-distribuidoras', 'descubre', { 'hero.bajada': 'Cajas con su código GS1-128 y 40 tarimas revueltas.' });
  assert.equal((await juzga(conCifra)).veredicto, 'rechazado');
});

test('un modelo que inventa una promesa queda rechazado: cifra, plazo y garantía en una ranura libre', async () => {
  for (const invento of ['Te ahorras 36 horas al mes', 'Lo tienes listo en minutos', 'Te garantizamos cero errores de captura']) {
    const e = await escena('turno-25', 'despachos-contables', 'descubre', { 'hero.bajada': invento });
    const v = await juzga(e);
    assert.equal(v.veredicto, 'rechazado', invento);
    assert.ok(v.hallazgos.some((h) => h.regla === 'libres_sin_promesa'), invento);
  }
});

test('giro regulado: el hallazgo pide a una persona', async () => {
  const v = await juzga(await base(['sonrisa-norte', 'ortodoncia', 'descubre']));
  assert.equal(v.veredicto, 'rechazado');
  assert.equal(v.hallazgos.find((h) => h.regla === 'giro_regulado')?.escalar, true);
});

test('una marca con un conflicto de regla dura escala: no se arregla sola', async () => {
  const e = copia(await base(['turno-25', 'despachos-contables', 'descubre']));
  e.expediente.guardaMarca('turno-25', { ...e.marca, conflictos: [{ regla: 'contraste:acento', detalle: 'bajo AA' }] });
  const v = await juzga(e);
  assert.equal(v.hallazgos.find((h) => h.regla === 'marca_confirmada')?.escalar, true);
});

test('una regla que no puede medir es rechazo, no un pasó', async () => {
  const e = await base(['turno-25', 'despachos-contables', 'descubre']);
  const v = await juzga(e, { medir: async () => { throw new Error('no abrió el navegador'); } });
  assert.equal(v.veredicto, 'rechazado');
  assert.ok(v.gates.filter((g) => g.estado === 'no_ejecutable').length >= 5);
});

test('sin referencia del inquilino, nada se aprueba', async () => {
  const e = await base(['turno-25', 'despachos-contables', 'descubre']);
  const v = await juzga(e, { inquilinos: new Map() });
  assert.equal(v.veredicto, 'rechazado');
  assert.ok(v.gates.some((g) => g.estado === 'no_ejecutable'));
});

test('las reglas infirmables están marcadas en el archivo y no se pueden apagar', () => {
  const g = reglas.get('landing')!.gates;
  for (const r of INFIRMABLES) assert.ok(g.find((x) => x.regla === r)?.infirmable, r);
  assert.equal(g.find((x) => x.regla === 'tono_de_marca')?.activo, false);
});
