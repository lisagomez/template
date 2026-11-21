/**
 * La tarea larga del encargo, con su progreso por estación. Es el estado que el A2A muestra (GetTask):
 * submitted → working (estación por estación) → input-required (espera la aprobación humana) → completed.
 */

export const ESTACIONES = [
  'investigacion', 'guion', 'critica', 'voz', 'escaleta', 'visuales', 'montaje', 'render', 'qa', 'paquete', 'supervisor', 'aprobacion',
] as const;
export type Estacion = (typeof ESTACIONES)[number];

export type EstadoTarea = 'submitted' | 'working' | 'input-required' | 'completed' | 'failed' | 'canceled' | 'rejected';
export type EstadoEstacion = 'pendiente' | 'en-curso' | 'hecha' | 'fallida';

export interface Paso {
  readonly estacion: Estacion;
  readonly estado: EstadoEstacion;
  readonly nota?: string;
  readonly cuando?: string;
}

export interface Tarea {
  readonly id: string;
  readonly contexto: string;
  readonly estado: EstadoTarea;
  readonly pasos: readonly Paso[];
  readonly encargo: unknown;
  readonly solicitante: string;
  readonly creada: string;
  readonly actualizada: string;
  readonly mensaje?: string;
  readonly huellaPaquete?: string;
  readonly artefactos?: Readonly<Record<string, unknown>>;
  /** Qué espera una tarea en `input-required`: la aprobación del paquete (por defecto) o las ediciones del guion. */
  readonly espera?: 'aprobacion' | 'ediciones';
}

const SIGUIENTES: Readonly<Record<EstadoTarea, readonly EstadoTarea[]>> = {
  submitted: ['working', 'failed', 'canceled', 'rejected'],
  working: ['working', 'input-required', 'failed', 'canceled'],
  'input-required': ['completed', 'working', 'failed', 'canceled', 'rejected'],
  completed: [],
  failed: [],
  canceled: [],
  rejected: [],
};

export function nuevaTarea(id: string, contexto: string, encargo: unknown, solicitante: string, ahora: string): Tarea {
  return { id, contexto, estado: 'submitted', encargo, solicitante, creada: ahora, actualizada: ahora, pasos: ESTACIONES.map((e) => ({ estacion: e, estado: 'pendiente' })) };
}

export function cambiaEstado(t: Tarea, estado: EstadoTarea, ahora: string, mensaje?: string): Tarea {
  if (t.estado !== estado && !SIGUIENTES[t.estado].includes(estado)) throw new Error(`transición inválida ${t.estado} → ${estado}`);
  return { ...t, estado, actualizada: ahora, ...(mensaje !== undefined ? { mensaje } : {}) };
}

export function marcaPaso(t: Tarea, estacion: Estacion, estado: EstadoEstacion, ahora: string, nota?: string): Tarea {
  const pasos = t.pasos.map((p) => (p.estacion === estacion ? { estacion, estado, cuando: ahora, ...(nota ? { nota } : {}) } : p));
  const base = t.estado === 'submitted' ? cambiaEstado(t, 'working', ahora) : t;
  return { ...base, pasos, actualizada: ahora, mensaje: `${estacion}: ${estado}${nota ? ` — ${nota}` : ''}` };
}

export function esTerminal(e: EstadoTarea): boolean {
  return SIGUIENTES[e].length === 0;
}

/** Resumen corto del progreso, para el mensaje de estado que ve el agente que encargó. */
export function progreso(t: Tarea): string {
  const hechas = t.pasos.filter((p) => p.estado === 'hecha').length;
  const actual = t.pasos.find((p) => p.estado === 'en-curso');
  return `${hechas}/${t.pasos.length} estaciones${actual ? ` · en curso: ${actual.estacion}` : ''}`;
}
