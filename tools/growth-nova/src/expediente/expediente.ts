/**
 * El expediente: UN registro del cliente por inquilino. Cada dato tiene un campo del catálogo, una procedencia (una
 * fuente inventariada con ruta y huella, o una respuesta de la entrevista con su pregunta y su tarea) y su huella.
 *
 *  - Ausente no es cero: un campo sin dato no existe en `datos`, y `ausentes()` lo dice.
 *  - «No sé» queda ausente: se guarda como `no_sabe`, con su literal, y su valor es null. No se vuelve a preguntar.
 *  - Un cliente, una captura: un campo se escribe una vez. Corregirlo es explícito y deja rastro (`correcciones`).
 *
 * Las piezas leen de aquí (`lee`) y ninguna guarda su propia copia del cliente.
 */
import { CAMPOS, campo } from './campos.js';
import { huella, huellaTexto } from '../comun/huella.js';

export type Procedencia =
  | { readonly tipo: 'fuente'; readonly ruta: string; readonly huella: string; readonly afirma: string }
  | { readonly tipo: 'respuesta'; readonly pregunta: string; readonly taskId: string; readonly huella: string; readonly cuando: string };

export interface Dato {
  readonly campo: string;
  readonly estado: 'presente' | 'no_sabe';
  readonly valor: unknown;
  /** El literal (respuesta) o lo que afirma la fuente. Las respuestas literales no salen de la máquina (C4). */
  readonly texto: string;
  readonly procedencia: Procedencia;
}

export interface FuenteInventariada {
  readonly id: string;
  readonly tipo: 'documento' | 'cfdi' | 'reunion' | 'conversacion' | 'costos' | 'marca' | 'manifiesto' | 'indice' | 'promesas';
  readonly ruta: string;
  readonly huella: string;
  readonly afirma: string;
  /** Qué piezas la leen. */
  readonly alimenta: readonly string[];
}

export interface Expediente {
  readonly version: 1;
  readonly inquilino: string;
  readonly cliente: { readonly id: string; readonly nombre: string; readonly ficticio: boolean };
  readonly fuentes: readonly FuenteInventariada[];
  /** Lo que el inventario declara que NO hay (p. ej. ingresos de Turno 25), con por qué. */
  readonly faltantesDeclarados: readonly { readonly campo: string; readonly porque: string }[];
  readonly datos: Readonly<Record<string, Dato>>;
  readonly correcciones: readonly { readonly campo: string; readonly antes: string; readonly despues: string }[];
  /** El último mes con datos (AAAA-MM): de aquí cuentan los meses del pre-mortem. null hasta que una fuente lo fije. */
  readonly corte: string | null;
}

export function expedienteNuevo(inquilino: string, cliente: Expediente['cliente']): Expediente {
  return { version: 1, inquilino, cliente, fuentes: [], faltantesDeclarados: [], datos: {}, correcciones: [], corte: null };
}

export class CapturaRepetida extends Error {
  constructor(idCampo: string) {
    super(`un cliente, una captura: «${idCampo}» ya está en el expediente`);
    this.name = 'CapturaRepetida';
  }
}

const NO_SE = /^\s*(no\s+s[eé]|no\s+lo\s+s[eé]|no\s+tengo\s+(ese|el)\s+dato|ni\s+idea)(?![a-zñáéíóú])/i;
export const esNoSe = (t: string): boolean => NO_SE.test(t);

/** Escribe un dato nuevo. El valor se valida con la forma del campo; un campo ya presente no se reescribe. */
export function anota(e: Expediente, idCampo: string, texto: string, valor: unknown, procedencia: Procedencia): Expediente {
  const def = campo(idCampo);
  if (e.datos[idCampo]) throw new CapturaRepetida(idCampo);
  const noSabe = esNoSe(texto) && (valor === null || valor === undefined);
  const v = noSabe ? null : def.valor.parse(valor);
  const dato: Dato = { campo: idCampo, estado: noSabe ? 'no_sabe' : 'presente', valor: v, texto, procedencia };
  return { ...e, datos: { ...e.datos, [idCampo]: dato } };
}

export function anotaFuente(e: Expediente, f: FuenteInventariada): Expediente {
  if (e.fuentes.some((x) => x.id === f.id)) throw new Error(`fuente repetida: ${f.id}`);
  return { ...e, fuentes: [...e.fuentes, f] };
}

export function fijaCorte(e: Expediente, mes: string): Expediente {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) throw new RangeError(`corte con forma AAAA-MM: ${mes}`);
  return { ...e, corte: mes };
}

export function declaraFaltante(e: Expediente, idCampo: string, porque: string): Expediente {
  campo(idCampo);
  return { ...e, faltantesDeclarados: [...e.faltantesDeclarados, { campo: idCampo, porque }] };
}

/** Corrección explícita: deja la huella anterior y la nueva. */
export function corrige(e: Expediente, idCampo: string, texto: string, valor: unknown, procedencia: Procedencia): Expediente {
  const previo = e.datos[idCampo];
  if (!previo) throw new Error(`no hay nada que corregir en ${idCampo}`);
  const resto = Object.fromEntries(Object.entries(e.datos).filter(([k]) => k !== idCampo));
  const nuevo = anota({ ...e, datos: resto }, idCampo, texto, valor, procedencia);
  return { ...nuevo, correcciones: [...e.correcciones, { campo: idCampo, antes: huellaDato(previo), despues: huellaDato(nuevo.datos[idCampo]!) }] };
}

export const huellaDato = (d: Dato): string => huella({ campo: d.campo, estado: d.estado, valor: d.valor, texto: d.texto, procedencia: d.procedencia });

/** El valor de un campo presente; null si está ausente o es «no sé». La única puerta de lectura de las piezas. */
export function lee<T = unknown>(e: Expediente, idCampo: string): T | null {
  campo(idCampo);
  const d = e.datos[idCampo];
  return d && d.estado === 'presente' ? (d.valor as T) : null;
}

/** Los campos sin dato. `no_sabe` cuenta como contestado (no se repregunta) pero su valor sigue ausente. */
export function ausentes(e: Expediente): string[] {
  return CAMPOS.filter((x) => !e.datos[x.id]).map((x) => x.id);
}

export function huellaExpediente(e: Expediente): string {
  return huella({ inquilino: e.inquilino, fuentes: e.fuentes.map((f) => f.huella), datos: Object.values(e.datos).map(huellaDato).sort() });
}

/** Procedencia de una respuesta: la huella es del literal + la pregunta + la tarea. */
export function deRespuesta(pregunta: string, taskId: string, literal: string, cuando: string): Procedencia {
  return { tipo: 'respuesta', pregunta, taskId, cuando, huella: huellaTexto(`${taskId}\u0000${pregunta}\u0000${literal}`) };
}
