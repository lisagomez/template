/**
 * El candado (dry-run): sin la bandera de gasto, NINGUNA llamada sale a RunPod ni a Workers AI.
 * Y el perímetro: solo Secure Cloud (RF-39); la simulación no puede salir de 127.0.0.1.
 */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  FueraDeLaMaquina, SinPermisoDeGasto, SoloCommunity, VALOR_GASTO, VARIABLE_GASTO, creaRed, creaRedLocal, enmascara, gastoAutorizado,
  generadorWorkersAi, motorPod, motorWorkersAi, nubeRunpod, proveedoresDe,
} from '../dist/index.js';
import { MOTORES, temporal } from './_ayuda.ts';

/** Un fetch que anota cada llamada y responde lo que le digan. */
function espia(respuestas: ((url: string, init?: RequestInit) => Response)[] = []) {
  const llamadas: { url: string; metodo: string; cuerpo: string }[] = [];
  const f = (async (url: string | URL | Request, init?: RequestInit) => {
    llamadas.push({ url: String(url), metodo: init?.method ?? 'GET', cuerpo: String(init?.body ?? '') });
    const r = respuestas[llamadas.length - 1];
    return r ? r(String(url), init) : new Response('{}', { status: 200 });
  }) as typeof fetch;
  return { f, llamadas };
}

const peticion = (fotograma: string) => ({
  taskId: 't-1', intento: 1, toma: { escena: 'e01', formato: 'h' as const, motor: 'wan-2.2' }, prompt: 'x',
  fotograma: { ruta: fotograma, sha256: `sha256:${'0'.repeat(64)}` }, ancho: 1280, alto: 720, duracionS: 5, semilla: 1, parametros: {},
});

test('siembra: sin la bandera de gasto, ni RunPod, ni el pod, ni Workers AI reciben una sola llamada, y ninguna llave se lee', async () => {
  const { f, llamadas } = espia();
  let leidas = 0;
  const llave = () => { leidas += 1; return 'no-deberia-leerse'; };
  const red = creaRed({ gasto: gastoAutorizado({}), fetch: f });
  const dir = temporal();
  writeFileSync(join(dir, 'f.png'), 'x');
  const nube = nubeRunpod({ red, llave, tokenPod: 't', puertoPod: 8000, imagen: 'img', volumenGb: 200 });
  await assert.rejects(nube.disponibilidad('NVIDIA H100 NVL'), SinPermisoDeGasto);
  await assert.rejects(nube.crea({ nombre: 'banco', gpu: 'NVIDIA H100 NVL', env: {} }), SinPermisoDeGasto);
  await assert.rejects(nube.cobrado('p'), SinPermisoDeGasto);
  await assert.rejects(nube.inventario('banco'), SinPermisoDeGasto);
  const pod = motorPod({ id: 'wan-2.2', aceptaFotograma: true, red, base: () => 'https://p-8000.proxy.runpod.net', token: llave, tarifaUsdS: () => 0.001 });
  await assert.rejects(pod.genera(peticion(join(dir, 'f.png')), join(dir, 'c.mp4')), SinPermisoDeGasto);
  const cf = { red, cuenta: 'c', gateway: 'g', llave };
  await assert.rejects(motorWorkersAi({ ...cf, id: 'referencia', modelo: 'bytedance/seedance-1-pro-fast', aceptaFotograma: true }).genera({ ...peticion(join(dir, 'f.png')), toma: { escena: 'e01', formato: 'h', motor: 'referencia' } }, join(dir, 'r.mp4')), SinPermisoDeGasto);
  await assert.rejects(generadorWorkersAi({ ...cf, modelo: '@cf/leonardo/lucid-origin' }).genera({ escena: 'e01', formato: 'h', prompt: 'x', ancho: 1280, alto: 720, semilla: 1 }, join(dir, 'f2.png')), SinPermisoDeGasto);
  assert.equal(llamadas.length, 0, 'ni una llamada salió');
  assert.equal(leidas, 0, 'ni una llave se leyó');
});

test('la bandera es el valor exacto; cualquier otro es dry-run', () => {
  assert.equal(gastoAutorizado({ [VARIABLE_GASTO]: VALOR_GASTO }), true);
  for (const v of ['1', 'si', 'true', `${VALOR_GASTO} `, '']) assert.equal(gastoAutorizado({ [VARIABLE_GASTO]: v }), false, JSON.stringify(v));
  const p = proveedoresDe({ BANCO_VIDEO_PROVEEDORES: 'reales' }, MOTORES, temporal());
  assert.equal(p.modo, 'reales');
});

test('la simulación no puede salir de 127.0.0.1 aunque le pasen una URL de verdad', async () => {
  const { f, llamadas } = espia();
  const red = creaRedLocal({ fetch: f });
  await assert.rejects(red.pide('RunPod', 'https://api.runpod.io/v2/pods'), FueraDeLaMaquina);
  await assert.rejects(red.pide('x', 'http://127.0.0.1.evil.example/'), FueraDeLaMaquina);
  await red.pide('local', 'http://127.0.0.1:9/salud');
  assert.equal(llamadas.length, 1);
});

test('siembra RF-39: si la GPU solo está en Community Cloud, no se crea nada y se avisa', async () => {
  const { f, llamadas } = espia([() => Response.json({ data: { gpuTypes: [{ id: 'NVIDIA H100 NVL', secureCloud: false, communityCloud: true }] } })]);
  const nube = nubeRunpod({ red: creaRed({ gasto: true, fetch: f }), llave: () => 'k', tokenPod: 't', puertoPod: 8000, imagen: 'img', volumenGb: 200 });
  await assert.rejects(nube.crea({ nombre: 'banco', gpu: 'NVIDIA H100 NVL', env: {} }), (e: Error) => e instanceof SoloCommunity && /solo en Community/.test(e.message));
  assert.equal(llamadas.length, 1, 'solo se preguntó la disponibilidad');
  assert.ok(!llamadas.some((l) => l.metodo === 'POST' && l.url.endsWith('/pods')));
});

test('siembra RF-39: un pod que sale fuera de SECURE se termina en el acto', async () => {
  const { f, llamadas } = espia([
    () => Response.json({ data: { gpuTypes: [{ secureCloud: true, communityCloud: true }] } }),
    () => Response.json({ id: 'pod-1', cloud: 'COMMUNITY' }),
    () => new Response(null, { status: 204 }),
  ]);
  const nube = nubeRunpod({ red: creaRed({ gasto: true, fetch: f }), llave: () => 'k', tokenPod: 't', puertoPod: 8000, imagen: 'img', volumenGb: 200 });
  await assert.rejects(nube.crea({ nombre: 'banco', gpu: 'NVIDIA H100 NVL', env: {} }), SoloCommunity);
  assert.equal(JSON.parse(llamadas[1]!.cuerpo).cloud, 'SECURE', 'se pidió SECURE');
  assert.match(llamadas[2]!.url, /\/pods\/pod-1\/action$/);
  assert.equal(JSON.parse(llamadas[2]!.cuerpo).action, 'terminate');
});

test('una llave se confirma enmascarada: presente y su largo, nunca el valor', () => {
  assert.equal(enmascara('abcdef'), 'presente (6 caracteres)');
  assert.equal(enmascara(undefined), 'ausente');
});
