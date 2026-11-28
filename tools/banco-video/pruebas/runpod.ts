/**
 * El adaptador de RunPod contra las formas de la API REST v2 (su especificación publicada,
 * `GET https://api.runpod.io/v2/openapi.json`, leída el 2026-11-27), con un `fetch` falso: ninguna
 * llamada sale. RF-39 (solo Secure), sin existencias no se crea nada, y el cuerpo de `POST /v2/pods`
 * lleva solo campos del esquema (que no admite campos de más).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SinExistencias, SoloCommunity, creaRed, cuerpoPod, nubeRunpod, type OpcionesRunpod } from '../dist/index.js';

const GPU = 'NVIDIA H100 NVL';

/** Un fetch que anota cada llamada y responde, en orden, lo que le digan. */
function espia(respuestas: (() => Response)[]) {
  const llamadas: { url: string; metodo: string; cuerpo: string }[] = [];
  const f = (async (url: string | URL | Request, init?: RequestInit) => {
    llamadas.push({ url: String(url), metodo: init?.method ?? 'GET', cuerpo: String(init?.body ?? '') });
    const r = respuestas[llamadas.length - 1];
    return r ? r() : new Response('{}', { status: 200 });
  }) as typeof fetch;
  return { f, llamadas };
}

const opciones = (f: typeof fetch, extra: Partial<OpcionesRunpod> = {}): OpcionesRunpod => ({
  red: creaRed({ gasto: true, fetch: f }), llave: () => 'k', tokenPod: 't', puertoPod: 8000, imagen: 'runpod/pytorch@sha256:abc', discoGb: 40, volumenGb: 260,
  cudaMinima: '13.2', ramMinimaGb: 128, arranque: { entrypoint: ['/bin/bash', '-c'], cmd: ['echo hola'] }, ...extra,
});

const catalogo = (g: Record<string, unknown>) => () => Response.json({ gpus: [{ id: 'NVIDIA A100-SXM4-80GB', secure: true, availability: 'MEDIUM' }, { id: GPU, ...g }] });

/** Todos los campos que admite el cuerpo de `POST /v2/pods` en la especificación v2 (sus `allOf`, aplanados el 2026-11-27). */
const CAMPOS_V2 = new Set(['args', 'cloud', 'cmd', 'cpu', 'dataCenterIds', 'disk', 'entrypoint', 'env', 'globalNetworking', 'gpu', 'image', 'mounts', 'name', 'ports', 'queue', 'registry', 'startJupyter', 'startSsh', 'templateId']);

test('la disponibilidad sale del catálogo REST (no de GraphQL), filtrada como se va a crear el pod', async () => {
  const { f, llamadas } = espia([catalogo({ secure: true, community: true, availability: 'HIGH', price: { secure: 3.19 } })]);
  const d = await nubeRunpod(opciones(f)).disponibilidad(GPU);
  assert.deepEqual(d, { secure: true, community: true, existencias: 'HIGH', tarifaUsdHora: 3.19 });
  const u = new URL(llamadas[0]!.url);
  assert.equal(u.pathname, '/v2/catalog/gpus');
  assert.deepEqual(Object.fromEntries(u.searchParams), { include: 'AVAILABILITY', product: 'POD', cloud: 'SECURE', minCudaVersion: '13.2', minRamPerGpu: '128' });
  assert.ok(!llamadas.some((l) => l.url.includes('graphql')), 'la llave no tiene GraphQL (401): no se usa');
});

test('siembra RF-39: si la GPU solo está en Community Cloud, no se crea nada y se avisa', async () => {
  const { f, llamadas } = espia([catalogo({ secure: false, community: true, availability: 'HIGH' })]);
  await assert.rejects(nubeRunpod(opciones(f)).crea({ nombre: 'banco', gpu: GPU, env: {} }), (e: Error) => e instanceof SoloCommunity && /solo en Community/.test(e.message));
  assert.equal(llamadas.length, 1, 'solo se preguntó la disponibilidad');
});

test('siembra: sin existencias en Secure (NONE) no se crea nada, y no se encola', async () => {
  const { f, llamadas } = espia([catalogo({ secure: true, community: true, availability: 'NONE' })]);
  await assert.rejects(nubeRunpod(opciones(f)).crea({ nombre: 'banco', gpu: GPU, env: {} }), (e: Error) => e instanceof SinExistencias && /NONE/.test(e.message));
  assert.equal(llamadas.length, 1, 'solo se preguntó la disponibilidad');
});

test('siembra RF-39: un pod que sale fuera de SECURE se termina en el acto', async () => {
  const { f, llamadas } = espia([
    catalogo({ secure: true, community: true, availability: 'HIGH' }),
    () => Response.json({ id: 'pod-1', cloud: 'COMMUNITY', cost: 3.19 }, { status: 201 }),
    () => new Response(null, { status: 204 }),
  ]);
  await assert.rejects(nubeRunpod(opciones(f)).crea({ nombre: 'banco', gpu: GPU, env: {} }), SoloCommunity);
  assert.equal(JSON.parse(llamadas[1]!.cuerpo).cloud, 'SECURE', 'se pidió SECURE');
  assert.match(llamadas[2]!.url, /\/v2\/pods\/pod-1\/action$/);
  assert.equal(JSON.parse(llamadas[2]!.cuerpo).action, 'terminate');
});

