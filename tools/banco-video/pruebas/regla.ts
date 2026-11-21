/** La regla de decisión (RF-32 a RF-35), sus casos que pasan y que no, y su sello. */
import assert from 'node:assert/strict';
import { copyFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { RUTA_REGLA, ReglaAlterada, aplicaRegla, calificacionDe, cargaReglaSellada, huellaDeArchivo, leeSello, type MotorEnRegla } from '../dist/index.js';
import { temporal } from './_ayuda.ts';

const m = (id: string, abierto: boolean, calificacion: number | null, costo: number | null): MotorEnRegla => ({ id, abierto, calificacion, costoPorMinutoUsd: costo });
const completa = (motores: MotorEnRegla[]) => aplicaRegla({ motores, horizontalesCompletas: 10, detenidaPorTope: false });

test('RF-32: la calificación es el promedio de los cuatro criterios sobre todos los clips', () => {
  assert.equal(calificacionDe([{ fidelidad: 5, coherencia: 4, sin_deformaciones: 3, calidad: 4 }, { fidelidad: 2, coherencia: 2, sin_deformaciones: 2, calidad: 2 }]), 3);
  assert.equal(calificacionDe([]), null, 'sin clips, desconocido: nunca cero');
  assert.throws(() => calificacionDe([{ fidelidad: 6, coherencia: 1, sin_deformaciones: 1, calidad: 1 }]), /fuera de 1 a 5/);
});

test('RF-33 pasa: el mejor abierto a ≤ 1 punto y más barato se adopta', () => {
  const r = completa([m('wan', true, 3.6, 2), m('ltx', true, 3.1, 0.5), m('ref', false, 4.5, 6)]);
  assert.equal(r.tipo, 'adoptar');
  assert.equal(r.tipo === 'adoptar' && r.motor, 'wan');
  assert.deepEqual(r.distancias, [{ motor: 'wan', puntos: 0.9 }, { motor: 'ltx', puntos: 1.4 }]);
});

test('RF-33 en el borde: a exactamente 1 punto cumple; un abierto mejor que la referencia también', () => {
  assert.equal(completa([m('wan', true, 3.5, 2), m('ltx', true, 2, 1), m('ref', false, 4.5, 6)]).tipo, 'adoptar');
  assert.equal(completa([m('wan', true, 4.8, 2), m('ltx', true, 2, 1), m('ref', false, 4.5, 6)]).tipo, 'adoptar');
});

test('RF-34 no pasa: a más de 1 punto, o igual de caro, no se adopta y se dan las distancias', () => {
  const lejos = completa([m('wan', true, 3.4, 2), m('ltx', true, 3, 0.5), m('ref', false, 4.5, 6)]);
  assert.equal(lejos.tipo, 'no_adoptar');
  assert.deepEqual(lejos.distancias.map((d) => d.puntos), [1.1, 1.5]);
  assert.equal(completa([m('wan', true, 4, 6), m('ltx', true, 2, 1), m('ref', false, 4.5, 6)]).tipo, 'no_adoptar', 'costo igual no es menor');
});

test('RF-33 se lee al pie de la letra: si el mejor no cumple, no se busca al segundo', () => {
  const r = completa([m('wan', true, 4.2, 9), m('ltx', true, 3.8, 1), m('ref', false, 4.5, 6)]);
  assert.equal(r.tipo, 'no_adoptar', 'ltx cumpliría, pero RF-33 mira al mejor calificado');
});

test('RF-35: detenida por el tope antes de las 10 horizontales, no hay recomendación', () => {
  const r = aplicaRegla({ motores: [m('wan', true, 4.4, 1), m('ltx', true, 3, 0.5), m('ref', false, 4.5, 6)], horizontalesCompletas: 7, detenidaPorTope: true });
  assert.equal(r.tipo, 'incompleta');
  assert.equal(aplicaRegla({ motores: [m('wan', true, 4.4, 1), m('ltx', true, 3, 0.5), m('ref', false, 4.5, 6)], horizontalesCompletas: 10, detenidaPorTope: true }).tipo, 'adoptar', 'el tope en las verticales no anula las 10 horizontales');
});

test('lo desconocido no se adivina: costo o calificación que faltan dan «sin veredicto»', () => {
  assert.equal(completa([m('wan', true, 4.4, null), m('ltx', true, 3, 0.5), m('ref', false, 4.5, 6)]).tipo, 'sin_veredicto');
  assert.equal(completa([m('wan', true, 4.4, 1), m('ltx', true, 3, 0.5), m('ref', false, 4.5, null)]).tipo, 'sin_veredicto');
  assert.equal(completa([m('wan', true, 4.4, 1), m('ltx', true, 3, 0.5), m('ref', false, null, 6)]).tipo, 'sin_veredicto');
});

test('empate: gana el que cumple; si cumplen los dos al mismo costo, decide el laboratorio', () => {
  const uno = completa([m('wan', true, 4, 9), m('ltx', true, 4, 1), m('ref', false, 4.5, 6)]);
  assert.equal(uno.tipo === 'adoptar' && uno.motor, 'ltx');
  assert.equal(completa([m('wan', true, 4, 1), m('ltx', true, 4, 1), m('ref', false, 4.5, 6)]).tipo, 'sin_veredicto');
});

test('el sello: la regla de hoy es la sellada, y una regla alterada no decide nada', async () => {
  const sello = leeSello();
  assert.equal(huellaDeArchivo(RUTA_REGLA), sello.huella, 'src/regla.ts cambió sin volver a sellar: un cambio de regla después del sello es exactamente lo que el lazo l-regla-antes prohíbe');
  const r = await cargaReglaSellada(sello.huella);
  assert.equal(r.aplicaRegla({ motores: [m('a', true, 4, 1), m('r', false, 4.5, 2)], horizontalesCompletas: 10, detenidaPorTope: false }).tipo, 'adoptar');
  const dir = temporal();
  const copia = join(dir, 'regla.ts');
  copyFileSync(RUTA_REGLA, copia);
  writeFileSync(copia, `${'// una línea más\n'}${(await import('node:fs')).readFileSync(copia, 'utf8')}`);
  await assert.rejects(cargaReglaSellada(sello.huella, copia), ReglaAlterada);
});
