/**
 * El conductor de la corrida, FUERA del trío: le habla al Orquestador por A2A (127.0.0.1, tarjetas
 * firmadas) como cualquier otro agente, y lleva lo que el trío no debe llevar (puntos 3 y 4 del plan):
 * la GPU, el vigilante, la limpieza y el paquete ciego.
 *
 * En orden, y ninguno se rodea:
 *  1. RF-3: la lista tiene que estar aprobada por una persona y VIGENTE (su huella, intacta).
 *  2. RF-39: la GPU se enciende solo en Secure Cloud, y el vigilante del pod tiene que latir ANTES del
 *     primer clip (RF-23 no depende de esta máquina). Antes del primer clip el pod tiene que estar
 *     listo, con el código que se le mandó y sus pesos verificados (RF-10; ver `espera-pod.ts`).
 *  3. RF-12: escena por escena, los tres motores antes de la siguiente. Cada toma se anota en los
 *     encargos antes de encargarse, y su cierre (válida, fallida o tope) queda en el registro.
 *  4. RF-21/RF-22: aviso a 20 USD; el tope lo detiene el propio trío antes del clip que se pasaría.
 *     Con `corteTemprano`, al cerrar la primera escena se proyecta con lo medido si caben las 10 horizontales
 *     (RF-35); si no, se detiene ahí (decisión del laboratorio del 2026-11-28, TAR-13).
 *  5. RF-24: al terminar o al detenerse, limpiar; y lo que no está aquí con su huella no se borra.
 *  6. RF-25 a RF-28: el paquete ciego, solo con escenas completas, verificado antes de entregarse.
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import type { ClienteA2A, VistaTarea } from '../../trio/dist/a2a/index.js';
import { LibroDeGasto } from '../../trio/dist/index.js';
import { empaqueta, verificaCeguera, type ClipParaCiego, type Paquete } from './ciego.js';
import { anotaEncargo } from './encargos.js';
import { esperaListo, refrescaLatido, registraPreparacion, type SaludPod } from './espera-pod.js';
import { estado, leeLatido } from './estado.js';
import { tomas, type ArchivoEscenas, type ArchivoMotores } from './escenas.js';
import type { EventoTraza } from './hilo.js';
import { limpia, type ResultadoLimpieza } from './limpieza.js';
import { ListaNoAprobada } from './lista.js';
import { RUTA_POD, type PodActual } from './proveedores/fabrica.js';
import type { Red } from './proveedores/red.js';
import type { NubeGpu } from './proveedores/tipos.js';
import { Registro } from './registro.js';
import { DEPARTAMENTO_CLIPS, DEPARTAMENTO_LISTA, INQUILINO, type Rutas } from './rutas.js';
import { CLASE_CLIP, CLASE_GPU_SIN_CLIP, TOPE_USD, avisoSiToca, gastadoParaTope } from './tope.js';
import { claveToma, type Cierre, type Toma } from './tipos.js';
import type { RehaceLista } from './trio/departamento.js';

/** Lo que el conductor necesita del trío: un cliente A2A y esperar una solicitud. `Laboratorio` lo cumple. */
export interface Trio {
  cliente(o?: { persona?: boolean }): ClienteA2A;
  espera(inquilino: string, id: string, o?: { maxMs?: number }): Promise<VistaTarea>;
}

export class CorridaDetenida extends Error {
  override readonly name = 'CorridaDetenida';
}

interface FilaTraza { readonly estado: string; readonly huella: string | null; readonly motivo: string | null; readonly resultado: { readonly worktree: string } | null }
interface Traza { readonly eventos: EventoTraza[]; readonly fila: FilaTraza; readonly vigencia: string }

export async function traza(t: Trio, taskId: string): Promise<Traza> {
  const v = await t.cliente().envia(INQUILINO, 'traza', { task_id: taskId });
  return v.artefactos.traza as unknown as Traza;
}

export interface ListaEncargada { readonly task_id: string; readonly solicitud: string; readonly estado: string; readonly huella: string | null; readonly dir: string | null }

/** Tramo B: encarga la lista (fotogramas) y espera su veredicto. Aprobada por el Supervisor espera a una persona. */
/** La lista entera, o con `rehace` una vuelta que solo rehace los fotogramas nombrados sobre la anterior. */
export async function encargaLista(t: Trio, r: Rutas, maxMs = 900_000, rehace?: RehaceLista): Promise<ListaEncargada> {
  const task_id = `lista-${randomUUID().slice(0, 8)}`;
  anotaEncargo(r.encargos, { task_id, departamento: DEPARTAMENTO_LISTA, toma: null, lista: null, cuando: new Date().toISOString() });
  const v = await t.cliente().envia(INQUILINO, 'pide', { departamento: DEPARTAMENTO_LISTA, entrada: { task_id, ...rehace } });
  await t.espera(INQUILINO, v.id, { maxMs });
  const tr = await traza(t, task_id);
  return { task_id, solicitud: v.id, estado: tr.fila.estado, huella: tr.fila.huella, dir: tr.fila.resultado?.worktree ?? null };
}

