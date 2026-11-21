/** L4, la autopsia del 12 de julio: la corrida sobrevive, el gasto queda y el fallo se registra en local. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ErrorTransitorio, LibroDeGasto, TopeAlcanzado, creaEjecutor, errorDeProveedor, motivoSinMargen, resumen, type Motor, type OpcionesEjecutor } from '../dist/index.js';
import { TAREA, TOPES, temporal } from './_ayuda.ts';

function arma(motor: Motor, extra: Partial<OpcionesEjecutor> = {}) {
  const raiz = temporal();
  const libro = new LibroDeGasto(join(raiz, 'gasto.jsonl'));
  const ej = creaEjecutor({ motor, volumen: join(raiz, 'vol'), datos: join(raiz, 'datos'), libro, topes: TOPES, dormir: async () => {}, ...extra });
  return { raiz, libro, ej };
}

const escribe: Motor = { nombre: 'escribe', async corre({ dir }) { writeFileSync(join(dir, 'saludo.txt'), 'hola'); return { notas: 'listo' }; } };
const llamada = { clase: 'prueba', modelo: 'modelo/x', uso: { entrada: 100, salida: 50 }, costoUsd: 0.4 };

test('encolar responde en el acto y la tarea termina sin nadie escuchando', async () => {
  const { ej } = arma(escribe);
  const e = ej.encola(TAREA);
  assert.equal(e.estado, 'en_cola');
  await ej.vacia();
  const fin = ej.estado('acme', 'demo-1', 1);
  assert.equal(fin.estado, 'listo');
  assert.deepEqual(fin.estado === 'listo' ? fin.resultado.archivos : [], ['saludo.txt']);
});

test('encolar la misma tarea e intento no la corre dos veces', async () => {
  let corridas = 0;
  const { ej } = arma({ nombre: 'cuenta', async corre({ dir }) { corridas += 1; writeFileSync(join(dir, 'a'), 'x'); return {}; } });
  ej.encola(TAREA);
  await ej.vacia();
  assert.equal(ej.encola(TAREA).estado, 'listo');
  await ej.vacia();
  assert.equal(corridas, 1);
});

test('el resultado sobrevive al proceso: otro Ejecutor lo lee del disco', async () => {
  const { ej, raiz, libro } = arma(escribe);
  ej.encola(TAREA);
  await ej.vacia();
  const otro = creaEjecutor({ motor: escribe, volumen: join(raiz, 'vol'), datos: join(raiz, 'datos'), libro, topes: TOPES });
  assert.equal(otro.estado('acme', 'demo-1', 1).estado, 'listo');
});

test('nunca dos motores a la vez', async () => {
  let activos = 0, maximo = 0;
  const lento: Motor = { nombre: 'lento', async corre({ dir }) { activos += 1; maximo = Math.max(maximo, activos); await new Promise((r) => { setTimeout(r, 10); }); activos -= 1; writeFileSync(join(dir, 'a'), 'x'); return {}; } };
  const { ej } = arma(lento);
  for (const id of ['a', 'b', 'c']) ej.encola({ ...TAREA, task_id: id });
  await ej.vacia();
  assert.equal(maximo, 1);
});

test('corrida muerta a media faena: el gasto parcial queda y el fallo se escribe en local', async () => {
  const muere: Motor = { nombre: 'muere', async corre({ medidor }) { medidor.antes(); medidor.anota(llamada); medidor.anota({ ...llamada, costoUsd: null, uso: null }); throw new Error('se murió a media faena'); } };
  const { ej, libro, raiz } = arma(muere);
  ej.encola(TAREA);
  await ej.vacia();
  const s = resumen(libro.filas());
  assert.equal(s.llamadas, 2);
  assert.equal(s.usd, 0.4);
  assert.equal(s.filasSinCosto, 1, 'sin uso es hueco declarado, no cero');
  const e = ej.estado('acme', 'demo-1', 1);
  assert.deepEqual(e, { estado: 'fallo', tipo: 'definitivo', motivo: 'se murió a media faena' });
  assert.match(readFileSync(join(raiz, 'datos', 'fallos.jsonl'), 'utf8'), /se murió a media faena/);
});

test('un fallo transitorio del proveedor no consume intento: reintenta y llega', async () => {
  let n = 0;
  const flojo: Motor = { nombre: 'flojo', async corre({ dir }) { n += 1; if (n < 3) throw new ErrorTransitorio('429'); writeFileSync(join(dir, 'a'), 'x'); return {}; } };
  const { ej } = arma(flojo);
  ej.encola(TAREA);
  await ej.vacia();
  assert.equal(ej.estado('acme', 'demo-1', 1).estado, 'listo');
  assert.equal(n, 3);
});

test('el transitorio tiene fusible: no es un bucle', async () => {
  let n = 0;
  const siempre: Motor = { nombre: 'siempre', async corre() { n += 1; throw new ErrorTransitorio('503'); } };
  const { ej } = arma(siempre, { transitoriosMax: 2 });
  ej.encola(TAREA);
  await ej.vacia();
  const e = ej.estado('acme', 'demo-1', 1);
  assert.equal(e.estado === 'fallo' && e.tipo, 'transitorio_agotado');
  assert.equal(n, 3);
});

test('solo lo inequívoco es transitorio', () => {
  assert.ok(errorDeProveedor(429) instanceof ErrorTransitorio);
  assert.ok(errorDeProveedor(503) instanceof ErrorTransitorio);
  assert.ok(!(errorDeProveedor(401) instanceof ErrorTransitorio));
  assert.ok(!(errorDeProveedor(400) instanceof ErrorTransitorio));
  assert.equal((errorDeProveedor(429, '7') as ErrorTransitorio).esperaMs, 7000);
});

test('tope por tarea: el motor no llega a llamar', async () => {
  let llamo = 0;
  const gasta: Motor = { nombre: 'gasta', async corre({ medidor }) { for (let i = 0; i < 5; i += 1) { medidor.antes(); llamo += 1; medidor.anota(llamada); } return {}; } };
  const { ej, libro } = arma(gasta);
  ej.encola(TAREA);
  await ej.vacia();
  const e = ej.estado('acme', 'demo-1', 1);
  assert.equal(e.estado === 'fallo' && e.tipo, 'tope');
  assert.equal(llamo, 3, 'tres de 0.40 pasan el dólar y la cuarta ya no se hace');
  assert.ok(resumen(libro.filas()).usd > 1);
});

test('techo por ventana y por inquilino, aparte del tope por tarea', () => {
  const fila = (task_id: string, inquilino: string, costoUsd: number | null, cuando = '2026-11-05T12:00:00.000Z') =>
    ({ cuando, inquilino, task_id, intento: 1, clase: 'c', modelo: 'm', uso: null, costoUsd, costoProveedorUsd: null });
  const ahora = Date.parse('2026-11-05T12:30:00.000Z');
  const c = { inquilino: 'acme', taskId: 'nueva' };
  const muchas = (n: number, usd: number) => Array.from({ length: n }, (_, i) => fila(`t${i}`, 'acme', usd));
  assert.match(motivoSinMargen(muchas(5, 0.5), TOPES, c, ahora) ?? '', /inquilino/);
  const otros = [...muchas(2, 0.5), ...Array.from({ length: 4 }, (_, i) => fila(`o${i}`, 'otro', 0.4))];
  assert.match(motivoSinMargen(otros, TOPES, c, ahora) ?? '', /ventana/);
  const viejas = Array.from({ length: 6 }, (_, i) => fila(`v${i}`, 'otro', 0.45, '2026-11-05T01:00:00.000Z'));
  assert.equal(motivoSinMargen(viejas, TOPES, c, ahora), null, 'fuera de la ventana no cuenta para la ventana');
  assert.match(motivoSinMargen([...viejas, fila('v9', 'otro', 0.4)], TOPES, c, ahora) ?? '', /total/);
});

test('una fila sin costo cierra margen para el tope, aunque el resumen no la sume', () => {
  const filas = Array.from({ length: 30 }, () => ({ cuando: '2026-11-05T12:00:00.000Z', inquilino: 'acme', task_id: 'x', intento: 1, clase: 'c', modelo: 'm', uso: null, costoUsd: null, costoProveedorUsd: null }));
  assert.equal(resumen(filas).usd, 0);
  assert.notEqual(motivoSinMargen(filas, TOPES, { inquilino: 'acme', taskId: 'x' }, Date.parse('2026-11-05T12:01:00.000Z')), null);
});

test('una tarea sin inquilino no entra', () => {
  const { ej } = arma(escribe);
  assert.throws(() => ej.encola({ ...TAREA, inquilino: undefined }), /inquilino/);
});

test('cada intento empieza en limpio y en su propio directorio', async () => {
  const { ej, raiz } = arma(escribe);
  ej.encola({ ...TAREA, intento: 2 });
  await ej.vacia();
  assert.ok(existsSync(join(raiz, 'vol', 'acme', 'demo-1', 'intento-2', 'saludo.txt')));
  assert.ok(!existsSync(join(raiz, 'vol', 'acme', 'demo-1', 'intento-1')));
});

test('TopeAlcanzado es un fallo de tope, no un definitivo', async () => {
  const { ej } = arma({ nombre: 't', async corre() { throw new TopeAlcanzado('sin margen'); } });
  ej.encola(TAREA);
  await ej.vacia();
  const e = ej.estado('acme', 'demo-1', 1);
  assert.equal(e.estado === 'fallo' && e.tipo, 'tope');
});

// 0.2.0 — el tope que predice (spec 018, RF-22) y el origen del costo.
const filaDe = (task_id: string, costoUsd: number | null) =>
  ({ cuando: '2026-11-05T12:00:00.000Z', inquilino: 'acme', task_id, intento: 1, clase: 'c', modelo: 'm', uso: null, costoUsd, costoProveedorUsd: null });

test('con proyección, el tope se detiene ANTES de la llamada que lo pasaría', () => {
  const c = { inquilino: 'otro', taskId: 'nueva' };
  const ahora = Date.parse('2026-11-05T12:01:00.000Z');
  const gastado = [filaDe('a', 1.2), filaDe('b', 1.2)]; // 2.40 de un total de 3, otros inquilinos
  const gastadoOtro = gastado.map((f) => ({ ...f, inquilino: 'otro-mas', cuando: '2026-11-05T01:00:00.000Z' })); // fuera de la ventana: solo cuenta el total
  assert.equal(motivoSinMargen(gastadoOtro, TOPES, c, ahora), null, 'sin proyección hay margen: 2.40 < 3');
  assert.match(motivoSinMargen(gastadoOtro, TOPES, c, ahora, { usd: 0.7 }) ?? '', /tope total se pasaría/);
  assert.equal(motivoSinMargen(gastadoOtro, TOPES, c, ahora, { usd: 0.6 }), null, 'llegar justo a 3 no lo pasa');
});

test('una proyección desconocida cuenta con el supuesto y no abre margen', () => {
  const t = { ...TOPES, supuestoSinDatoUsd: 0.7 };
  const filas = [filaDe('a', 1.2), filaDe('b', 1.2)].map((f) => ({ ...f, inquilino: 'otro-mas', cuando: '2026-11-05T01:00:00.000Z' }));
  assert.match(motivoSinMargen(filas, t, { inquilino: 'otro', taskId: 'n' }, Date.parse('2026-11-05T12:01:00.000Z'), { usd: null }) ?? '', /tope total se pasaría/);
});

test('el motor que dice lo que costará lo siguiente no llega a llamar si se pasaría', async () => {
  let llamo = 0;
  const predice: Motor = { nombre: 'predice', async corre({ medidor }) { for (let i = 0; i < 5; i += 1) { medidor.antes({ usd: 0.4 }); llamo += 1; medidor.anota(llamada); } return {}; } };
  const { ej, libro } = arma(predice);
  ej.encola(TAREA);
  await ej.vacia();
  const e = ej.estado('acme', 'demo-1', 1);
  assert.equal(e.estado === 'fallo' && e.tipo, 'tope');
  assert.equal(llamo, 2, 'con 0.80 gastados, la tercera de 0.40 pasaría el dólar: no se hace (sin proyección se hacían tres)');
  assert.ok(resumen(libro.filas()).usd <= 1, 'lo gastado nunca pasa el tope por tarea');
});

test('el libro guarda de dónde sale cada costo y su referencia', async () => {
  const anota: Motor = { nombre: 'origen', async corre({ medidor, dir }) {
    medidor.antes();
    medidor.anota({ ...llamada, origen: 'cobrado', ref: 'job-123' });
    medidor.anota({ ...llamada, costoUsd: null });
    writeFileSync(join(dir, 'a'), 'x');
    return {};
  } };
  const { ej, libro } = arma(anota);
  ej.encola(TAREA);
  await ej.vacia();
  const [con, sin] = libro.filas();
  assert.equal(con?.origen, 'cobrado');
  assert.equal(con?.ref, 'job-123');
  assert.equal(sin?.costoUsd, null);
  assert.equal('origen' in (sin ?? {}), false, 'sin origen declarado, la fila no inventa uno');
});
