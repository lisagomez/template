/** La limpieza (RF-24) y la sincronización (`l-sincronizado`), contra el pod y la nube simulados. */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { creaRedLocal, levantaPodSimulado, limpia, motorPod, nubeSimulada, sha256Archivo, type Intento } from '../dist/index.js';
import { MOTORES, guionBase, temporal } from './_ayuda.ts';

async function montaje() {
  const dir = temporal();
  const guion = guionBase();
  const pod = await levantaPodSimulado({ guion, dir: join(dir, 'pod'), token: 'tk' });
  const red = creaRedLocal();
  const nube = nubeSimulada({ guion, pod, token: 'tk', red });
  // si crear falla, el pod simulado se cierra: abierto, deja colgado el proceso de la prueba en vez de fallarla
  const p = await nube.crea({ nombre: 'banco-prueba-gpu', gpu: MOTORES.gpu.tipo, env: {} }).catch(async (e: unknown) => { await pod.cierra(); throw e; });
  const motor = motorPod({ id: 'wan-2.2', aceptaFotograma: false, red, base: () => pod.base, token: () => 'tk', tarifaUsdS: () => 3.19 / 3600, pausaMs: 20 });
  return { dir, pod, nube, podId: p.id, motor };
}

async function unClip(m: Awaited<ReturnType<typeof montaje>>, n: number): Promise<Intento> {
  const destino = join(m.dir, `clip-${n}.mp4`);
  const r = await m.motor.genera({ taskId: `t-${n}`, intento: 1, toma: { escena: 'e01', formato: 'h', motor: 'wan-2.2' }, prompt: 'x', fotograma: null, ancho: 320, alto: 180, duracionS: 5, semilla: n, parametros: {} }, destino);
  return {
    task_id: `t-${n}`, intento: 1, toma: { escena: 'e01', formato: 'h', motor: 'wan-2.2' }, semilla: n, parametros: {}, fotograma_sha256: null, sin_fotograma_clave: true,
    inicio: '', fin: '', salida: 'clip', motivo: null, medido: { duracion_s: 5, ancho: 320, alto: 180, fps: 16, audio: false }, gpu_segundos: r.gpuSegundos, vram_max_mb: r.vramMaxMb,
    espera_s: null, costo: r.costo, ref_origen: r.refOrigen, sha256_origen: r.sha256Origen, sha256_local: await sha256Archivo(destino), archivo: destino,
  };
}

test('con cada clip aquí y con su huella, se borra todo, se termina el pod y la API da 0 y 0', async (t) => {
  const m = await montaje();
  t.after(() => m.pod.cierra());
  const intentos = [await unClip(m, 1), await unClip(m, 2)];
  assert.equal(intentos[0]!.costo.origen, 'tarifa');
  assert.equal(intentos[0]!.costo.usd, Math.round(120 * (3.19 / 3600) * 1e6) / 1e6, 'segundos de pared del pod por su tarifa');
  const r = await limpia({ nube: m.nube, podId: m.podId, prefijo: 'banco-prueba', leido: { intentos, juicios: [], cierres: [] } });
  assert.equal(r.pod, 'terminado');
  assert.deepEqual(r.inventario, { pods: 0, volumenes: 0 });
  assert.equal(r.limpio, true);
  assert.equal(r.borrados.filter((x) => x.startsWith('clips/')).length, 2);
  assert.ok(r.borrados.some((x) => x.startsWith('pesos/')), 'RF-24: los pesos también');
});

test('siembra: un clip cuya copia no tiene la huella de origen NO se borra, y el pod se apaga sin terminarse', async (t) => {
  const m = await montaje();
  t.after(() => m.pod.cierra());
  const bueno = await unClip(m, 1);
  const malo = { ...(await unClip(m, 2)), sha256_local: `sha256:${'f'.repeat(64)}` };
  const r = await limpia({ nube: m.nube, podId: m.podId, prefijo: 'banco-prueba', leido: { intentos: [bueno, malo], juicios: [], cierres: [] } });
  assert.equal(r.pod, 'apagado', 'terminar borraría el volumen con el clip dentro');
  assert.equal(r.limpio, false);
  assert.deepEqual(r.conservados.map((c) => c.ruta), [`clips/${malo.ref_origen}.mp4`]);
  assert.match(r.conservados[0]!.motivo, /copia local no tiene la huella/);
  assert.ok(!m.nube.llamadas().includes(`borra-archivo clips/${malo.ref_origen}.mp4`));
  assert.ok(m.nube.llamadas().includes(`borra-archivo clips/${bueno.ref_origen}.mp4`));
});

test('siembra: un clip que el pod tiene y ningún intento trajo tampoco se borra', async (t) => {
  const m = await montaje();
  t.after(() => m.pod.cierra());
  await unClip(m, 1);
  const r = await limpia({ nube: m.nube, podId: m.podId, prefijo: 'banco-prueba', leido: { intentos: [], juicios: [], cierres: [] } });
  assert.equal(r.pod, 'apagado');
  assert.match(r.conservados[0]!.motivo, /ningún intento/);
});
