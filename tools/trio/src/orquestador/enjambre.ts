/**
 * El enjambre: un departamento pide un PLAN (un DAG de sub-tareas) y el Orquestador lo reparte. Es la fase 7 de
 * hermes-os-a2a (`coordinador-a2a/enjambre.py`) montada sobre el Orquestador que ya existe: cada sub-tarea es una tarea
 * más, con su Ejecutor, su Supervisor, su reintento y su tope de intentos. Aquí solo vive la decisión, sin modelo:
 *
 *  - una sub-tarea arranca cuando sus dependencias terminaron (aprobadas, o también escaladas si el plan dice `sigue`);
 *  - nunca hay más de `fan_out_max` en vuelo, y el hueco se llena en cuanto una termina (Hermes esperaba la ola entera);
 *  - antes de lanzar, el gasto de las sub-tareas se compara con `presupuesto_usd`: agotado, no se lanza nada más;
 *  - una sub-tarea que no pasa detiene el plan (`detiene`, como Hermes) o deja seguir a las demás (`sigue`, como
 *    pstack, donde el explicador trabaja con lo que haya).
 *
 * Lo que se añade a Hermes, y por qué: el presupuesto es obligatorio y mayor que cero, y un gasto que no se puede leer
 * no lanza nada (Hermes leía cero y seguía: un tope que no se lee no es tope); cada sub-tarea declara su clase del
 * routing en `limites.clase`, porque una clase sin asignar hereda el modelo caro (C8).
 */
import { ContratoInvalido, type Estado } from '../contrato.js';
import { validarPlan, type Plan, type SubTarea } from '../plan.js';
import type { TareaNueva } from './orquestador.js';

export const SI_FALLA = ['detiene', 'sigue'] as const;
export type SiFalla = (typeof SI_FALLA)[number];
export const FAN_OUT_DEFAULT = 3;

export type SubTareaNueva = TareaNueva & {
  readonly task_id: string;
  readonly depende_de?: readonly string[];
  readonly alcance?: readonly string[];
};

/** Lo que un departamento pide. */
export interface PlanPedido {
  readonly sub_tareas: readonly SubTareaNueva[];
  /** Cuántas sub-tareas en vuelo a la vez. Sin tope es una bomba de recursos y de costo: 3 si no se dice. */
  readonly fan_out_max?: number;
  /** USD equivalentes de API para el plan entero. Obligatorio. */
  readonly presupuesto_usd: number;
  readonly si_falla?: SiFalla;
}

export type EstadoDelEnjambre = 'corriendo' | 'completo' | 'escalado';

/** Lo que el Orquestador guarda en la solicitud, bajo `datos.enjambre`. Solo lo escribe él. */
export interface EstadoEnjambre {
  readonly plan: Plan;
  readonly fan_out_max: number;
  readonly presupuesto_usd: number;
  readonly si_falla: SiFalla;
  readonly estado: EstadoDelEnjambre;
  readonly motivo: string | null;
}

/** Lo que recibe el departamento al cerrar el plan (`avanza(s, { enjambre })`) y lo que muestra la vista. */
export interface ResumenEnjambre {
  readonly estado: EstadoDelEnjambre;
  readonly motivo: string | null;
  readonly orden: readonly string[];
  readonly avisos: readonly string[];
  readonly fan_out_max: number;
  readonly presupuesto_usd: number;
  readonly si_falla: SiFalla;
  readonly aprobadas: readonly string[];
  readonly fallidas: readonly string[];
  readonly pendientes: readonly string[];
}

const OK: readonly string[] = ['aprobada', 'concretada'];
const FALLO: readonly string[] = ['escalada', 'cancelada'];

/** Valida lo que pide el departamento y fija la política. Lanza `ContratoInvalido` con el motivo. */
export function aceptaPlan(p: PlanPedido, base: { departamento: string; inquilino: string; departamentos: readonly string[] }): EstadoEnjambre {
  if (typeof p !== 'object' || p === null) throw new ContratoInvalido('el plan debe ser un objeto');
  const fan = p.fan_out_max ?? FAN_OUT_DEFAULT;
  if (!Number.isInteger(fan) || fan < 1) throw new ContratoInvalido('fan_out_max: entero >= 1 (tope de concurrencia del enjambre)');
  const usd = p.presupuesto_usd;
  if (typeof usd !== 'number' || !Number.isFinite(usd) || usd <= 0) {
    throw new ContratoInvalido('presupuesto_usd: número mayor que cero. Un plan sin presupuesto no arranca');
  }
  const siFalla = p.si_falla ?? 'detiene';
  if (!SI_FALLA.includes(siFalla)) throw new ContratoInvalido(`si_falla: ${SI_FALLA.join(' o ')}`);
  const subs = Array.isArray(p.sub_tareas) ? p.sub_tareas : [];
  for (const s of subs) {
    const clase = (s?.limites as Record<string, unknown> | undefined)?.clase;
    if (typeof clase !== 'string' || clase.trim() === '') {
      throw new ContratoInvalido(`la sub-tarea ${String(s?.task_id)} no declara limites.clase: una clase sin asignar hereda el modelo caro (C8)`);
    }
  }
  const plan = validarPlan(
    { sub_tareas: subs.map((s) => ({ ...s, departamento: base.departamento, inquilino: base.inquilino })) },
    { departamentos: base.departamentos },
  );
  return { plan, fan_out_max: fan, presupuesto_usd: usd, si_falla: siFalla, estado: 'corriendo', motivo: null };
}

