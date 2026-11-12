/**
 * El núcleo del editor de landings (`@tu-scope/landing-nicho/editor`). Sin React, Next ni Supabase: parches sobre
 * la especificación, ajustes de diseño, ranuras editables y versiones. El lienzo usa el mismo render que el
 * paquete, con marcas que solo existen en la vista del editor.
 */
export * from './ajustes.js';
export * from './biblioteca.js';
export * from './contenido.js';
export * from './historial.js';
export * from './imagenes.js';
export * from './libre.js';
export * from './parches.js';
export * from './plantillas.js';
export * from './ranuras.js';
export * from './reescritura.js';
export * from './revision.js';
export * from './versiones.js';
export * from './sesion.js';
export { cssDeAjustes, CLASES_DE_AJUSTE } from '../render/ajustes.js';
export { clasesDeAjustes, type OpcionesRender } from '../render/html.js';
