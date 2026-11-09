/**
 * Figuras dibujadas por código. Cuando el cliente no trae imágenes el mosaico se llena con esto, nunca
 * con imágenes ajenas. Son abstractas a propósito: una figura no pasa por foto de un producto ni
 * enseña un resultado. Deterministas: misma figura, mismos bytes.
 */
import type { FIGURAS } from '../contratos.js';

type Figura = (typeof FIGURAS)[number];

const trazo = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

const FORMAS: Readonly<Record<Figura, string>> = {
  documento: `<path ${trazo} d="M14 6h22l10 10v34a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path ${trazo} d="M36 6v10h10M20 28h18M20 35h18M20 42h10"/>`,
  codigo: `<g fill="currentColor"><rect x="8" y="10" width="3" height="40"/><rect x="14" y="10" width="1.5" height="40"/><rect x="19" y="10" width="4" height="40"/><rect x="26" y="10" width="1.5" height="40"/><rect x="31" y="10" width="2.5" height="40"/><rect x="37" y="10" width="4" height="40"/><rect x="44" y="10" width="1.5" height="40"/><rect x="49" y="10" width="3" height="40"/></g>`,
  conversacion: `<path ${trazo} d="M8 14a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4H20l-8 7v-7a4 4 0 0 1-4-4z"/><path ${trazo} d="M46 24h2a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4v6l-7-6H30"/>`,
  lista: `<path ${trazo} d="M22 16h28M22 30h28M22 44h28"/><path ${trazo} d="M9 15l3 3 5-6M9 29l3 3 5-6M9 43l3 3 5-6"/>`,
  caja: `<path ${trazo} d="M30 6 52 17v26L30 54 8 43V17z"/><path ${trazo} d="M8 17l22 11 22-11M30 28v26"/>`,
  plato: `<circle ${trazo} cx="30" cy="30" r="22"/><circle ${trazo} cx="30" cy="30" r="13"/>`,
  prenda: `<path ${trazo} d="M22 8l8 6 8-6 14 9-6 10-6-3v28H20V24l-6 3-6-10z"/>`,
  sello: `<circle ${trazo} cx="30" cy="30" r="20"/><path ${trazo} d="M21 30l6 6 12-13"/>`,
};

/** Una figura en línea, oculta para el lector de pantalla: es adorno. */
export const figura = (f: Figura, clase = 'figura') => `<svg class="${clase}" viewBox="0 0 60 60" aria-hidden="true" focusable="false">${FORMAS[f]}</svg>`;

/** El triángulo del espacio de video. Adorno: el espacio no se pulsa. */
export const iconoReproducir = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.7-6.8a.8.8 0 0 0 0-1.4L9.2 4.5A.8.8 0 0 0 8 5.2z"/></svg>';
