/**
 * El simulacro del vigilante (TAR-12; PRP-019, fase 3): antes de bajar un solo peso, un pod de verdad en
 * Secure Cloud demuestra que se apaga SOLO. El contenedor arranca como el de la corrida (la imagen por
 * digest, el código con su huella, el vigilante antes que el servidor), pero sin prepararse
 * (`BANCO_PREPARA=no`) y con un umbral de 60 s: sin clip en curso, el vigilante lo apaga con el
 * `runpodctl` y la llave acotada que RunPod pone en el pod, que no están documentados para un
 * contenedor que no corre el `/start.sh` de la imagen. Eso es lo que se mide.
 *
 *  - El servidor responde por el proxy con el token, dice la huella del código mandado y el vigilante late.
 *  - El pod pasa a apagado sin que el conductor llame a `stop`. Si no pasa en su plazo, el simulacro
 *    FALLA, y solo entonces lo apaga el conductor: una GPU no se queda encendida por un vigilante que no sirve.
 *  - Quién apagó lo dice el registro del contenedor, leído antes de terminar (el vigilante escribe «apagando»
 *    antes de llamar a `runpodctl`, y después lo que respondió): sin él, solo lo diría el momento del apagado.
 *  - Al final el pod se termina (no tiene pesos ni clips) y el inventario queda en 0 y 0 (RF-24).
 *  - Lo que estuvo encendido entra al libro a tarifa y cuenta para el tope (RF-22); se concilia en el tramo D.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LibroDeGasto } from '../../trio/dist/index.js';
import { arranqueDelPod, type PaquetePod } from './proveedores/arranque.js';
import type { Red } from './proveedores/red.js';
import type { LineaRegistro, NubeGpu } from './proveedores/tipos.js';
import { INQUILINO } from './rutas.js';
import { CLASE_GPU_SIN_CLIP, TOPE_USD, gastadoParaTope } from './tope.js';

export class SimulacroFallido extends Error {
  override readonly name = 'SimulacroFallido';
}

export const UMBRAL_SIMULACRO_S = 60;

/** El entorno del contenedor: el de la corrida, sin prepararse, con el umbral corto y una vida máxima de respaldo. */
export function envSimulacro(p: PaquetePod, puerto: number, tokenPod: string, o: { umbralS?: number; pausaS?: number; vidaMaxS?: number } = {}): Record<string, string> {
  return {
    ...arranqueDelPod(p, puerto).env, BANCO_TOKEN: tokenPod, BANCO_PREPARA: 'no',
    VIGILANTE_UMBRAL_S: String(o.umbralS ?? UMBRAL_SIMULACRO_S), VIGILANTE_PAUSA_S: String(o.pausaS ?? 10), VIGILANTE_VIDA_MAX_S: String(o.vidaMaxS ?? 1800),
  };
}

export interface OpcionesSimulacro {
  readonly nube: NubeGpu;
  readonly red: Red;
  readonly gpu: string;
  readonly nombre: string;
  readonly prefijo: string;
  readonly env: Readonly<Record<string, string>>;
  readonly tokenPod: string;
  /** La huella del código mandado: el pod tiene que decir la misma. */
  readonly codigo: string;
  readonly basePod: (id: string) => string;
  readonly libro: LibroDeGasto;
  /** Donde queda la evidencia (`pod.json` al crear, `simulacro.json` al terminar). */
  readonly dir: string;
  readonly estimadoUsd: number;
  readonly umbralS: number;
  avisa(m: string): void;
  readonly reloj?: () => number;
  readonly pausaMs?: number;
  /** De creado a que el servidor responda (la imagen baja). Por omisión, 20 min. */
  readonly arranqueMaxMs?: number;
  /** De que responde a que esté apagado. Por omisión, el umbral más 4 min. */
  readonly apagadoMaxS?: number;
}

