/**
 * De punta a punta, en seco: el trío del banco en TRES procesos A2A (127.0.0.1, tarjetas firmadas que el
 * cliente verifica), con el pod y Cloudflare simulados. La lista, su aprobación por huella (gate 2), las
 * 39 tomas con fallos sembrados, el hilo, el estado, la limpieza, el paquete ciego y la revelación.
 */
import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { TarjetaNoConfiable, creaClienteA2A, emiteToken, tarjetaVerificada, verificadorDe, type Laboratorio } from '../../trio/dist/a2a/index.js';
import { LibroDeGasto } from '../../trio/dist/index.js';
import {
  ListaNoAprobada, PLANTILLA, Registro, apruebaLista, armaInforme, cargaReglaSellada, cifrasDe, corre, creaRedLocal, cruzaHilo, encargaLista,
  informeEnTexto, leeLista, leeSello, levantaCloudflareSimulado, levantaPodSimulado, listaVigente, nubeSimulada, recalcula, revela, rutasDe, semillaDe, traza,
  type CloudflareSimulado, type EventoTraza, type ListaEncargada, type PodSimulado, type ResumenCorrida,
} from '../dist/index.js';
import { ESCENAS, ESTIMADOS, MOTORES, guionBase, levantaBanco, temporal } from './_ayuda.ts';

const VIGILANTE = fileURLToPath(new URL('../pod/vigilante.py', import.meta.url));
const TOKEN = 'token-de-un-solo-uso';
const guion = guionBase({
  fallos: { 'e01-h-wan-2.2#1': 'transitorio', 'e02-h-ltx-2.5#1': 'duracion', 'e03-h-referencia#1': 'moderacion', 'e03-h-referencia#2': 'moderacion', 'e04-h-wan-2.2#1': 'cae' },
  sin_costo: ['e05-h-referencia#1'],
});

let raiz: string;
let lab: Laboratorio;
let pod: PodSimulado;
let cf: CloudflareSimulado;
const mensajes: string[] = [];
let resumen: ResumenCorrida;
let listaId: string;
let primera: ListaEncargada;
let vigilante: ChildProcess;

before(async () => {
  raiz = temporal('banco-e2e-');
  pod = await levantaPodSimulado({ guion, dir: join(raiz, 'pod'), token: TOKEN, motores: ['wan-2.2', 'ltx-2.5'] });
  cf = await levantaCloudflareSimulado({ guion, dir: join(raiz, 'cf'), motorReferencia: 'referencia' });
  // El vigilante, como en el pod: un proceso aparte que late cada segundo y que el conductor exige antes del primer clip.
  vigilante = spawn('python3', ['-I', VIGILANTE], { env: { NODE_ENV: 'test', PATH: '/usr/bin:/bin', BANCO_DIR: pod.dir, RUNPOD_POD_ID: 'pod-sim', VIGILANTE_PAUSA_S: '1' }, stdio: 'ignore' });
  for (let i = 0; i < 50 && !(await import('node:fs')).existsSync(join(pod.dir, 'latido.json')); i += 1) await new Promise((r) => { setTimeout(r, 100); });
  lab = await levantaBanco(raiz, { BANCO_VIDEO_POD_TOKEN: TOKEN, BANCO_VIDEO_CF_URL: cf.base });
});
after(async () => { vigilante?.kill('SIGKILL'); lab?.cierra(); await pod?.cierra(); await cf?.cierra(); });

const nube = () => nubeSimulada({ guion, pod, token: TOKEN, red: creaRedLocal() });
const opciones = (n: ReturnType<typeof nube>) => ({
  trio: lab, rutas: rutasDe(raiz), escenas: ESCENAS, motores: MOTORES, nube: n, red: creaRedLocal(), listaTaskId: listaId, prefijo: 'banco-prueba',
  basePod: () => pod.base, tokenPod: TOKEN, envPod: {}, estimados: ESTIMADOS, avisa: (m: string) => { mensajes.push(m); },
});

