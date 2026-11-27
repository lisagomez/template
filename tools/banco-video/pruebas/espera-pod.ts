/**
 * Del pod creado al primer clip (`espera-pod.ts`): el conductor espera a que el pod esté listo, y
 * ninguna condición se rodea. Con un `fetch` falso que hace de `/salud` y un reloj que avanza.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { LibroDeGasto } from '../../trio/dist/index.js';
import { PodNoListo, RUTA_PREPARACION, creaRed, esperaListo, registraPreparacion, type ContextoEspera, type SaludPod } from '../dist/index.js';
import { temporal } from './_ayuda.ts';

const POD = { id: 'pod-1', base: 'https://pod-1-8000.proxy.runpod.net', tarifaUsdHora: 3.19 };
const LISTO: SaludPod = { fase: 'listo', codigo: 'sha256:codigo', pesos: [{ ruta: 'pesos/wan-2.2/a', sha256: 'sha256:x' }], entornos: { 'wan-2.2': { paquetes: ['torch==2.8.0'] } } };

/** Un contexto con un reloj que avanza `pasoMs` en cada lectura y un `/salud` que responde lo que le toque. */
function contexto(respuestas: (SaludPod | 'cae')[], o: { pasoMs?: number; gastado?: number; codigo?: string } = {}) {
  let ahora = Date.parse('2026-11-27T12:00:00Z');
  const paso = o.pasoMs ?? 1000;
  const latido = () => new Date(ahora + paso - 10_000).toISOString(); // fresco para la lectura del reloj que sigue
  let n = 0;
  const f = (async () => {
    const r = respuestas[Math.min(n, respuestas.length - 1)]!;
    n += 1;
    if (r === 'cae') throw new Error('ECONNREFUSED (la imagen todavía baja)');
    return Response.json({ latido: latido(), ...r });
  }) as typeof fetch;
  const dir = temporal('banco-espera-');
  const libro = new LibroDeGasto(join(dir, 'gasto.jsonl'));
  if (o.gastado) libro.anota({ cuando: new Date(ahora).toISOString(), inquilino: 'laboratorio', task_id: 'lista', intento: 1, clase: 'fotograma', modelo: 'x', uso: null, costoUsd: o.gastado, costoProveedorUsd: null, origen: 'registro_pasarela', ref: null });
  const avisos: string[] = [];
  const c: ContextoEspera = {
    red: creaRed({ gasto: true, fetch: f }), tokenPod: 't', rutas: { estado: dir }, libro, encendidoEn: ahora, pausaPodMs: 1,
    reloj: () => { ahora += paso; return ahora; }, avisa: (m) => { avisos.push(m); }, ...(o.codigo ? { codigoPod: o.codigo } : {}),
  };
  return { c, dir, avisos };
}

test('mientras el pod no responde (la imagen baja) se espera; cuando está listo y con el código mandado, se registra RF-10', async () => {
  const { c, dir, avisos } = contexto(['cae', 'cae', { fase: 'preparando' }, LISTO], { codigo: 'sha256:codigo' });
  const s = await esperaListo(c, POD);
  registraPreparacion(c, POD, s);
  const r = JSON.parse(readFileSync(RUTA_PREPARACION(dir), 'utf8')) as { pod: string; codigo: string; pesos: unknown[]; entornos: unknown };
  assert.deepEqual([r.pod, r.codigo, r.pesos.length], ['pod-1', 'sha256:codigo', 1]);
  assert.deepEqual(r.entornos, LISTO.entornos);
  assert.match(avisos[0] ?? '', /1 archivos de pesos con su huella/);
});

test('siembra: un pod que no se preparó detiene la corrida con su motivo', async () => {
  const { c } = contexto([{ fase: 'preparando' }, { fase: 'error', motivo: 'RF-10: wan-2.2/x no coincide con su revisión' }]);
  await assert.rejects(esperaListo(c, POD), (e: Error) => e instanceof PodNoListo && /RF-10/.test(e.message));
});

test('siembra: un pod que corre otro código no genera', async () => {
  const { c, dir } = contexto([{ ...LISTO, codigo: 'sha256:otro' }], { codigo: 'sha256:codigo' });
  await assert.rejects(esperaListo(c, POD), (e: Error) => e instanceof PodNoListo && /otro código/.test(e.message));
  assert.equal(existsSync(RUTA_PREPARACION(dir)), false);
});

test('siembra RF-22: preparándose tampoco se pasa del tope (lo encendido cuenta a tarifa)', async () => {
  // 24 USD ya gastados; a 3.19 USD/h, en unos 19 min de pod se llega a 25.
  const { c } = contexto([{ fase: 'preparando' }], { gastado: 24, pasoMs: 5 * 60_000 });
  await assert.rejects(esperaListo(c, POD), (e: Error) => e instanceof PodNoListo && /tope preparándose/.test(e.message));
});

test('siembra RF-23: si el vigilante no late, no se sigue aunque el pod diga listo', async () => {
  const { c } = contexto([{ ...LISTO, latido: '2026-11-27T11:00:00Z' }]);
  await assert.rejects(esperaListo(c, POD), (e: Error) => e instanceof PodNoListo && /no late/.test(e.message));
});

test('un pod que nunca queda listo se detiene en el plazo', async () => {
  const { c } = contexto(['cae'], { pasoMs: 60_000 });
  await assert.rejects(esperaListo({ ...c, preparacionMaxMs: 10 * 60_000 }, POD), (e: Error) => e instanceof PodNoListo && /no quedó listo en 10 min/.test(e.message));
});
