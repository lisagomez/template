/**
 * El historial de una landing para una persona (spec 016, RF-24 a RF-26): cada versión con qué se hizo, quién, cuándo,
 * qué dijo el Supervisor y si se aprobó; y dos versiones comparadas con las palabras de la página: qué secciones
 * cambiaron y qué textos, con su sección y su campo. Puro: no lee ni escribe nada.
 *
 * El mismo cálculo explica un conflicto (RF-21): si otra persona guardó mientras alguien editaba, se le enseña qué
 * cambió entre la versión que tenía delante y la actual antes de dejarle guardar lo suyo.
 */
import type { Aprobacion } from '../almacen/puerto.js';
import type { Especificacion } from '../contratos.js';
import type { Revision } from './revision.js';
import { NOMBRES_DE_BLOQUE, queHizo } from './sesion.js';
import { compara, type Version } from './versiones.js';

export interface EntradaHistorial {
  readonly numero: number;
  readonly que: string;
  readonly autor: string;
  /** El agente que la hizo (RF-17), o `null` si la hizo una persona. */
  readonly agente: string | null;
  readonly cuando: string;
  /** El último veredicto del Supervisor sobre esa versión, o `null` si no se revisó. */
  readonly veredicto: Revision['veredicto'] | null;
  readonly aprobada: boolean;
}

/** Todas las versiones, la más nueva primero. */
export function historialDe(h: readonly Version[], revisiones: readonly Revision[] = [], aprobaciones: readonly Aprobacion[] = []): EntradaHistorial[] {
  const veredicto = new Map(revisiones.map((r) => [r.version, r.veredicto] as const));
  const aprobadas = new Set(aprobaciones.map((a) => a.version));
  return [...h].reverse().map((v) => ({
    numero: v.numero, que: queHizo(v.movimiento), autor: v.autor, agente: v.agente ?? null, cuando: v.cuando, veredicto: veredicto.get(v.numero) ?? null, aprobada: aprobadas.has(v.numero),
  }));
}

export interface TextoCambiado {
  /** El nombre de la sección («Casos»), o `null` si el texto es de la página (título, descripción). */
  readonly seccion: string | null;
  readonly campo: string;
  readonly antes: string | null;
  readonly despues: string | null;
}

export interface Comparacion {
  readonly a: { readonly numero: number; readonly autor: string; readonly cuando: string };
  readonly b: { readonly numero: number; readonly autor: string; readonly cuando: string };
  readonly diseno: readonly [string, string] | null;
  /** El orden de las secciones antes y después, si cambió. */
  readonly secciones: { readonly antes: readonly string[]; readonly despues: readonly string[] } | null;
  readonly textos: readonly TextoCambiado[];
  /** Las secciones con el diseño ajustado distinto, por nombre. */
  readonly ajustes: readonly string[];
  readonly iguales: boolean;
}

const nombres = (s: Especificacion) => s.bloques.map((b) => NOMBRES_DE_BLOQUE[b.tipo]);

const seccion = (despues: Especificacion, antes: Especificacion, i: number) => {
  const b = despues.bloques[i] ?? antes.bloques[i];
  return b ? `${NOMBRES_DE_BLOQUE[b.tipo]} (sección ${i + 1})` : `Sección ${i + 1}`;
};

/** `bloques.2.items.0.titulo` → sección 3, campo `items.0.titulo`. Lo que no es de un bloque es de la página. */
function deRuta(despues: Especificacion, antes: Especificacion, ruta: string): { seccion: string | null; campo: string } {
  const m = /^bloques\.(\d+)\.(.+)$/.exec(ruta);
  return m ? { seccion: seccion(despues, antes, Number(m[1])), campo: m[2]! } : { seccion: null, campo: ruta };
}

/** Qué cambió de la versión `a` a la `b`. `null` si alguna no existe. */
export function comparaVersiones(h: readonly Version[], a: number, b: number): Comparacion | null {
  const va = h.find((v) => v.numero === a);
  const vb = h.find((v) => v.numero === b);
  if (!va || !vb) return null;
  const d = compara(va.especificacion, vb.especificacion);
  const textos = d.textos.map((t) => ({ ...deRuta(vb.especificacion, va.especificacion, t.ruta), antes: t.antes, despues: t.despues }));
  const ajustes = d.ajustes.map((i) => seccion(vb.especificacion, va.especificacion, i));
  const secciones = d.bloques ? { antes: nombres(va.especificacion), despues: nombres(vb.especificacion) } : null;
  return {
    a: { numero: va.numero, autor: va.autor, cuando: va.cuando }, b: { numero: vb.numero, autor: vb.autor, cuando: vb.cuando },
    diseno: d.diseno, secciones, textos, ajustes, iguales: !d.diseno && !secciones && textos.length === 0 && ajustes.length === 0,
  };
}
