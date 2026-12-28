/**
 * Lo que se guarda y lo que se borra en el modo agencia (RF-129, RF-130, RF-133 y RF-134). Dos cerraduras (plan,
 * «Decisiones»): un barrido que borra (`barre`, en el `tic`) y una vista del almacén que nunca devuelve texto vencido
 * ni una ficha vencida aunque el barrido no haya corrido (`conPlazos`). Pasado el plazo quedan las cifras: el
 * documento sigue, con sus conteos, costos, motivos y tiempos, y sin su texto (RF-130).
 * Solo para los clientes del modo agencia: el laboratorio conserva lo suyo como estaba.
 */
import { DIA } from '../comun/base.js';
import type { Almacen, AlmacenInquilino } from '../almacen/almacen.js';
import type { Colecciones, Contacto, NombreColeccion } from '../modelo.js';

/** RF-129: el texto de un mensaje vive 30 días desde que se recibió o se envió. */
export const VIDA_TEXTO_MS = 30 * DIA;
/** RF-133: la ficha se borra a los 6 meses sin que la persona escriba. */
export const VIDA_FICHA_MESES = 6;

/** Dónde hay texto, por colección, y desde cuándo corre su plazo. `historial` va aparte: cada mensaje lleva el suyo. */
const TEXTO: { [K in NombreColeccion]?: { campos: Array<keyof Colecciones[K]>; desde: (d: Colecciones[K]) => number } } = {
  mensajes: { campos: ['resumen'], desde: (m) => m.instante },
  casos: { campos: ['detalle'], desde: (c) => c.abiertoEn },
  bitacora: { campos: ['detalle'], desde: (b) => b.instante },
  alertas: { campos: ['texto'], desde: (a) => a.instante },
  leads: { campos: ['respuestas'], desde: (l) => l.instante },
  /** RF-126: las huellas de 8 palabras viven lo que vive el texto del que salen. */
  huellas: { campos: ['hs'], desde: (h) => h.instante },
};
const COLECCIONES_CON_TEXTO = [...Object.keys(TEXTO), 'historial'] as NombreColeccion[];

const vacio = (v: unknown) => (typeof v === 'string' ? '' : Array.isArray(v) ? [] : v && typeof v === 'object' ? {} : v);
const lleno = (v: unknown) => (typeof v === 'string' ? v !== '' : !!v && typeof v === 'object' && Object.keys(v).length > 0);

/** Cuándo vence la ficha: 6 meses de calendario después de la última vez que escribió. */
export function venceFicha(c: Contacto): number {
  const d = new Date(c.ultimoMensajeEn ?? c.creadoEn);
  d.setUTCMonth(d.getUTCMonth() + VIDA_FICHA_MESES);
  return d.getTime();
}

/** El documento sin el texto que ya venció. `null`: el documento entero venció (una ficha). */
export function sinVencido<K extends NombreColeccion>(coleccion: K, doc: Colecciones[K], ahora: number): Colecciones[K] | null {
  if (coleccion === 'contactos') return venceFicha(doc as Contacto) <= ahora ? null : doc;
  if (coleccion === 'historial') {
    const h = doc as Colecciones['historial'];
    return { ...h, mensajes: h.mensajes.map((m) => (m.instante + VIDA_TEXTO_MS <= ahora && m.texto ? { ...m, texto: '' } : m)) } as Colecciones[K];
  }
  const t = TEXTO[coleccion] as { campos: Array<keyof Colecciones[K]>; desde: (d: Colecciones[K]) => number } | undefined;
  if (!t || t.desde(doc) + VIDA_TEXTO_MS > ahora) return doc;
  const limpio = { ...doc };
  for (const c of t.campos) limpio[c] = vacio(doc[c]) as Colecciones[K][typeof c];
  return limpio;
}

/** ¿Cambió algo al quitar lo vencido? Para no reescribir lo que ya estaba limpio. */
const cambia = <K extends NombreColeccion>(col: K, antes: Colecciones[K], despues: Colecciones[K] | null) =>
  despues === null || (col === 'historial'
    ? (antes as Colecciones['historial']).mensajes.some((m, n) => m.texto !== (despues as Colecciones['historial']).mensajes[n]?.texto)
    : (TEXTO[col]?.campos ?? []).some((c) => lleno((antes as Record<string, unknown>)[c as string]) && !lleno((despues as Record<string, unknown>)[c as string])));

/**
 * La segunda cerradura: el almacén visto a través de los plazos. Para un cliente del modo agencia, `lee` y `lista` no
 * devuelven texto vencido ni una ficha vencida, haya corrido el barrido o no. Escribir y borrar pasan igual.
 */