/** El gate 2 por huella: lo hace una persona (token con `persona`), y aprobar no publica nada. */
export async function apruebaLista(t: Trio, l: Pick<ListaEncargada, 'solicitud' | 'task_id'>, huella: string, persona: string): Promise<{ ok: boolean; motivo?: string }> {
  const v = await t.cliente({ persona: true }).envia(INQUILINO, 'aprueba', { task_id: l.task_id, huella, persona }, { taskId: l.solicitud });
  return (v.artefactos.aprobacion ?? { ok: false, motivo: v.motivo ?? 'sin respuesta' }) as { ok: boolean; motivo?: string };
}

/** RF-3: la lista aprobada por una persona y con su huella intacta, o nada. */
export async function listaVigente(t: Trio, taskId: string): Promise<{ dir: string; huella: string }> {
  const tr = await traza(t, taskId);
  if (tr.fila.estado !== 'concretada' || tr.vigencia !== 'vigente' || !tr.fila.huella || !tr.fila.resultado) {
    throw new ListaNoAprobada(`RF-3: la lista ${taskId} no está aprobada y vigente (estado ${tr.fila.estado}, aprobación ${tr.vigencia}): no sale ninguna escena`);
  }
  return { dir: tr.fila.resultado.worktree, huella: tr.fila.huella };
}

export interface OpcionesCorrida {
  readonly trio: Trio;
  readonly rutas: Rutas;
  readonly escenas: ArchivoEscenas;
  readonly motores: ArchivoMotores;
  readonly nube: NubeGpu;
  readonly red: Red;
  readonly listaTaskId: string;
  readonly prefijo: string;
  readonly basePod: (id: string) => string;
  readonly tokenPod: string;
  readonly envPod: Readonly<Record<string, string>>;
  readonly estimados: Readonly<Record<string, number>>;
  readonly avisa: (m: string) => void;
  readonly latidoMaxS?: number;
  readonly plazoTomaMs?: number;
  /** La huella del código que se mandó al pod (`arranque.ts`): el pod tiene que decir la misma. */
  readonly codigoPod?: string;
  /** Cuánto se espera a que el pod quede listo: la imagen, los entornos y unos 190 GB de pesos. */
  readonly preparacionMaxMs?: number;
  readonly pausaPodMs?: number;
  readonly reloj?: () => number;
  /** Proyectar al cerrar la primera escena si caben las 10 horizontales, y detenerse ahí si no (RF-35). */
  readonly corteTemprano?: boolean;
  /** La vida máxima del pod (el vigilante lo apaga a esa hora): el corte temprano la proyecta también. */
  readonly vidaMaxH?: number;
}

interface Contexto extends OpcionesCorrida { readonly registro: Registro; readonly libro: LibroDeGasto; readonly reloj: () => number; pod: PodActual | null; encendidoEn: number; avisado: boolean }

async function enciende(c: Contexto): Promise<PodActual> {
  const gpu = c.motores.gpu.tipo;
  const p = await c.nube.crea({ nombre: `${c.prefijo}-gpu`, gpu, env: c.envPod }); // RF-39 adentro: solo SECURE
  const pod: PodActual = { id: p.id, base: c.basePod(p.id), tarifaUsdHora: p.tarifaUsdHora };
  mkdirSync(c.rutas.estado, { recursive: true });
  writeFileSync(RUTA_POD(c.rutas.estado), JSON.stringify(pod));
  c.pod = pod;
  c.encendidoEn = c.reloj();
  c.avisa(`GPU ${p.gpu} encendida en ${p.nube} (pod ${p.id}, tarifa ${p.tarifaUsdHora ?? 'desconocida'} USD/h)`);
  registraPreparacion(c, pod, await esperaListo(c, pod)); // el vigilante late y el pod está listo antes del primer clip
  contabilizaPod(c); // lo que tardó en prepararse ya cuenta para el tope del primer clip
  return pod;
}

