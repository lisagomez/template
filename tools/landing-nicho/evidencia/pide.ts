/**
 * Pedir landings por A2A como lo haría otro agente: conversa hasta que la solicitud pasa al trío.
 * Lo usan la primera página medida y la matriz.
 */
import type { ClienteA2A, Laboratorio, VistaTarea } from '../../trio/dist/a2a/index.js';

export interface TareaVista { task_id: string; estado: string; intentos: number; huella: string | null; motivo: string | null; objetivo: string }
export interface VistaSolicitud { id: string; fase: string; pregunta: string | null; vista_previa: unknown; rechazo: string | null; tareas: TareaVista[] }

export const solicitudDe = (v: VistaTarea) => v.artefactos.solicitud as unknown as VistaSolicitud;

const CONVERSION: Readonly<Record<string, string>> = { 'turno-25': 'agendar un diagnóstico', 'nogal-y-sal': 'abrir la cotización por WhatsApp', 'faro-textil': 'pedir una muestra' };

/** Contexto declarado por etapa. Sin datos de tráfico: las cifras quedan ausentes. */
export const contextosDe = (inquilino: string) => ({
  descubre: { tipo: 'declarado', etapa: 'descubre', origen: 'buscador y contenido', conversion: CONVERSION[inquilino] },
  compara: { tipo: 'declarado', etapa: 'compara', origen: 'referencias y comparativas', conversion: CONVERSION[inquilino], objeciones: ['¿cuánto cuesta?', '¿se conecta con lo que ya usamos?', '¿qué pasa con los datos?'] },
  decide: { tipo: 'declarado', etapa: 'decide', origen: 'referido directo', conversion: CONVERSION[inquilino] },
});

export interface PasoConversacion { readonly quien: 'pide' | 'orquestador'; readonly texto: string }

export interface PedidoLanding {
  readonly inquilino: string;
  readonly entrada: Record<string, unknown>;
  /** Respuestas en orden a lo que el Orquestador pregunte. */
  readonly respuestas: readonly Record<string, unknown>[];
}

/** Conversa hasta llegar al trío. Devuelve la vista y la conversación tal como ocurrió. */
export async function conversa(c: ClienteA2A, p: PedidoLanding): Promise<{ vista: VistaTarea; conversacion: PasoConversacion[] }> {
  const conversacion: PasoConversacion[] = [{ quien: 'pide', texto: JSON.stringify(p.entrada).slice(0, 160) }];
  let v = await c.envia(p.inquilino, 'pide', { departamento: 'landing', entrada: p.entrada });
  for (const r of p.respuestas) {
    if (v.estado !== 'espera' || !solicitudDe(v).pregunta) break;
    conversacion.push({ quien: 'orquestador', texto: solicitudDe(v).pregunta! });
    conversacion.push({ quien: 'pide', texto: JSON.stringify(r) });
    v = await c.envia(p.inquilino, 'responde', { entrada: r }, { taskId: v.id, contextId: v.contextId });
  }
  return { vista: v, conversacion };
}

/** Espera a que todas las tareas de la solicitud salgan de vuelo. */
export async function esperaTrio(lab: Laboratorio, inquilino: string, id: string, maxMs = 1_800_000, alAvanzar?: (t: TareaVista[]) => void): Promise<VistaTarea> {
  let visto = '';
  return lab.espera(inquilino, id, {
    maxMs,
    alVer: (v) => {
      const t = solicitudDe(v).tareas;
      const firma = t.map((x) => x.estado).join();
      if (firma !== visto) { visto = firma; alAvanzar?.(t); }
    },
  });
}
