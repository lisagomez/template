/** Las cifras (RF-18, RF-19), el informe recalculable (RF-36, `l-trazable`) y el hilo por task_id (`l-hilo`). */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FilaGasto } from '../../trio/dist/index.js';
import { armaInforme, cargaReglaSellada, cifrasDe, cruzaHilo, informeEnTexto, leeSello, recalcula, type Intento, type Leido } from '../dist/index.js';
import { MOTORES } from './_ayuda.ts';

const intento = (task_id: string, n: number, motor: string, escena: string, o: Partial<Intento> = {}): Intento => ({
  task_id, intento: n, toma: { escena, formato: 'h', motor }, semilla: n, parametros: {}, fotograma_sha256: null, sin_fotograma_clave: false,
  inicio: '2026-11-21T12:00:01.000Z', fin: '2026-11-21T12:02:00.000Z', salida: 'clip', motivo: null,
  medido: { duracion_s: 5.06, ancho: 1280, alto: 720, fps: motor === 'wan-2.2' ? 16 : 24, audio: false },
  gpu_segundos: motor === 'referencia' ? null : 100, vram_max_mb: motor === 'referencia' ? null : 70_000, espera_s: motor === 'referencia' ? 40 : null,
  costo: { usd: motor === 'referencia' ? 0.5 : 0.1, origen: motor === 'referencia' ? 'registro_pasarela' : 'tarifa', ref: `job-${task_id}` },
  ref_origen: `job-${task_id}`, sha256_origen: null, sha256_local: null, archivo: null, ...o,
});
const fila = (i: Intento): FilaGasto => ({ cuando: i.fin, inquilino: 'laboratorio', task_id: i.task_id, intento: i.intento, clase: 'clip', modelo: i.toma.motor, uso: null, costoUsd: i.costo.usd, costoProveedorUsd: null, origen: i.costo.origen, ref: i.ref_origen });

/** Diez escenas con los tres motores; Wan falla una vez en e01 y se reintenta. */
function corrida(): { leido: Leido; filas: FilaGasto[] } {
  const leido: Leido = { intentos: [], juicios: [], cierres: [] };
  for (let e = 1; e <= 10; e += 1) {
    const escena = `e${String(e).padStart(2, '0')}`;
    for (const motor of ['wan-2.2', 'ltx-2.5', 'referencia']) {
      const id = `t-${escena}-${motor}`;
      const fallaPrimero = escena === 'e01' && motor === 'wan-2.2';
      if (fallaPrimero) {
        leido.intentos.push(intento(id, 1, motor, escena, { salida: 'error', motivo: 'CUDA error', medido: { duracion_s: null, ancho: null, alto: null, fps: null, audio: null } }));
        leido.juicios.push({ task_id: id, intento: 1, valido: false, hallazgos: ['clip-legible: sin salida'], enviada: null, demora_a2a_ms: null });
      }
      const n = fallaPrimero ? 2 : 1;
      leido.intentos.push(intento(id, n, motor, escena));
      leido.juicios.push({ task_id: id, intento: n, valido: true, hallazgos: [], enviada: '2026-11-21T12:00:00.000Z', demora_a2a_ms: 1000 });
      leido.cierres.push({ task_id: id, toma: { escena, formato: 'h', motor }, cierre: 'valida', motivo: null });
    }
  }
  return { leido, filas: leido.intentos.map(fila) };
}

const revelado = { porMotor: new Map([['wan-2.2', { calificacion: 3.9, clips: 10, publicaria: 4 }], ['ltx-2.5', { calificacion: 3.2, clips: 10, publicaria: 2 }], ['referencia', { calificacion: 4.6, clips: 10, publicaria: 8 }]]), noCiegas: [] };

test('RF-18 y RF-19: lo gastado incluye los fallidos y se divide entre los minutos válidos', () => {
  const { leido, filas } = corrida();
  const wan = cifrasDe('wan-2.2', true, leido, filas);
  assert.equal(wan.intentados, 11);
  assert.equal(wan.fallidos, 1);
  assert.equal(wan.proporcionFallidos, Math.round((1 / 11) * 1e6) / 1e6);
  assert.equal(wan.usd, 1.1, '11 intentos de 0.10, el fallido también cuenta');
  assert.equal(wan.minutosValidos, Math.round(((10 * 5.06) / 60) * 1e6) / 1e6);
  assert.equal(wan.usdPorMinuto, Math.round((1.1 / wan.minutosValidos) * 1e6) / 1e6);
  assert.equal(wan.segundos, 1100);
  assert.deepEqual(wan.fps, [16]);
});

