/** Las escenas y los motores: RF-1, RF-2, RF-5, RF-6 y el orden de RF-12. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { cargaEscenas, cargaMotores, claveToma, fotogramasPedidos, promptFotograma, tomas } from '../dist/index.js';
import { CONFIG, ESCENAS, MOTORES, RUTA_ESCENAS, temporal } from './_ayuda.ts';

test('RF-1, RF-2, RF-5: 10 escenas sintéticas de 5 s, cada una con su declaración, y 3 verticales', () => {
  assert.equal(ESCENAS.escenas.length, 10);
  assert.equal(ESCENAS.duracion_s, 5);
  for (const e of ESCENAS.escenas) {
    assert.deepEqual([e.declaracion.personas_reales, e.declaracion.marcas, e.declaracion.lugares_identificables, e.declaracion.voces_de_terceros], [false, false, false, false], e.id);
    assert.match(e.prompt, /No text|no text/, `${e.id}: el prompt pide sin texto`);
  }
  assert.deepEqual(ESCENAS.escenas.filter((e) => e.vertical).map((e) => e.id), ['e01', 'e02', 'e05']);
});

test('una escena que declara una marca, o que no declara, no se acepta', () => {
  const dir = temporal();
  const crudo = JSON.parse(readFileSync(RUTA_ESCENAS, 'utf8')) as { escenas: { declaracion: Record<string, unknown> }[] };
  crudo.escenas[3]!.declaracion.marcas = true;
  writeFileSync(join(dir, 'e.json'), JSON.stringify(crudo));
  assert.throws(() => cargaEscenas(join(dir, 'e.json')), /declaracion\.marcas/);
  delete crudo.escenas[3]!.declaracion.marcas;
  writeFileSync(join(dir, 'e.json'), JSON.stringify(crudo));
  assert.throws(() => cargaEscenas(join(dir, 'e.json')), /escenas inválido/);
});

test('RF-12: 39 tomas, horizontales primero, los tres motores por escena y los abiertos alternados', () => {
  const t = tomas(ESCENAS, MOTORES);
  assert.equal(t.length, 39);
  assert.ok(t.slice(0, 30).every((x) => x.formato === 'h') && t.slice(30).every((x) => x.formato === 'v'), 'las 10 horizontales antes de las verticales');
  for (let i = 0; i < 39; i += 3) {
    const grupo = t.slice(i, i + 3);
    assert.equal(new Set(grupo.map((x) => `${x.escena}-${x.formato}`)).size, 1, 'los tres motores de una escena van juntos');
    assert.equal(grupo[2]!.motor, 'referencia');
  }
  for (let i = 3; i < 39; i += 3) assert.equal(t[i]!.motor, t[i - 2]!.motor, 'el primer abierto de una escena es el último de la anterior: una carga de pesos menos');
  assert.equal(new Set(t.map(claveToma)).size, 39);
});

test('13 fotogramas: los 10 horizontales a 1280x720 y los 3 verticales a 720x1280, con la descripción de su escena', () => {
  const f = fotogramasPedidos(ESCENAS);
  assert.equal(f.length, 13);
  assert.deepEqual(f.filter((x) => x.formato === 'v').map((x) => [x.escena, x.ancho, x.alto]), [['e01', 720, 1280], ['e02', 720, 1280], ['e05', 720, 1280]]);
  assert.ok(f.filter((x) => x.formato === 'h').every((x) => x.ancho === 1280 && x.alto === 720));
  assert.equal(promptFotograma(ESCENAS, 'e01'), `${ESCENAS.escenas[0]!.inicio} ${ESCENAS.estilo_fotograma}`);
});

test('RF-6 y la referencia: dos abiertos con licencia comercial verificada y una referencia de otra familia', () => {
  assert.deepEqual(MOTORES.motores.map((m) => [m.id, m.clase]), [['wan-2.2', 'abierto'], ['ltx-2.5', 'abierto'], ['referencia', 'referencia']]);
  const crudo = JSON.parse(readFileSync(join(CONFIG, 'motores.json'), 'utf8')) as { motores: { familia: string; licencia: Record<string, unknown> }[] };
  const dir = temporal();
  crudo.motores[2]!.familia = 'ltx';
  writeFileSync(join(dir, 'm.json'), JSON.stringify(crudo));
  assert.throws(() => cargaMotores(join(dir, 'm.json')), /otra familia|familia de un motor abierto/);
  crudo.motores[2]!.familia = 'seedance';
  crudo.motores[0]!.licencia.uso_comercial_bajo_10m = null;
  writeFileSync(join(dir, 'm.json'), JSON.stringify(crudo));
  assert.throws(() => cargaMotores(join(dir, 'm.json')), /RF-6/);
});
