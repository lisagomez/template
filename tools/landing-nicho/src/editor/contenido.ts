/**
 * El contenido de un bloque o elemento que agrega una persona. Las promesas salen de la lista de la página, primero
 * las que aún no se usan; lo que alguien tiene que escribir nace POR CONFIRMAR y se anota como pendiente, nunca
 * con un texto de relleno que pudiera publicarse sin que nadie lo leyera.
 */
import { FIGURAS, type Bloque, type Claim, type Especificacion, type Inquilino, type Nicho, type Procedencia } from '../contratos.js';
import { FIJOS, POR_CONFIRMAR, claimsDe, respaldoVisible } from '../generador.js';
import { textosDe } from './ranuras.js';

export const PENDIENTE_TEXTOS = 'Textos nuevos del editor: quedan POR CONFIRMAR hasta que alguien los escriba';
export const PENDIENTE_PRECIO = 'El precio orientativo';

/** Los bloques que una persona puede agregar. Índice y primera pantalla salen del inquilino; el cierre es uno. */
export const AGREGABLES = ['casos', 'objeciones', 'respaldo', 'oferta', 'precio', 'libre'] as const;
export type Agregable = (typeof AGREGABLES)[number];

/** Los que tienen una lista de elementos que se agregan uno por uno. */
export const CON_ELEMENTOS = ['casos', 'objeciones', 'respaldo', 'oferta'] as const;
export type ConElementos = (typeof CON_ELEMENTOS)[number];
export const MAX_ELEMENTOS = 6;

export interface Contexto {
  readonly spec: Especificacion;
  readonly inquilino: Inquilino;
  readonly nicho: Nicho | null;
}

export type Fallo = { readonly motivo: string };
export const falla = (motivo: string): Fallo => ({ motivo });
export const esFallo = (x: unknown): x is Fallo => typeof x === 'object' && x !== null && 'motivo' in x;

/** Anota una procedencia si no está ya (mismo tipo y texto), como el registro del generador. */
export function anota(spec: Especificacion, p: Procedencia): string {
  if (!spec.procedencia.some((x) => x.tipo === p.tipo && x.texto === p.texto)) spec.procedencia.push(p);
  return p.texto;
}

export const porConfirmar = (spec: Especificacion): string => {
  if (!spec.pendientes.includes(PENDIENTE_TEXTOS)) spec.pendientes.push(PENDIENTE_TEXTOS);
  return anota(spec, { tipo: 'fijo', texto: POR_CONFIRMAR, fuente: 'lo que falta confirmar' });
};

export const anotaPromesa = (spec: Especificacion, c: Claim) => anota(spec, { tipo: 'promesa', texto: c.texto, fuente: c.fuente, claim: c.id });

export function anotaRespaldo(spec: Especificacion, c: Claim): string | null {
  const r = respaldoVisible(c);
  return r ? anota(spec, { tipo: 'respaldo', texto: r, fuente: c.fuente, claim: c.id }) : null;
}

/** Las promesas de la página: primero las que todavía no aparecen en ella. */
export function candidatas(ctx: Contexto, filtro: (c: Claim) => boolean = () => true): Claim[] {
  const usados = textosDe(ctx.spec);
  const todas = claimsDe(ctx.inquilino, ctx.nicho).filter(filtro);
  return [...todas.filter((c) => !usados.has(c.texto)), ...todas.filter((c) => usados.has(c.texto))];
}

type Elemento = Extract<Bloque, { tipo: ConElementos }>['items'][number];

/** Un elemento nuevo para la lista de un bloque. */
export function elementoNuevo(ctx: Contexto, tipo: ConElementos): Elemento | Fallo {
  const { spec } = ctx;
  const conRespaldo = tipo === 'respaldo' ? (c: Claim) => respaldoVisible(c) !== null : undefined;
  const c = candidatas(ctx, conRespaldo)[0];
  if (!c) return falla(tipo === 'respaldo' ? 'ninguna promesa de esta página tiene un respaldo que enseñar' : 'esta página no tiene promesas aprobadas');
  if (tipo === 'oferta') return anotaPromesa(spec, c);
  if (tipo === 'objeciones') return { pregunta: porConfirmar(spec), respuesta: anotaPromesa(spec, c) };
  if (tipo === 'respaldo') return { promesa: anotaPromesa(spec, c), respaldo: anotaRespaldo(spec, c)! };
  const figura = ctx.nicho?.figura ?? FIGURAS[0];
  return { titulo: porConfirmar(spec), detalle: porConfirmar(spec), promesa: anotaPromesa(spec, c), respaldo: anotaRespaldo(spec, c), figura, etiquetas: [] };
}

function precioNuevo(ctx: Contexto): Bloque | Fallo {
  const { spec, inquilino: inq } = ctx;
  if (!inq.precio) return falla(`${inq.nombre} no declara precio: se declara en el inquilino, no en la página`);
  if (spec.bloques.some((b) => b.tipo === 'precio')) return falla('la página ya tiene un bloque de precio');
  const titular = anota(spec, { tipo: 'fijo', texto: FIJOS.precio, fuente: 'plantilla' });
  if (inq.precio.confirmado) return { tipo: 'precio', titular, texto: anota(spec, { tipo: 'precio', texto: inq.precio.texto, fuente: 'precio confirmado por el negocio' }), confirmado: true };
  if (!spec.pendientes.includes(PENDIENTE_PRECIO)) spec.pendientes.push(PENDIENTE_PRECIO);
  return { tipo: 'precio', titular, texto: anota(spec, { tipo: 'fijo', texto: POR_CONFIRMAR, fuente: 'lo que falta confirmar' }), confirmado: false };
}

/** Un bloque nuevo del catálogo, con un elemento para empezar. */
export function bloqueNuevo(ctx: Contexto, tipo: Exclude<Agregable, 'libre'>): Bloque | Fallo {
  if (tipo === 'precio') return precioNuevo(ctx);
  const e = elementoNuevo(ctx, tipo);
  if (esFallo(e)) return e;
  const { spec } = ctx;
  switch (tipo) {
    case 'casos': return { tipo, titular: porConfirmar(spec), items: [e as Extract<Bloque, { tipo: 'casos' }>['items'][number]] };
    case 'objeciones': return { tipo, titular: porConfirmar(spec), items: [e as Extract<Bloque, { tipo: 'objeciones' }>['items'][number]] };
    case 'respaldo': return { tipo, titular: porConfirmar(spec), bajada: porConfirmar(spec), items: [e as Extract<Bloque, { tipo: 'respaldo' }>['items'][number]] };
    case 'oferta': return { tipo, items: [e as string] };
  }
}
