/**
 * De punta a punta, en seco, lo que debe DETENER la prueba: el tope predictivo en tres procesos A2A,
 * el vigilante que apaga con el orquestador muerto y los proveedores reales sin la bandera de gasto.
 */
import assert from 'node:assert/strict';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import type { Laboratorio } from '../../trio/dist/a2a/index.js';
import { LibroDeGasto } from '../../trio/dist/index.js';
import {
  Registro, TOPE_USD, apruebaLista, armaInforme, cargaReglaSellada, corre, creaRedLocal, encargaLista, gastadoParaTope, leeSello,
  levantaCloudflareSimulado, levantaPodSimulado, nubeSimulada, rutasDe, traza, type CloudflareSimulado, type PodSimulado,
} from '../dist/index.js';
import { ESCENAS, ESTIMADOS, MOTORES, guionBase, levantaBanco, temporal } from './_ayuda.ts';

const VIGILANTE = fileURLToPath(new URL('../pod/vigilante.py', import.meta.url));
const TOKEN = 'otro-token-de-un-solo-uso';
// Wan a ~3 USD por clip (3385 s de pared a 3.19 USD/h): 25 USD no alcanzan para las 13 escenas.
const guion = guionBase({ motores: { ...guionBase().motores, 'wan-2.2': { fps: 16, audio: false, pared_s: 3385, gpu_s: 3300, vram_max_mb: 79_000 } } });

let raiz: string;
let lab: Laboratorio;
let pod: PodSimulado;
let cf: CloudflareSimulado;
let vigilante: ChildProcess;
const mensajes: string[] = [];

before(async () => {
  raiz = temporal('banco-tope-');
  pod = await levantaPodSimulado({ guion, dir: join(raiz, 'pod'), token: TOKEN, motores: ['wan-2.2', 'ltx-2.5'] });
  cf = await levantaCloudflareSimulado({ guion, dir: join(raiz, 'cf'), motorReferencia: 'referencia' });
  vigilante = spawn('python3', ['-I', VIGILANTE], { env: { NODE_ENV: 'test', PATH: '/usr/bin:/bin', BANCO_DIR: pod.dir, RUNPOD_POD_ID: 'pod-sim', VIGILANTE_PAUSA_S: '1' }, stdio: 'ignore' });
  for (let i = 0; i < 50 && !existsSync(join(pod.dir, 'latido.json')); i += 1) await new Promise((r) => { setTimeout(r, 100); });
  lab = await levantaBanco(raiz, { BANCO_VIDEO_POD_TOKEN: TOKEN, BANCO_VIDEO_CF_URL: cf.base });
});
after(async () => { vigilante?.kill('SIGKILL'); lab?.cierra(); await pod?.cierra(); await cf?.cierra(); });