export interface ResultadoSimulacro {
  readonly pod: string | null;
  readonly apagadoSolo: boolean;
  readonly fallo: string | null;
  readonly respondioEnS: number | null;
  readonly apagadoEnS: number | null;
  readonly vigilante: unknown;
  readonly costoUsd: number | null;
  readonly inventario: { pods: number; volumenes: number } | null;
  /** Según el registro del contenedor (`null`: sin registro). */
  readonly apagadoPorVigilante: QuienApago | null;
  /** Lo que dijo el vigilante al apagar, del registro del contenedor. */
  readonly lineasVigilante: readonly string[];
}

/**
 * `confirmado`: dijo «apagando» y `runpodctl` respondió que apagó. `anunciado`: dijo «apagando» y el contenedor
 * paró antes de que escribiera la respuesta. `no_pudo`: lo intentó y `runpodctl` falló. `no`: nunca dijo que apagaba.
 */
export type QuienApago = 'confirmado' | 'anunciado' | 'no_pudo' | 'no';

/** Un valor largo del registro del host (una llave, un token, el paquete) no se guarda ni se imprime. */
export const enmascaraRegistro = (s: string) => s.replace(/[A-Za-z0-9+/=_-]{40,}/g, '‹…›');

export function quienApago(lineas: readonly LineaRegistro[]): { quien: QuienApago; lineas: string[] } {
  const delVigilante = lineas.filter((l) => l.fuente === 'container').flatMap((l) => {
    try {
      const x = JSON.parse(l.linea) as { apagando?: unknown; apagar?: unknown; accion?: unknown };
      return typeof x.apagando === 'string' || (x.apagar === true && typeof x.accion === 'string') ? [{ x, texto: l.linea }] : [];
    } catch {
      return [];
    }
  });
  const anuncio = delVigilante.some(({ x }) => typeof x.apagando === 'string');
  const acciones = delVigilante.map(({ x }) => (typeof x.accion === 'string' ? x.accion : '')).filter(Boolean);
  const quien: QuienApago = acciones.some((a) => a.startsWith('apagado con')) && anuncio ? 'confirmado'
    : acciones.some((a) => a.startsWith('NO SE PUDO')) ? 'no_pudo' : anuncio ? 'anunciado' : 'no';
  return { quien, lineas: delVigilante.map((d) => d.texto) };
}

interface Salud { readonly latido?: string | null; readonly fase?: string; readonly codigo?: string | null; readonly vigilante?: unknown }
interface Vuelo { readonly id: string; readonly creado: number; readonly tarifa: number | null; respondio: number | null; apagado: number | null; apagadoSolo: boolean; vigilante: unknown }

const dormir = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });
const reloj = (o: OpcionesSimulacro) => (o.reloj ?? Date.now)();

async function salud(o: OpcionesSimulacro, id: string): Promise<Salud | null> {
  try {
    const r = await o.red.pide('el pod', `${o.basePod(id)}/salud`, { headers: { authorization: `Bearer ${o.tokenPod}` } });
    return r.ok ? ((await r.json()) as Salud) : null;
  } catch {
    return null; // el proxy no enruta hasta que el servidor escucha
  }
}

/** RF-22 durante el vuelo: lo encendido, a tarifa, más lo ya gastado. */
function topa(o: OpcionesSimulacro, v: Vuelo, gastado: number): void {
  const usd = gastado + ((reloj(o) - v.creado) / 3_600_000) * (v.tarifa ?? 0);
  if (usd >= TOPE_USD) throw new SimulacroFallido(`RF-22: el simulacro llegó al tope (US$${usd.toFixed(2)} de US$${TOPE_USD})`);
}

function compruebaPrimera(o: OpcionesSimulacro, s: Salud & { latido: string }): void {
  if (s.codigo !== o.codigo) throw new SimulacroFallido(`el pod corre otro código (${s.codigo ?? 'sin huella'}), no el mandado (${o.codigo})`);
  if (s.fase !== 'en_espera') throw new SimulacroFallido(`el pod está en «${s.fase ?? '?'}», no en espera: no debía prepararse`);
  const edad = (reloj(o) - Date.parse(s.latido)) / 1000;
  if (!(edad <= 120)) throw new SimulacroFallido(`el latido del vigilante es viejo (${s.latido})`);
}