test('A2A: los tres procesos en 127.0.0.1 y cada Agent Card verifica su firma; una tarjeta con firma falsa no recibe trabajo', async () => {
  const publicas = JSON.parse(lab.env.TRIO_PUBLICAS!) as Record<string, string>;
  const verificador = verificadorDe(publicas);
  for (const rol of ['ejecutor', 'supervisor', 'orquestador'] as const) {
    assert.match(lab.urls[rol], /^http:\/\/127\.0\.0\.1:\d+$/);
    const card = await tarjetaVerificada(`${lab.urls[rol]}/.well-known/agent-card.json`, fetch, verificador);
    console.log(`[a2a] ${rol} (pid ${lab.pids[rol]}) en ${lab.urls[rol]}: Agent Card «${card.name}» con firma verificada`);
  }
  const ajena = verificadorDe({ orquestador: publicas.ejecutor! });
  const falso = creaClienteA2A({ urlTarjeta: `${lab.urls.orquestador}/.well-known/agent-card.json`, verificador: ajena, token: (inq) => emiteToken(lab.env.TRIO_SECRETO_CLIENTES!, { tenant: inq, servicio: 'orquestador', skills: ['pide'], exp: Date.now() + 60_000 }) });
  await assert.rejects(falso.envia('laboratorio', 'pide', { departamento: 'prueba-video-lista', entrada: { task_id: 'lista-falsa' } }), TarjetaNoConfiable);
  const v = await lab.cliente().envia('laboratorio', 'traza', { task_id: 'lista-falsa' }).catch((e: Error) => e);
  assert.ok(v instanceof Error || v.estado === 'rechazada', 'esa solicitud no existe: no recibió trabajo');
});

test('gate 2: la lista sale aprobada por el Supervisor y espera a una persona; sin su aprobación, RF-3 no deja encender nada', async () => {
  const l = await encargaLista(lab, rutasDe(raiz));
  listaId = l.task_id;
  assert.equal(l.estado, 'aprobada', 'el Supervisor midió los 13 fotogramas y las declaraciones');
  assert.match(l.huella ?? '', /^[0-9a-f]{64}$/);
  const fot = cf.llamadas().filter((x) => x.modelo.startsWith('@cf/'));
  assert.equal(fot.length, 13);
  assert.ok(fot.every((x) => x.gateway === 'banco-video'), 'cada llamada pasa por AI Gateway');
  const n = nube();
  await assert.rejects(corre(opciones(n)), ListaNoAprobada);
  assert.deepEqual(n.llamadas(), [], 'ni se pidió la GPU');
  const ok = await apruebaLista(lab, l, l.huella!, 'el laboratorio');
  assert.equal(ok.ok, true);
  assert.equal((await listaVigente(lab, l.task_id)).huella, l.huella);
  primera = l;
});

test('rehacer antes del gate 2: solo los nombrados, con semilla nueva y su asiento; los demás, copiados con su registro', async () => {
  const r = rutasDe(raiz);
  const fotos = () => cf.llamadas().filter((x) => x.modelo.startsWith('@cf/'));
  const antes = fotos().length;
  const filasAntes = new LibroDeGasto(r.gasto).filas().length;
  const previa = { dir: primera.dir!, huella: primera.huella! };
  const malo = await encargaLista(lab, r, 60_000, { rehace: ['e03-v'], previa, vuelta: 1 });
  assert.notEqual(malo.estado, 'aprobada', 'e03 no tiene vertical: no se inventa un fotograma');
  assert.equal(fotos().length, antes, 'y no se llamó a nadie');
  const l = await encargaLista(lab, r, 60_000, { rehace: ['e06-h', 'e02-v'], previa, vuelta: 1 });
  assert.equal(l.estado, 'aprobada', 'el Supervisor vuelve a medir los 13');
  assert.notEqual(l.huella, primera.huella);
  const nuevas = fotos().slice(antes);
  assert.deepEqual(nuevas.map((x) => x.metadatos.escena + '-' + x.metadatos.formato).sort(), ['e02-v', 'e06-h']);
  assert.ok(nuevas.every((x) => x.entrada.seed === semillaDe(`${x.metadatos.escena}-${x.metadatos.formato}`, 3)), 'vuelta 1: otra semilla que la de la primera lista');
  assert.equal(new LibroDeGasto(r.gasto).filas().length - filasAntes, 2, 'solo se asientan (y se pagan) los dos rehechos');
  const vieja = leeLista(join(r.volumen, primera.dir!));
  const nueva = leeLista(join(r.volumen, l.dir!));
  for (const f of nueva.fotogramas) {
    const v = vieja.fotogramas.find((x) => x.escena === f.escena && x.formato === f.formato)!;
    if (['e06-h', 'e02-v'].includes(`${f.escena}-${f.formato}`)) assert.notEqual(f.ref_origen, v.ref_origen);
    else assert.deepEqual(f, v, `${f.escena}-${f.formato}: copiado tal cual, con su registro y su costo`);
  }
});