test('POST /v2/pods: solo campos del esquema v2; disco y volumen como los pide la API; la tarifa sale de `cost`', async () => {
  const { f, llamadas } = espia([
    catalogo({ secure: true, availability: 'LOW' }),
    () => Response.json({ id: 'pod-2', cloud: 'SECURE', cost: 3.19, status: 'PROVISIONING' }, { status: 201 }),
  ]);
  const p = await nubeRunpod(opciones(f)).crea({ nombre: 'banco-gpu', gpu: GPU, env: { BANCO_TOKEN: 'x' } });
  assert.deepEqual(p, { id: 'pod-2', nube: 'SECURE', gpu: GPU, tarifaUsdHora: 3.19 });
  const b = JSON.parse(llamadas[1]!.cuerpo) as Record<string, unknown>;
  const fuera = Object.keys(b).filter((k) => !CAMPOS_V2.has(k));
  assert.deepEqual(fuera, [], `campos que el esquema v2 rechaza: ${fuera.join(', ')}`);
  assert.equal('volumeInGb' in b, false, 'volumeInGb no existe en la v2');
  assert.equal('queue' in b, false, 'sin existencias no se encola: falla');
  assert.deepEqual(b.gpu, { id: GPU, count: 1, minCudaVersion: '13.2', minRamPerGpu: 128 });
  assert.equal(b.disk, 40);
  assert.deepEqual(b.mounts, { persistent: { size: 260, path: '/workspace' } });
  assert.deepEqual(b.ports, ['8000/http']);
  assert.deepEqual([b.entrypoint, b.cmd], [['/bin/bash', '-c'], ['echo hola']]);
});

test('el cuerpo sin arranque ni filtros no inventa campos', () => {
  const b = cuerpoPod(opciones(fetch, { cudaMinima: undefined, ramMinimaGb: undefined, arranque: undefined }), 'n', GPU, {});
  assert.deepEqual(b.gpu, { id: GPU, count: 1 });
  assert.equal('entrypoint' in b || 'cmd' in b, false);
});

test('estados, inventario y facturación con las formas v2 (listas paginadas, ERROR y TERMINATED)', async () => {
  const { f, llamadas } = espia([
    () => Response.json({ id: 'pod-3', status: 'ERROR' }),
    () => Response.json({ pods: [{ name: 'banco-gpu', status: 'EXITED' }, { name: 'banco-gpu', status: 'TERMINATED' }, { name: 'otro', status: 'RUNNING' }], pagination: {} }),
    () => Response.json({ networkVolumes: [], pagination: {} }),
    () => Response.json({ records: [{ totalAmount: 1.25 }, { totalAmount: 0.5 }] }),
  ]);
  const nube = nubeRunpod(opciones(f));
  assert.equal(await nube.estado('pod-3'), 'error');
  assert.deepEqual(await nube.inventario('banco'), { pods: 1, volumenes: 0 });
  assert.equal(await nube.cobrado('pod-3'), 1.75);
  assert.match(llamadas[3]!.url, /\/v2\/billing\/pods\?podId=pod-3&bucketSize=hour$/);
});

test('un rechazo de la API trae su motivo, y nunca la llave', async () => {
  const { f } = espia([catalogo({ secure: true, availability: 'HIGH' }), () => Response.json({ title: 'Conflict', detail: 'no capacity for NVIDIA H100 NVL' }, { status: 409 })]);
  await assert.rejects(nubeRunpod(opciones(f, { llave: () => 'llave-secreta' })).crea({ nombre: 'b', gpu: GPU, env: {} }), (e: Error) => /409.*no capacity/.test(e.message) && !e.message.includes('llave-secreta'));
});

test('el registro del pod sale del flujo SSE de /v2/pods/{id}/logs, que no se cierra solo: se lee hasta que se calla', async () => {
  const enc = new TextEncoder();
  let cancelado = false;
  const flujo = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(enc.encode('id: 1\ndata: {"ts":"2026-11-28T10:47:00Z","source":"container","line":"{\\"apagando\\": \\"m\\"}"}\n\nid: 2\ndata: {"ts":"2026-11-28T10:47:01Z","so'));
      c.enqueue(enc.encode('urce":"system","line":"stop container"}\n\n'));
    },
    cancel() { cancelado = true; },
  });
  const { f, llamadas } = espia([() => new Response(flujo, { status: 200, headers: { 'content-type': 'text/event-stream' } })]);
  const lineas = await nubeRunpod(opciones(f, { registroQuietoMs: 100 })).registro!('pod-1');
  assert.deepEqual(lineas, [{ ts: '2026-11-28T10:47:00Z', fuente: 'container', linea: '{"apagando": "m"}' }, { ts: '2026-11-28T10:47:01Z', fuente: 'system', linea: 'stop container' }]);
  assert.equal(new URL(llamadas[0]!.url).pathname, '/v2/pods/pod-1/logs');
  assert.ok(cancelado, 'la conexión no queda abierta');
});

test('un rechazo del registro trae el motivo de la API, sin la llave', async () => {
  const { f } = espia([() => new Response('{"detail":"api key does not grant pods:logs"}', { status: 403 })]);
  await assert.rejects(nubeRunpod(opciones(f, { llave: () => 'rpa_secreta' })).registro!('pod-1'), (e: Error) => /403: .*does not grant pods:logs/.test(e.message) && !e.message.includes('rpa_secreta'));
});