async function esperaRespuesta(o: OpcionesSimulacro, v: Vuelo, gastado: number): Promise<void> {
  const maxMs = o.arranqueMaxMs ?? 1_200_000;
  for (;;) {
    const e = await o.nube.estado(v.id);
    if (e === 'error' || e === 'borrado') throw new SimulacroFallido(`el pod quedó en «${e}» antes de responder`);
    if (e === 'apagado') throw new SimulacroFallido('el pod se apagó antes de que su servidor respondiera: no se puede atribuir al vigilante');
    const s = await salud(o, v.id);
    if (s?.latido) {
      compruebaPrimera(o, s as Salud & { latido: string });
      v.respondio = reloj(o);
      v.vigilante = s.vigilante ?? null;
      o.avisa(`el servidor responde por el proxy con el código mandado y el vigilante late (${s.latido}); ${Math.round((v.respondio - v.creado) / 1000)} s desde que se creó`);
      return;
    }
    topa(o, v, gastado);
    if (reloj(o) - v.creado > maxMs) throw new SimulacroFallido(`el servidor del pod no respondió en ${Math.round(maxMs / 60_000)} min`);
    await dormir(o.pausaMs ?? 10_000);
  }
}

async function esperaApagado(o: OpcionesSimulacro, v: Vuelo, gastado: number): Promise<void> {
  const maxS = o.apagadoMaxS ?? o.umbralS + 240;
  for (;;) {
    if ((await o.nube.estado(v.id)) === 'apagado') {
      v.apagado = reloj(o);
      v.apagadoSolo = true;
      o.avisa(`el pod está apagado sin que el conductor lo apagara: ${Math.round((v.apagado - (v.respondio ?? v.creado)) / 1000)} s después de responder`);
      return;
    }
    const s = await salud(o, v.id);
    if (s?.vigilante) v.vigilante = s.vigilante;
    topa(o, v, gastado);
    if (reloj(o) - (v.respondio ?? v.creado) > maxS * 1000) {
      throw new SimulacroFallido(`el vigilante no apagó el pod en ${maxS} s desde que respondió (su último latido: ${JSON.stringify(v.vigilante)})`);
    }
    await dormir(o.pausaMs ?? 10_000);
  }
}

type Cierre = Pick<ResultadoSimulacro, 'costoUsd' | 'inventario' | 'apagadoPorVigilante' | 'lineasVigilante'>;

/** El registro, antes de terminar (terminar lo borra): se guarda enmascarado y se lee quién apagó. */
async function leeRegistro(o: OpcionesSimulacro, v: Vuelo, errores: string[]): Promise<Pick<Cierre, 'apagadoPorVigilante' | 'lineasVigilante'>> {
  if (!o.nube.registro) return { apagadoPorVigilante: null, lineasVigilante: [] };
  const lineas = await o.nube.registro(v.id).catch((e: unknown) => { errores.push(`sin registro del pod: ${String(e)}`); return null; });
  if (!lineas) return { apagadoPorVigilante: null, lineasVigilante: [] };
  writeFileSync(join(o.dir, 'registro.jsonl'), lineas.map((l) => JSON.stringify({ ...l, linea: enmascaraRegistro(l.linea) })).join('\n') + '\n');
  const q = quienApago(lineas);
  o.avisa(`registro del pod: ${lineas.length} líneas (${lineas.filter((l) => l.fuente === 'container').length} del contenedor); el vigilante: ${q.quien}`);
  return { apagadoPorVigilante: q.quien, lineasVigilante: q.lineas };
}