test('siembra tope: aviso a 20 USD y parada ANTES del clip que, según el anterior del mismo motor, pasaría de 25', async () => {
  const l = await encargaLista(lab, rutasDe(raiz));
  assert.equal((await apruebaLista(lab, l, l.huella!, 'el laboratorio')).ok, true);
  const resumen = await corre({
    trio: lab, rutas: rutasDe(raiz), escenas: ESCENAS, motores: MOTORES, nube: nubeSimulada({ guion, pod, token: TOKEN, red: creaRedLocal() }), red: creaRedLocal(),
    listaTaskId: l.task_id, prefijo: 'banco-tope', basePod: () => pod.base, tokenPod: TOKEN, envPod: {}, estimados: ESTIMADOS, avisa: (m) => { mensajes.push(m); },
  });
  assert.match(resumen.detenida ?? '', /^RF-22: tope: tope total se pasaría: US\$\d+\.\d+ gastados \+ US\$\d+\.\d+ de lo que sigue > US\$25$/);
  assert.ok(mensajes.some((m) => /^AVISO RF-21/.test(m)), 'el aviso a 20 USD salió');
  const r = rutasDe(raiz);
  const filas = new LibroDeGasto(r.gasto).filas();
  const gastado = gastadoParaTope(filas.filter((f) => f.clase !== 'ajuste_facturacion'));
  assert.ok(gastado <= TOPE_USD, `lo anotado durante la corrida no pasó del tope: US$${gastado.toFixed(4)}`);
  const leido = new Registro(r.registro).lee();
  const tope = leido.cierres.find((c) => c.cierre === 'tope')!;
  assert.equal(tope.toma.motor, 'wan-2.2', 'se detuvo ante el clip caro, con la proyección de su motor');
  assert.equal(leido.intentos.filter((i) => i.task_id === tope.task_id).length, 0, 'ese clip no llegó a generarse');
  const eventos = (await traza(lab, tope.task_id)).eventos.map((e) => e.tipo);
  assert.ok(eventos.includes('escala') && !eventos.includes('resultado'), eventos.join(','));
  assert.equal(resumen.limpieza?.limpio, true, 'RF-24: también al detenerse se apaga y se borra');
  const informe = armaInforme({ config: MOTORES, leido, filas, revelado: { porMotor: new Map(), noCiegas: [] }, regla: await cargaReglaSellada(leeSello().huella), huellaCorrespondencia: resumen.paquete?.huellaCorrespondencia ?? '' });
  assert.equal(informe.recomendacion.tipo, 'incompleta', 'RF-35: sin las 10 horizontales no hay recomendación');
  console.log(`[tope] ${resumen.detenida}; ${informe.tomas.horizontalesCompletas} de 10 horizontales; recomendación: ${informe.recomendacion.tipo}`);
});

test('siembra apagado: con el orquestador MUERTO, el vigilante del pod apaga la GPU a los 10 minutos sin clip', () => {
  lab.procesos.orquestador.kill('SIGKILL');
  vigilante.kill('SIGKILL');
  const bin = join(raiz, 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'runpodctl'), `#!/bin/sh\necho "$@" >> "${join(raiz, 'runpodctl.txt')}"\n`);
  chmodSync(join(bin, 'runpodctl'), 0o755);
  const ultima = Date.parse((JSON.parse(readFileSync(join(pod.dir, 'actividad.json'), 'utf8')) as { ultima: string }).ultima) / 1000;
  const una = (t: number) => JSON.parse(execFileSync('python3', ['-I', VIGILANTE, '--una-vez'], { env: { NODE_ENV: 'test', PATH: `${bin}:/usr/bin:/bin`, BANCO_DIR: pod.dir, RUNPOD_POD_ID: 'pod-sim', VIGILANTE_AHORA: String(t) }, encoding: 'utf8' }).trim().split('\n').at(-1)!) as { apagar: boolean }; // antes del latido, el «apagando»
  assert.equal(una(ultima + 5 * 60).apagar, false);
  assert.equal(una(ultima + 11 * 60).apagar, true);
  assert.equal(readFileSync(join(raiz, 'runpodctl.txt'), 'utf8').trim(), 'pod stop pod-sim');
  console.log('[vigilante] orquestador muerto (SIGKILL); a los 11 min sin clip el vigilante llamó «runpodctl pod stop pod-sim»');
});

test('siembra dry-run en tres procesos: con proveedores reales y sin la bandera de gasto, la lista se detiene sin salir a la red', async (t) => {
  const otra = temporal('banco-real-');
  const real = await levantaBanco(otra, { BANCO_VIDEO_PROVEEDORES: 'reales' });
  t.after(() => real.cierra());
  const antes = cf.llamadas().length;
  const l = await encargaLista(real, rutasDe(otra), 60_000);
  assert.equal(l.estado, 'escalada');
  const fila = (await traza(real, l.task_id)).fila;
  assert.match(fila.motivo ?? '', /dry-run: sin la bandera de gasto no se llama a Workers AI/);
  assert.equal(cf.llamadas().length, antes, 'nada llegó ni siquiera al simulado');
  console.log(`[dry-run] ${fila.motivo}`);
});