test('siembra: un intento sin costo deja el total del motor en desconocido, no en una suma con hueco', () => {
  const { leido, filas } = corrida();
  filas[3] = { ...filas[3]!, costoUsd: null };
  const c = cifrasDe(filas[3]!.modelo, filas[3]!.modelo !== 'referencia', leido, filas);
  assert.equal(c.usd, null);
  assert.equal(c.usdPorMinuto, null);
  assert.equal(c.intentosSinCosto, 1);
});

test('el informe aplica la regla sellada y cada cifra se recalcula desde el registro y el libro', async () => {
  const { leido, filas } = corrida();
  const regla = await cargaReglaSellada(leeSello().huella);
  const e = { config: MOTORES, leido, filas, revelado, regla, huellaCorrespondencia: `sha256:${'a'.repeat(64)}` };
  const informe = armaInforme(e);
  assert.equal(informe.recomendacion.tipo, 'adoptar', 'wan a 0.7 de la referencia y más barato');
  assert.equal(informe.tomas.horizontalesCompletas, 10);
  assert.deepEqual(recalcula(JSON.parse(JSON.stringify(informe)), e), []);
  assert.match(informeEnTexto(informe), /Recomendación \(regla sellada sha256:/);
});

test('siembra: una cifra alterada y una cifra que no sale de las fuentes se cazan', async () => {
  const { leido, filas } = corrida();
  const regla = await cargaReglaSellada(leeSello().huella);
  const e = { config: MOTORES, leido, filas, revelado, regla, huellaCorrespondencia: `sha256:${'a'.repeat(64)}` };
  const guardado = JSON.parse(JSON.stringify(armaInforme(e))) as { motores: Record<string, unknown>[] };
  guardado.motores[1]!.usdPorMinuto = 0.01;
  guardado.motores[0]!.rapidez = 'muy rápido';
  const d = recalcula(guardado, e);
  assert.ok(d.some((x) => x.includes('motores.1.usdPorMinuto')), d.join('\n'));
  assert.ok(d.some((x) => x.includes('motores.0.rapidez: no sale del registro ni del libro')), d.join('\n'));
});

test('siembra hilo: un clip sin asiento en el libro y un intento sin traza se cazan; el cruce limpio da 0', () => {
  const { leido, filas } = corrida();
  const trazas = new Map(leido.intentos.map((i) => [i.task_id, [{ tipo: 'tarea', detalle: { intento: 1 }, cuando: '' }, { tipo: 'tarea', detalle: { intento: 2 }, cuando: '' }]]));
  assert.deepEqual(cruzaHilo(leido, filas, trazas, null).hallazgos, []);
  const sinAsiento = filas.filter((f) => f.task_id !== 't-e03-ltx-2.5');
  assert.ok(cruzaHilo(leido, sinAsiento, trazas, null).hallazgos.some((h) => h.startsWith('t-e03-ltx-2.5#1: 0 asientos')));
  const sinTraza = new Map(trazas);
  sinTraza.delete('t-e05-referencia');
  assert.ok(cruzaHilo(leido, filas, sinTraza, null).hallazgos.some((h) => h.startsWith('t-e05-referencia#1: la traza del trío no tiene')));
  const huerfano = [...filas, { ...filas[0]!, task_id: 't-nadie' }];
  assert.ok(cruzaHilo(leido, huerfano, trazas, null).hallazgos.some((h) => h.startsWith('t-nadie#1: asiento de clip sin intento')));
});

test('siembra: una estimación o una tarifa no pasan por lo cobrado; el gasto se informa por su origen', async () => {
  const { leido, filas } = corrida();
  const conEstimado: FilaGasto[] = [
    ...filas,
    { ...filas[0]!, task_id: 'pod-x', clase: 'gpu_sin_clip', modelo: 'gpu', costoUsd: 0.5, origen: 'estimado', ref: 'pod-x' },
    { ...filas[0]!, task_id: 'pod-x', clase: 'ajuste_facturacion', modelo: 'gpu', costoUsd: 0.2, origen: 'cobrado', ref: 'pod-x' },
  ];
  const regla = await cargaReglaSellada(leeSello().huella);
  const i = armaInforme({ config: MOTORES, leido, filas: conEstimado, revelado, regla, huellaCorrespondencia: `sha256:${'a'.repeat(64)}` });
  const por = new Map(i.gasto.porOrigen.map((g) => [g.origen, g]));
  assert.equal(por.get('cobrado')?.usd, 0.2, 'lo cobrado es solo lo que vino de la facturación');
  assert.equal(por.get('estimado')?.usd, 0.5);
  assert.ok((por.get('tarifa')?.usd ?? 0) > 0 && (por.get('registro_pasarela')?.usd ?? 0) > 0);
  assert.match(informeEnTexto(i), /Gasto por origen:\*\* cobrado US\$0\.2000 \(1\); estimado US\$0\.5000 \(1\);/);
});
