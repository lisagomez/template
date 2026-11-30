/**
 * El RECORRIDO de la entrevista por A2A, como lo haría otro agente: JSON-RPC local contra el servicio del trío.
 *  - Pyme sintética: la dueña contesta desde su guion observable, turno por turno, en la MISMA tarea, hasta escoger
 *    con su cita entre las opciones del Estratega.
 *  - Turno 25: la tarea se abre y queda en INPUT_REQUIRED con su pregunta. El agente nunca contesta por el
 *    laboratorio: inventar una respuesta es inventar un dato del cliente.
 */
import type { ClienteA2A, VistaTarea } from '../../../trio/dist/a2a/index.js';
import { CONFIRMA_CHOQUES, ESCENARIO_QUE_TEME, eligeLaDuena, guionDeLaDuena, pesosDeLaDuena } from '../sinteticos/index.js';

export interface Turno {
  readonly n: number;
  readonly taskId: string;
  readonly estado: string;
  readonly hueco: string | null;
  readonly pendientes: number;
  readonly pregunta: string;
  readonly respuesta: string | null;
  readonly casos: number;
  /** Los casos de uso tal como los vio quien contesta en ese turno (id, quién, qué le impide, con su cita). */
  readonly listaCasos: readonly { readonly id: string; readonly quien: string; readonly impide: string }[];
  readonly cambioDeCasos: { nuevos: string[]; idos: string[]; iguales: boolean } | null;
}

interface DatosDeSolicitud {
  readonly campo?: string | null;
  readonly pendientes?: readonly string[];
  readonly casos?: readonly { id: string; quien: string; impide: string }[];
  readonly ultimaDiferencia?: Turno['cambioDeCasos'];
  readonly escenarios?: readonly { id: string; tipos: string[] }[];
  readonly presentacion?: { escenarios: { id: string; tipos: string[] }[]; opciones: { id: string; recomendable: boolean; porEscenario: { escenario: string; perdidaEquilibrio: number }[] }[] };
}

const solicitud = (v: VistaTarea) => {
  const s = (v.artefactos.solicitud ?? {}) as unknown as { id: string; fase: string; pregunta: string | null; vista_previa?: DatosDeSolicitud & { hueco?: string; opciones?: unknown } };
  const d = s.vista_previa ?? {};
  return { ...s, datos: { ...d, campo: d.hueco ?? null, presentacion: d.opciones ? (d as unknown as DatosDeSolicitud['presentacion']) : undefined } as DatosDeSolicitud };
};

const turnoDe = (n: number, v: VistaTarea, respuesta: string | null): Turno => {
  const s = solicitud(v);
  const d = s.datos ?? {};
  return { n, taskId: v.id, estado: v.estado, hueco: d.campo ?? null, pendientes: d.pendientes?.length ?? 0, pregunta: s.pregunta ?? v.motivo ?? '', respuesta, casos: d.casos?.length ?? 0, listaCasos: (d.casos ?? []).map((c) => ({ id: c.id, quien: c.quien, impide: c.impide })), cambioDeCasos: d.ultimaDiferencia ?? null };
};

function respuestaDeLaDuena(d: DatosDeSolicitud, fase: string): { entrada: Record<string, unknown>; texto: string } {
  if (fase === 'eleccion' && d.presentacion) {
    const teme = ESCENARIO_QUE_TEME(d.presentacion.escenarios) ?? 'base';
    const opciones = d.presentacion.opciones.map((o) => ({ opcion: o.id, recomendable: o.recomendable, perdidaEn: Object.fromEntries(o.porEscenario.map((x) => [x.escenario, x.perdidaEquilibrio])) }));
    const r = eligeLaDuena(opciones, teme);
    const opcion = (r.valor as { opcion: string }).opcion;
    return { entrada: { eleccion: { opcion, cita: r.texto } }, texto: r.texto };
  }
  if (d.campo === 'escenarios.choques') return { entrada: { respuesta: { texto: CONFIRMA_CHOQUES.texto, valor: CONFIRMA_CHOQUES.valor } }, texto: CONFIRMA_CHOQUES.texto };
  if (d.campo === 'escenarios.pesos') {
    const p = pesosDeLaDuena(d.escenarios ?? []);
    return { entrada: { respuesta: { texto: p.texto, valor: p.valor } }, texto: p.texto };
  }
  const r = guionDeLaDuena()[d.campo ?? ''];
  if (!r) return { entrada: { respuesta: { texto: 'No sé.', valor: null } }, texto: 'No sé.' };
  return { entrada: { respuesta: { texto: r.texto, ...(r.valor === null ? {} : { valor: r.valor }) } }, texto: r.texto };
}

/** La entrevista de la pyme sintética de punta a punta. Corta si la tarea cambia de id (no sería la misma tarea). */
export async function entrevistaSintetica(c: ClienteA2A, inquilino: string, maxTurnos = 60): Promise<{ turnos: Turno[]; final: VistaTarea }> {
  let v = await c.envia(inquilino, 'growth-nova.entrevista', {});
  const turnos: Turno[] = [turnoDe(1, v, null)];
  const id = v.id;
  for (let n = 2; n <= maxTurnos && v.estado === 'espera'; n++) {
    const s = solicitud(v);
    const r = respuestaDeLaDuena(s.datos ?? {}, s.fase);
    v = await c.envia(inquilino, 'growth-nova.entrevista', r.entrada, { taskId: v.id, contextId: v.contextId });
    if (v.id !== id) throw new Error(`la respuesta abrió otra tarea (${v.id} ≠ ${id})`);
    turnos.push(turnoDe(n, v, r.texto));
  }
  return { turnos, final: v };
}

/** La entrevista de Turno 25: abierta, sin contestar. */
export async function entrevistaDeLaCasa(c: ClienteA2A, inquilino: string): Promise<{ turno: Turno; pendientes: readonly string[] }> {
  const v = await c.envia(inquilino, 'growth-nova.entrevista', {});
  return { turno: turnoDe(1, v, null), pendientes: solicitud(v).datos?.pendientes ?? [] };
}
