/**
 * Las imágenes del negocio en el paquete (spec 016, fase 5): dónde están en la página, cómo se llama su archivo en
 * `sitio/img/`, su procedencia y su CSS. El archivo lleva la huella y el ancho de la variante: la misma imagen da el
 * mismo nombre, y el paquete sigue siendo determinista.
 */
import type { Bloque, Especificacion, ImagenCliente } from '../contratos.js';
import { destinoDeLogo } from './logo.js';

/** `img/<16 hex de la huella>-<ancho>.webp`, relativo al HTML como la hoja y las fuentes. */
export const archivoDeImagen = (i: Pick<ImagenCliente, 'huella' | 'ancho'>): string => `img/${i.huella.slice(7, 23)}-${i.ancho}.webp`;

/** Una imagen puesta: cuál, en qué sección y la ruta de su texto alternativo (la que edita el parche `texto`). */
export interface ImagenEnPagina { readonly imagen: ImagenCliente; readonly bloque: number; readonly ruta: string }

function deBloque(b: Bloque, i: number): ImagenEnPagina[] {
  if (b.tipo === 'hero') return b.imagen ? [{ imagen: b.imagen, bloque: i, ruta: `bloques.${i}.imagen.alt` }] : [];
  if (b.tipo !== 'libre') return [];
  return b.filas.flatMap((f, fi) => f.columnas.flatMap((c, ci) => c.elementos.flatMap((e, ei) =>
    e.tipo === 'imagen' ? [{ imagen: e.imagen, bloque: i, ruta: `bloques.${i}.filas.${fi}.columnas.${ci}.elementos.${ei}.imagen.alt` }] : [])));
}

/** Todas las imágenes del negocio en la página, en el orden en que se ven. */
export const imagenesDe = (spec: Pick<Especificacion, 'bloques'>): ImagenEnPagina[] => spec.bloques.flatMap(deBloque);

/** Lo que se le dice al Supervisor de cada una: de dónde viene y con qué derecho se usa. */
export function procedenciaDeImagenes(spec: Especificacion): Especificacion['imagenes'] {
  const propias = [...new Map(imagenesDe(spec).map((x) => [archivoDeImagen(x.imagen), x.imagen])).entries()].map(([ref, i]) => ({
    ref, origen: 'cliente' as const, fuente: i.huella,
    licencia: 'del negocio: la subió a Plano una persona de su equipo, con su declaración sobre quien se reconoce en ella',
  }));
  const logo = destinoDeLogo(spec.marca);
  const deLaMarca = logo && spec.marca.logo
    ? [{ ref: logo, origen: 'marca' as const, fuente: spec.marca.logo, licencia: 'el logo de la propia marca, leído de su fuente única' }]
    : [];
  return [...spec.imagenes, ...deLaMarca, ...propias];
}

const CSS = [
  '.hero__foto,.libre__imagen{margin:0}',
  '.hero__foto img,.libre__imagen img{display:block;width:100%;height:auto;border-radius:var(--radio)}',
  '.hero__foto{align-self:center}',
  '.oscuro .hero__foto{width:100%;max-width:46rem}',
].join('\n');

/** El CSS de las imágenes, o vacío si la página no lleva ninguna. */
export const cssDeImagenes = (bloques: readonly Bloque[]): string => (bloques.some((b, i) => deBloque(b, i).length) ? CSS : '');
