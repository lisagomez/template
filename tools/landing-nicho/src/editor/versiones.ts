/**
 * Cada parche aceptado es una versión. El historial es lineal y no se reescribe: deshacer, rehacer y volver a una
 * versión crean una versión nueva con el estado de la que se pide, así queda quién hizo qué y cuándo. La hora la
 * pone quien llama: aquí no hay reloj ni azar.
 *
 * El almacén va por un puerto (memoria aquí; archivo y Supabase en la fase 2). Guardar exige el número de la
 * versión sobre la que se editó: si otra pestaña ya guardó encima, se rechaza en vez de pisarla.
 */
import type { Especificacion } from '../contratos.js';
import { aplicaParche, type ContextoEdicion, type Parche } from './parches.js';
import { ranurasDe } from './ranuras.js';

export type Movimiento =
  | { readonly op: 'inicio' }
  | Parche
  | { readonly op: 'deshaz'; readonly a: number }
  | { readonly op: 'rehaz'; readonly a: number }
  | { readonly op: 'vuelve'; readonly a: number };

export interface Version {
  readonly numero: number;
  readonly especificacion: Especificacion;
  readonly movimiento: Movimiento;
  readonly autor: string;
  readonly cuando: string;
  /** La versión de la que se partió: a dónde lleva «deshacer». */
  readonly anterior: number | null;
  /** La versión que se deshizo: a dónde lleva «rehacer». */
  readonly deshecha: number | null;
  /**
   * Si la hizo un agente, cuál (spec 016, RF-17): el trío, o uno conectado por MCP o CLI (fase 8). Sin él, la hizo la
   * persona de `autor`. En la base es `lp_version.agente`, y una versión nunca lleva los dos.
   */
  readonly agente?: string;
}

export const versionInicial = (especificacion: Especificacion, autor: string, cuando: string, agente?: string): Version =>
  ({ numero: 1, especificacion, movimiento: { op: 'inicio' }, autor, cuando, anterior: null, deshecha: null, ...(agente ? { agente } : {}) });

const ultima = (h: readonly Version[]): Version => {
  const v = h[h.length - 1];
  if (!v) throw new Error('historial vacío');
  return v;
};

const busca = (h: readonly Version[], n: number) => h.find((v) => v.numero === n);

export type ResultadoVersion = { readonly ok: true; readonly version: Version } | { readonly ok: false; readonly motivo: string };

/** Aplica un parche sobre la última versión. */
export function edita(h: readonly Version[], ctx: ContextoEdicion, parche: unknown, cuando: string): ResultadoVersion {
  const actual = ultima(h);
  const r = aplicaParche(actual.especificacion, ctx, parche);
  if (!r.ok) return { ok: false, motivo: r.motivo };
  return { ok: true, version: { numero: actual.numero + 1, especificacion: r.spec, movimiento: parche as Parche, autor: ctx.autor, cuando, anterior: actual.numero, deshecha: null } };
}

export function deshaz(h: readonly Version[], autor: string, cuando: string): ResultadoVersion {
  const actual = ultima(h);
  const objetivo = actual.anterior === null ? undefined : busca(h, actual.anterior);
  if (!objetivo) return { ok: false, motivo: 'no hay nada que deshacer' };
  return { ok: true, version: { numero: actual.numero + 1, especificacion: objetivo.especificacion, movimiento: { op: 'deshaz', a: objetivo.numero }, autor, cuando, anterior: objetivo.anterior, deshecha: actual.numero } };
}

export function rehaz(h: readonly Version[], autor: string, cuando: string): ResultadoVersion {
  const actual = ultima(h);
  const objetivo = actual.deshecha === null ? undefined : busca(h, actual.deshecha);
  if (!objetivo) return { ok: false, motivo: 'no hay nada que rehacer' };
  return { ok: true, version: { numero: actual.numero + 1, especificacion: objetivo.especificacion, movimiento: { op: 'rehaz', a: objetivo.numero }, autor, cuando, anterior: objetivo.anterior, deshecha: objetivo.deshecha } };
}

/** Vuelve al estado de una versión anterior. Deshacer después regresa a donde se estaba. */
export function vuelveA(h: readonly Version[], numero: number, autor: string, cuando: string): ResultadoVersion {
  const actual = ultima(h);
  const objetivo = busca(h, numero);
  if (!objetivo) return { ok: false, motivo: `no existe la versión ${numero}` };
  return { ok: true, version: { numero: actual.numero + 1, especificacion: objetivo.especificacion, movimiento: { op: 'vuelve', a: numero }, autor, cuando, anterior: actual.numero, deshecha: null } };
}

export interface Diferencias {
  readonly diseno: readonly [string, string] | null;
  readonly bloques: readonly [string, string] | null;
  readonly textos: readonly { readonly ruta: string; readonly antes: string | null; readonly despues: string | null }[];
  readonly ajustes: readonly number[];
}

const forma = (s: Especificacion) => s.bloques.map((b) => b.tipo).join(' · ');

/** Qué cambió entre dos especificaciones: diseño, bloques, textos por ruta y bloques con ajustes distintos. */
export function compara(a: Especificacion, b: Especificacion): Diferencias {
  const valores = (s: Especificacion) => new Map(ranurasDe(s).map((r) => [r.ruta, r.valor]));
  const va = valores(a);
  const vb = valores(b);
  const rutas = [...new Set([...va.keys(), ...vb.keys()])];
  const n = Math.max(a.bloques.length, b.bloques.length);
  return {
    diseno: a.diseno === b.diseno ? null : [a.diseno, b.diseno],
    bloques: forma(a) === forma(b) ? null : [forma(a), forma(b)],
    textos: rutas.filter((r) => va.get(r) !== vb.get(r)).map((ruta) => ({ ruta, antes: va.get(ruta) ?? null, despues: vb.get(ruta) ?? null })),
    ajustes: Array.from({ length: n }, (_, i) => i).filter((i) => JSON.stringify(a.bloques[i]?.ajustes ?? null) !== JSON.stringify(b.bloques[i]?.ajustes ?? null)),
  };
}

export class ConflictoDeVersion extends Error {
  constructor(readonly esperada: number, readonly actual: number) {
    super(`la página cambió mientras editabas: esperaba la versión ${esperada} y ya va en la ${actual}`);
  }
}

/** Dónde vive el historial de cada landing. `agrega` rechaza con `ConflictoDeVersion` si no se editó sobre la última. */
export interface PuertoVersiones {
  lee(landing: string): Promise<readonly Version[]>;
  agrega(landing: string, version: Version): Promise<void>;
}

export function memoriaVersiones(): PuertoVersiones {
  const datos = new Map<string, Version[]>();
  return {
    async lee(landing) { return [...(datos.get(landing) ?? [])]; },
    async agrega(landing, version) {
      const h = datos.get(landing) ?? [];
      const actual = h[h.length - 1]?.numero ?? 0;
      if (version.numero !== actual + 1) throw new ConflictoDeVersion(version.numero - 1, actual);
      datos.set(landing, [...h, version]);
    },
  };
}
