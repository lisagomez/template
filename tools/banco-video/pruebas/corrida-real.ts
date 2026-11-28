/**
 * La corrida real (TAR-13) sin encender nada: la vida del pod por GPU, su entorno, que el vigilante no
 * herede los tokens, los plazos del conductor, y que los comandos no creen nada (ni el archivo del token) si
 * falta una llave, la lista o el pod.
 */
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { PROGRAMA_ARRANQUE, VIDA_MAX_H_POR_OMISION, cargaConfigPod, envCorrida, paqueteDelPod, plazosCorrida, vidaMaxH } from '../dist/index.js';
import { CONFIG, MOTORES, temporal } from './_ayuda.ts';
import { DIR_POD, binFalso } from './_pod.ts';

const RUTA_PLAN = join(CONFIG, 'pod.json');
const BIN = fileURLToPath(new URL('../bin/banco-video.ts', import.meta.url));

test('la vida del pod: en la H100 PCIe que eligió el laboratorio, las 8 h del C3; las 10.5 h solo valen en la A100', () => {
  assert.equal(MOTORES.gpu.tipo, 'NVIDIA H100 PCIe');
  assert.equal(vidaMaxH(MOTORES), VIDA_MAX_H_POR_OMISION);
  assert.equal(vidaMaxH({ ...MOTORES, gpu: { ...MOTORES.gpu, tipo: 'NVIDIA A100-SXM4-80GB' } }), 10.5, 'el límite solo vale para su GPU');
  assert.throws(() => vidaMaxH({ ...MOTORES, gpu: { ...MOTORES.gpu, vida_max_h: { [MOTORES.gpu.tipo]: 0 } } as typeof MOTORES.gpu }), /fuera de rango/);
});

test('el entorno del pod de la corrida: se prepara, lleva los dos tokens y la vida en segundos; sin token de HF no se arma', () => {
  const p = paqueteDelPod(DIR_POD, RUTA_PLAN);
  const env = envCorrida(p, 8000, { tokenPod: 'a'.repeat(64), tokenHf: 'hf_prueba', vidaMaxH: 10.5 });
  assert.equal(env.VIGILANTE_VIDA_MAX_S, '37800');
  assert.equal(env.HF_TOKEN, 'hf_prueba');
  assert.equal(env.BANCO_CODIGO_SHA256, p.huella);
  assert.equal('BANCO_PREPARA' in env, false, 'la corrida sí se prepara');
  assert.throws(() => envCorrida(p, 8000, { tokenPod: 'a'.repeat(64), tokenHf: '', vidaMaxH: 10.5 }), /Hugging Face/);
});

test('el vigilante arranca sin el token del banco ni el de Hugging Face, y con su vida máxima', async () => {
  const dir = temporal('banco-corrida-');
  const p = paqueteDelPod(DIR_POD, RUTA_PLAN);
  const env = { ...envCorrida(p, 0, { tokenPod: randomBytes(32).toString('hex'), tokenHf: 'hf_no_es_real', vidaMaxH: 10.5 }), BANCO_PREPARA: 'no' };
  const proc = spawn('/bin/bash', ['-c', PROGRAMA_ARRANQUE], {
    detached: true, stdio: 'ignore',
    env: { NODE_ENV: 'test', PATH: `${binFalso(dir)}:/usr/bin:/bin`, ...env, BANCO_RAIZ: join(dir, 'workspace'), BANCO_CODIGO_DIR: join(dir, 'opt-banco'), BANCO_HOST: '127.0.0.1', BANCO_PUERTO: '0', RUNPOD_POD_ID: 'pod-prueba', VIGILANTE_PAUSA_S: '1' },
  });
  /** El entorno con el que arrancó el proceso del vigilante, de /proc (lo que heredó, no lo que hizo después). */
  const delVigilante = (): string | null => {
    for (const pid of readdirSync('/proc').filter((x) => /^\d+$/.test(x))) {
      try {
        if (readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes(join(dir, 'opt-banco', 'vigilante.py'))) return readFileSync(`/proc/${pid}/environ`, 'utf8');
      } catch { /* el proceso ya no está */ }
    }
    return null;
  };
  try {
    let entorno = delVigilante();
    for (let i = 0; i < 200 && entorno === null; i += 1) {
      await new Promise((r) => { setTimeout(r, 50); });
      entorno = delVigilante();
    }
    assert.ok(entorno !== null, 'el vigilante arrancó');
    const vars = new Set(entorno.split('\0').map((v) => v.split('=')[0]));
    assert.equal(vars.has('HF_TOKEN'), false, 'el token de HF no llega al vigilante');
    assert.equal(vars.has('BANCO_TOKEN'), false, 'el token del banco tampoco');
    assert.ok(entorno.includes('VIGILANTE_VIDA_MAX_S=37800'));
  } finally { process.kill(-proc.pid!, 'SIGKILL'); }
});

