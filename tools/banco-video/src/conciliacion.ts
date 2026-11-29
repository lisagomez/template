/**
 * Conciliar el pod con su facturación: lo que el libro anotó a tarifa, contra lo que RunPod dice que cobró.
 *
 *  - La facturación de RunPod va ATRASADA: medido el 2026-11-29, a dos minutos de terminar un pod que estuvo
 *    83 min encendido, la hora de 00:00 a 01:00 traía 0.24 USD (cinco minutos de GPU). Tomarla por definitiva
 *    bajó el libro 2.78 USD por debajo de lo gastado, y el tope dejó de contar ese dinero.
 *  - Por eso solo se baja a lo cobrado si lo cobrado llega casi a la tarifa (`TOLERANCIA_ATRASO`). Más abajo, la
 *    facturación va atrasada: el pod queda en tarifa, y si un ajuste anterior lo había bajado, se revierte.
 *    Subir a lo cobrado no pide nada: contar de más protege el tope; contar de menos lo rompe.
 *  - Idempotente: los ajustes anteriores del mismo pod entran en la cuenta, y si no hay nada que mover no se anota.
 *  - Del pod son sus filas (`ref` = su id) y los clips de los motores abiertos anotados mientras vivía; los de
 *    otro pod no.
 */
import type { FilaGasto } from '../../trio/dist/index.js';
import { INQUILINO } from './rutas.js';
import { CLASE_CLIP, CLASE_GPU_SIN_CLIP } from './tope.js';

export const CLASE_AJUSTE = 'ajuste_facturacion';
/** Lo cobrado puede quedar hasta un 5 % debajo de la tarifa (el reloj del conductor corre de más); más, es atraso. */
export const TOLERANCIA_ATRASO = 0.05;

const redondea = (n: number) => Math.round(n * 1e6) / 1e6;

/** Los motores que corren en el pod (los abiertos): sus clips se pagan con el pod. */
export const motoresAbiertos = (m: { readonly motores: readonly { readonly id: string; readonly clase: string }[] }): Set<string> =>
  new Set(m.motores.filter((x) => x.clase === 'abierto').map((x) => x.id));

/**
 * Las filas del pod: las suyas y los clips de los motores abiertos desde su primera fila (el pod listo, antes de
 * cualquier clip) hasta que aparece la de otro pod.
 */
export function filasDelPod(filas: readonly FilaGasto[], podId: string, abiertos: ReadonlySet<string>): FilaGasto[] {
  const desde = filas.find((f) => f.ref === podId)?.cuando;
  if (desde === undefined) return [];
  const hasta = filas.find((f) => f.clase === CLASE_GPU_SIN_CLIP && f.ref !== podId && f.cuando > desde)?.cuando;
  const delPod = (f: FilaGasto) => f.clase === CLASE_CLIP && abiertos.has(f.modelo) && f.cuando >= desde && (hasta === undefined || f.cuando < hasta);
  return filas.filter((f) => f.ref === podId || delPod(f));
}

export interface Conciliacion {
  /** Lo que hay que anotar para dejar el pod donde toca; `null` si ya está ahí. */
  readonly ajuste: number | null;
  /** De dónde sale la cifra en la que queda el pod: lo cobrado, o la tarifa mientras la facturación va atrasada. */
  readonly origen: 'cobrado' | 'tarifa';
  readonly texto: string;
}

export function concilia(o: { readonly filas: readonly FilaGasto[]; readonly cobrado: number | null }): Conciliacion {
  const tarifa = o.filas.filter((f) => f.clase !== CLASE_AJUSTE).reduce((n, f) => n + (f.costoUsd ?? 0), 0);
  const previo = o.filas.filter((f) => f.clase === CLASE_AJUSTE).reduce((n, f) => n + (f.costoUsd ?? 0), 0);
  const cobrado = o.cobrado;
  const atrasada = cobrado === null || cobrado < tarifa * (1 - TOLERANCIA_ATRASO);
  const ajuste = redondea((atrasada ? tarifa : cobrado) - (tarifa + previo));
  const mueve = Math.abs(ajuste) >= 1e-6 ? ajuste : null;
  const anotado = mueve === null ? 'nada que ajustar' : `ajuste al libro de US$${ajuste.toFixed(4)}`;
  const origen = atrasada ? 'tarifa' : 'cobrado';
  if (cobrado === null) return { ajuste: mueve, origen, texto: `la facturación del pod todavía no lo trae: queda en tarifa (US$${tarifa.toFixed(4)}); ${anotado}` };
  if (atrasada) {
    return { ajuste: mueve, origen, texto: `la facturación del pod va atrasada (US$${cobrado.toFixed(4)} frente a US$${tarifa.toFixed(4)} por tarifa): queda en tarifa hasta que la alcance; ${anotado}` };
  }
  return { ajuste: mueve, origen, texto: `el pod facturó US$${cobrado.toFixed(4)} (tarifa US$${tarifa.toFixed(4)}); ${anotado}` };
}

/** La fila que deja el pod conciliado. */
export function filaDeAjuste(o: { readonly podId: string; readonly ajuste: number; readonly origen: string; readonly cobrado: number | null; readonly ahora: number }): FilaGasto {
  return { cuando: new Date(o.ahora).toISOString(), inquilino: INQUILINO, task_id: `pod-${o.podId}`, intento: 1, clase: CLASE_AJUSTE, modelo: 'gpu', uso: null, costoUsd: o.ajuste, costoProveedorUsd: o.cobrado, origen: o.origen, ref: o.podId };
}

/** Concilia el pod sobre el libro y anota el ajuste si hace falta. Lo usan el conductor y `concilia`. */
export function conciliaEnLibro(o: {
  readonly libro: { filas(): FilaGasto[]; anota(f: FilaGasto): void };
  readonly podId: string;
  readonly abiertos: ReadonlySet<string>;
  readonly cobrado: number | null;
  readonly ahora: number;
}): string {
  const r = concilia({ filas: filasDelPod(o.libro.filas(), o.podId, o.abiertos), cobrado: o.cobrado });
  if (r.ajuste !== null) o.libro.anota(filaDeAjuste({ podId: o.podId, ajuste: r.ajuste, origen: r.origen, cobrado: o.cobrado, ahora: o.ahora }));
  return r.texto;
}
