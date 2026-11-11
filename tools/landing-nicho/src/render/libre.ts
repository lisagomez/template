/**
 * El CSS de la sección libre. Como el de los ajustes, pinta solo con las variables de la marca y su escala, y solo se
 * emite si la página tiene una sección libre: una especificación sin ella produce la misma hoja de siempre.
 *
 * Sobre el fondo inverso, el texto suave, las viñetas y las figuras toman los tonos «sobre inverso»: el contraste que
 * mide el Supervisor se mantiene.
 */
import type { Bloque } from '../contratos.js';

const CSS = [
  '.libre__fila{display:grid;gap:1.5rem;margin-block-end:2rem}',
  '.libre__fila:last-child{margin-block-end:0}',
  '@media (min-width:48rem){.libre__fila.c-2{grid-template-columns:repeat(2,minmax(0,1fr))}.libre__fila.c-3{grid-template-columns:repeat(3,minmax(0,1fr))}}',
  '.libre__columna{display:grid;gap:1rem;align-content:start;min-width:0}',
  '.libre__titular.lt-m{font-size:clamp(1.375rem,4.4vw,2rem)}',
  '.libre__titular.lt-xl{font-size:clamp(1.875rem,6.4vw,3rem)}',
  '.libre__texto{max-width:42rem}',
  '.libre__texto.ts-s{font-size:.9375rem}',
  '.libre__texto.ts-l{font-size:1.25rem;line-height:1.5}',
  '.libre__texto.suave{color:var(--texto-suave)}',
  '.libre__lista{display:grid;gap:.5rem}',
  '.libre__lista li{position:relative;padding-inline-start:1.25rem}',
  '.libre__lista li::before{content:"";position:absolute;left:0;top:.6em;width:.45rem;height:.45rem;border-radius:50%;background:var(--texto-suave)}',
  '.libre__figura{display:grid;place-items:center;aspect-ratio:4/3;background:var(--sutil);border-radius:var(--radio);color:var(--texto-suave)}',
  '.libre__figura svg{width:3rem;height:3rem}',
  '.libre__espacio.es-s{height:.5rem}.libre__espacio.es-m{height:1.5rem}.libre__espacio.es-l{height:3rem}',
  '.libre .acciones{margin-top:0}',
  '.al-centro .libre__texto{margin-inline:auto}.al-centro .libre__lista{justify-items:center}.al-centro .libre .acciones,.libre.al-centro .acciones{justify-content:center}',
  '.f-inverso .libre__texto.suave{color:var(--sobre-inverso-2)}',
  '.f-inverso .libre__lista li::before{background:var(--sobre-inverso-2)}',
  '.f-inverso .libre__figura{background:var(--inverso-2);color:var(--sobre-inverso-2)}',
].join('\n');

/** El CSS de la sección libre, o vacío si la página no tiene ninguna. */
export const cssDeLibre = (bloques: readonly Bloque[]): string => (bloques.some((b) => b.tipo === 'libre') ? CSS : '');
