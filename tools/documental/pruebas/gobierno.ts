/** Gobierno: tope de gasto fail-closed, aprobación solo humana por huella, credenciales y licencias. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AprobacionNoHumana, TopeExcedido, decide, estadoDeGasto, exigeMargen, reglasDelSupervisor, vigente, type Gasto } from '../dist/index.js';
import { creaAlmacen, huella, pide } from '../dist/node/index.js';

const gasto = (costoUsd: number | null, estimadoUsd = 0.5): Gasto => ({ clase: 'x', modelo: 'm', costoUsd, estimadoUsd, cuando: '' });

test('SABOTAJE tope de gasto: la llamada que lo pasaría no se hace (y lo desconocido cuenta como lo peor)', () => {
  assert.throws(() => exigeMargen([gasto(4.6)], 5, 0.5), TopeExcedido);
  assert.throws(() => exigeMargen([gasto(null, 4.8)], 5, 0.3), TopeExcedido, 'sin coste, cuenta su estimación');
  assert.doesNotThrow(() => exigeMargen([gasto(1)], 5, 0.5));
  const e = estadoDeGasto([gasto(4.1), gasto(null, 0.1)], 5);
  assert.equal(e.aviso, true);
  assert.equal(e.filasSinCosto, 1);
});

test('SABOTAJE el cliente de modelos no llama si el tope no alcanza, y la caché no vuelve a cobrar', async () => {
  const cache = await mkdtemp(join(tmpdir(), 'doc-llm-'));
  let llamadas = 0;
  const falso = (async () => { llamadas++; return new Response(JSON.stringify({ usage: { cost: 0.01, prompt_tokens: 10, completion_tokens: 5 }, choices: [{ message: { content: '{"ok":true}' } }] })); }) as typeof fetch;
  const gastos: Gasto[] = [gasto(4.99)];
  const p = { clase: 'guion-de-video', modelo: 'm', precio: { entrada: 2, salida: 10 }, sistema: 's', usuario: 'u', maxTokens: 1000 };
  await assert.rejects(pide({ llave: 'k', cache, topeUsd: 5, gastos, fetch: falso }, p), TopeExcedido);
  assert.equal(llamadas, 0, 'fail-closed: no salió la petición');
  const g2: Gasto[] = [];
  await pide({ llave: 'k', cache, topeUsd: 5, gastos: g2, fetch: falso }, p);
  const r = await pide({ llave: 'k', cache, topeUsd: 5, gastos: g2, fetch: falso }, p);
  assert.equal(llamadas, 1);
  assert.equal(r.deCache, true);
  assert.equal(g2[1]!.costoUsd, 0);
  assert.equal(g2[1]!.deCacheUsd, 0.01);
});

test('SABOTAJE una credencial de agente o de servicio no aprueba; la huella exacta sí importa', () => {
  const h = huella('paquete');
  assert.throws(() => decide('agente', 'bot', 't', h, h, 'aprobado', 'ahora'), AprobacionNoHumana);
  assert.throws(() => decide('servicio', 'svc', 't', h, h, 'aprobado', 'ahora'), AprobacionNoHumana);
  assert.throws(() => decide('persona', 'ana', 't', h, huella('otro'), 'aprobado', 'ahora'), /huella/);
  const a = decide('persona', 'ana', 't', h, h, 'aprobado', 'ahora');
  assert.equal(vigente(a, h), true);
  assert.equal(vigente(a, huella('cambió un byte')), false);
});

test('almacén: credenciales por huella, revocación, y una aprobación que cae si cambia un byte del paquete', async () => {
  const base = await mkdtemp(join(tmpdir(), 'doc-alm-'));
  const a = creaAlmacen(base);
  const agente = await a.creaCredencial('hermes', 'agente');
  const persona = await a.creaCredencial('laboratorio', 'persona');
  assert.equal((await a.quien(agente.secreto))?.rol, 'agente');
  assert.equal(await a.quien('doc_ag_inventado'), null);
  await a.creaTarea('tarea-001', 'ctx', { tema: 'x' }, 'hermes');
  await a.estado('tarea-001', 'working');
  const paquete = join(a.carpetaDe('tarea-001'), 'paquete');
  await mkdir(paquete, { recursive: true });
  await writeFile(join(paquete, 'master.mp4'), 'video');
  const manifiesto = JSON.stringify({ archivos: [{ ruta: 'master.mp4', huella: huella('video') }] });
  await writeFile(join(paquete, 'manifiesto.json'), manifiesto);
  await a.estado('tarea-001', 'input-required');
  await assert.rejects(a.aprueba(agente.secreto, 'tarea-001', huella(manifiesto), 'aprobado'), AprobacionNoHumana);
  await writeFile(join(paquete, 'master.mp4'), 'video alterado');
  await assert.rejects(a.aprueba(persona.secreto, 'tarea-001', huella(manifiesto), 'aprobado'), /huella/);
  await writeFile(join(paquete, 'master.mp4'), 'video');
  const ap = await a.aprueba(persona.secreto, 'tarea-001', huella(manifiesto), 'aprobado');
  assert.equal(ap.persona, 'laboratorio');
  assert.equal((await a.lee('tarea-001'))?.estado, 'completed');
  await a.revoca(agente.huella);
  assert.equal(await a.quien(agente.secreto), null);
});

test('SABOTAJE asset sin licencia o sin huella: la regla del Supervisor lo marca', () => {
  const base = {
    formato: { ancho: 1920, alto: 1080, fps: 30, videoCodec: 'h264', audioCodec: 'aac', audioHz: 48000, pistasVideo: 1, pistasAudio: 1, duracion: 600 },
    sonoridad: { integradaLufs: -14, picoVerdaderoDbtp: -1.5 }, destellosPorSegundo: 0, sincroniaX: 2.5,
    rubrica: { duracionSeg: 600, prologoSeg: 36, capitulosPorHito: 6, contrapunto: true, palabras: 1450, palabrasPorMinuto: 145, escenas: 160, cambioVisualMedioSeg: 3.75, planoMasLargoSeg: 7.4, tiposDePlano: 9 },
    hallazgosExpediente: [], hallazgosGuion: [], hallazgosEscaleta: [], hallazgosPaquete: [], imagenes: [], gasto: estadoDeGasto([], 5),
    assets: [{ id: 'img01', ruta: 'x.png', huella: huella('x'), licencia: 'generada', origen: 'i' }],
  };
  assert.ok(reglasDelSupervisor(base).every((r) => r.ok), 'todo en regla');
  const malo = reglasDelSupervisor({ ...base, assets: [{ id: 'img02', ruta: 'y.png', huella: 'sha256:corta', licencia: '', origen: 'i' }] });
  assert.equal(malo.find((r) => r.id === 'R09-licencias')?.ok, false);
  const sinSincronia = reglasDelSupervisor({ ...base, sincroniaX: 1.4 });
  assert.equal(sinSincronia.find((r) => r.id === 'R12-sincronia')?.ok, false);
});