export function conPlazos(almacen: Almacen, reloj: () => number): Almacen {
  const esAgencia = async (id: string) => (await almacen.inquilino(id))?.agencia !== undefined;
  return {
    ...almacen,
    de(inquilinoId) {
      const d = almacen.de(inquilinoId);
      return {
        inquilinoId,
        guarda: d.guarda, borra: d.borra,
        async lee(col, id) {
          const v = await d.lee(col, id);
          return v === undefined || !(await esAgencia(inquilinoId)) ? v : sinVencido(col, v, reloj()) ?? undefined;
        },
        async lista(col) {
          const vs = await d.lista(col);
          if (!(await esAgencia(inquilinoId))) return vs;
          const ahora = reloj();
          return vs.map((v) => sinVencido(col, v, ahora)).filter((v): v is NonNullable<typeof v> => v !== null);
        },
      };
    },
  };
}

/** La primera cerradura (RF-129 y RF-133): vacía el texto vencido y borra las fichas vencidas. Recibe el almacén crudo. */
export async function barre(almacen: Almacen, ahora: number): Promise<{ textos: number; fichas: number }> {
  let textos = 0;
  let fichas = 0;
  for (const i of await almacen.inquilinos()) {
    if (!i.agencia) continue;
    const datos = almacen.de(i.id);
    for (const c of await datos.lista('contactos')) if (venceFicha(c) <= ahora && await datos.borra('contactos', c.waId)) fichas++;
    for (const col of COLECCIONES_CON_TEXTO) textos += await barreColeccion(datos, col, ahora);
  }
  return { textos, fichas };
}

async function barreColeccion<K extends NombreColeccion>(datos: AlmacenInquilino, col: K, ahora: number): Promise<number> {
  let n = 0;
  for (const [id, doc] of await conIds(datos, col)) {
    const limpio = sinVencido(col, doc, ahora);
    if (limpio && cambia(col, doc, limpio)) { await datos.guarda(col, id, limpio); n++; }
  }
  return n;
}

/** El id con el que cada colección guarda sus documentos. */
const ID: { [K in NombreColeccion]?: (d: Colecciones[K]) => string } = {
  mensajes: (m) => m.wamid, casos: (c) => c.id, bitacora: (b) => b.id, alertas: (a) => a.id, leads: (l) => l.conversacionId, historial: (h) => h.waId,
  huellas: (h) => h.id,
};
const conIds = async <K extends NombreColeccion>(datos: AlmacenInquilino, col: K): Promise<Array<[string, Colecciones[K]]>> =>
  (await datos.lista(col)).map((d) => [(ID[col] as (d: Colecciones[K]) => string)(d), d]);

/** RF-134: lo que pide una persona que la olviden. Determinista, como `pideHumano`. */
export const pideOlvido = (texto: string) =>
  /\b(olv[ií]d(a|en|ate|ense)me|olv[ií]d(a|en)\s+mis\s+datos|(borr|elimin)(a|en|ar)\s+(todos\s+)?mis\s+datos|no\s+guard(e|es|en)\s+mis\s+datos)\b/i.test(texto);

/**
 * RF-134: el olvido, al momento (la ley da 20 días; la duda del plazo sigue abierta). Borra la ficha y el historial de
 * coexistencia, y vacía el texto de sus mensajes, casos, respuestas de formularios, bitácora y alertas que lo nombran.
 * Quedan las cifras (RF-130) y los identificadores de sus pedidos y mensajes: ver la brecha en el plan.
 */
export async function cumpleOlvido(datos: AlmacenInquilino, waId: string): Promise<{ textos: number }> {
  await datos.borra('contactos', waId);
  for (const h of await datos.lista('huellas')) if (h.waId === waId) await datos.borra('huellas', h.id);
  let textos = (await datos.borra('historial', waId)) ? 1 : 0;
  const suyas = new Set<string>();
  for (const m of await datos.lista('mensajes')) {
    if (m.waId !== waId) continue;
    suyas.add(m.conversacionId);
    if (m.resumen) { await datos.guarda('mensajes', m.wamid, { ...m, resumen: '' }); textos++; }
  }
  for (const c of await datos.lista('casos')) if (c.waId === waId && c.detalle) { await datos.guarda('casos', c.id, { ...c, detalle: '' }); textos++; }
  for (const l of await datos.lista('leads')) if (l.waId === waId && lleno(l.respuestas)) { await datos.guarda('leads', l.conversacionId, { ...l, respuestas: {} }); textos++; }
  for (const b of await datos.lista('bitacora')) if (suyas.has(b.conversacionId) && b.detalle) { await datos.guarda('bitacora', b.id, { ...b, detalle: '' }); textos++; }
  for (const a of await datos.lista('alertas')) if (a.texto.includes(waId)) { await datos.guarda('alertas', a.id, { ...a, texto: '' }); textos++; }
  return { textos };
}
