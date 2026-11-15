/**
 * La sección libre en el editor: filas de una a tres columnas y elementos de un catálogo cerrado. Lo que se escribe
 * nace POR CONFIRMAR y luego se edita con el parche `texto`, que pasa el mismo filtro que el redactor; la promesa sale
 * de la lista y se cambia con el parche `promesa`. El estilo de cada elemento es un token de su propio catálogo: un
 * tamaño, un tono o un alto que no es de ese tipo de elemento se rechaza entero.
 */
import { z } from 'zod';
import {
  ALTOS_ESPACIO, ELEMENTOS_LIBRES, FIGURAS, MAX_FILAS, MAX_LISTA, MAX_POR_COLUMNA, TAMANOS_TEXTO, TAMANOS_TITULAR, TONOS_TEXTO,
  type Bloque, type ElementoLibre,
} from '../contratos.js';
import { anotaPromesa, candidatas, falla, porConfirmar, type Contexto, type Fallo } from './contenido.js';

const indice = z.number().int().min(0).max(99);
const columnas = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const lugar = { fila: indice, columna: indice };

export const esquemaAccionLibre = z.discriminatedUnion('que', [
  z.strictObject({ que: z.literal('agrega-fila'), posicion: indice, columnas }),
  z.strictObject({ que: z.literal('quita-fila'), fila: indice }),
  z.strictObject({ que: z.literal('mueve-fila'), desde: indice, hasta: indice }),
  z.strictObject({ que: z.literal('columnas'), fila: indice, columnas }),
  z.strictObject({ que: z.literal('agrega-elemento'), ...lugar, tipo: z.enum(ELEMENTOS_LIBRES) }),
  z.strictObject({ que: z.literal('quita-elemento'), ...lugar, elemento: indice }),
  z.strictObject({ que: z.literal('mueve-elemento'), ...lugar, desde: indice, hasta: indice }),
  z.strictObject({
    que: z.literal('estilo'), ...lugar, elemento: indice,
    tamano: z.enum(['s', 'm', 'l', 'xl']).optional(), tono: z.enum(TONOS_TEXTO).optional(), figura: z.enum(FIGURAS).optional(), alto: z.enum(ALTOS_ESPACIO).optional(),
  }),
  z.strictObject({ que: z.literal('agrega-renglon'), ...lugar, elemento: indice }),
  z.strictObject({ que: z.literal('quita-renglon'), ...lugar, elemento: indice, renglon: indice }),
]);
export type AccionLibre = z.output<typeof esquemaAccionLibre>;

type Libre = Extract<Bloque, { tipo: 'libre' }>;
type Columna = Libre['filas'][number]['columnas'][number];

const columnaNueva = (ctx: Contexto): Columna => ({ elementos: [{ tipo: 'texto', texto: porConfirmar(ctx.spec), tamano: 'm', tono: 'texto' }] });

/** Un elemento nuevo: lo que se escribe nace POR CONFIRMAR; la promesa es la primera de la lista que no está en la página. */
export function elementoLibreNuevo(ctx: Contexto, tipo: (typeof ELEMENTOS_LIBRES)[number]): ElementoLibre | Fallo {
  const { spec } = ctx;
  switch (tipo) {
    case 'titular': return { tipo, texto: porConfirmar(spec), tamano: 'l' };
    case 'texto': return { tipo, texto: porConfirmar(spec), tamano: 'm', tono: 'texto' };
    case 'lista': return { tipo, items: [porConfirmar(spec)] };
    case 'promesa': {
      const c = candidatas(ctx)[0];
      return c ? { tipo, texto: anotaPromesa(spec, c) } : falla('esta página no tiene promesas aprobadas');
    }
    case 'figura': return { tipo, figura: ctx.nicho?.figura ?? FIGURAS[0] };
    case 'boton': return { tipo };
    case 'espacio': return { tipo, alto: 'm' };
  }
}

/** Una sección libre para empezar: un titular y un texto, los dos POR CONFIRMAR. */
export const libreNueva = (ctx: Contexto): Libre => ({
  tipo: 'libre',
  filas: [{ columnas: [{ elementos: [{ tipo: 'titular', texto: porConfirmar(ctx.spec), tamano: 'l' }, { tipo: 'texto', texto: porConfirmar(ctx.spec), tamano: 'm', tono: 'texto' }] }] }],
});

const mueve = <T>(xs: T[], desde: number, hasta: number): Fallo | null => {
  if (!xs[desde] || hasta >= xs.length) return falla('posición fuera de la lista');
  xs.splice(hasta, 0, ...xs.splice(desde, 1));
  return null;
};

