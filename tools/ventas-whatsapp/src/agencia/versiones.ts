/**
 * Las versiones del bot de un cliente (RF-116 y RF-117). Una versión es una foto inmutable de lo que el bot sabe del
 * negocio: preguntas frecuentes, políticas, horario y precios, con su huella SHA-256. El prompt común y las barreras no
 * entran: viven en código, iguales para todos, y una corrección no puede aflojarlos (plan, «Decisiones»).
 * Cada versión vive en la colección `versiones` de SU cliente: una corrección no tiene cómo llegar a otro bot.
 * Aquí nace la candidata y aquí se aplica la que se enciende (`aplicaVersion`); quién la aprueba es `aprobacion.ts`.
 */
import { createHash } from 'node:crypto';
import type { Resultado } from '../comun/base.js';
import type { Almacen, AlmacenInquilino } from '../almacen/almacen.js';
import type { ContenidoBot, Faq, Inquilino, Politicas, VersionBot } from '../modelo.js';
import { canonico } from '../trazabilidad/cadena.js';
import { aplicaPrecios } from '../dominios/catalogo.js';

/** Lo que el bot sabe hoy del negocio: de ahí sale la primera versión. */
export async function fotoDe(i: Inquilino, datos: AlmacenInquilino): Promise<ContenidoBot> {
  const productos = await datos.lista('productos');
  return {
    faqs: i.faqs, politicas: i.politicas, ...(i.agencia?.horario ? { horario: i.agencia.horario } : {}),
    precios: Object.fromEntries(productos.filter((p) => p.activo).map((p) => [p.retailerId, p.precioCentavos]).sort(([a], [b]) => String(a).localeCompare(String(b)))),
  };
}

export const huellaDe = (c: ContenidoBot) => createHash('sha256').update(canonico(c)).digest('hex');

/** Guarda una versión nueva del cliente. No toca la activa: mover el puntero es otra decisión. */
export async function creaVersion(datos: AlmacenInquilino, contenido: ContenidoBot, por: string, en: number, anterior?: string): Promise<VersionBot> {
  const n = (await datos.lista('versiones')).reduce((m, v) => Math.max(m, v.n), 0) + 1;
  const v: VersionBot = { id: `v${n}`, n, huella: huellaDe(contenido), contenido, creadaEn: en, por, ...(anterior ? { anterior } : {}) };
  await datos.guarda('versiones', v.id, v);
  return v;
}

/** RF-116: lo que una persona de la agencia corrige. Solo datos del negocio, con tope de largo. */
export type Correccion =
  | { tipo: 'pregunta_frecuente'; faq: Faq }
  | { tipo: 'respuesta'; marcaId: string; faq: Faq }
  | { tipo: 'regla'; politicas: Partial<Pick<Politicas, 'umbralTraspasoCentavos' | 'temasRestringidos' | 'horario'>> }
  | { tipo: 'catalogo'; precios: Record<string, number> };

const LARGO = 500;
const corto = (s: unknown, max = LARGO) => typeof s === 'string' && s.trim().length > 0 && [...s].length <= max;

/** Hasta cuántas correcciones van juntas en una candidata: un precio y la pregunta frecuente que lo menciona, p. ej. */
export const MAX_CORRECCIONES = 10;

/** La candidata con varias correcciones, en orden. La primera que no valida tumba todas. */
export function aplicaCorrecciones(base: ContenidoBot, cs: Correccion | Correccion[]): Resultado<ContenidoBot> {
  const lista = Array.isArray(cs) ? cs : [cs];
  if (!lista.length || lista.length > MAX_CORRECCIONES) return { ok: false, error: `de 1 a ${MAX_CORRECCIONES} correcciones por cambio` };
  let actual = base;
  for (const c of lista) {
    const r = aplicaCorreccion(actual, c);
    if (!r.ok) return r;
    actual = r.valor;
  }
  return { ok: true, valor: actual };
}

/**
 * Enciende una versión: el bot lee del cliente y de sus productos, así que se escriben ahí su contenido y el puntero.
 * Los productos que la versión no tiene quedan inactivos: la versión dice qué se vende y a qué precio. Las existencias no
 * se tocan. La versión no se reescribe: volver atrás es aplicar la anterior (RF-121).
 */
export async function aplicaVersion(almacen: Almacen, i: Inquilino, v: VersionBot): Promise<Inquilino> {
  await aplicaPrecios(almacen.de(i.id), v.contenido.precios);
  const activo: Inquilino = {
    ...i, faqs: v.contenido.faqs, politicas: v.contenido.politicas,
    agencia: { ...i.agencia!, ...(v.contenido.horario ? { horario: v.contenido.horario } : {}), version: v.id },
  };
  await almacen.guardaInquilino(activo);
  return activo;
}

/** La candidata: la versión de la que parte más la corrección, validada. */
export function aplicaCorreccion(base: ContenidoBot, c: Correccion): Resultado<ContenidoBot> {
  switch (c.tipo) {
    case 'pregunta_frecuente':
    case 'respuesta': {
      const f = c.faq;
      if (!corto(f.id, 60) || !corto(f.pregunta) || !corto(f.respuesta) || !Array.isArray(f.claves) || !f.claves.every((k) => corto(k, 40))) return { ok: false, error: `la pregunta frecuente lleva id, pregunta, respuesta y claves, cada una de hasta ${LARGO} caracteres` };
      return { ok: true, valor: { ...base, faqs: [...base.faqs.filter((x) => x.id !== f.id), f] } };
    }
    case 'regla': {
      const p = c.politicas;
      if (p.umbralTraspasoCentavos !== undefined && (!Number.isInteger(p.umbralTraspasoCentavos) || p.umbralTraspasoCentavos <= 0)) return { ok: false, error: 'el umbral de traspaso es un entero positivo de centavos' };
      if (p.temasRestringidos !== undefined && !p.temasRestringidos.every((t) => corto(t, 60))) return { ok: false, error: 'cada tema restringido es una frase corta' };
      if (p.horario !== undefined && !corto(p.horario, 120)) return { ok: false, error: 'el horario en texto es una frase corta' };
      return { ok: true, valor: { ...base, politicas: { ...base.politicas, ...p } } };
    }
    case 'catalogo': {
      const malos = Object.entries(c.precios).filter(([id, precio]) => !(id in base.precios) || !Number.isInteger(precio) || precio <= 0);
      if (malos.length) return { ok: false, error: `precios que no son de un producto del catálogo o no son enteros positivos: ${malos.map(([id]) => id).join(', ')}` };
      return { ok: true, valor: { ...base, precios: { ...base.precios, ...c.precios } } };
    }
  }
}
