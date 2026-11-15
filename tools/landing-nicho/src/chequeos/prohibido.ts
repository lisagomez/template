/**
 * Lo que la marca no usa (spec 016, RF-33): las palabras y frases de su lista —la del corpus (`voz.nuncaUsa`) y la que
 * el cliente agrega en su ficha— en cualquier texto que lee una persona o un buscador: los visibles, el título, la
 * descripción y los textos alternativos. Antes solo se buscaban en los textos libres (`libres_sin_promesa`); una
 * promesa, un texto fijo o el título podían decirlas.
 *
 * Se compara sin mayúsculas, sin acentos, sin plural y, en palabras largas, sin la vocal de género («Soluciones» caza
 * «solución», «clientes» caza «cliente», «disruptivo» caza «disruptivas»), palabra por palabra y en orden: «potenciar»
 * no caza «potencia», ni «solo» caza «soltar».
 * Juzga lo literal. Una categoría («testimonios de clientes») la juzgan sus reglas (`prueba_con_fuente`) o una persona.
 */
import type { Chequeo } from '../../../trio/dist/index.js';
import { hallazgo, leePaquete, textosLegibles } from './lector.js';

const palabras = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/**
 * Las formas con que se compara una palabra: tal cual, sin plural (-s o -es: el español no dice cuál) y, si es larga,
 * sin la vocal de género. Dos palabras son la misma si comparten una forma.
 */
export function formas(palabra: string): Set<string> {
  const sinPlural = [palabra, ...(palabra.length > 3 && palabra.endsWith('s') ? [palabra.slice(0, -1)] : []), ...(palabra.length > 4 && palabra.endsWith('es') ? [palabra.slice(0, -2)] : [])];
  return new Set(sinPlural.flatMap((f) => (f.length > 5 && /[oa]$/.test(f) ? [f, f.slice(0, -1)] : [f])));
}

const mismas = (a: Set<string>, b: Set<string>) => [...a].some((x) => b.has(x));

/** Las entradas de la lista que aparecen en el texto, palabra por palabra y en orden. */
export function vetadasEn(texto: string, lista: readonly string[]): string[] {
  const t = palabras(texto).map(formas);
  return lista.filter((entrada) => {
    const e = palabras(entrada).map(formas);
    if (!e.length || e.length > t.length) return false;
    for (let i = 0; i + e.length <= t.length; i++) if (e.every((x, j) => mismas(x, t[i + j]!))) return true;
    return false;
  });
}

export const loProhibido: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const { inquilino: i } = p.ref;
  const lista = i.voz.nuncaUsa;
  const textos = textosLegibles(p);
  const h = textos.flatMap((t) => vetadasEn(t, lista).map((v) => hallazgo('lo_prohibido', `«${v}», que ${i.nombre} no usa, en «${t.slice(0, 120)}»`)));
  return { hallazgos: h, evidencia: h.length ? `${h.length} hallazgo(s)` : `${textos.length} textos sin nada de lo que ${i.nombre} no usa (${lista.length} en su lista)` };
};