/** Cambia el número de columnas de una fila. Al quitar, lo de las columnas que sobran pasa a la última que queda. */
function cambiaColumnas(ctx: Contexto, b: Libre, fila: number, n: number): Fallo | null {
  const f = b.filas[fila];
  if (!f) return falla('esa fila no existe');
  while (f.columnas.length < n) f.columnas.push(columnaNueva(ctx));
  if (f.columnas.length > n) {
    const sobran = f.columnas.splice(n).flatMap((c) => c.elementos);
    const ultima = f.columnas[n - 1]!;
    if (ultima.elementos.length + sobran.length > MAX_POR_COLUMNA) return falla(`al juntar las columnas pasarían de ${MAX_POR_COLUMNA} elementos: quita alguno antes`);
    ultima.elementos.push(...sobran);
  }
  return null;
}

/** El estilo de un elemento: cada clave vale solo para su tipo y solo con valores de su catálogo. */
function estilo(e: ElementoLibre, a: Extract<AccionLibre, { que: 'estilo' }>): Fallo | null {
  const pedido = Object.entries({ tamano: a.tamano, tono: a.tono, figura: a.figura, alto: a.alto }).filter(([, v]) => v !== undefined);
  if (!pedido.length) return falla('no se pidió ningún cambio de estilo');
  for (const [clave, valor] of pedido) {
    const permitidos: readonly string[] | undefined = {
      titular: { tamano: TAMANOS_TITULAR }, texto: { tamano: TAMANOS_TEXTO, tono: TONOS_TEXTO }, figura: { figura: FIGURAS }, espacio: { alto: ALTOS_ESPACIO },
    }[e.tipo as string]?.[clave as 'tamano'];
    if (!permitidos) return falla(`un elemento ${e.tipo} no tiene «${clave}»`);
    if (!permitidos.includes(valor as string)) return falla(`«${String(valor)}» no es un ${clave} de ${e.tipo}: ${permitidos.join(', ')}`);
    (e as Record<string, unknown>)[clave] = valor;
  }
  return null;
}

function enColumna(ctx: Contexto, c: Columna, a: AccionLibre): Fallo | null {
  switch (a.que) {
    case 'agrega-elemento': {
      if (c.elementos.length >= MAX_POR_COLUMNA) return falla(`una columna lleva a lo más ${MAX_POR_COLUMNA} elementos`);
      const e = elementoLibreNuevo(ctx, a.tipo);
      if ('motivo' in e) return e;
      c.elementos.push(e);
      return null;
    }
    case 'mueve-elemento': return mueve(c.elementos, a.desde, a.hasta);
    default: return enElemento(ctx, c, a);
  }
}

function enElemento(ctx: Contexto, c: Columna, a: AccionLibre): Fallo | null {
  if (!('elemento' in a)) return falla('acción desconocida');
  const e = c.elementos[a.elemento];
  if (!e) return falla('ese elemento no existe');
  switch (a.que) {
    case 'quita-elemento': c.elementos.splice(a.elemento, 1); return null;
    case 'estilo': return estilo(e, a);
    case 'agrega-renglon':
      if (e.tipo !== 'lista') return falla('solo una lista tiene renglones');
      if (e.items.length >= MAX_LISTA) return falla(`una lista lleva a lo más ${MAX_LISTA} renglones`);
      e.items.push(porConfirmar(ctx.spec));
      return null;
    case 'quita-renglon':
      if (e.tipo !== 'lista') return falla('solo una lista tiene renglones');
      if (e.items.length <= 1 || !e.items[a.renglon]) return falla(e.items.length <= 1 ? 'una lista se queda con al menos un renglón' : 'ese renglón no existe');
      e.items.splice(a.renglon, 1);
      return null;
    default: return falla('acción desconocida');
  }
}

/** Aplica una acción sobre la sección libre `bloque` de la especificación (ya clonada). */
export function aplicaLibre(ctx: Contexto, bloque: number, a: AccionLibre): Fallo | null {
  const b = ctx.spec.bloques[bloque];
  if (b?.tipo !== 'libre') return falla('ese bloque no es una sección libre');
  switch (a.que) {
    case 'agrega-fila':
      if (b.filas.length >= MAX_FILAS) return falla(`una sección libre lleva a lo más ${MAX_FILAS} filas`);
      b.filas.splice(Math.min(a.posicion, b.filas.length), 0, { columnas: Array.from({ length: a.columnas }, () => columnaNueva(ctx)) });
      return null;
    case 'quita-fila':
      if (!b.filas[a.fila]) return falla('esa fila no existe');
      if (b.filas.length <= 1) return falla('la sección se queda con al menos una fila: para quitarla entera, quita la sección');
      b.filas.splice(a.fila, 1);
      return null;
    case 'mueve-fila': return mueve(b.filas, a.desde, a.hasta);
    case 'columnas': return cambiaColumnas(ctx, b, a.fila, a.columnas);
    default: {
      const c = b.filas[a.fila]?.columnas[a.columna];
      return c ? enColumna(ctx, c, a) : falla('esa columna no existe');
    }
  }
}
