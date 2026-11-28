/**
 * El corte temprano (RF-35, decisión del laboratorio del 2026-11-28 al validar el mapa de la corrida): al cerrar la
 * primera escena, con lo medido, ¿caben las 10 horizontales en el tope y en la vida del pod? Si no, la corrida se
 * detiene ahí, limpia y entrega lo medido como incompleto, en vez de gastar el tope entero sin recomendación.
 */
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import type { Laboratorio } from '../../trio/dist/a2a/index.js';
import { LibroDeGasto } from '../../trio/dist/index.js';
import {
  Registro, apruebaLista, armaInforme, cargaReglaSellada, corre, creaRedLocal, encargaLista, gastadoParaTope, leeSello,
  levantaCloudflareSimulado, levantaPodSimulado, nubeSimulada, proyectaCorte, rutasDe, type CloudflareSimulado, type MedidaEscena, type PodSimulado,
} from '../dist/index.js';
import { ESCENAS, ESTIMADOS, MOTORES, guionBase, levantaBanco, temporal } from './_ayuda.ts';

const escena = (o: Partial<MedidaEscena> = {}): MedidaEscena => ({ usd: 2, min: 40, cargasS: 0, residentes: false, tarifaUsdHora: 2.89, ...o });

test('la proyección: caben o no caben las horizontales que faltan, por el tope o por la vida del pod', () => {
  assert.equal(proyectaCorte({ gastado: 5, escena: escena(), faltan: 9, minEncendido: 100, vidaMaxH: 8 }), null, '5 + 9 × 2 = 23 USD y 1.7 + 6 h: caben');
  assert.match(proyectaCorte({ gastado: 5, escena: escena({ usd: 2.3 }), faltan: 9, minEncendido: 100, vidaMaxH: 8 }) ?? '', /^RF-35: corte temprano: .*el gasto llegaría a US\$25\.70 \(tope US\$25\)/);
  assert.match(proyectaCorte({ gastado: 5, escena: escena({ min: 50 }), faltan: 9, minEncendido: 100, vidaMaxH: 8 }) ?? '', /el pod llegaría a 9\.2 h encendido \(vida máxima 8 h\)/);
  assert.equal(proyectaCorte({ gastado: 24, escena: escena(), faltan: 0, minEncendido: 100, vidaMaxH: 8 }), null, 'sin horizontales que falten no hay nada que proyectar');
});

test('la proyección descuenta las cargas que no se repiten: la mitad con un motor a la vez, todas con los dos cargados', () => {
  // 10 min de carga en la primera escena a 2.89 USD/h = 0.48 USD: con un motor a la vez, cada escena siguiente carga uno.
  const conCargas = escena({ usd: 2.25, cargasS: 600 });
  assert.match(proyectaCorte({ gastado: 7, escena: conCargas, faltan: 9, minEncendido: 100, vidaMaxH: 8 }) ?? '', /US\$2\.01 y 35 min por escena.*US\$25\.08/, 'sin residentes: 2.25 − 0.24; 7 + 9 × 2.01');
  assert.equal(proyectaCorte({ gastado: 7, escena: { ...conCargas, residentes: true }, faltan: 9, minEncendido: 100, vidaMaxH: 8 }), null, 'con residentes: 2.25 − 0.48 por escena, caben');
});

const VIGILANTE = fileURLToPath(new URL('../pod/vigilante.py', import.meta.url));
const TOKEN = 'token-del-corte-temprano';
// Wan a ~3 USD por clip (3385 s de pared a la tarifa simulada): las 10 horizontales no caben en 25 USD.
const guion = guionBase({ motores: { ...guionBase().motores, 'wan-2.2': { fps: 16, audio: false, pared_s: 3385, gpu_s: 3300, vram_max_mb: 79_000 } } });

let raiz: string;
let lab: Laboratorio;
let pod: PodSimulado;
let cf: CloudflareSimulado;
let vigilante: ChildProcess;

before(async () => {
  raiz = temporal('banco-corte-');
  pod = await levantaPodSimulado({ guion, dir: join(raiz, 'pod'), token: TOKEN, motores: ['wan-2.2', 'ltx-2.5'] });
  cf = await levantaCloudflareSimulado({ guion, dir: join(raiz, 'cf'), motorReferencia: 'referencia' });
  vigilante = spawn('python3', ['-I', VIGILANTE], { env: { NODE_ENV: 'test', PATH: '/usr/bin:/bin', BANCO_DIR: pod.dir, RUNPOD_POD_ID: 'pod-sim', VIGILANTE_PAUSA_S: '1' }, stdio: 'ignore' });
  for (let i = 0; i < 50 && !existsSync(join(pod.dir, 'latido.json')); i += 1) await new Promise((r) => { setTimeout(r, 100); });
  lab = await levantaBanco(raiz, { BANCO_VIDEO_POD_TOKEN: TOKEN, BANCO_VIDEO_CF_URL: cf.base });
});
after(async () => { vigilante?.kill('SIGKILL'); lab?.cierra(); await pod?.cierra(); await cf?.cierra(); });

test('siembra RF-35: con Wan caro, la corrida se detiene al cerrar la primera escena, limpia y no recomienda', async () => {
  const l = await encargaLista(lab, rutasDe(raiz));
  assert.equal((await apruebaLista(lab, l, l.huella!, 'el laboratorio')).ok, true);
  const resumen = await corre({
    trio: lab, rutas: rutasDe(raiz), escenas: ESCENAS, motores: MOTORES, nube: nubeSimulada({ guion, pod, token: TOKEN, red: creaRedLocal() }), red: creaRedLocal(),
    listaTaskId: l.task_id, prefijo: 'banco-corte', basePod: () => pod.base, tokenPod: TOKEN, envPod: {}, estimados: ESTIMADOS, avisa: () => {},
    corteTemprano: true, vidaMaxH: 8,
  });
  assert.match(resumen.detenida ?? '', /^RF-35: corte temprano: .*las 9 horizontales que faltan no caben: el gasto llegaría a US\$\d+\.\d+ \(tope US\$25\)/);
  const r = rutasDe(raiz);
  const leido = new Registro(r.registro).lee();
  assert.deepEqual(leido.cierres.map((k) => `${k.toma.escena}-${k.toma.formato}-${k.toma.motor}:${k.cierre}`), ['e01-h-wan-2.2:valida', 'e01-h-ltx-2.5:valida', 'e01-h-referencia:valida', 'e02-h-ltx-2.5:tope'], 'la primera escena, y la toma siguiente cerrada por el tope proyectado');
  assert.equal(leido.intentos.filter((i) => i.toma.escena !== 'e01').length, 0, 'la toma cerrada por el corte no llegó a generarse');
  const filas = new LibroDeGasto(r.gasto).filas();
  assert.ok(gastadoParaTope(filas.filter((f) => f.clase !== 'ajuste_facturacion')) < 10, 'se detuvo lejos del tope');
  assert.equal(resumen.limpieza?.limpio, true, 'RF-24: al detenerse se apaga y se borra');
  const informe = armaInforme({ config: MOTORES, leido, filas, revelado: { porMotor: new Map(), noCiegas: [] }, regla: await cargaReglaSellada(leeSello().huella), huellaCorrespondencia: resumen.paquete?.huellaCorrespondencia ?? '' });
  assert.equal(informe.recomendacion.tipo, 'incompleta', 'RF-35: las cifras medidas, marcadas como incompletas');
});