test('la corrida: 39 tomas en orden, fallidos con su costo y un solo reintento con semilla nueva, el pod limpio', async () => {
  resumen = await corre(opciones(nube()));
  assert.equal(resumen.detenida, null, resumen.detenida ?? '');
  const l = new Registro(rutasDe(raiz).registro).lee();
  assert.equal(l.cierres.length, 39);
  assert.deepEqual(l.cierres.filter((c) => c.cierre !== 'valida').map((c) => `${c.toma.escena}-${c.toma.formato}-${c.toma.motor}:${c.cierre}`), ['e03-h-referencia:fallida']);
  const reintentados = [...new Set(l.intentos.filter((i) => i.intento === 2).map((i) => i.task_id))];
  assert.equal(reintentados.length, 4, 'transitorio, duración, moderación y caída: un reintento cada uno');
  for (const id of reintentados) {
    const [a, b] = l.intentos.filter((i) => i.task_id === id);
    assert.notEqual(a!.semilla, b!.semilla, 'RF-17: semilla nueva, registrada');
  }
  const wan = cifrasDe('wan-2.2', true, l, new LibroDeGasto(rutasDe(raiz).gasto).filas());
  assert.equal(wan.fallidos, 2, 'el transitorio cuenta como fallido (en el trío 0.1.0 no gastaba intento)');
  assert.ok(wan.usd !== null && wan.usd > 0);
  const ref = cifrasDe('referencia', false, l, new LibroDeGasto(rutasDe(raiz).gasto).filas());
  assert.equal(ref.usd, null, 'un clip de la referencia sin costo en la pasarela: total desconocido, no una suma con hueco');
  assert.equal(ref.intentosSinCosto, 1);
  for (const i of l.intentos.filter((x) => x.salida === 'clip' && x.toma.motor !== 'referencia')) assert.equal(i.sha256_local, i.sha256_origen, 'cada clip traído con su huella de origen');
  // La caída sembrada en e04: el clip terminó en el pod pero nunca llegó aquí. No se borra: se nombra y el pod se APAGA sin terminarse.
  const caido = l.intentos.find((i) => i.toma.escena === 'e04' && i.toma.motor === 'wan-2.2' && i.intento === 1)!;
  assert.deepEqual(resumen.limpieza?.conservados, [{ ruta: `clips/${caido.ref_origen}.mp4`, motivo: 'el intento no dejó copia local' }]);
  assert.equal(resumen.limpieza?.pod, 'apagado');
  assert.equal(resumen.limpieza?.limpio, false, 'no se da por limpio lo que no se borró');
  assert.deepEqual(resumen.limpieza?.inventario, { pods: 1, volumenes: 0 });
  assert.equal(resumen.limpieza!.borrados.filter((x) => x.startsWith('clips/')).length, 27, 'los 26 válidos de los abiertos y el de duración fuera, traídos y verificados: borrados');
  assert.equal(resumen.limpieza!.borrados.filter((x) => x.startsWith('pesos/')).length, 2, 'RF-24: los pesos también');
  console.log(`[corrida] limpieza: pod ${resumen.limpieza?.pod}, ${resumen.limpieza?.borrados.length} archivos borrados, conservado ${JSON.stringify(resumen.limpieza?.conservados)}; inventario ${JSON.stringify(resumen.limpieza?.inventario)}; ${resumen.conciliacion}`);
});