function anotaJuicios(c: Contexto, taskId: string, eventos: readonly EventoTraza[]): void {
  const intentos = c.registro.lee().intentos.filter((i) => i.task_id === taskId);
  for (const t of eventos.filter((e) => e.tipo === 'tarea')) {
    const n = Number(t.detalle.intento);
    const v = eventos.find((e) => e.tipo === 'veredicto' && Number(e.detalle.intento) === n);
    if (!v) continue;
    const i = intentos.find((x) => x.intento === n);
    const hallazgos = (v.detalle.hallazgos as { regla?: string; evidencia?: string }[] | undefined) ?? [];
    c.registro.juicio({
      task_id: taskId, intento: n, valido: v.detalle.veredicto === 'aprobado', hallazgos: hallazgos.map((h) => `${h.regla ?? '?'}: ${h.evidencia ?? ''}`),
      enviada: t.cuando, demora_a2a_ms: i ? Date.parse(i.inicio) - Date.parse(t.cuando) : null,
    });
  }
}

function cierreDe(f: FilaTraza): Cierre['cierre'] | null {
  if (f.estado === 'aprobada' || f.estado === 'concretada') return 'valida';
  if (f.estado !== 'escalada') return null;
  if ((f.motivo ?? '').startsWith('tope:')) return 'tope';
  return /intentos sin pasar el Supervisor/.test(f.motivo ?? '') ? 'fallida' : null;
}

async function unaToma(c: Contexto, toma: Toma, lista: { dir: string; huella: string }): Promise<Cierre> {
  const task_id = `t-${randomUUID().slice(0, 13)}`;
  anotaEncargo(c.rutas.encargos, { task_id, departamento: DEPARTAMENTO_CLIPS, toma, lista, cuando: new Date(c.reloj()).toISOString() });
  const v = await c.trio.cliente().envia(INQUILINO, 'pide', { departamento: DEPARTAMENTO_CLIPS, entrada: { task_id, toma, lista } });
  await c.trio.espera(INQUILINO, v.id, { maxMs: c.plazoTomaMs ?? 3_600_000 });
  const tr = await traza(c.trio, task_id);
  anotaJuicios(c, task_id, tr.eventos);
  const cierre = cierreDe(tr.fila);
  if (!cierre) throw new CorridaDetenida(`la toma ${claveToma(toma)} (${task_id}) no cerró: ${tr.fila.estado}${tr.fila.motivo ? `, ${tr.fila.motivo}` : ''}`);
  const k: Cierre = { task_id, toma, cierre, motivo: tr.fila.motivo };
  c.registro.cierre(k);
  return k;
}

/** Lo que el pod lleva encendido sin clip (arranque, carga de pesos, espera) entra al libro: el tope lo ve. */
function contabilizaPod(c: Contexto): void {
  const pod = c.pod;
  if (!pod?.tarifaUsdHora) return;
  const abiertos = new Set(c.motores.motores.filter((m) => m.clase === 'abierto').map((m) => m.id));
  const filas = c.libro.filas().filter((f) => (f.clase === CLASE_CLIP && abiertos.has(f.modelo)) || (f.clase === CLASE_GPU_SIN_CLIP && f.ref === pod.id));
  const yaAnotado = filas.reduce((n, f) => n + (f.costoUsd ?? 0), 0);
  const hastaAhora = ((c.reloj() - c.encendidoEn) / 3_600_000) * pod.tarifaUsdHora;
  const falta = Math.round((hastaAhora - yaAnotado) * 1e6) / 1e6;
  if (falta <= 0) return;
  c.libro.anota({ cuando: new Date(c.reloj()).toISOString(), inquilino: INQUILINO, task_id: `pod-${pod.id}`, intento: 1, clase: CLASE_GPU_SIN_CLIP, modelo: 'gpu', uso: null, costoUsd: falta, costoProveedorUsd: null, origen: 'tarifa', ref: pod.id });
}

/** Lo medido en la primera escena de la corrida, para proyectar las que faltan. */
export interface MedidaEscena {
  /** Lo que costó, todo incluido: clips, reintentos, referencia y el pod sin clip. */
  readonly usd: number;
  readonly min: number;
  /** Los segundos que el pod pasó cargando motores en esa escena. */
  readonly cargasS: number;
  /** Si el pod deja los motores cargados: entonces ninguna escena siguiente vuelve a cargar. */
  readonly residentes: boolean;
  readonly tarifaUsdHora: number | null;
}

/**
 * El corte temprano (RF-35, decisión del laboratorio del 2026-11-28): ¿caben las horizontales que faltan en el tope y
 * en la vida del pod, a lo que costó la primera escena? La primera carga los dos motores; con un motor cargado a la vez,
 * cada escena siguiente carga uno (los abiertos alternan su orden), así que se proyecta con la mitad de esas cargas.
 * Devuelve el motivo para detenerse, o `null` si caben.
 */
