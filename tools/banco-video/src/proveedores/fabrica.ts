/**
 * Arma los proveedores de un proceso según el entorno. Dos modos y ninguno sale a la red por omisión:
 *
 *  - `simulados`: los clientes de verdad contra los simulados en 127.0.0.1 (red local: no puede salir).
 *  - `reales`: los clientes contra RunPod y Cloudflare, con la red del candado. Sin la bandera de gasto
 *    (`BANCO_VIDEO_GASTO`), toda llamada lanza `SinPermisoDeGasto` antes de tocar la red.
 *
 * Las llaves se leen de archivos (0600) que el laboratorio escribió desde su terminal: nunca del chat,
 * nunca de un argumento, y nunca se imprimen.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ArchivoMotores } from '../escenas.js';
import { generadorWorkersAi, motorWorkersAi } from './cloudflare.js';
import { motorPod } from './pod.js';
import { creaRed, creaRedLocal, gastoAutorizado } from './red.js';
import type { GeneradorImagen, MotorVideo } from './tipos.js';

export type Modo = 'simulados' | 'reales';

export interface Proveedores {
  readonly modo: Modo;
  readonly motores: ReadonlyMap<string, MotorVideo>;
  readonly imagen: GeneradorImagen;
}

/** Lo que el conductor deja del pod encendido, para que el Ejecutor sepa a dónde hablar. */
export interface PodActual { readonly id: string; readonly base: string; readonly tarifaUsdHora: number | null }
export const RUTA_POD = (dirEstado: string) => join(dirEstado, 'pod.json');

const leeLlave = (ruta: string | undefined, que: string) => () => {
  if (!ruta || !existsSync(ruta)) throw new Error(`falta la llave de ${que} (archivo ${ruta ? 'ausente' : 'sin declarar'})`);
  return readFileSync(ruta, 'utf8').trim();
};

export function proveedoresDe(env: Readonly<Record<string, string | undefined>>, config: ArchivoMotores, dirEstado: string): Proveedores {
  const modo: Modo = env.BANCO_VIDEO_PROVEEDORES === 'simulados' ? 'simulados' : 'reales';
  const red = modo === 'simulados' ? creaRedLocal() : creaRed({ gasto: gastoAutorizado(env) });
  const pod = (): PodActual => {
    const ruta = RUTA_POD(dirEstado);
    if (!existsSync(ruta)) throw new Error('no hay pod encendido para esta corrida');
    return JSON.parse(readFileSync(ruta, 'utf8')) as PodActual;
  };
  const cf = {
    red,
    cuenta: env.BANCO_VIDEO_CF_CUENTA ?? 'simulada',
    gateway: env.BANCO_VIDEO_CF_GATEWAY ?? 'banco-video',
    llave: modo === 'simulados' ? () => 'simulada' : leeLlave(env.BANCO_VIDEO_LLAVE_CF, 'Cloudflare'),
    ...(modo === 'simulados' ? { base: env.BANCO_VIDEO_CF_URL } : {}),
  };
  const motores = new Map<string, MotorVideo>();
  for (const m of config.motores) {
    if (m.clase === 'abierto') {
      motores.set(m.id, motorPod({
        id: m.id, aceptaFotograma: m.acepta_fotograma, red, base: () => pod().base,
        token: modo === 'simulados' ? () => env.BANCO_VIDEO_POD_TOKEN ?? '' : leeLlave(env.BANCO_VIDEO_TOKEN_POD, 'el pod'),
        tarifaUsdS: () => { const t = pod().tarifaUsdHora; return t === null ? null : t / 3600; },
        pausaMs: Number(env.BANCO_VIDEO_PAUSA_MS ?? 2_000),
        // el plazo de un intento lo fija la corrida con los del servidor del pod (`plazosCorrida`); sin él, 1 h
        ...(Number(env.BANCO_VIDEO_PLAZO_INTENTO_MS) > 0 ? { plazoMs: Number(env.BANCO_VIDEO_PLAZO_INTENTO_MS) } : {}),
      }));
    } else {
      motores.set(m.id, motorWorkersAi({ ...cf, id: m.id, modelo: String(m.modelo), aceptaFotograma: m.acepta_fotograma }));
    }
  }
  const modeloImagen = (config as ArchivoMotores & { imagen?: { modelo?: string } }).imagen?.modelo ?? '';
  return { modo, motores, imagen: generadorWorkersAi({ ...cf, modelo: modeloImagen }) };
}
