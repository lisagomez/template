/**
 * El hilo de cada clip (lazo `l-hilo`): el `task_id` del trío une el registro por clip, su asiento en el
 * libro de gasto, la traza del Orquestador, la referencia de su origen (el job del pod o el registro de
 * AI Gateway) y la correspondencia sellada. Este cruce tiene que dar 0 clips sin hilo y 0 asientos sin
 * clip. El paquete ciego, en cambio, no lleva el `task_id`: eso lo comprueba `verificaCeguera`.
 */
import type { FilaGasto } from '../../trio/dist/index.js';
import type { Correspondencia } from './ciego.js';
import type { Leido } from './registro.js';
import { CLASE_CLIP } from './tope.js';

export interface EventoTraza { readonly tipo: string; readonly detalle: Record<string, unknown>; readonly cuando: string }

export interface Cruce { readonly intentos: number; readonly hallazgos: readonly string[] }

function cruzaIntentos(l: Leido, filas: readonly FilaGasto[], trazas: ReadonlyMap<string, readonly EventoTraza[]>, h: string[]): void {
  for (const i of l.intentos) {
    const id = `${i.task_id}#${i.intento}`;
    const asientos = filas.filter((f) => f.clase === CLASE_CLIP && f.task_id === i.task_id && f.intento === i.intento);
    if (asientos.length !== 1) h.push(`${id}: ${asientos.length} asientos en el libro (se espera 1)`);
    else if (asientos[0]!.costoUsd !== i.costo.usd) h.push(`${id}: el libro dice ${asientos[0]!.costoUsd}, el registro ${i.costo.usd}`);
    const t = trazas.get(i.task_id) ?? [];
    if (!t.some((e) => e.tipo === 'tarea' && e.detalle.intento === i.intento)) h.push(`${id}: la traza del trío no tiene la tarea de este intento`);
    if (!l.juicios.some((j) => j.task_id === i.task_id && j.intento === i.intento)) h.push(`${id}: sin juicio del Supervisor`);
    if (i.salida === 'clip' && !i.ref_origen) h.push(`${id}: clip sin referencia de su origen (job o registro de la pasarela)`);
  }
  for (const f of filas.filter((x) => x.clase === CLASE_CLIP)) {
    if (!l.intentos.some((i) => i.task_id === f.task_id && i.intento === f.intento)) h.push(`${f.task_id}#${f.intento}: asiento de clip sin intento en el registro`);
  }
}

export function cruzaHilo(l: Leido, filas: readonly FilaGasto[], trazas: ReadonlyMap<string, readonly EventoTraza[]>, c: Correspondencia | null): Cruce {
  const h: string[] = [];
  cruzaIntentos(l, filas, trazas, h);
  if (c) {
    const sellados = new Set(c.entradas.map((e) => e.task_id));
    for (const ci of l.cierres.filter((x) => x.cierre === 'valida')) {
      if (!sellados.has(ci.task_id)) h.push(`${ci.task_id}: toma válida que no está en la correspondencia sellada`);
    }
    for (const e of c.entradas) {
      if (!l.cierres.some((x) => x.task_id === e.task_id && x.cierre === 'valida')) h.push(`${e.codigo}: en la correspondencia sin toma válida`);
    }
  }
  return { intentos: l.intentos.length, hallazgos: h };
}
