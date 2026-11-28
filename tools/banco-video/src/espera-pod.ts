/**
 * Del pod creado al primer clip (TAR-11): la imagen baja, el servidor del pod levanta y se prepara
 * (código fijado, entornos y unos 190 GB de pesos con su huella). El conductor espera, y ninguna
 * condición se rodea:
 *
 *  - mientras el pod no responde se espera: el proxy de RunPod no enruta hasta que el servidor escucha;
 *  - cuando responde, el vigilante tiene que latir (RF-23): sin apagado autónomo no se sigue;
 *  - lo que el pod lleva encendido cuenta, a tarifa, contra el tope: preparándose tampoco se pasa (RF-22);
 *  - el pod tiene que correr el código que se le mandó (su huella, la de `arranque.ts`);
 *  - listo quiere decir pesos verificados contra su revisión: lo medido queda en `preparacion.json`
 *    (RF-10: el código, los entornos y la SHA-256 de cada archivo de pesos).
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LibroDeGasto } from '../../trio/dist/index.js';
import { RUTA_LATIDO } from './estado.js';
import type { PodActual } from './proveedores/fabrica.js';
import type { Red } from './proveedores/red.js';
import { TOPE_USD, gastadoParaTope } from './tope.js';

export class PodNoListo extends Error {
  override readonly name = 'PodNoListo';
}

/** Lo que dice `/salud` del servidor del pod (`pod/servidor.py`). */
export interface SaludPod {
  readonly latido?: string | null;
  readonly fase?: string;
  readonly motivo?: string | null;
  readonly codigo?: string | null;
  readonly pasos?: Readonly<Record<string, string>>;
  readonly pesos?: readonly unknown[];
  readonly entornos?: unknown;
  /** Los segundos que el pod lleva cargando motores, en total, y si los deja cargados (sin cambio de motor). */
  readonly cargas_s?: number;
  readonly residentes?: boolean;
}

/** Lo que la espera necesita del conductor. */
export interface ContextoEspera {
  readonly red: Red;
  readonly tokenPod: string;
  readonly rutas: { readonly estado: string };
  readonly libro: LibroDeGasto;
  readonly reloj: () => number;
  readonly encendidoEn: number;
  readonly latidoMaxS?: number;
  readonly codigoPod?: string;
  readonly preparacionMaxMs?: number;
  readonly pausaPodMs?: number;
  avisa(m: string): void;
}

export const RUTA_PREPARACION = (dirEstado: string) => join(dirEstado, 'preparacion.json');
const PREPARACION_MAX_MS = 7_200_000;
const dormir = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });

async function leeSalud(c: ContextoEspera, pod: PodActual): Promise<SaludPod> {
  const r = await c.red.pide('el pod', `${pod.base}/salud`, { headers: { authorization: `Bearer ${c.tokenPod}` } });
  if (!r.ok) throw new Error(`el pod respondió ${r.status}`);
  return (await r.json()) as SaludPod;
}

function compruebaLatido(c: ContextoEspera, latido: string | null): void {
  const ahora = c.reloj();
  writeFileSync(RUTA_LATIDO(c.rutas.estado), JSON.stringify({ cuando: latido, leido: new Date(ahora).toISOString() }));
  const edad = latido ? (ahora - Date.parse(latido)) / 1000 : Infinity;
  if (edad > (c.latidoMaxS ?? 120)) throw new PodNoListo(`RF-23: el vigilante del pod no late (${latido ?? 'nunca'}): no se genera sin apagado autónomo`);
}

/** El latido, entre escenas. Devuelve la salud leída: el corte temprano usa sus segundos de carga. */
export async function refrescaLatido(c: ContextoEspera, pod: PodActual): Promise<SaludPod> {
  const s = await leeSalud(c, pod);
  compruebaLatido(c, s.latido ?? null);
  return s;
}

function topeEnPreparacion(c: ContextoEspera, pod: PodActual): void {
  const delPod = ((c.reloj() - c.encendidoEn) / 3_600_000) * (pod.tarifaUsdHora ?? 0);
  const total = gastadoParaTope(c.libro.filas()) + delPod;
  if (total >= TOPE_USD) throw new PodNoListo(`RF-22: el pod llegó al tope preparándose (US$${total.toFixed(2)} de US$${TOPE_USD}) sin generar un clip`);
}

/** Una vuelta: `null` si sigue preparándose; la salud si está listo; lanza si no lo va a estar. */
function evalua(c: ContextoEspera, s: SaludPod): SaludPod | null {
  compruebaLatido(c, s.latido ?? null);
  if (s.fase === 'error') throw new PodNoListo(`el pod no se preparó: ${s.motivo ?? 'sin motivo'}`);
  if (s.fase !== 'listo') return null;
  if (c.codigoPod && s.codigo !== c.codigoPod) throw new PodNoListo(`el pod corre otro código (${s.codigo ?? 'sin huella'}), no el que se mandó (${c.codigoPod})`);
  return s;
}

export async function esperaListo(c: ContextoEspera, pod: PodActual): Promise<SaludPod> {
  const maxMs = c.preparacionMaxMs ?? PREPARACION_MAX_MS;
  const limite = c.reloj() + maxMs;
  for (;;) {
    const s = await leeSalud(c, pod).catch(() => null);
    const listo = s ? evalua(c, s) : null;
    if (listo) return listo;
    topeEnPreparacion(c, pod);
    if (c.reloj() > limite) throw new PodNoListo(`el pod no quedó listo en ${Math.round(maxMs / 60_000)} min (fase ${s?.fase ?? 'sin respuesta'})`);
    await dormir(c.pausaPodMs ?? 15_000);
  }
}

/** RF-10: el código, los entornos y la huella de cada archivo de pesos, como los midió el pod. */
export function registraPreparacion(c: ContextoEspera, pod: PodActual, s: SaludPod): void {
  const dato = { pod: pod.id, cuando: new Date(c.reloj()).toISOString(), codigo: s.codigo ?? null, pasos: s.pasos ?? {}, pesos: s.pesos ?? [], entornos: s.entornos ?? null };
  writeFileSync(RUTA_PREPARACION(c.rutas.estado), JSON.stringify(dato, null, 2));
  c.avisa(`pod listo: ${s.pesos?.length ?? 0} archivos de pesos con su huella medida; código ${s.codigo ?? 'sin huella'}`);
}