test('el hilo: cada task_id está en el registro, el libro, la traza y la correspondencia; 0 clips sin hilo', async () => {
  const r = rutasDe(raiz);
  const l = new Registro(r.registro).lee();
  const trazas = new Map<string, EventoTraza[]>();
  for (const id of new Set(l.intentos.map((i) => i.task_id))) trazas.set(id, (await traza(lab, id)).eventos);
  const c = JSON.parse(readFileSync(join(r.sellado, 'correspondencia.json'), 'utf8'));
  const cruce = cruzaHilo(l, new LibroDeGasto(r.gasto).filas(), trazas, c);
  assert.deepEqual(cruce.hallazgos, []);
  console.log(`[hilo] ${cruce.intentos} intentos cruzados con libro, traza, origen y correspondencia: ${cruce.hallazgos.length} sin hilo`);
  const demoras = l.juicios.map((j) => j.demora_a2a_ms).filter((x): x is number => x !== null);
  assert.equal(demoras.length, l.juicios.length, 'la demora de cada salto A2A, registrada aparte');
});

test('el estado se enseñó al cerrar cada escena, sin clips, miniaturas ni nombres de archivo', () => {
  const estados = mensajes.filter((m) => m.startsWith('Estado de la prueba'));
  assert.equal(estados.length, 13);
  for (const e of estados) {
    assert.ok(!/\.(mp4|png|json)\b/.test(e) && !e.includes(raiz), e);
    assert.match(e, /Vigilante del pod: último latido hace/);
  }
  console.log(estados.at(-1));
});

test('el paquete ciego: 38 clips válidos de escenas completas, verificado ciego antes de entregarse', () => {
  assert.equal(resumen.paquete?.clips, 38);
  assert.match(resumen.paquete?.huellaCorrespondencia ?? '', /^sha256:[0-9a-f]{64}$/);
  console.log(`[ciego] ${resumen.paquete?.clips} clips; huella de la correspondencia ${resumen.paquete?.huellaCorrespondencia}`);
});

test('revelar con todo calificado, aplicar la regla sellada y recalcular cada cifra del informe', async () => {
  const r = rutasDe(raiz);
  const [cab, ...filas] = readFileSync(join(r.paquete, PLANTILLA), 'utf8').trim().split('\n');
  writeFileSync(join(r.paquete, PLANTILLA), `${[cab, ...filas.map((f, i) => { const c = f.split(','); const v = String(2 + (i % 4)); return [...c.slice(0, 4), v, v, v, v, i % 3 ? 'sí' : 'no', ''].join(','); })].join('\n')}\n`);
  const regla = await cargaReglaSellada(leeSello().huella);
  const revelado = await revela(r.paquete, r.sellado, resumen.paquete!.huellaCorrespondencia, regla);
  const e = { config: MOTORES, leido: new Registro(r.registro).lee(), filas: new LibroDeGasto(r.gasto).filas(), revelado, regla, huellaCorrespondencia: resumen.paquete!.huellaCorrespondencia };
  const informe = armaInforme(e);
  assert.deepEqual(recalcula(JSON.parse(JSON.stringify(informe)), e), []);
  assert.equal(informe.recomendacion.tipo, 'sin_veredicto', 'la referencia tiene un costo desconocido: la regla no adivina');
  console.log(informeEnTexto(informe));
});

test('RF-3 después: si la lista cambia un byte, su aprobación se revoca y no sale ninguna escena más', async () => {
  const l = await listaVigente(lab, listaId);
  const fot = join(rutasDe(raiz).volumen, l.dir, 'fotogramas', 'e01-h.png');
  writeFileSync(fot, Buffer.concat([readFileSync(fot), Buffer.from('x')]));
  await assert.rejects(listaVigente(lab, listaId), (x: Error) => x instanceof ListaNoAprobada && /revocada/.test(x.message));
});