/** Siempre: apagar si el vigilante no lo hizo, leer el registro, terminar (no tiene nada), anotar lo encendido y mirar el inventario. */
async function cierra(o: OpcionesSimulacro, v: Vuelo, errores: string[]): Promise<Cierre> {
  if (!v.apagadoSolo) {
    await o.nube.apaga(v.id).then(() => { o.avisa('el conductor apagó el pod: el vigilante no lo hizo'); }, (e: unknown) => { errores.push(`no se pudo apagar: ${String(e)}`); });
  }
  const fin = v.apagado ?? reloj(o); // si lo apagó el conductor, cuenta hasta su apagado
  const registro = await leeRegistro(o, v, errores);
  await o.nube.borra(v.id).then(() => { o.avisa(`pod ${v.id} terminado: no tenía pesos ni clips`); }, (e: unknown) => { errores.push(`no se pudo terminar: ${String(e)}`); });
  const costoUsd = v.tarifa === null ? null : Math.round((((fin - v.creado) / 3_600_000) * v.tarifa) * 1e6) / 1e6;
  o.libro.anota({ cuando: new Date(fin).toISOString(), inquilino: INQUILINO, task_id: `simulacro-${v.id}`, intento: 1, clase: CLASE_GPU_SIN_CLIP, modelo: 'gpu', uso: null, costoUsd, costoProveedorUsd: null, origen: costoUsd === null ? 'sin_tarifa' : 'tarifa', ref: v.id });
  const inventario = await o.nube.inventario(o.prefijo).catch((e: unknown) => { errores.push(`sin inventario: ${String(e)}`); return null; });
  return { costoUsd, inventario, ...registro };
}

export async function simulacro(o: OpcionesSimulacro): Promise<ResultadoSimulacro> {
  const gastado = gastadoParaTope(o.libro.filas());
  if (gastado + o.estimadoUsd > TOPE_USD) throw new SimulacroFallido(`RF-22: US$${gastado.toFixed(4)} gastados más US$${o.estimadoUsd} del simulacro pasarían de US$${TOPE_USD}: no se crea nada`);
  mkdirSync(o.dir, { recursive: true });
  const p = await o.nube.crea({ nombre: o.nombre, gpu: o.gpu, env: o.env }); // RF-39 adentro: solo SECURE y con existencias
  const v: Vuelo = { id: p.id, creado: reloj(o), tarifa: p.tarifaUsdHora, respondio: null, apagado: null, apagadoSolo: false, vigilante: null };
  const errores: string[] = [];
  let fallo: string | null = null;
  let cierre: Cierre = { costoUsd: null, inventario: null, apagadoPorVigilante: null, lineasVigilante: [] };
  try { // desde aquí hay una GPU encendida: pase lo que pase, `cierra`
    writeFileSync(join(o.dir, 'pod.json'), JSON.stringify({ id: p.id, gpu: p.gpu, nube: p.nube, tarifaUsdHora: p.tarifaUsdHora, creado: new Date(v.creado).toISOString() }));
    o.avisa(`pod ${p.id} creado: ${p.gpu} en ${p.nube}, tarifa ${p.tarifaUsdHora ?? 'desconocida'} USD/h`);
    await esperaRespuesta(o, v, gastado);
    await esperaApagado(o, v, gastado);
  } catch (e) {
    fallo = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
  } finally {
    cierre = await cierra(o, v, errores);
  }
  const seg = (t: number | null, desde: number | null) => (t === null || desde === null ? null : Math.round((t - desde) / 1000));
  const r: ResultadoSimulacro = {
    pod: v.id, apagadoSolo: v.apagadoSolo, fallo: [fallo, ...errores].filter(Boolean).join('; ') || null,
    respondioEnS: seg(v.respondio, v.creado), apagadoEnS: seg(v.apagado, v.respondio), vigilante: v.vigilante, ...cierre,
  };
  writeFileSync(join(o.dir, 'simulacro.json'), JSON.stringify({ ...r, gpu: p.gpu, umbralS: o.umbralS, codigo: o.codigo }, null, 2));
  return r;
}
