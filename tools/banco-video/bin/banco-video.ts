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
 *   sonda --gasto [--raiz <dir>]
 *                            TAR-8, la primera llamada REAL y la más barata: UN fotograma de 512x512 de la
 *                            escena e01 por el mismo adaptador de los 13, para comprobar contra la API la
 *                            ruta por AI Gateway, el `cf-aig-log-id`, el costo y la forma de la respuesta.
 *                            Cita la firma del gate 1 antes de poner la bandera de gasto y anota la llamada
 *                            en el libro de la corrida, que cuenta para el tope de 25 USD.
 *   lista --gasto [--rehace e02-v,e06-h] [--raiz <dir>]
 *                            TAR-9: los 13 fotogramas por el trío (tres procesos A2A), que quedan esperando
 *                            el gate 2. Con --rehace, una vuelta nueva sobre la lista encargada: solo los
 *                            nombrados, con otra semilla; los demás se copian con su huella y no se pagan.
 *   aprueba-lista [--raiz <dir>]
 *                            el gate 2 en el trío, por huella, con la aprobación que escribió el laboratorio
 *                            (TAR-10). No la escribe este comando: sin esa cita, no aprueba nada.
 *   simulacro --gasto [--gpu <tipo>] [--raiz <dir>]
 *                            TAR-12: UN pod de verdad en Secure Cloud, con la GPU firmada o una de sus
 *                            alternativas, que arranca como el de la corrida pero sin prepararse y con el
 *                            vigilante a 60 s. Pasa si el pod se apaga SOLO; después se termina (no tiene
 *                            pesos ni clips) y lo encendido se anota en el libro. Llave: BANCO_VIDEO_LLAVE_RUNPOD
 *                            (la RUTA a un archivo 0600, nunca la llave).
 *
 * La corrida real (tramos B y C) no está en este comando a propósito: se arma con la firma del gate 1.
 */
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { levantaLaboratorio } from '../../trio/dist/a2a/index.js';
import { LibroDeGasto } from '../../trio/dist/index.js';
import {
  CLASE_FOTOGRAMA, FalloProveedor, INQUILINO, RUTA_REGLA, Registro, TOPE_USD, VALOR_GASTO, VARIABLE_GASTO, apruebaLista, cargaEscenas, cargaMotores, corre, listaVigente,
  creaRedLocal, encargaLista, estado, gastadoConocido, gastadoParaTope, huellaDeArchivo, leeLatido, leeLista, leeSello, levantaCloudflareSimulado, levantaPodSimulado, mideImagen,
  nubeSimulada, promptFotograma, proveedoresDe, raizPorOmision, rutasDe, traza, type Costo, type Guion, type RehaceLista,
  UMBRAL_SIMULACRO_S, cargaConfigPod, creaRed, envSimulacro, nubeRunpod, opcionesRunpodDe, paqueteDelPod, simulacro, urlDelPod,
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

/** Lo que el laboratorio escribió en un gate, citado tal cual de `tareas.md` de la spec 018. Nunca lo escribe el banco. */
const RUTA_TAREAS = fileURLToPath(new URL('../../../.claude/specs/018-motores-de-video/tareas.md', import.meta.url));
function citaDe(tarea: string, verbo: string): string | null {
  const texto = existsSync(RUTA_TAREAS) ? readFileSync(RUTA_TAREAS, 'utf8') : '';
  const m = new RegExp(`\\*\\*${tarea}\\*\\*(?:(?!\\*\\*TAR-)[\\s\\S])*?\\*\\*${verbo} el [^*]+\\*\\*[^«]*«([^»]+)»`).exec(texto);
  return m ? m[1].replace(/\s+/g, ' ') : null;
}
/** La firma del gate 1 (TAR-7). Sin ella no hay bandera de gasto. */
function firmaGate1(): string {
  const c = citaDe('TAR-7', 'Firmado');
  if (!c) throw new Error('no está la firma del gate 1 en TAR-7: sin firma no hay gasto');
  return c;
}

const SONDA = { escena: 'e01', formato: 'h' as const, ancho: 512, alto: 512, semilla: 1, estimadoUsd: 0.02 };

async function cmdSonda(raiz: string): Promise<void> {
  if (!process.argv.includes('--gasto')) throw new Error('la sonda llama a Workers AI y cobra: pásale --gasto');
  console.log(`[sonda] firma del gate 1: «${firmaGate1()}»`);
  const r = rutasDe(raiz);
  const libro = new LibroDeGasto(r.gasto);
  const gastado = gastadoParaTope(libro.filas());
  if (gastado + SONDA.estimadoUsd > TOPE_USD) throw new Error(`tope: US$${gastado.toFixed(4)} ya gastados de US$${TOPE_USD}`);
  const llave = process.env.BANCO_VIDEO_LLAVE_CF;
  console.log(`[sonda] cuenta ${process.env.BANCO_VIDEO_CF_CUENTA ? 'presente' : 'AUSENTE'} · gateway ${process.env.BANCO_VIDEO_CF_GATEWAY ?? 'banco-video'} · llave ${llave && existsSync(llave) ? `presente (${readFileSync(llave, 'utf8').trim().length} caracteres)` : 'AUSENTE'}`);
  const { imagen } = proveedoresDe({ ...process.env, BANCO_VIDEO_PROVEEDORES: 'reales', [VARIABLE_GASTO]: VALOR_GASTO }, motores, r.estado);
  const dir = join(raiz, 'sonda');
  mkdirSync(dir, { recursive: true });
  const task_id = `sonda-${randomUUID().slice(0, 8)}`;
  const destino = join(dir, `${task_id}.png`);
  const anota = (costo: Costo, ref: string | null) => libro.anota({
    cuando: new Date().toISOString(), inquilino: INQUILINO, task_id, intento: 1, clase: CLASE_FOTOGRAMA, modelo: imagen.modelo,
    uso: null, costoUsd: costo.usd, costoProveedorUsd: null, origen: costo.origen, ref,
  });
  const inicio = Date.now();
  try {
    const res = await imagen.genera({ escena: SONDA.escena, formato: SONDA.formato, prompt: promptFotograma(escenas, SONDA.escena), ancho: SONDA.ancho, alto: SONDA.alto, semilla: SONDA.semilla }, destino);
    anota(res.costo, res.refOrigen);
    const m = await mideImagen(destino);
    console.log(`[sonda] ${task_id}: OK en ${((Date.now() - inicio) / 1000).toFixed(1)} s · ${imagen.modelo} · ${m.ancho}x${m.alto} medidos\n  cf-aig-log-id: ${res.refOrigen ?? 'NINGUNO (la llamada no pasó por AI Gateway)'}\n  costo: ${res.costo.usd ?? 'desconocido'} USD · origen ${res.costo.origen}`);
  } catch (e) {
    if (!(e instanceof FalloProveedor)) throw e;
    anota(e.costo, e.refOrigen);
    console.log(`[sonda] ${task_id}: FALLÓ · ${e.message}\n  cf-aig-log-id: ${e.refOrigen ?? 'ninguno'} · costo ${e.costo.usd ?? 'desconocido'} USD (${e.costo.origen})`);
    process.exitCode = 1;
  }
}

const SERVICIOS = fileURLToPath(new URL('../servicios/', import.meta.url));
const scriptsTrio = { ejecutor: join(SERVICIOS, 'ejecutor.ts'), supervisor: join(SERVICIOS, 'supervisor.ts'), orquestador: join(SERVICIOS, 'orquestador.ts') };
/** Lo que el conductor deja de la lista encargada: con esto el gate 2 se aprueba después, con otro trío levantado. */
const RUTA_LISTA_ENCARGADA = (raiz: string) => join(raiz, 'lista-encargada.json');

function imprimeLista(dir: string, raiz: string): void {
  const m = leeLista(dir);
  for (const f of m.fotogramas) console.log(`  ${f.escena}-${f.formato}  ${f.ancho}x${f.alto}  ${f.costo.usd ?? 'desconocido'} USD (${f.costo.origen})  registro ${f.ref_origen ?? 'ninguno'}  ${join(dir, f.archivo)}`);
  const g = gastadoConocido(new LibroDeGasto(rutasDe(raiz).gasto).filas());
  console.log(`[lista] ${m.fotogramas.length} fotogramas de ${m.modelo}; libro de la corrida: ${g.usd.toFixed(6)} USD conocidos, ${g.sinCosto} asiento(s) sin costo`);
}

interface Encargada { readonly task_id: string; readonly estado: string; readonly huella: string | null; readonly dir: string | null; readonly vuelta?: number }

/** Con `--rehace e02-v,e06-h`: la vuelta siguiente sobre la lista encargada, que tiene que haber pasado al Supervisor. */
function rehaceDe(raiz: string): RehaceLista | undefined {
  const nombres = arg('--rehace')?.split(',').map((s) => s.trim()).filter(Boolean);
  if (!nombres) {
    if (existsSync(RUTA_LISTA_ENCARGADA(raiz))) throw new Error(`ya hay una lista encargada en ${raiz}: no se encarga otra encima (para cambiar fotogramas, --rehace)`);
    return undefined;
  }
  if (!existsSync(RUTA_LISTA_ENCARGADA(raiz))) throw new Error('--rehace necesita una lista encargada antes');
  const p = JSON.parse(readFileSync(RUTA_LISTA_ENCARGADA(raiz), 'utf8')) as Encargada;
  if (p.estado !== 'aprobada' || !p.dir || !p.huella) throw new Error(`la lista ${p.task_id} no pasó al Supervisor: no se rehace sobre ella`);
  return { rehace: nombres, previa: { dir: p.dir, huella: p.huella }, vuelta: (p.vuelta ?? 0) + 1 };
}

/** TAR-9: los 13 fotogramas por el trío, con la bandera de gasto. La lista queda ESPERANDO el gate 2. */
async function cmdLista(raiz: string): Promise<void> {
  if (!process.argv.includes('--gasto')) throw new Error('la lista llama a Workers AI y cobra: pásale --gasto');
  const rehace = rehaceDe(raiz);
  console.log(`[lista] firma del gate 1: «${firmaGate1()}»`);
  if (rehace) console.log(`[lista] vuelta ${rehace.vuelta}: rehace ${rehace.rehace.join(', ')}; los demás se copian de la lista anterior`);
  const r = rutasDe(raiz);
  const lab = await levantaLaboratorio({ scripts: scriptsTrio, env: { BANCO_VIDEO_RAIZ: raiz, BANCO_VIDEO_PROVEEDORES: 'reales', [VARIABLE_GASTO]: VALOR_GASTO } });
  try {
    const l = await encargaLista(lab, r, undefined, rehace);
    console.log(`[lista] ${l.task_id}: ${l.estado}; huella ${l.huella ?? 'ninguna'}`);
    if (l.estado !== 'aprobada') {
      // Escalada o a medias: no queda como la lista encargada, así que se puede volver a pedir.
      console.log(`[lista] NO espera el gate 2: ${(await traza(lab, l.task_id)).fila.motivo ?? 'sin motivo'}`);
      process.exitCode = 1;
      return;
    }
    if (rehace) {
      const anterior = JSON.parse(readFileSync(RUTA_LISTA_ENCARGADA(raiz), 'utf8')) as Encargada;
      renameSync(RUTA_LISTA_ENCARGADA(raiz), join(raiz, `lista-encargada-${anterior.task_id}.json`)); // la historia se queda
    }
    writeFileSync(RUTA_LISTA_ENCARGADA(raiz), JSON.stringify({ ...l, vuelta: rehace?.vuelta ?? 0, rehechos: rehace?.rehace ?? [] }, null, 2));
    if (l.dir) imprimeLista(join(r.volumen, l.dir), raiz);
    console.log('[lista] la revisó el Supervisor y ESPERA EL GATE 2: la aprueba el laboratorio por escrito (RF-3).');
  } finally {
    lab.cierra();
  }
}

/**
 * El gate 2 en el trío: la aprobación que ESCRIBIÓ el laboratorio (TAR-10), por huella. Exige que la cita nombre la
 * lista encargada y un prefijo de su huella; la persona es quien firma la cita. Sin bandera de gasto: aprobar no gasta.
 */
async function cmdApruebaLista(raiz: string): Promise<void> {
  const cita = citaDe('TAR-10', 'Aprobado');
  if (!cita) throw new Error('no está la aprobación del gate 2 en TAR-10: la escribe el laboratorio');
  if (!existsSync(RUTA_LISTA_ENCARGADA(raiz))) throw new Error(`no hay lista encargada en ${raiz}`);
  const l = JSON.parse(readFileSync(RUTA_LISTA_ENCARGADA(raiz), 'utf8')) as Encargada & { readonly solicitud: string };
  const prefijo = /huella sha256:([0-9a-f]{8,64})/.exec(cita)?.[1];
  const persona = /—\s*([^,]+),/.exec(cita)?.[1]?.trim();
  if (!cita.includes(l.task_id) || !prefijo || !l.huella?.startsWith(prefijo)) throw new Error(`la aprobación citada no es de la lista encargada (${l.task_id}, ${l.huella?.slice(0, 8) ?? 'sin huella'}…)`);
  if (!persona) throw new Error('la aprobación citada no dice quién la firma');
  console.log(`[gate 2] aprobación citada: «${cita}»`);
  const lab = await levantaLaboratorio({ scripts: scriptsTrio, env: { BANCO_VIDEO_RAIZ: raiz, BANCO_VIDEO_PROVEEDORES: 'reales' } });
  try {
    const ok = await apruebaLista(lab, l, l.huella, persona);
    if (!ok.ok) { console.log(`[gate 2] el trío no la aprobó: ${ok.motivo ?? 'sin motivo'}`); process.exitCode = 1; return; }
    const v = await listaVigente(lab, l.task_id);
    console.log(`[gate 2] ${l.task_id}: aprobada por ${persona} y vigente; huella ${v.huella}. Solo esta lista puede salir a un motor (RF-3).`);
  } finally {
    lab.cierra();
  }
}

const DIR_POD = fileURLToPath(new URL('../pod/', import.meta.url));
const RUTA_PLAN_POD = join(CONFIG, 'pod.json');

/** La llave de RunPod: un archivo 0600 que escribió el laboratorio. Se dice presente y su largo; el valor, nunca. */
function llaveRunpod(): () => string {
  const ruta = process.env.BANCO_VIDEO_LLAVE_RUNPOD;
  if (!ruta || !existsSync(ruta)) throw new Error(`falta la llave de RunPod (BANCO_VIDEO_LLAVE_RUNPOD ${ruta ? 'apunta a un archivo ausente' : 'sin declarar'})`);
  if ((statSync(ruta).mode & 0o077) !== 0) throw new Error('la llave de RunPod la pueden leer otros usuarios: tiene que ser 0600');
  console.log(`[simulacro] llave de RunPod presente (${readFileSync(ruta, 'utf8').trim().length} caracteres)`);
  return () => readFileSync(ruta, 'utf8').trim();
}

/** TAR-12: el vigilante apaga solo un pod de verdad, antes de bajar un peso. */
async function cmdSimulacro(raiz: string): Promise<void> {
  if (!process.argv.includes('--gasto')) throw new Error('el simulacro enciende una GPU en RunPod y cobra: pásale --gasto');
  const firmadas = [motores.gpu.tipo, ...((motores.gpu as { alternativas?: string[] }).alternativas ?? [])];
  const gpu = arg('--gpu') ?? motores.gpu.tipo;
  if (!firmadas.includes(gpu)) throw new Error(`${gpu} no está en el plan firmado (${firmadas.join(', ')}): otra GPU es cambiar el plan`);
  console.log(`[simulacro] firma del gate 1: «${firmaGate1()}»`);
  const config = cargaConfigPod(RUTA_PLAN_POD);
  const paquete = paqueteDelPod(DIR_POD, RUTA_PLAN_POD);
  const red = creaRed({ gasto: true }); // --gasto y la firma citada: lo que pone la bandera en los otros comandos
  const tokenPod = randomBytes(32).toString('hex');
  const nube = nubeRunpod(opcionesRunpodDe(config, { red, llave: llaveRunpod(), tokenPod, paquete }));
  const nombre = `banco-simulacro-${randomUUID().slice(0, 8)}`;
  console.log(`[simulacro] ${gpu} en Secure, imagen ${config.runpod.imagen}; código ${paquete.huella}; vigilante a ${UMBRAL_SIMULACRO_S} s`);
  const r = await simulacro({
    nube, red, gpu, nombre, prefijo: 'banco-simulacro', env: envSimulacro(paquete, config.runpod.puerto, tokenPod), tokenPod, codigo: paquete.huella,
    basePod: (id) => urlDelPod(id, config.runpod.puerto), libro: new LibroDeGasto(rutasDe(raiz).gasto), dir: join(raiz, 'simulacro', nombre),
    estimadoUsd: 1, umbralS: UMBRAL_SIMULACRO_S, avisa: (m) => { console.log(`[simulacro] ${m}`); },
  });
  const porVigilante = r.apagadoPorVigilante === 'confirmado' || r.apagadoPorVigilante === 'anunciado';
  const veredicto = r.fallo ? `NO PASÓ: ${r.fallo}` : !r.apagadoSolo ? 'NO PASÓ: no se apagó solo'
    : porVigilante ? `PASÓ: el pod se apagó solo y el registro dice que fue el vigilante (${r.apagadoPorVigilante})`
      : `NO PASÓ: se apagó solo, pero el registro ${r.apagadoPorVigilante === null ? 'no se pudo leer' : `no muestra al vigilante apagando (${r.apagadoPorVigilante})`}`;
  console.log(`[simulacro] ${veredicto}`);
  console.log(`[simulacro] respondió a los ${r.respondioEnS ?? '?'} s; apagado ${r.apagadoEnS ?? '?'} s después; último latido leído ${JSON.stringify(r.vigilante)}`);
  for (const l of r.lineasVigilante) console.log(`[simulacro]   vigilante: ${l}`);
  console.log(`[simulacro] costo a tarifa ${r.costoUsd ?? 'desconocido'} USD (en el libro); inventario ${JSON.stringify(r.inventario)}`);
  if (r.fallo || !r.apagadoSolo || !porVigilante) process.exitCode = 1;
}

const cmd = process.argv[2];
const raiz = arg('--raiz') ?? raizPorOmision(cmd === 'en-seco' ? `en-seco-${Date.now()}` : 'corrida');
if (cmd === 'estado') cmdEstado(raiz);
else if (cmd === 'sello') cmdSello();
else if (cmd === 'escenas') cmdEscenas();
else if (cmd === 'en-seco') await cmdEnSeco(raiz);
else if (cmd === 'sonda') await cmdSonda(raiz);
else if (cmd === 'lista') await cmdLista(raiz);
else if (cmd === 'aprueba-lista') await cmdApruebaLista(raiz);
else if (cmd === 'simulacro') await cmdSimulacro(raiz);
else { console.error('uso: banco-video <estado|sello|escenas|en-seco|sonda --gasto|lista --gasto [--rehace e02-v,…]|aprueba-lista|simulacro --gasto [--gpu <tipo>]> [--raiz <dir>]'); process.exit(2); }
