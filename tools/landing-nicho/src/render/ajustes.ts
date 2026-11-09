/**
 * El CSS de los ajustes de diseño. Cada clase pinta con las variables de la marca y nada más: ningún color,
 * fuente ni tamaño sale de una entrada. Solo se emite el CSS de las clases que la página usa, así que una
 * especificación sin ajustes produce la misma hoja de siempre, byte por byte.
 *
 * Sobre el fondo inverso, lo que va directo sobre él toma el color «sobre inverso» y las tarjetas conservan su
 * propio fondo y su tinta: así el contraste que mide el Supervisor se mantiene.
 */
import type { Bloque } from '../contratos.js';
import { clasesDeAjustes } from './html.js';

const REGLAS: ReadonlyMap<string, string> = new Map([
  ['f-base', '.seccion.f-base{background:none;border-block:0}'],
  ['f-superficie', '.seccion.f-superficie{background:var(--superficie);border-block:1px solid var(--borde)}'],
  ['f-sutil', '.seccion.f-sutil{background:var(--sutil);border-block:0}'],
  ['f-inverso', [
    '.seccion.f-inverso{background:var(--inverso);color:var(--sobre-inverso);border-block:0}',
    '.f-inverso .bajada,.f-inverso .caso__detalle,.f-inverso .caso__texto .estado{color:var(--sobre-inverso-2)}',
    '.f-inverso .caso__promesa{border-top-color:var(--inverso-3)}',
    '.f-inverso .pregunta,.f-inverso .respaldo__lista li,.f-inverso .tarjeta-nicho,.f-inverso .selector a,.f-inverso .caso__figura{color:var(--texto)}',
    '.f-inverso a:focus-visible{outline-color:var(--sobre-inverso)}',
  ].join('\n')],
  ['e-s', '.seccion.e-s{padding-block:2rem}.hero.e-s{padding-block:.5rem 2rem}\n@media (min-width:48rem){.seccion.e-s{padding-block:2.75rem}}\n@media (min-width:60rem){.hero.e-s{padding-block:1.5rem 3rem}}'],
  ['e-m', '.seccion.e-m{padding-block:3.5rem}.hero.e-m{padding-block:.75rem 3.5rem}\n@media (min-width:48rem){.seccion.e-m{padding-block:4.5rem}}\n@media (min-width:60rem){.hero.e-m{padding-block:2.5rem 5rem}}'],
  ['e-l', '.seccion.e-l{padding-block:5rem}.hero.e-l{padding-block:1.5rem 5rem}\n@media (min-width:48rem){.seccion.e-l{padding-block:7rem}}\n@media (min-width:60rem){.hero.e-l{padding-block:4rem 7rem}}'],
  ['al-centro', [
    '.al-centro{text-align:center}',
    '.al-centro h2::before{margin-inline:auto}',
    '.al-centro .bajada{margin-inline:auto}',
    '.al-centro .selector,.al-centro .caso__etiquetas{justify-content:center}',
    '.hero.al-centro{justify-items:center}',
    '.hero.al-centro .acciones{justify-content:center}',
    '.hero.al-centro .promesa-hero{margin-inline:auto;text-align:left}',
    '@media (min-width:60rem){.hero.al-centro{grid-template-columns:minmax(0,1fr)}.hero.al-centro .hero__texto{max-width:46rem;display:grid;justify-items:center}.hero.al-centro .mosaico,.hero.al-centro .hero__medio{width:100%}}',
  ].join('\n')],
  ['tt-m', '.tt-m h1{font-size:clamp(1.75rem,7vw,3rem)}.tt-m h2{font-size:clamp(1.375rem,4.4vw,2rem)}'],
  ['tt-xl', '.tt-xl h1{font-size:clamp(2.375rem,10vw,4.5rem)}.tt-xl h2{font-size:clamp(1.875rem,6.4vw,3rem)}'],
  ['col-1', '@media (min-width:60rem){.col-1 .preguntas,.col-1 .respaldo__lista,.col-1 .oferta{grid-template-columns:minmax(0,1fr)}}'],
  ['col-2', '@media (min-width:60rem){.col-2 .preguntas,.col-2 .respaldo__lista,.col-2 .oferta{grid-template-columns:repeat(2,minmax(0,1fr))}}'],
  ['col-3', '@media (min-width:60rem){.col-3 .preguntas,.col-3 .oferta{grid-template-columns:repeat(3,minmax(0,1fr))}}'],
]);

/** Las clases de ajuste que el render sabe pintar. Una clase sin regla aquí es un error del catálogo, no del usuario. */
export const CLASES_DE_AJUSTE: readonly string[] = [...REGLAS.keys()];

/** El CSS de las clases que usan estos bloques, en orden fijo. Vacío si ningún bloque trae ajustes. */
export function cssDeAjustes(bloques: readonly Bloque[]): string {
  const usadas = new Set(bloques.flatMap(clasesDeAjustes));
  return [...REGLAS].filter(([clase]) => usadas.has(clase)).map(([, css]) => css).join('\n');
}
