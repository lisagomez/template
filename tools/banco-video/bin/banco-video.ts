#!/usr/bin/env node
/**
 * El comando del banco de motores de video (spec 018).
 *
 *   estado  [--raiz <dir>]   solo lectura y sin red: tomas por escena, gasto contra el tope con su
 *                            proyección, último latido del vigilante y últimos fallos. Sin clips ni archivos.
 *   sello                    la huella de la regla de decisión y si coincide con la sellada.
 *   escenas                  las 10 escenas con su declaración RF-2 y las 3 verticales (para el gate 1).
 *   en-seco [--raiz <dir>]   la corrida entera contra los SIMULADOS (127.0.0.1, US$0): lista, aprobación,
 *                            39 tomas, limpieza y paquete ciego. La aprobación de la lista la hace este
 *                            comando como laboratorio simulado: en la corrida real la escribe el laboratorio.
 *
 * La corrida real (tramos B y C) no está en este comando a propósito: se arma con la firma del gate 1.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { levantaLaboratorio } from '../../trio/dist/a2a/index.js';
import { LibroDeGasto } from '../../trio/dist/index.js';
import {
  RUTA_REGLA, Registro, apruebaLista, cargaEscenas, cargaMotores, corre, creaRedLocal, encargaLista, estado, huellaDeArchivo, leeLatido, leeSello,
  levantaCloudflareSimulado, levantaPodSimulado, nubeSimulada, raizPorOmision, rutasDe, type Guion,
} from '../dist/index.js';

const CONFIG = fileURLToPath(new URL('../config/', import.meta.url));
const escenas = cargaEscenas(join(CONFIG, 'escenas.json'));
const motores = cargaMotores(join(CONFIG, 'motores.json'));
const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const estimados = (): Record<string, number> => Object.fromEntries([
  ['fotograma', Number((motores as { estimado_fotograma_usd?: number }).estimado_fotograma_usd ?? 0)],
  ...motores.motores.map((m) => [m.id, Number((m as { estimado_primer_clip_usd?: number }).estimado_primer_clip_usd ?? 0)]),
]);

function cmdEstado(raiz: string): void {
  const r = rutasDe(raiz);
  console.log(estado({ escenas, motores, leido: new Registro(r.registro).lee(), filas: new LibroDeGasto(r.gasto).filas(), latido: leeLatido(r.estado), ahora: Date.now(), estimados: estimados() }));
}

function cmdSello(): void {
  const s = leeSello();
  const actual = huellaDeArchivo(RUTA_REGLA);
  console.log(`regla ${s.archivo} (${s.version}), sellada el ${s.sellada}\n  sellada: ${s.huella}\n  hoy:     ${actual}\n  ${actual === s.huella ? 'COINCIDE' : 'NO COINCIDE: la regla cambió después de sellarse'}`);
}

function cmdEscenas(): void {
  for (const e of escenas.escenas) {
    const d = e.declaracion;
    console.log(`${e.id}${e.vertical ? ' (también vertical 720x1280)' : ''} — ${e.titulo}\n  ${e.descripcion}\n  RF-2: personas reales ${d.personas_reales ? 'SÍ' : 'no'}, marcas ${d.marcas ? 'SÍ' : 'no'}, lugares identificables ${d.lugares_identificables ? 'SÍ' : 'no'}, voces de terceros ${d.voces_de_terceros ? 'SÍ' : 'no'}. ${d.nota}`);
  }
}

const GUION: Guion = {
  tarifa_usd_hora: 3.19, costo_referencia_usd: 0.103, costo_fotograma_usd: 0.03, arranque_s: 300, sin_costo: [],
  motores: { 'wan-2.2': { fps: 16, audio: false, pared_s: 120, gpu_s: 110, vram_max_mb: 71_000 }, 'ltx-2.5': { fps: 24, audio: true, pared_s: 30, gpu_s: 25, vram_max_mb: 48_000 }, referencia: { fps: 24, audio: true, pared_s: 0, gpu_s: 0, vram_max_mb: 0 } },
  fallos: { 'e01-h-wan-2.2#1': 'transitorio', 'e02-h-ltx-2.5#1': 'duracion' },
  nube: { secure: [motores.gpu.tipo], community: [] },
};

async function cmdEnSeco(raiz: string): Promise<void> {
  if (existsSync(join(raiz, 'registro.jsonl'))) throw new Error(`${raiz} ya tiene una corrida: usa otro --raiz`);
  const token = `simulado-${Date.now()}`;
  const pod = await levantaPodSimulado({ guion: GUION, dir: join(raiz, 'pod-simulado'), token, motores: motores.motores.filter((m) => m.clase === 'abierto').map((m) => m.id) });
  const cf = await levantaCloudflareSimulado({ guion: GUION, dir: join(raiz, 'cloudflare-simulado'), motorReferencia: 'referencia' });
  const vig = spawn('python3', ['-I', fileURLToPath(new URL('../pod/vigilante.py', import.meta.url))], { env: { NODE_ENV: 'development', PATH: '/usr/bin:/bin', BANCO_DIR: pod.dir, RUNPOD_POD_ID: 'pod-simulado', VIGILANTE_PAUSA_S: '1' }, stdio: 'ignore' });
  await new Promise((r) => { setTimeout(r, 1500); });
  const s = fileURLToPath(new URL('../servicios/', import.meta.url));
  const lab = await levantaLaboratorio({ scripts: { ejecutor: join(s, 'ejecutor.ts'), supervisor: join(s, 'supervisor.ts'), orquestador: join(s, 'orquestador.ts') }, env: { BANCO_VIDEO_RAIZ: raiz, BANCO_VIDEO_PROVEEDORES: 'simulados', BANCO_VIDEO_POD_TOKEN: token, BANCO_VIDEO_CF_URL: cf.base, BANCO_VIDEO_PAUSA_MS: '50' } });
  try {
    const l = await encargaLista(lab, rutasDe(raiz));
    console.log(`[en seco] lista ${l.task_id}: ${l.estado}, huella ${l.huella}`);
    console.log(`[en seco] aprobación SIMULADA de la lista: ${JSON.stringify(await apruebaLista(lab, l, l.huella ?? '', 'laboratorio simulado'))}`);
    const r = await corre({ trio: lab, rutas: rutasDe(raiz), escenas, motores, nube: nubeSimulada({ guion: GUION, pod, token, red: creaRedLocal() }), red: creaRedLocal(), listaTaskId: l.task_id, prefijo: 'banco-en-seco', basePod: () => pod.base, tokenPod: token, envPod: {}, estimados: estimados(), avisa: (m) => { if (!m.startsWith('Estado')) console.log(`[en seco] ${m}`); } });
    console.log(`[en seco] detenida: ${r.detenida ?? 'no'}; limpieza: ${r.limpieza?.pod}, inventario ${JSON.stringify(r.limpieza?.inventario)}; ${r.conciliacion}`);
    console.log(`[en seco] paquete ciego: ${r.paquete?.clips ?? 0} clips; huella de la correspondencia ${r.paquete?.huellaCorrespondencia ?? 'ninguna'}`);
  } finally {
    lab.cierra(); vig.kill('SIGKILL'); await pod.cierra(); await cf.cierra();
  }
}

const cmd = process.argv[2];
const raiz = arg('--raiz') ?? raizPorOmision(cmd === 'en-seco' ? `en-seco-${Date.now()}` : 'corrida');
if (cmd === 'estado') cmdEstado(raiz);
else if (cmd === 'sello') cmdSello();
else if (cmd === 'escenas') cmdEscenas();
else if (cmd === 'en-seco') await cmdEnSeco(raiz);
else { console.error('uso: banco-video <estado|sello|escenas|en-seco> [--raiz <dir>]'); process.exit(2); }
