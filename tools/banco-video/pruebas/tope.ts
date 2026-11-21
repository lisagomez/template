/** El tope (RF-20 a RF-22) con el trío 0.2.0: aviso a 20 USD y parada ANTES del clip que pasaría de 25. */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { LibroDeGasto, TopeAlcanzado, creaMedidor, type FilaGasto } from '../../trio/dist/index.js';
import { CLASE_CLIP, TOPES_BANCO, avisoSiToca, gastadoConocido, proyeccionDe } from '../dist/index.js';
import { temporal } from './_ayuda.ts';

const fila = (modelo: string, costoUsd: number | null, clase = CLASE_CLIP): FilaGasto => ({
  cuando: '2026-11-21T12:00:00.000Z', inquilino: 'laboratorio', task_id: `t-${modelo}-${Math.random()}`, intento: 1, clase, modelo, uso: null, costoUsd, costoProveedorUsd: null,
});

test('RF-22: la proyección es el costo del clip anterior DEL MISMO motor; el primero cuenta con la estimación', () => {
  const filas = [fila('wan-2.2', 1.2), fila('referencia', 0.1), fila('wan-2.2', 1.4), fila('fotograma', 0.03, 'fotograma')];
  assert.deepEqual(proyeccionDe(filas, 'wan-2.2', 9), { usd: 1.4 });
  assert.deepEqual(proyeccionDe(filas, 'referencia', 9), { usd: 0.1 });
  assert.deepEqual(proyeccionDe(filas, 'ltx-2.5', 0.27), { usd: 0.27 }, 'sin anterior: la estimación del plan');
  assert.deepEqual(proyeccionDe([fila('ltx-2.5', null)], 'ltx-2.5', 0.27), { usd: null }, 'anterior sin costo: desconocida, y el trío cuenta el supuesto');
});

test('siembra: el tope se detiene ANTES del clip que, según el anterior del mismo motor, pasaría de 25 USD', () => {
  const libro = new LibroDeGasto(join(temporal(), 'gasto.jsonl'));
  for (let i = 0; i < 15; i += 1) libro.anota(fila('wan-2.2', 1.6)); // 24.00 gastados
  const medidor = creaMedidor(libro, TOPES_BANCO, { inquilino: 'laboratorio', taskId: 't-nuevo', intento: 1 }, Date.now);
  assert.throws(() => { medidor.antes(proyeccionDe(libro.filas(), 'wan-2.2', 1.6)); }, TopeAlcanzado, '24.00 + 1.60 > 25: no se genera');
  assert.doesNotThrow(() => { medidor.antes(proyeccionDe(libro.filas(), 'ltx-2.5', 0.27)); }, '24.00 + 0.27 ≤ 25: el de LTX sí cabe');
  assert.doesNotThrow(() => { medidor.antes(); }, 'sin proyección (el trío 0.1.0) habría dejado pasar el de Wan');
});

test('siembra: un costo nulo no suma cero, y para el tope cuenta con el supuesto', () => {
  const filas = [fila('referencia', null), fila('referencia', 0.1)];
  assert.deepEqual(gastadoConocido(filas), { usd: 0.1, sinCosto: 1 });
  const libro = new LibroDeGasto(join(temporal(), 'gasto.jsonl'));
  for (let i = 0; i < 16; i += 1) libro.anota(fila('referencia', null)); // 16 × 1.5 de supuesto = 24
  const medidor = creaMedidor(libro, TOPES_BANCO, { inquilino: 'laboratorio', taskId: 't-x', intento: 1 }, Date.now);
  assert.throws(() => { medidor.antes({ usd: null }); }, TopeAlcanzado, 'huecos no abren margen');
});

test('RF-21: el aviso a 20 USD sale una vez', () => {
  const filas = Array.from({ length: 13 }, () => fila('wan-2.2', 1.6)); // 20.80
  const aviso = avisoSiToca(filas, false);
  assert.match(aviso?.mensaje ?? '', /RF-21.*20\.80 de US\$25/);
  assert.equal(avisoSiToca(filas, true), null);
  assert.equal(avisoSiToca(filas.slice(0, 12), false), null, '19.20 todavía no avisa');
});