test('B1 y B2: el conductor no corta antes que el servidor del pod; una toma cubre sus dos intentos (RF-17)', () => {
  const plazos = cargaConfigPod(RUTA_PLAN).plazos;
  const p = plazosCorrida(plazos);
  const servidorS = plazos.carga_s + plazos.genera_s;
  assert.ok(p.intentoMs > servidorS * 1000, `un intento (${p.intentoMs} ms) dura más que carga + generación en el pod (${servidorS} s)`);
  assert.ok(p.tomaMs > 2 * p.intentoMs, 'una toma cabe con su reintento');
  assert.deepEqual(p, { intentoMs: 4_800_000, tomaMs: 10_200_000 }, 'con los plazos de config/pod.json: 80 min y 170 min');
});

const sin = (o: Record<string, string>, clave: string) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== clave));

function corrida(raiz: string, env: Record<string, string>) {
  const r = spawnSync(process.execPath, [BIN, 'corrida', '--gasto', '--raiz', raiz], { env: { NODE_ENV: 'test', PATH: '/usr/bin:/bin', ...env }, encoding: 'utf8', timeout: 60_000 });
  return `${r.stdout}${r.stderr}`;
}

test('siembra: sin la lista, sin una llave o con una llave legible por otros, el comando no crea nada', () => {
  const raiz = temporal('banco-corrida-');
  const llave = (n: string, modo = 0o600) => { const f = join(raiz, n); writeFileSync(f, `valor-de-prueba-${n}`, { mode: modo }); return f; };
  assert.match(corrida(raiz, {}), /no hay lista encargada/);
  writeFileSync(join(raiz, 'lista-encargada.json'), JSON.stringify({ task_id: 'lista-prueba', estado: 'aprobada', huella: 'sha256:x', dir: 'x' }));
  const todas = { BANCO_VIDEO_LLAVE_RUNPOD: llave('runpod'), BANCO_VIDEO_LLAVE_HF: llave('hf'), BANCO_VIDEO_LLAVE_CF: llave('cf'), BANCO_VIDEO_CF_CUENTA: 'cuenta-de-prueba' };
  assert.match(corrida(raiz, sin(todas, 'BANCO_VIDEO_LLAVE_HF')), /falta la llave de Hugging Face/);
  assert.match(corrida(raiz, { ...todas, BANCO_VIDEO_LLAVE_CF: llave('cf-abierta', 0o644) }), /Cloudflare la pueden leer otros usuarios/);
  const salida = corrida(raiz, sin(todas, 'BANCO_VIDEO_CF_CUENTA'));
  assert.match(salida, /falta BANCO_VIDEO_CF_CUENTA/);
  assert.doesNotMatch(salida, /valor-de-prueba/, 'ninguna llave se imprime');
  assert.equal(existsSync(join(raiz, 'estado', 'token-pod')), false, 'ni el token del pod llegó a escribirse');
});

test('siembra: la limpieza aparte no llama a nada sin --gasto, ni sin un pod anotado', () => {
  const raiz = temporal('banco-limpieza-');
  const corre = (args: string[]) => { const r = spawnSync(process.execPath, [BIN, 'limpieza', ...args, '--raiz', raiz], { env: { NODE_ENV: 'test', PATH: '/usr/bin:/bin' }, encoding: 'utf8', timeout: 60_000 }); return `${r.stdout}${r.stderr}`; };
  assert.match(corre([]), /pásale --gasto/);
  assert.match(corre(['--gasto']), /no hay pod anotado/);
});

test('siembra: la sonda de la referencia no llama a nada sin --gasto, ni sin la lista aprobada', () => {
  const raiz = temporal('banco-sonda-ref-');
  const corre = (args: string[]) => { const r = spawnSync(process.execPath, [BIN, 'sonda-referencia', ...args, '--raiz', raiz], { env: { NODE_ENV: 'test', PATH: '/usr/bin:/bin' }, encoding: 'utf8', timeout: 60_000 }); return `${r.stdout}${r.stderr}`; };
  assert.match(corre([]), /cobra .*pásale --gasto/);
  assert.match(corre(['--gasto']), /no hay lista encargada/);
  assert.equal(existsSync(join(raiz, 'sonda')), false, 'no se creó nada');
});
