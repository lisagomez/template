/**
 * El simulacro del vigilante (TAR-12) sin GPU: una nube falsa «crea» el pod corriendo aquí el programa de
 * arranque real, con el paquete real y el entorno que arma `envSimulacro`. El vigilante de verdad apaga con
 * un `runpodctl` falso, y la nube da el pod por apagado cuando ese `runpodctl` recibió `pod stop <id>`.
 */
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { LibroDeGasto } from '../../trio/dist/index.js';
import { PROGRAMA_ARRANQUE, SimulacroFallido, creaRedLocal, envSimulacro, paqueteDelPod, quienApago, simulacro, type EstadoPod, type LineaRegistro, type NubeGpu, type OpcionesSimulacro } from '../dist/index.js';
import { CONFIG, temporal } from './_ayuda.ts';
import { DIR_POD, binFalso } from './_pod.ts';

const RUTA_PLAN = join(CONFIG, 'pod.json');
const ID = 'pod-simulacro-1';

function nubeLocal(dir: string, o: { runpodctlFalla?: boolean } = {}) {
  const llamadas: string[] = [];
  let proc: ChildProcess | null = null;
  let estado: EstadoPod = 'creando';
  let pidioStop: number | null = null;
  const salida: LineaRegistro[] = [];
  const bin = binFalso(dir);
  if (o.runpodctlFalla) {
    writeFileSync(join(bin, 'runpodctl'), '#!/bin/sh\necho "sin permiso" >&2\nexit 1\n');
    chmodSync(join(bin, 'runpodctl'), 0o755);
  }
  const detiene = () => { if (proc?.pid) { try { process.kill(-proc.pid, 'SIGKILL'); } catch { /* ya no estaba */ } } };
  const nube: NubeGpu = {
    disponibilidad: async () => ({ secure: true, community: false, existencias: 'HIGH', tarifaUsdHora: 2.19 }),
    async crea({ nombre, gpu, env }) {
      llamadas.push(`crea ${nombre}`);
      proc = spawn('/bin/bash', ['-c', PROGRAMA_ARRANQUE], {
        detached: true, stdio: ['ignore', 'pipe', 'pipe'],
        env: { NODE_ENV: 'test', PATH: `${bin}:/usr/bin:/bin`, ...env, BANCO_RAIZ: join(dir, 'workspace'), BANCO_CODIGO_DIR: join(dir, 'opt-banco'), BANCO_HOST: '127.0.0.1', BANCO_PUERTO: '0', RUNPOD_POD_ID: ID },
      });
      for (const s of [proc.stdout!, proc.stderr!]) {
        s.on('data', (d: Buffer) => { for (const l of d.toString().split('\n').filter(Boolean)) salida.push({ ts: new Date().toISOString(), fuente: 'container', linea: l }); });
      }
      estado = 'encendido';
      return { id: ID, nube: 'SECURE', gpu, tarifaUsdHora: 2.19 };
    },
    async estado() {
      const rp = join(dir, 'runpodctl.txt');
      if (estado === 'encendido' && pidioStop === null && existsSync(rp) && readFileSync(rp, 'utf8').includes(`pod stop ${ID}`)) pidioStop = Date.now();
      if (estado === 'encendido' && pidioStop !== null && Date.now() - pidioStop > 300) { detiene(); estado = 'apagado'; } // la nube tarda un poco en parar el contenedor
      return estado;
    },
    async apaga() { llamadas.push('apaga'); detiene(); estado = 'apagado'; },
    async borra() { llamadas.push('borra'); detiene(); estado = 'borrado'; },
    archivos: async () => [],
    borraArchivo: async () => {},
    cobrado: async () => null,
    inventario: async () => ({ pods: estado === 'borrado' ? 0 : 1, volumenes: 0 }),
    registro: async () => [...salida, { ts: new Date().toISOString(), fuente: 'system', linea: `start container rpa_${'x'.repeat(46)}` }],
  };
  /** El puerto lo elige el servidor (0): se lee de su log, como hace la prueba del arranque. */
  const base = () => {
    const log = join(dir, 'workspace', '.banco', 'servidor.log');
    const l = existsSync(log) ? readFileSync(log, 'utf8').split('\n').find((x) => x.includes('escuchando')) : undefined;
    return l ? `http://127.0.0.1:${(JSON.parse(l) as { escuchando: number }).escuchando}` : 'http://127.0.0.1:9';
  };
  return { nube, llamadas, base, detiene };
}