export function proyectaCorte(o: { gastado: number; escena: MedidaEscena; faltan: number; minEncendido: number; vidaMaxH: number | null; topeUsd?: number }): string | null {
  if (o.faltan <= 0) return null;
  const sobra = o.escena.residentes ? 1 : 0.5;
  const usdEscena = Math.max(0, o.escena.usd - (o.escena.cargasS * sobra * (o.escena.tarifaUsdHora ?? 0)) / 3600);
  const minEscena = Math.max(0, o.escena.min - (o.escena.cargasS * sobra) / 60);
  const tope = o.topeUsd ?? TOPE_USD;
  const usd = o.gastado + o.faltan * usdEscena;
  const motivos: string[] = [];
  if (usd > tope) motivos.push(`el gasto llegaría a US$${usd.toFixed(2)} (tope US$${tope})`);
  const horas = (o.minEncendido + o.faltan * minEscena) / 60;
  if (o.vidaMaxH !== null && horas > o.vidaMaxH) motivos.push(`el pod llegaría a ${horas.toFixed(1)} h encendido (vida máxima ${o.vidaMaxH} h)`);
  if (!motivos.length) return null;
  return `RF-35: corte temprano: a lo que costó la primera escena (US$${usdEscena.toFixed(2)} y ${Math.round(minEscena)} min por escena), las ${o.faltan} horizontales que faltan no caben: ${motivos.join('; ')}. Se detiene antes de gastar más`;
}

/** Las horizontales que todavía no tienen sus tres motores cerrados. */
function horizontalesQueFaltan(c: Contexto): number {
  const motores = c.motores.motores.map((m) => m.id);
  const cierres = c.registro.lee().cierres;
  return c.escenas.escenas.filter((e) => !motores.every((m) => cierres.some((k) => k.toma.escena === e.id && k.toma.formato === 'h' && k.toma.motor === m))).length;
}

function corteDe(c: Contexto, inicio: { usd: number; t: number }, s: SaludPod | null): string | null {
  const ahora = c.reloj();
  const gastado = gastadoParaTope(c.libro.filas());
  const escena: MedidaEscena = {
    usd: gastado - inicio.usd, min: (ahora - inicio.t) / 60_000, cargasS: s?.cargas_s ?? 0, // antes de la primera escena no había ningún motor cargado
    residentes: s?.residentes === true, tarifaUsdHora: c.pod?.tarifaUsdHora ?? null,
  };
  return proyectaCorte({ gastado, escena, faltan: horizontalesQueFaltan(c), minEncendido: (ahora - c.encendidoEn) / 60_000, vidaMaxH: c.vidaMaxH ?? null });
}

/**
 * El corte temprano es una parada por el tope, proyectada: la toma siguiente se cierra «tope», como la que detiene
 * RF-22, para que la regla sellada lo lea como tal (RF-35: cifras incompletas, sin recomendación). No llega al trío.
 */
function cierraPorCorte(c: Contexto, siguiente: Toma | undefined, motivo: string): string {
  if (siguiente) c.registro.cierre({ task_id: `corte-${randomUUID().slice(0, 8)}`, toma: siguiente, cierre: 'tope', motivo: `tope: ${motivo}` });
  return motivo;
}

async function recorre(c: Contexto, lista: { dir: string; huella: string }): Promise<string | null> {
  const todas = tomas(c.escenas, c.motores);
  const hechas = new Set(c.registro.lee().cierres.map((k) => claveToma(k.toma))); // reanudar desde el último clip completo
  let inicio: { usd: number; t: number } | null = null;
  let proyectado = c.corteTemprano !== true;
  for (const [n, toma] of todas.entries()) {
    if (hechas.has(claveToma(toma))) continue;
    if (!proyectado && !inicio) inicio = { usd: gastadoParaTope(c.libro.filas()), t: c.reloj() };
    const k = await unaToma(c, toma, lista);
    const aviso = avisoSiToca(c.libro.filas(), c.avisado);
    if (aviso) { c.avisado = true; c.avisa(aviso.mensaje); }
    if (k.cierre === 'tope') return `RF-22: ${k.motivo ?? 'tope'}`;
    const siguiente = todas[n + 1];
    if (!siguiente || siguiente.escena !== toma.escena || siguiente.formato !== toma.formato) {
      contabilizaPod(c);
      const salud = c.pod ? await refrescaLatido(c, c.pod) : null;
      c.avisa(estado({ escenas: c.escenas, motores: c.motores, leido: c.registro.lee(), filas: c.libro.filas(), latido: leeLatido(c.rutas.estado), ahora: c.reloj(), estimados: c.estimados }));
      if (!proyectado && inicio) {
        proyectado = true;
        const corte = corteDe(c, inicio, salud);
        if (corte) return cierraPorCorte(c, todas.slice(n + 1).find((t) => !hechas.has(claveToma(t))), corte);
      }
    }
  }
  return null;
}

