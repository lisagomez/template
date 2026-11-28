/**
 * El pod de la corrida (TAR-13): lo que lleva en el entorno y cuánto vive. Lo arma el comando `corrida`;
 * aquí, para que se pruebe sin encender nada.
 *
 *  - La vida máxima es la del C3 del PRP-019 (8 h), salvo la que el laboratorio fijó para la GPU elegida
 *    (`config/motores.json`, `gpu.vida_max_h`): en la A100, 10.5 h, lo que pagan los 25 USD a su tarifa.
 *    Un límite solo vale para su GPU: si la configuración vuelve a otra, vuelven las 8 h.
 *  - El token de Hugging Face va en el entorno del pod porque solo lo necesita la descarga de LTX-2.5
 *    (D-3). El servidor lo saca de su entorno al arrancar, y el arranque se lo quita al vigilante.
 */
import type { ArchivoMotores } from './escenas.js';
import { arranqueDelPod, type PaquetePod } from './proveedores/arranque.js';

export const VIDA_MAX_H_POR_OMISION = 8;

export function vidaMaxH(m: ArchivoMotores): number {
  const porGpu = (m.gpu as { vida_max_h?: Readonly<Record<string, number>> }).vida_max_h ?? {};
  const h = porGpu[m.gpu.tipo];
  if (h === undefined) return VIDA_MAX_H_POR_OMISION;
  if (!(h > 0 && h <= 24)) throw new Error(`vida_max_h de ${m.gpu.tipo} fuera de rango: ${h}`);
  return h;
}

/** El entorno del pod que se prepara y genera: sin `BANCO_PREPARA=no`, con los dos tokens y la vida máxima. */
export function envCorrida(p: PaquetePod, puerto: number, o: { tokenPod: string; tokenHf: string; vidaMaxH: number }): Record<string, string> {
  if (o.tokenPod.length < 32) throw new Error('el token del pod tiene que tener 32 caracteres o más');
  if (!o.tokenHf) throw new Error('falta el token de Hugging Face: LTX-2.5 es de acceso restringido (D-3)');
  return { ...arranqueDelPod(p, puerto).env, BANCO_TOKEN: o.tokenPod, HF_TOKEN: o.tokenHf, VIGILANTE_VIDA_MAX_S: String(Math.round(o.vidaMaxH * 3600)) };
}

/** El nombre de la variable con la que el Ejecutor del trío recibe el plazo de un intento en el pod. */
export const VARIABLE_PLAZO_INTENTO = 'BANCO_VIDEO_PLAZO_INTENTO_MS';

/**
 * Los plazos del conductor, sacados de los del servidor del pod (`config/pod.json`, `plazos`), para que nadie
 * corte antes que el que manda (TAR-13, B1 y B2 del mapa de la corrida):
 *  - un intento en el pod dura como mucho la carga del motor más la generación: se le dan 5 min más;
 *  - una toma son dos intentos (RF-17) más el juicio del Supervisor: se le dan 10 min más.
 */
export function plazosCorrida(p: { readonly carga_s: number; readonly genera_s: number }): { intentoMs: number; tomaMs: number } {
  const intentoMs = (p.carga_s + p.genera_s) * 1000 + 300_000;
  return { intentoMs, tomaMs: 2 * intentoMs + 600_000 };
}
