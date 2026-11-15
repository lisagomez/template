/**
 * Qué se puede tocar de una especificación y de qué clase es cada texto. Una ruta como `bloques.1.items.0.titulo`
 * nombra un texto; su clase sale del tipo de bloque y del campo, nunca de lo que diga quien edita:
 *
 *   libre     texto que escribe una persona: pasa el filtro de lo libre
 *   promesa   se elige de la lista aprobada del inquilino: no se escribe
 *   libre-o-promesa  el titular de la primera pantalla: en `compara` y `decide` es la promesa principal
 *
 * Lo demás (nombre de la marca, nichos, precio, formulario, aviso, acción) son datos del negocio y se cambian en el
 * inquilino, no aquí.
 */
import type { Bloque, Especificacion } from '../contratos.js';

export type ClaseRanura = 'libre' | 'promesa' | 'libre-o-promesa';

/** `*` es la posición de un elemento de la lista. */
const CAMPOS: Readonly<Record<Bloque['tipo'], Readonly<Record<string, ClaseRanura>>>> = {
  hero: { titular: 'libre-o-promesa', bajada: 'libre', promesa: 'promesa', 'imagen.alt': 'libre' },
  casos: { titular: 'libre', 'items.*.titulo': 'libre', 'items.*.detalle': 'libre', 'items.*.promesa': 'promesa' },
  objeciones: { titular: 'libre', 'items.*.pregunta': 'libre', 'items.*.respuesta': 'promesa' },
  respaldo: { titular: 'libre', bajada: 'libre', 'items.*.promesa': 'promesa' },
  precio: {},
  oferta: { 'items.*': 'promesa' },
  indice: { titular: 'libre', 'items.*.titulo': 'libre' },
  cierre: { titular: 'libre', bajada: 'libre' },
  /** El texto de una promesa de la sección libre es de clase `promesa`: lo resuelve `ranura` por el tipo del elemento. */
  libre: { 'filas.*.columnas.*.elementos.*.texto': 'libre', 'filas.*.columnas.*.elementos.*.items.*': 'libre', 'filas.*.columnas.*.elementos.*.imagen.alt': 'libre' },
};

const CAMPOS_PAGINA: Readonly<Record<string, ClaseRanura>> = { 'seo.titulo': 'libre', 'seo.descripcion': 'libre' };

/** Una ranura resuelta: dónde está, de qué clase es y qué dice hoy. */
export interface Ranura {
  readonly ruta: string;
  readonly clase: ClaseRanura;
  /** Índice del bloque, o `null` si es de la página (SEO). */
  readonly bloque: number | null;
  /** El campo dentro del bloque, con las posiciones: `items.0.titulo`. */
  readonly campo: string;
  readonly valor: string | null;
}

type Nodo = Record<string, unknown> | unknown[];

const esNodo = (x: unknown): x is Nodo => typeof x === 'object' && x !== null;

function lee(raiz: unknown, partes: readonly string[]): unknown {
  let x: unknown = raiz;
  for (const p of partes) {
    if (!esNodo(x)) return undefined;
    x = Array.isArray(x) ? x[Number(p)] : x[p];
  }
  return x;
}

/** Escribe en un objeto ya clonado. La ruta tiene que existir: aquí no se crean campos. */
export function escribe(raiz: unknown, ruta: string, valor: unknown): void {
  const partes = ruta.split('.');
  const padre = lee(raiz, partes.slice(0, -1));
  const ultima = partes[partes.length - 1]!;
  if (!esNodo(padre)) throw new Error(`ruta inexistente: ${ruta}`);
  if (Array.isArray(padre)) padre[Number(ultima)] = valor;
  else padre[ultima] = valor;
}

const patron = (campo: string) => campo.replace(/(^|\.)\d+(?=\.|$)/g, '$1*');

/** Resuelve una ruta. `null` si no existe o si no es editable. */
export function ranura(spec: Especificacion, ruta: string): Ranura | null {
  const partes = ruta.split('.');
  if (partes[0] === 'seo') {
    const clase = CAMPOS_PAGINA[ruta];
    const valor = lee(spec, partes);
    return clase && typeof valor === 'string' ? { ruta, clase, bloque: null, campo: ruta, valor } : null;
  }
  if (partes[0] !== 'bloques' || !/^\d+$/.test(partes[1] ?? '')) return null;
  const i = Number(partes[1]);
  const b = spec.bloques[i];
  if (!b) return null;
  const campo = partes.slice(2).join('.');
  const delElemento = b.tipo === 'libre' ? lee(b, partes.slice(2, 8)) : undefined;
  const esPromesa = esNodo(delElemento) && !Array.isArray(delElemento) && delElemento.tipo === 'promesa';
  const clase = esPromesa ? 'promesa' : CAMPOS[b.tipo][patron(campo)];
  const valor = lee(b, partes.slice(2));
  if (!clase || (typeof valor !== 'string' && valor !== null)) return null;
  return { ruta, clase, bloque: i, campo, valor };
}

/** Las rutas de texto de una sección libre: el texto de titulares, textos y promesas, y cada renglón de una lista. */
function rutasDeLibre(b: Extract<Bloque, { tipo: 'libre' }>, i: number): string[] {
  return b.filas.flatMap((f, fi) => f.columnas.flatMap((c, ci) => c.elementos.flatMap((e, ei) => {
    const base = `bloques.${i}.filas.${fi}.columnas.${ci}.elementos.${ei}`;
    if (e.tipo === 'titular' || e.tipo === 'texto' || e.tipo === 'promesa') return [`${base}.texto`];
    if (e.tipo === 'imagen') return [`${base}.imagen.alt`];
    return e.tipo === 'lista' ? e.items.map((_, k) => `${base}.items.${k}`) : [];
  })));
}

function rutasDeBloque(b: Bloque, i: number): string[] {
  if (b.tipo === 'libre') return rutasDeLibre(b, i);
  return Object.keys(CAMPOS[b.tipo]).flatMap((c) => {
    if (!c.includes('*')) return [`bloques.${i}.${c}`];
    const items = 'items' in b ? b.items : [];
    return items.map((_, j) => `bloques.${i}.${c.replace('*', String(j))}`);
  });
}

/** Todas las ranuras editables, en el orden en que se ven. Lo usa el panel del editor. */
export function ranurasDe(spec: Especificacion): Ranura[] {
  const rutas = [...Object.keys(CAMPOS_PAGINA), ...spec.bloques.flatMap(rutasDeBloque)];
  return rutas.map((r) => ranura(spec, r)).filter((r): r is Ranura => r !== null);
}

/** Todos los textos de la especificación: lo que una procedencia puede tener como dueño. */
export function textosDe(spec: Especificacion): Set<string> {
  const salida = new Set<string>([spec.seo.titulo, spec.seo.descripcion]);
  const recorre = (x: unknown) => {
    if (typeof x === 'string') salida.add(x);
    else if (esNodo(x)) Object.values(x).forEach(recorre);
  };
  recorre(spec.bloques);
  return salida;
}
