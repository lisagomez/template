/**
 * El arranque del pod (TAR-11): el programa de `bash` que corre el contenedor, con el paquete real del
 * código del pod, en un directorio temporal. Desempaca solo con la huella correcta, levanta el
 * vigilante antes que el servidor, y el servidor repite la huella en `/salud`. Y el plan del pod
 * (`config/pod.json`) no se aparta de lo firmado en el gate 1 (`config/motores.json`).
 */
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { PROGRAMA_ARRANQUE, arranqueDelPod, cargaConfigPod, configPod, paqueteDelPod } from '../dist/index.js';
import { CONFIG, MOTORES, temporal } from './_ayuda.ts';
import { DIR_POD, binFalso } from './_pod.ts';

const RUTA_PLAN = join(CONFIG, 'pod.json');
const esperaArchivo = async (ruta: string, ms = 10_000) => {
  for (let t = 0; t < ms; t += 50) {
    if (existsSync(ruta) && readFileSync(ruta, 'utf8').includes('escuchando')) return readFileSync(ruta, 'utf8');
    await new Promise((r) => { setTimeout(r, 50); });
  }
  throw new Error(`nadie escribió en ${ruta}`);
};

function arranca(env: Record<string, string>): { proc: ChildProcess; dir: string; fin: Promise<number | null> } {
  const dir = temporal('banco-arranque-');
  const proc = spawn('/bin/bash', ['-c', PROGRAMA_ARRANQUE], {
    detached: true, stdio: 'ignore',
    env: {
      NODE_ENV: 'test', PATH: `${binFalso(dir)}:/usr/bin:/bin`, BANCO_RAIZ: join(dir, 'workspace'), BANCO_CODIGO_DIR: join(dir, 'opt-banco'), BANCO_HOST: '127.0.0.1',
      BANCO_PREPARA: 'no', RUNPOD_POD_ID: 'pod-prueba', VIGILANTE_PAUSA_S: '1', BANCO_TOKEN: randomBytes(32).toString('hex'), ...env,
    },
  });
  return { proc, dir, fin: new Promise((ok) => { proc.once('exit', ok); }) };
}

test('el contenedor desempaca el código con su huella, levanta el vigilante y deja al servidor diciendo esa huella', async () => {
  const p = paqueteDelPod(DIR_POD, RUTA_PLAN);
  const a = arranqueDelPod(p, 0);
  assert.deepEqual(a.entrypoint, ['/bin/bash', '-c']);
  const token = randomBytes(32).toString('hex');
  const { proc, dir } = arranca({ ...a.env, BANCO_TOKEN: token });
  try {
    const log = await esperaArchivo(join(dir, 'workspace', '.banco', 'servidor.log'));
    const puerto = (JSON.parse(log.split('\n').find((l) => l.includes('escuchando'))!) as { escuchando: number }).escuchando;
    for (const n of p.archivos) assert.equal(readFileSync(join(dir, 'opt-banco', n), 'utf8'), readFileSync(n === 'pod.json' ? RUTA_PLAN : join(DIR_POD, n), 'utf8'), n);
    let s: { fase?: string; codigo?: string; latido?: string | null } = {};
    for (let i = 0; i < 100 && !s.latido; i += 1) {
      s = (await (await fetch(`http://127.0.0.1:${puerto}/salud`, { headers: { authorization: `Bearer ${token}` } })).json()) as typeof s;
      await new Promise((r) => { setTimeout(r, 50); });
    }
    assert.equal(s.fase, 'en_espera');
    assert.equal(s.codigo, p.huella, 'el pod dice la huella del código que se le mandó');
    assert.ok(s.latido, 'el vigilante ya late');
  } finally { process.kill(-proc.pid!, 'SIGKILL'); }
});

test('siembra: con otra huella el contenedor no arranca, y no escribe ni una línea del código', async () => {
  const a = arranqueDelPod(paqueteDelPod(DIR_POD, RUTA_PLAN), 0);
  const { dir, fin } = arranca({ ...a.env, BANCO_CODIGO_SHA256: `sha256:${'0'.repeat(64)}` });
  assert.notEqual(await fin, 0);
  assert.equal(existsSync(join(dir, 'opt-banco', 'servidor.py')), false);
  assert.equal(existsSync(join(dir, 'workspace', '.banco', 'servidor.log')), false, 'ni el vigilante ni el servidor llegaron a arrancar');
});

test('el paquete cabe en el entorno del contenedor y en el cuerpo de POST /v2/pods (< 100 KB)', () => {
  const p = paqueteDelPod(DIR_POD, RUTA_PLAN);
  assert.ok(p.b64.length < 60_000, `${p.b64.length} bytes`);
  assert.ok(p.archivos.includes('servidor.py') && p.archivos.includes('vigilante.py') && p.archivos.includes('motores/wan.py') && p.archivos.includes('pod.json'));
});

const commit = (s: string) => /[0-9a-f]{40}/.exec(s)?.[0];

test('el plan del pod valida y no se aparta de lo firmado en motores.json: GPU, revisiones, commits y fps', () => {
  const plan = cargaConfigPod(RUTA_PLAN);
  const abiertos = MOTORES.motores.filter((m) => m.clase === 'abierto');
  assert.deepEqual(Object.keys(plan.motores).sort(), abiertos.map((m) => m.id).sort(), 'los mismos motores abiertos');
  const gits = plan.preparacion.filter((p) => p.tipo === 'git').map((p) => String((p as { commit?: string }).commit));
  for (const m of abiertos) {
    const def = m as typeof m & { pesos: string; codigo: string; fps: number };
    const pod = plan.motores[m.id]!;
    assert.equal(`${pod.pesos.repo}@${pod.pesos.revision}`, def.pesos, `${m.id}: los pesos firmados`);
    assert.ok(gits.includes(commit(def.codigo)!), `${m.id}: el código en el commit firmado (${def.codigo})`);
    assert.ok(Object.keys(pod.pesos.archivos).length > 0 && Object.values(pod.pesos.archivos).every((h) => h !== null), `${m.id}: cada archivo de pesos con la huella que publica su revisión`);
  }
  assert.equal(plan.motores['ltx-2.5']!.trabajador.args.fps, abiertos.find((m) => m.id === 'ltx-2.5')!.fps, 'los fps de LTX, los firmados');
  assert.equal(plan.motores['ltx-2.5']!.pesos.token, true, 'D-3: LTX-2.5 es de acceso restringido');
  assert.equal(plan.motores['wan-2.2']!.pesos.token, false, 'el token de HF no va a la descarga de Wan');
  assert.equal(configPod.safeParse({ ...plan, runpod: { ...plan.runpod, imagen: 'runpod/pytorch:latest' } }).success, false, 'siembra C1: la imagen por etiqueta no valida');
});