function prepara(o: { runpodctlFalla?: boolean; gastado?: number; codigo?: string; apagadoMaxS?: number } = {}) {
  const dir = temporal('banco-simulacro-');
  const n = nubeLocal(dir, o);
  const p = paqueteDelPod(DIR_POD, RUTA_PLAN);
  const token = randomBytes(32).toString('hex');
  const libro = new LibroDeGasto(join(dir, 'gasto.jsonl'));
  if (o.gastado) libro.anota({ cuando: new Date().toISOString(), inquilino: 'laboratorio', task_id: 'lista', intento: 1, clase: 'fotograma', modelo: 'x', uso: null, costoUsd: o.gastado, costoProveedorUsd: null, origen: 'registro_pasarela', ref: null });
  const avisos: string[] = [];
  const op: OpcionesSimulacro = {
    nube: n.nube, red: creaRedLocal(), gpu: 'NVIDIA A100-SXM4-80GB', nombre: 'banco-simulacro-prueba', prefijo: 'banco-simulacro',
    env: envSimulacro(p, 0, token, { umbralS: 2, pausaS: 1 }), tokenPod: token, codigo: o.codigo ?? p.huella, basePod: n.base,
    libro, dir: join(dir, 'simulacro'), estimadoUsd: 1, umbralS: 2, avisa: (m) => { avisos.push(m); }, pausaMs: 50, apagadoMaxS: o.apagadoMaxS ?? 20,
  };
  return { ...n, op, libro, dir, avisos };
}

test('el vigilante apaga solo el pod: el conductor no llama a stop, lo termina después, lo anota a tarifa y el inventario da 0', async () => {
  const s = prepara();
  try {
    const r = await simulacro(s.op);
    assert.equal(r.fallo, null, String(r.fallo));
    assert.equal(r.apagadoSolo, true);
    assert.equal(r.apagadoPorVigilante, 'confirmado', 'el registro del contenedor dice que apagó el vigilante, con runpodctl');
    assert.equal((r.vigilante as { sonda?: { ok?: boolean } } | null)?.sonda?.ok, true, 'la sonda del arranque llega por /salud');
    assert.deepEqual(s.llamadas, ['crea banco-simulacro-prueba', 'borra'], 'ni un stop del conductor');
    const guardado = readFileSync(join(s.dir, 'simulacro', 'registro.jsonl'), 'utf8');
    assert.match(guardado, /apagando/);
    assert.doesNotMatch(guardado, /rpa_x{10}/, 'un valor largo del registro del host no se guarda');
    assert.deepEqual(r.inventario, { pods: 0, volumenes: 0 });
    const f = s.libro.filas().find((x) => x.ref === ID);
    assert.ok(f && f.clase === 'gpu_sin_clip' && f.origen === 'tarifa' && typeof f.costoUsd === 'number', 'lo encendido cuenta para el tope');
    assert.equal((JSON.parse(readFileSync(join(s.dir, 'simulacro', 'simulacro.json'), 'utf8')) as { apagadoSolo: boolean }).apagadoSolo, true);
  } finally { s.detiene(); }
});

test('siembra: si el runpodctl del pod no apaga, el simulacro falla con lo que dijo el vigilante, y el conductor apaga y termina', async () => {
  const s = prepara({ runpodctlFalla: true, apagadoMaxS: 5 });
  try {
    const r = await simulacro(s.op);
    assert.equal(r.apagadoSolo, false);
    assert.match(r.fallo ?? '', /el vigilante no apagó el pod/);
    assert.match(String((r.vigilante as { accion?: string } | null)?.accion), /NO SE PUDO APAGAR/, '/salud trae lo que pasó al apagar');
    assert.equal(r.apagadoPorVigilante, 'no_pudo');
    assert.deepEqual(s.llamadas.slice(1), ['apaga', 'borra']);
    assert.ok(s.libro.filas().some((x) => x.ref === ID), 'también se anota');
  } finally { s.detiene(); }
});

test('siembra: un pod con otro código no cuenta como simulacro, y se apaga y se termina', async () => {
  const s = prepara({ codigo: `sha256:${'1'.repeat(64)}` });
  try {
    const r = await simulacro(s.op);
    assert.match(r.fallo ?? '', /otro código/);
    assert.deepEqual(s.llamadas.slice(1), ['apaga', 'borra']);
  } finally { s.detiene(); }
});

test('quién apagó, del registro: sin el «apagando» del vigilante no cuenta como suyo', () => {
  const c = (linea: string): LineaRegistro => ({ ts: '', fuente: 'container', linea });
  const apagando = c('{"cuando": "x", "apagando": "sin clip en curso hace 61 s"}');
  const hecho = c('{"cuando": "x", "apagar": true, "motivo": "m", "accion": "apagado con «runpodctl pod stop»"}');
  assert.equal(quienApago([apagando, hecho]).quien, 'confirmado');
  assert.equal(quienApago([apagando]).quien, 'anunciado', 'el contenedor paró durante la llamada');
  assert.equal(quienApago([c('{"apagar": false, "motivo": "sin clip en curso hace 50 s"}'), c('Traceback (most recent call last):')]).quien, 'no', 'una caída no es el vigilante');
  assert.equal(quienApago([{ ...hecho, fuente: 'system' }, { ...apagando, fuente: 'system' }]).quien, 'no', 'solo cuenta lo que dijo el contenedor');
});

test('siembra RF-22: sin margen para el simulacro no se crea nada', async () => {
  const s = prepara({ gastado: 24.5 });
  await assert.rejects(simulacro(s.op), (e: Error) => e instanceof SimulacroFallido && /RF-22/.test(e.message));
  assert.deepEqual(s.llamadas, []);
});
