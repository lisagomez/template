/**
 * El servidor del banco DENTRO del pod (TAR-11), el Python de `pod/`, contra el cliente de verdad
 * (`motorPod`, el mismo de la corrida) en 127.0.0.1: el protocolo, la actividad que lee el vigilante,
 * los segundos de GPU y la memoria, la huella de cada archivo de pesos (RF-10), el fotograma aprobado
 * (RF-38) y lo que la limpieza puede borrar. Sin GPU ni red: un `nvidia-smi` falso y el motor simulado.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { FalloProveedor, creaRedLocal, motorPod, sha256Archivo, type MotorVideo } from '../dist/index.js';
import { temporal } from './_ayuda.ts';
import { PESOS, levantaPod, type PodDePrueba } from './_pod.ts';

const fotograma = () => {
  const d = temporal('banco-fotograma-');
  const ruta = join(d, 'f.png');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0x336699:s=320x176', '-frames:v', '1', ruta]);
  return ruta;
};

const motor = (pod: PodDePrueba, id: string): MotorVideo => motorPod({ id, aceptaFotograma: true, red: creaRedLocal(), base: () => pod.base, token: () => pod.token, tarifaUsdS: () => 0.001, pausaMs: 50 });

async function pide(m: MotorVideo, motorId: string, f: string, prompt = 'una gota de tinta', destino = join(temporal('banco-clip-'), 'clip.mp4')) {
  const r = await m.genera({
    taskId: 't-1', intento: 1, toma: { escena: 'e01', formato: 'h', motor: motorId }, prompt, fotograma: { ruta: f, sha256: await sha256Archivo(f) },
    ancho: 320, alto: 176, duracionS: 1, semilla: 7, parametros: { cuadros: motorId === 'wan-2.2' ? 16 : 24 },
  }, destino);
  return { r, destino };
}

const ultimoTrabajo = async (pod: PodDePrueba, id: string) => (await (await pod.pide(`/trabajos/${id}`)).json()) as Record<string, unknown>;

test('prepara: cada archivo de pesos con su huella verificada, y el token de HF solo en la descarga que lo pide', async () => {
  const pod = await levantaPod();
  try {
    const s = await pod.espera('listo');
    const pesos = s.pesos as { ruta: string; sha256: string; esperada: string }[];
    assert.deepEqual(pesos.map((p) => p.ruta).sort(), ['pesos/ltx-2.5/transformador.safetensors', 'pesos/wan-2.2/config.json', 'pesos/wan-2.2/modelo.bin']);
    for (const p of pesos) assert.match(p.sha256, /^sha256:[0-9a-f]{64}$/, `${p.ruta}: la SHA-256 se mide siempre, también donde se compara un blob de git`);
    assert.equal(pesos.find((p) => p.ruta.endsWith('config.json'))!.esperada.startsWith('gitblob:'), true);
    assert.deepEqual((s.entornos as Record<string, { paquetes: string[] }>)['wan-2.2']!.paquetes, ['simulado==1.0']);
    assert.equal(s.codigo, 'sha256:prueba');
    assert.match(String((s.pasos as Record<string, string>).huellas), /3 archivos verificados/);
  } finally { pod.cierra(); }
});

test('siembra RF-10: un archivo de pesos que no es el de su revisión deja el pod en error, y no acepta clips', async () => {
  const pod = await levantaPod({ malo: true });
  try {
    const s = await pod.espera('error');
    assert.match(String(s.motivo), /RF-10: wan-2\.2\/modelo\.bin no coincide con su revisión/);
    const r = await pod.pide('/trabajos', { method: 'POST', body: '{}', headers: { 'content-type': 'application/json' } });
    assert.ok([400, 409].includes(r.status));
  } finally { pod.cierra(); }
});

test('el cliente de verdad genera, trae y verifica el clip; GPU y memoria del muestreo; la carga va aparte y no se repite', async () => {
  const pod = await levantaPod();
  try {
    await pod.espera('listo');
    const f = fotograma();
    const { r, destino } = await pide(motor(pod, 'wan-2.2'), 'wan-2.2', f);
    assert.equal(r.sha256Origen, await sha256Archivo(destino), 'el clip traído tiene la huella de origen');
    assert.equal(r.vramMaxMb, 12000);
    assert.ok(r.gpuSegundos !== null && r.gpuSegundos > 0, `segundos de GPU: ${r.gpuSegundos}`);
    assert.equal(r.costo.origen, 'tarifa');
    assert.equal(r.parametrosEfectivos?.imagen_bytes, readFileSync(f).length, 'el motor recibió el fotograma, entero');
    const primero = await ultimoTrabajo(pod, r.refOrigen!);
    assert.ok(Number(primero.carga_s) >= 0.3, 'la primera vez carga');
    assert.ok(Number(primero.pared_s) < Number(primero.carga_s) + 30);
    const otra = await pide(motor(pod, 'wan-2.2'), 'wan-2.2', f);
    assert.equal((await ultimoTrabajo(pod, otra.r.refOrigen!)).carga_s, 0, 'el mismo motor ya estaba cargado');
    const ltx = await pide(motor(pod, 'ltx-2.5'), 'ltx-2.5', f);
    assert.ok(Number((await ultimoTrabajo(pod, ltx.r.refOrigen!)).carga_s) >= 0.3, 'cambiar de motor cuesta una carga');
    const act = JSON.parse(readFileSync(join(pod.raiz, '.banco', 'actividad.json'), 'utf8')) as { en_curso: boolean };
    assert.equal(act.en_curso, false, 'sin clip en curso, el vigilante empieza a contar');
  } finally { pod.cierra(); }
});

test('el reloj de «clip colgado» vuelve a empezar al terminar la carga del motor, y /salud suma las cargas', async () => {
  const pod = await levantaPod();
  try {
    await pod.espera('listo');
    assert.equal((await pod.salud()).cargas_s, 0);
    const vistos = new Set<string>();
    let sigue = true;
    const mira = (async () => {
      while (sigue) {
        const s = await pod.salud();
        if (s.en_curso === true && typeof s.ultima === 'string') vistos.add(s.ultima);
        await new Promise((r) => { setTimeout(r, 20); });
      }
    })();
    await pide(motor(pod, 'wan-2.2'), 'wan-2.2', fotograma());
    sigue = false;
    await mira;
    const marcas = [...vistos].map((v) => Date.parse(v)).sort((a, b) => a - b);
    assert.ok(marcas.length >= 2, `con el clip en curso, la actividad se marcó al encargarlo y al terminar de cargar: ${[...vistos].join(', ')}`);
    assert.ok(marcas.at(-1)! - marcas[0]! >= 250, 'la segunda marca llega después de la carga (0.3 s)');
    const salud = await pod.salud();
    assert.ok(Number(salud.cargas_s) >= 0.3 && salud.residentes === false, `cargas_s ${String(salud.cargas_s)}`);
  } finally { pod.cierra(); }
});

test('alternativa 1: con la RAM que pide el plan, los dos motores se quedan cargados y volver a uno no cuesta otra carga', async () => {
  const pod = await levantaPod({ residentes: 160, env: { BANCO_RAM_GB: '188' } });
  try {
    const s = await pod.espera('listo');
    assert.equal(s.residentes, true);
    const f = fotograma();
    await pide(motor(pod, 'wan-2.2'), 'wan-2.2', f);
    await pide(motor(pod, 'ltx-2.5'), 'ltx-2.5', f);
    const otra = await pide(motor(pod, 'wan-2.2'), 'wan-2.2', f);
    assert.equal((await ultimoTrabajo(pod, otra.r.refOrigen!)).carga_s, 0, 'Wan seguía cargado');
    assert.deepEqual((await pod.salud()).cargados, ['ltx-2.5', 'wan-2.2']);
    const oom = await pide(motor(pod, 'ltx-2.5'), 'ltx-2.5', f, 'una gota #oom').catch((e: unknown) => e);
    assert.ok(oom instanceof Error && /no cabe/.test(oom.message));
    assert.deepEqual((await pod.salud()).cargados, ['ltx-2.5'], 'si no cabe, los otros se cierran antes del reintento');
  } finally { pod.cierra(); }
});

test('siembra alternativa 1: con menos RAM que la del plan, un motor a la vez, como antes', async () => {
  const pod = await levantaPod({ residentes: 160, env: { BANCO_RAM_GB: '125' } });
  try {
    assert.equal((await pod.espera('listo')).residentes, false);
    const f = fotograma();
    await pide(motor(pod, 'wan-2.2'), 'wan-2.2', f);
    await pide(motor(pod, 'ltx-2.5'), 'ltx-2.5', f);
    assert.deepEqual((await pod.salud()).cargados, ['ltx-2.5'], 'al cambiar de motor, el otro se cerró');
  } finally { pod.cierra(); }
});

test('alternativa 2: los pesos marcados en paralelo bajan mientras siguen los otros pasos, y las huellas esperan a todos', async () => {
  const pod = await levantaPod({ paralelo: true });
  try {
    const s = await pod.espera('listo');
    assert.equal((s.pasos as Record<string, string>)['pesos-wan'], 'bajados', 'terminó gracias a la marca de un paso posterior: corrió en paralelo');
    assert.equal((s.pesos as unknown[]).length, 3, 'las huellas se midieron con todos los pesos ya bajados');
  } finally { pod.cierra(); }
});

test('siembra RF-38: un fotograma con otra huella se rechaza antes de tocar el motor', async () => {
  const pod = await levantaPod();
  try {
    await pod.espera('listo');
    const f = fotograma();
    const m = motor(pod, 'wan-2.2');
    const p = { taskId: 't-2', intento: 1, toma: { escena: 'e01', formato: 'h' as const, motor: 'wan-2.2' }, prompt: 'x', fotograma: { ruta: f, sha256: `sha256:${'0'.repeat(64)}` }, ancho: 320, alto: 176, duracionS: 1, semilla: 1, parametros: {} };
    await assert.rejects(m.genera(p, join(temporal(), 'c.mp4')), (e: Error) => e instanceof FalloProveedor && /rechazó el trabajo \(400\)/.test(e.message));
    assert.equal((await pod.salud()).motor_cargado, null, 'ningún motor se cargó');
  } finally { pod.cierra(); }
});

test('siembra RF-23: sin un vigilante que diga que puede apagar, el pod no prepara nada (no baja un peso)', async () => {
  for (const [sonda, motivo] of [[null, /no dijo si puede apagar/], [{ ok: false, falta: ['runpodctl'] }, /falta runpodctl/]] as const) {
    const pod = await levantaPod({ sonda, env: { BANCO_ESPERA_VIGILANTE_S: '1' } });
    try {
      const s = await pod.espera('error');
      assert.match(String(s.motivo), motivo);
      assert.match(String(s.motivo), /RF-23/);
      assert.deepEqual(s.pasos, {}, 'ningún paso de la preparación corrió');
      assert.equal(existsSync(join(pod.raiz, 'pesos')), false);
    } finally { pod.cierra(); }
  }
});

test('siembra: sin el token de la corrida, ni la salud (401)', async () => {
  const pod = await levantaPod({ prepara: false });
  try {
    for (const ruta of ['/salud', '/archivos', '/trabajos/job-000000000000']) {
      assert.equal((await pod.pide(ruta, {}, 'otro-token-de-treinta-y-dos-caracteres!!')).status, 401, ruta);
      assert.equal((await fetch(`${pod.base}${ruta}`)).status, 401, `${ruta} sin cabecera`);
    }
  } finally { pod.cierra(); }
});

test('sin preparar (el simulacro del vigilante) no acepta clips', async () => {
  const pod = await levantaPod({ prepara: false });
  try {
    assert.equal((await pod.salud()).fase, 'en_espera');
    const f = fotograma();
    await assert.rejects(pide(motor(pod, 'wan-2.2'), 'wan-2.2', f), (e: Error) => /rechazó el trabajo \(409\)/.test(e.message));
  } finally { pod.cierra(); }
});

test('un error de memoria es «no cabe» y falla con sus segundos; un motor que muere se reemplaza en el clip siguiente', async () => {
  const pod = await levantaPod();
  try {
    await pod.espera('listo');
    const f = fotograma();
    const m = motor(pod, 'ltx-2.5');
    await assert.rejects(pide(m, 'ltx-2.5', f, 'una escena #oom'), (e: Error) => e instanceof FalloProveedor && /no cabe/.test(e.message) && e.costo.origen === 'tarifa');
    await assert.rejects(pide(m, 'ltx-2.5', f, 'una escena #muere'), (e: Error) => e instanceof FalloProveedor && /terminó/.test(e.message));
    const ok = await pide(m, 'ltx-2.5', f);
    assert.ok(Number((await ultimoTrabajo(pod, ok.r.refOrigen!)).carga_s) > 0, 'otro proceso, cargado de nuevo');
    const clips = ((await (await pod.pide('/archivos')).json()) as { clase: string }[]).filter((a) => a.clase === 'clip');
    assert.equal(clips.length, 1, 'los intentos fallidos no dejan clips a medias en el pod');
  } finally { pod.cierra(); }
});

test('archivos: pesos con la huella medida y clips con la suya; solo se borra dentro de pesos/ y clips/', async () => {
  const pod = await levantaPod();
  try {
    await pod.espera('listo');
    const { r } = await pide(motor(pod, 'wan-2.2'), 'wan-2.2', fotograma());
    const lista = (await (await pod.pide('/archivos')).json()) as { ruta: string; sha256: string | null; clase: string }[];
    assert.equal(lista.filter((a) => a.clase === 'pesos').length, 3);
    assert.ok(lista.filter((a) => a.clase === 'pesos').every((a) => a.sha256?.startsWith('sha256:')));
    assert.deepEqual(lista.filter((a) => a.clase === 'clip').map((a) => [a.ruta, a.sha256]), [[`clips/${r.refOrigen}.mp4`, r.sha256Origen]]);
    const borra = (ruta: string) => pod.pide(`/archivos?ruta=${encodeURIComponent(ruta)}`, { method: 'DELETE' });
    for (const malo of ['../.banco/pesos.json', 'pesos/../.banco/pesos.json', '.banco/actividad.json', 'clips', '/etc/passwd']) assert.equal((await borra(malo)).status, 400, malo);
    assert.ok(existsSync(join(pod.raiz, '.banco', 'pesos.json')));
    assert.equal((await borra(`clips/${r.refOrigen}.mp4`)).status, 204);
    assert.equal((await borra('pesos/wan-2.2/modelo.bin')).status, 204);
    assert.equal((await borra('pesos/wan-2.2/modelo.bin')).status, 404);
    assert.equal(((await (await pod.pide('/archivos')).json()) as unknown[]).length, 2);
  } finally { pod.cierra(); }
});

test('un pod que se reinicia no repite lo hecho; un archivo de pesos que cambió después se vuelve a medir y se caza', async () => {
  const primero = await levantaPod();
  await primero.espera('listo');
  primero.cierra();
  const segundo = await levantaPod({ dir: primero.dir });
  try {
    const pasos = (await segundo.espera('listo')).pasos as Record<string, string>;
    assert.equal(pasos.entorno, 'ya estaba');
    assert.match(pasos['pesos-wan'] ?? '', /ya estaban/);
  } finally { segundo.cierra(); }
  // Cambió en el volumen, y lo que se vuelve a bajar tampoco es lo de su revisión: no queda listo.
  for (const d of [join(primero.raiz, 'pesos', 'wan-2.2'), join(primero.dir, 'origen', 'wan')]) writeFileSync(join(d, 'modelo.bin'), `${PESOS.wan['modelo.bin']} cambiado`);
  const tercero = await levantaPod({ dir: primero.dir });
  try {
    assert.match(String((await tercero.espera('error')).motivo), /RF-10: wan-2\.2\/modelo\.bin no coincide/);
  } finally { tercero.cierra(); }
});
