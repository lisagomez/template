/**
 * El estado del trío. Un solo escritor: el Orquestador. Toda operación lleva el inquilino: no hay
 * lectura que cruce, y la implementación de PGlite lo impone además con RLS forzada.
 *
 * Esta versión en memoria es para pruebas: no es durable y no finge serlo.
 */
import type { Estado, Resultado, Tarea, Veredicto } from '../contrato.js';

export interface FilaTarea {
  readonly task_id: string;
  readonly inquilino: string;
  readonly solicitud_id: string | null;
  readonly departamento: string;
  readonly estado: Estado;
  readonly intentos: number;
  readonly tarea: Tarea;
  readonly resultado: Resultado | null;
  readonly veredicto: Veredicto | null;
  readonly huella: string | null;
  readonly motivo: string | null;
}

export interface EventoTarea {
  readonly task_id: string;
  readonly tipo: string;
  readonly detalle: Record<string, unknown>;
  readonly cuando: string;
}

export interface Aprobacion {
  readonly task_id: string;
  readonly huella: string;
  readonly persona: string;
  readonly cuando: string;
}

export interface Solicitud {
  readonly id: string;
  readonly inquilino: string;
  readonly departamento: string;
  readonly fase: string;
  readonly pregunta: string | null;
  readonly vista_previa: unknown;
  readonly datos: Record<string, unknown>;
  readonly tareas: readonly string[];
  readonly rechazo: string | null;
}

export type CambiosTarea = Partial<Pick<FilaTarea, 'estado' | 'intentos' | 'tarea' | 'resultado' | 'veredicto' | 'huella' | 'motivo'>>;

export interface AlmacenTrio {
  creaTarea(f: FilaTarea): Promise<void>;
  leeTarea(inquilino: string, taskId: string): Promise<FilaTarea | null>;
  cambiaTarea(inquilino: string, taskId: string, c: CambiosTarea): Promise<void>;
  anotaEvento(inquilino: string, e: EventoTarea): Promise<void>;
  eventos(inquilino: string, taskId: string): Promise<EventoTarea[]>;
  enVuelo(inquilino: string): Promise<FilaTarea[]>;
  guardaAprobacion(inquilino: string, a: Aprobacion): Promise<void>;
  aprobacion(inquilino: string, taskId: string): Promise<Aprobacion | null>;
  guardaSolicitud(s: Solicitud): Promise<void>;
  leeSolicitud(inquilino: string, id: string): Promise<Solicitud | null>;
}

const k = (inquilino: string, id: string) => `${inquilino}\0${id}`;

export class AlmacenMemoria implements AlmacenTrio {
  private readonly tareas = new Map<string, FilaTarea>();
  private readonly listaEventos = new Map<string, EventoTarea[]>();
  private readonly aprobaciones = new Map<string, Aprobacion>();
  private readonly solicitudes = new Map<string, Solicitud>();

  async creaTarea(f: FilaTarea): Promise<void> { this.tareas.set(k(f.inquilino, f.task_id), f); }
  async leeTarea(inquilino: string, taskId: string): Promise<FilaTarea | null> { return this.tareas.get(k(inquilino, taskId)) ?? null; }
  async cambiaTarea(inquilino: string, taskId: string, c: CambiosTarea): Promise<void> {
    const f = this.tareas.get(k(inquilino, taskId));
    if (f) this.tareas.set(k(inquilino, taskId), { ...f, ...c });
  }
  async anotaEvento(inquilino: string, e: EventoTarea): Promise<void> {
    const c = k(inquilino, e.task_id);
    this.listaEventos.set(c, [...(this.listaEventos.get(c) ?? []), e]);
  }
  async eventos(inquilino: string, taskId: string): Promise<EventoTarea[]> { return this.listaEventos.get(k(inquilino, taskId)) ?? []; }
  async enVuelo(inquilino: string): Promise<FilaTarea[]> {
    return [...this.tareas.values()].filter((f) => f.inquilino === inquilino && (f.estado === 'en_ejecucion' || f.estado === 'en_revision'));
  }
  async guardaAprobacion(inquilino: string, a: Aprobacion): Promise<void> { this.aprobaciones.set(k(inquilino, a.task_id), a); }
  async aprobacion(inquilino: string, taskId: string): Promise<Aprobacion | null> { return this.aprobaciones.get(k(inquilino, taskId)) ?? null; }
  async guardaSolicitud(s: Solicitud): Promise<void> { this.solicitudes.set(k(s.inquilino, s.id), s); }
  async leeSolicitud(inquilino: string, id: string): Promise<Solicitud | null> { return this.solicitudes.get(k(inquilino, id)) ?? null; }
}
