/** Tipos del lienzo: los del núcleo del Estudio (solo tipos: el cliente no importa su código) y las respuestas de la ruta. */
export type {
  Componente, Dashboard, DatosComponente, DatosTablero, DiferenciaDashboard, CambioCifra, FiltroDashboard, Fila, Serie, Senal, Alerta, Definicion, Plan,
} from '../../../../tools/estudio-dashboards/dist/index.js';
import type { Alerta, CambioCifra, DatosTablero, Dashboard, Definicion, DiferenciaDashboard, Plan, Propuesta } from '../../../../tools/estudio-dashboards/dist/index.js';
import type { RAZONES_ESTUDIO } from '../../../../tools/estudio-dashboards/dist/evolucion/index.js';

export interface MetricaListada { readonly nombre: string; readonly etiqueta: string; readonly tipo: string; readonly unidad: string; readonly dueno: string | null; readonly descripcion: string }
export interface VersionListada { readonly n: number; readonly padre: number | null; readonly autor: string; readonly resumen: string; readonly instruccion: string | null; readonly cuando: string }
export interface Geografia {
  readonly dimension: string;
  readonly puntos: readonly { readonly valor: string; readonly lat: number; readonly lon: number; readonly region: string }[];
  readonly rejilla: { readonly lon0: number; readonly lat1: number; readonly paso: number; readonly nx: number; readonly ny: number; readonly celdas: readonly (readonly [number, number])[] };
}
export interface Estado {
  readonly tablero: { readonly tablero: string; readonly version: number; readonly oficial: number | null; readonly dashboard: Dashboard; readonly versiones: readonly VersionListada[] };
  readonly datos: DatosTablero;
  readonly catalogo: readonly MetricaListada[];
  readonly geografia: Geografia;
  readonly gasto: { readonly gastadoUsd: number; readonly presupuestoUsd: number; readonly nivel: string };
  readonly agente: string | null;
  /** De quién son los datos (golfo_norte ficticia o la capa sintética de Meta). */
  readonly contexto?: string;
  /** La capa del cliente (spec 022): su versión y las cápsulas activas. `null` fuera de golfo_norte. */
  readonly capa?: EstadoCapa | null;
}
/**
 * `huella`: la de la vuelta pendiente en el servidor; con ella se aplica (entra a la historia) o se corrige (spec 022).
 * `ajustes`: lo que la capa del cliente le cambió al plan del modelo.
 */
export interface Vuelta { readonly entendi: string; readonly texto: string; readonly plan: Plan | null; readonly error: string | null; readonly costoUsd: number | null; readonly ms: { readonly modelo: number; readonly total: number }; readonly intentos: number; readonly modelo: string; readonly versionPrompt: string; readonly huella?: string | null; readonly ajustes?: readonly string[] }
export interface RespuestaInstruccion {
  readonly version: number;
  readonly vuelta: Vuelta;
  readonly propuesta: { readonly dashboard: Dashboard; readonly parche: unknown; readonly tocados: readonly string[]; readonly globales: readonly string[] } | null;
  readonly datos: DatosTablero | null;
  readonly explicacion: Definicion | null;
  readonly alerta: Alerta | null;
  readonly propuestaMetrica: Propuesta | null;
}
export interface Comparacion { readonly diferencia: DiferenciaDashboard; readonly cifras: readonly CambioCifra[] | null }

/** Los códigos de razón del Estudio (spec 022, RF-14): la lista cerrada vive en el núcleo; aquí solo su tipo. */
export type RazonEstudio = (typeof RAZONES_ESTUDIO)[number];
export interface PedidoCorreccion { readonly razon: RazonEstudio; readonly de?: string; readonly a?: string; readonly termino?: string }
/** Lo que vuelve de `corregir`: la cápsula candidata y lo que decidió el Supervisor, con el radio en su evidencia. */
export interface RespuestaCorreccion {
  readonly capsula: { readonly id: string; readonly gene: string | null; readonly razon: string; readonly entidad: string | null; readonly activable: boolean; readonly parametros: Readonly<Record<string, string>> };
  readonly fase: string;
  readonly rechazo: string | null;
  /** RF-11: el mismo código vuelve sobre una cápsula activa; va a una persona y no sale otra cápsula. */
  readonly pregunta: string | null;
  readonly estado: string | null;
  readonly motivo: string | null;
  readonly veredicto: 'aprobado' | 'rechazado' | null;
  readonly gates: readonly { readonly regla: string; readonly estado: string; readonly evidencia: string }[];
  /** Si el Supervisor la dejó pasar: la tarea y la huella que la persona aprueba (fase 3). */
  readonly tarea: string | null;
  readonly huella: string | null;
  /** Lo que pasó al aprobarla, cuando la persona lo hizo. */
  readonly activacion?: RespuestaCapsula;
}

/** La capa de un cliente: cada activación y cada reversión es una versión nueva. La estrategia la declara el cliente. */
export interface EstadoCapa { readonly version: number; readonly estrategia: 'balanced' | 'harden' | 'inválida'; readonly activas: readonly { readonly id: string; readonly gene: string | null; readonly entidad: string | null; readonly termino: string | null }[] }
/** Lo que vuelve de aprobar o revertir una cápsula. */
export interface RespuestaCapsula { readonly ok: boolean; readonly version?: number; readonly motivo?: string; readonly capsula: string; readonly capa: EstadoCapa | null }