/** El estado guardado en la solicitud, si lo hay. */
export function enjambreDe(datos: Record<string, unknown> | undefined): EstadoEnjambre | null {
  const e = datos?.enjambre as EstadoEnjambre | undefined;
  return e && typeof e === 'object' && e.plan && Array.isArray(e.plan.sub_tareas) ? e : null;
}

export type EstadoSub = Estado | 'pendiente';

export interface Cuentas {
  readonly aprobadas: string[];
  readonly fallidas: string[];
  readonly enVuelo: string[];
  readonly pendientes: string[];
}

export function cuenta(e: EstadoEnjambre, estados: ReadonlyMap<string, EstadoSub>): Cuentas {
  const c: Cuentas = { aprobadas: [], fallidas: [], enVuelo: [], pendientes: [] };
  for (const id of e.plan.orden) {
    const st = estados.get(id) ?? 'pendiente';
    if (st === 'pendiente') c.pendientes.push(id);
    else if (OK.includes(st)) c.aprobadas.push(id);
    else if (FALLO.includes(st)) c.fallidas.push(id);
    else c.enVuelo.push(id);
  }
  return c;
}

export type Decision =
  | { readonly tipo: 'espera' }
  | { readonly tipo: 'lanza'; readonly ids: readonly string[]; readonly enVuelo: number }
  | { readonly tipo: 'cierra'; readonly estado: 'completo' | 'escalado'; readonly motivo: string | null };

/** Qué toca ahora. Puro: el presupuesto lo mira quien lanza, justo antes. */
export function decide(e: EstadoEnjambre, estados: ReadonlyMap<string, EstadoSub>): Decision {
  const c = cuenta(e, estados);
  if (e.si_falla === 'detiene' && c.fallidas.length > 0) {
    if (c.enVuelo.length > 0) return { tipo: 'espera' };
    return { tipo: 'cierra', estado: 'escalado', motivo: `sub-tareas sin pasar el Supervisor: ${c.fallidas.join(', ')}` };
  }
  if (c.pendientes.length === 0 && c.enVuelo.length === 0) {
    return { tipo: 'cierra', estado: 'completo', motivo: c.fallidas.length ? `no pasaron, y el plan dice seguir: ${c.fallidas.join(', ')}` : null };
  }
  const deps = new Map(e.plan.sub_tareas.map((s) => [s.task_id, s.depende_de]));
  const lista = (d: string) => c.aprobadas.includes(d) || (e.si_falla === 'sigue' && c.fallidas.includes(d));
  const listas = c.pendientes.filter((id) => deps.get(id)!.every(lista));
  if (listas.length === 0) {
    if (c.enVuelo.length > 0) return { tipo: 'espera' };
    return { tipo: 'cierra', estado: 'escalado', motivo: 'no hay sub-tareas ejecutables (posible bloqueo del DAG)' };
  }
  const huecos = e.fan_out_max - c.enVuelo.length;
  if (huecos <= 0) return { tipo: 'espera' };
  return { tipo: 'lanza', ids: listas.slice(0, huecos), enVuelo: c.enVuelo.length };
}

/** La sub-tarea como tarea del Orquestador, con dónde quedó lo que aprobaron sus dependencias (el fan-in). */
export function tareaDeSub(s: SubTarea, dependencias: Record<string, { estado: EstadoSub; worktree: string | null }>): TareaNueva {
  return {
    task_id: s.task_id, objetivo: s.objetivo, criterios_aceptacion: s.criterios_aceptacion, limites: s.limites, clasificacion: s.clasificacion,
    contexto: s.depende_de.length ? { ...s.contexto, dependencias } : s.contexto,
  };
}

export function resumenDe(e: EstadoEnjambre, estados: ReadonlyMap<string, EstadoSub>): ResumenEnjambre {
  const c = cuenta(e, estados);
  return {
    estado: e.estado, motivo: e.motivo, orden: e.plan.orden, avisos: e.plan.avisos, fan_out_max: e.fan_out_max,
    presupuesto_usd: e.presupuesto_usd, si_falla: e.si_falla, aprobadas: c.aprobadas, fallidas: c.fallidas, pendientes: [...c.enVuelo, ...c.pendientes],
  };
}