/** Ajusta el libro a lo que facturó el pod, si la facturación ya lo dice. Si no, queda en tarifa y se dice. */
async function concilia(c: Contexto): Promise<string> {
  if (!c.pod) return 'sin pod';
  const cobrado = await c.nube.cobrado(c.pod.id);
  if (cobrado === null) return 'la facturación del pod todavía no lo trae: el costo del pod queda en tarifa hasta conciliarlo en el tramo D';
  contabilizaPod(c);
  const pod = c.pod;
  const abiertos = new Set(c.motores.motores.filter((m) => m.clase === 'abierto').map((m) => m.id));
  const anotado = c.libro.filas().filter((f) => (f.clase === CLASE_CLIP && abiertos.has(f.modelo)) || f.ref === pod.id).reduce((n, f) => n + (f.costoUsd ?? 0), 0);
  const ajuste = Math.round((cobrado - anotado) * 1e6) / 1e6;
  c.libro.anota({ cuando: new Date(c.reloj()).toISOString(), inquilino: INQUILINO, task_id: `pod-${pod.id}`, intento: 1, clase: 'ajuste_facturacion', modelo: 'gpu', uso: null, costoUsd: ajuste, costoProveedorUsd: cobrado, origen: 'cobrado', ref: pod.id });
  return `el pod facturó US$${cobrado.toFixed(4)}; ajuste al libro de US$${ajuste.toFixed(4)}`;
}

/** Solo escenas completas (los tres motores cerrados, ninguno por el tope) entran a la evaluación. */
export function clipsParaCiego(r: Registro, motores: readonly string[]): ClipParaCiego[] {
  const l = r.lee();
  const grupos = [...new Set(l.cierres.map((k) => `${k.toma.escena}-${k.toma.formato}`))];
  const completos = grupos.filter((g) => motores.every((m) => l.cierres.some((k) => `${k.toma.escena}-${k.toma.formato}` === g && k.toma.motor === m && k.cierre !== 'tope')));
  return l.cierres.filter((k) => k.cierre === 'valida' && completos.includes(`${k.toma.escena}-${k.toma.formato}`)).map((k) => {
    const j = l.juicios.find((x) => x.task_id === k.task_id && x.valido);
    const i = l.intentos.find((x) => x.task_id === k.task_id && x.intento === j?.intento);
    if (!i?.archivo) throw new Error(`la toma válida ${k.task_id} no tiene su clip aquí`);
    return { task_id: k.task_id, toma: k.toma, archivo: i.archivo };
  });
}

export interface ResumenCorrida {
  readonly detenida: string | null;
  readonly limpieza: ResultadoLimpieza | null;
  readonly conciliacion: string;
  readonly paquete: Paquete | null;
}

export async function corre(o: OpcionesCorrida): Promise<ResumenCorrida> {
  const c: Contexto = { ...o, registro: new Registro(o.rutas.registro), libro: new LibroDeGasto(o.rutas.gasto), reloj: o.reloj ?? Date.now, pod: null, encendidoEn: 0, avisado: false };
  const lista = await listaVigente(o.trio, o.listaTaskId); // RF-3, antes de encender nada
  let detenida: string | null = null;
  let limpieza: ResultadoLimpieza | null = null;
  let conciliacion = 'sin pod';
  try {
    await enciende(c);
    detenida = await recorre(c, lista);
  } catch (e) {
    detenida = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
  } finally {
    if (c.pod) {
      conciliacion = await concilia(c).catch((e: unknown) => `no se pudo conciliar: ${String(e)}`);
      limpieza = await limpia({ nube: o.nube, podId: c.pod.id, prefijo: o.prefijo, leido: c.registro.lee() });
    }
  }
  const motores = o.motores.motores.map((m) => m.id);
  const clips = clipsParaCiego(c.registro, motores);
  let paquete: Paquete | null = null;
  if (clips.length) {
    paquete = await empaqueta(clips, o.rutas.paquete, o.rutas.sellado);
    const malos = await verificaCeguera(o.rutas.paquete, [...c.registro.lee().intentos.map((i) => i.task_id), ...motores]);
    if (malos.length) throw new Error(`el paquete NO es ciego, no se entrega: ${malos.join('; ')}`);
  }
  return { detenida, limpieza, conciliacion, paquete };
}
