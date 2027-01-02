/**
 * El paquete: `sitio/` es lo que se sube, `revision/` es lo que ve quien aprueba y no se publica.
 * Determinista: sin fecha, sin azar. Misma especificación, misma huella.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Especificacion } from '../contratos.js';
import { hojaDeEstilo } from './css.js';
import { pagina, type OpcionesRender } from './html.js';
import { destinoDeLogo } from './logo.js';
import { archivoDeImagen, imagenesDe, procedenciaDeImagenes } from './imagenes.js';

export type Archivos = ReadonlyMap<string, string | Uint8Array>;

function sitemap(spec: Especificacion): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${spec.seo.sitemap.map((u) => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;
}

const robots = (spec: Especificacion) => `User-agent: *\nAllow: /\nSitemap: ${spec.seo.sitemap[0]?.replace(/\/$/, '')}/sitemap.xml\n`;

/** Lo que el paquete lleva además del HTML y el CSS: las fuentes y el logo de la marca, y las imágenes del negocio. */
export function destinosDeRecursos(spec: Pick<Especificacion, 'marca' | 'bloques'>): string[] {
  const logo = destinoDeLogo(spec.marca);
  return [...new Set([...spec.marca.tipografia.archivos.map((f) => f.destino), ...(logo ? [logo] : []), ...imagenesDe(spec).map((x) => archivoDeImagen(x.imagen))])];
}

/** Los textos de `sitio/`: lo que se renderiza sin recursos. */
const textosDelSitio = (spec: Especificacion, o: OpcionesRender = {}): [string, string][] => [
  ['sitio/index.html', pagina(spec, o)],
  ['sitio/estilos.css', hojaDeEstilo(spec.marca, spec.diseno, spec.bloques)],
  ['sitio/robots.txt', robots(spec)],
  ['sitio/sitemap.xml', sitemap(spec)],
];

/**
 * Renderiza a memoria. `recursos` son los bytes de las fuentes y de las imágenes, ya leídos: esto no toca el disco.
 * Con `marcas` es la vista del lienzo del editor y no un paquete: no se aprueba ni se publica.
 */
export function renderiza(spec: Especificacion, recursos: Readonly<Record<string, Uint8Array>> = {}, o: OpcionesRender = {}): Archivos {
  const a = new Map<string, string | Uint8Array>([
    ...textosDelSitio(spec, o),
    ['revision/especificacion.json', `${JSON.stringify(spec, null, 1)}\n`],
    ['revision/procedencia.json', `${JSON.stringify({ textos: spec.procedencia, imagenes: procedenciaDeImagenes(spec) }, null, 1)}\n`],
    ['revision/pendientes.json', `${JSON.stringify({ pendientes: spec.pendientes, huecos: spec.huecos, conflictos: spec.marca.conflictos }, null, 1)}\n`],
  ]);
  for (const d of destinosDeRecursos(spec)) {
    const bytes = recursos[d];
    if (!bytes) throw new Error(d.startsWith('img/') ? `falta la imagen ${d}` : d.startsWith('marca/') ? `falta el logo ${d}` : `falta la fuente ${d}`);
    a.set(`sitio/${d}`, bytes);
  }
  return a;
}

const largo = (s: string) => new TextEncoder().encode(s).length;

/**
 * Cuánto pesa `sitio/` sin renderizar los recursos: el HTML, la hoja, robots y el mapa del sitio, más lo que dice
 * `tamano` de cada fuente e imagen. Es lo mismo que suma el chequeo `presupuesto_de_peso` sobre el paquete; con esto
 * el editor sabe si una imagen cabe antes de ponerla (RF-41).
 */
export function pesoDelSitio(spec: Especificacion, tamano: (destino: string) => number): number {
  return textosDelSitio(spec).reduce((n, [, t]) => n + largo(t), 0) + destinosDeRecursos(spec).reduce((n, d) => n + tamano(d), 0);
}

export function escribePaquete(dir: string, archivos: Archivos): void {
  for (const [ruta, contenido] of archivos) {
    const destino = join(dir, ruta);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, contenido);
  }
}

/** Lee del disco las fuentes y el logo de una marca, relativos a `raiz`. Las imágenes vienen del almacén. */
export function leeRecursos(spec: Pick<Especificacion, 'marca'>, raiz: string): Record<string, Uint8Array> {
  const fuentes = spec.marca.tipografia.archivos.map((f): [string, Uint8Array] => [f.destino, new Uint8Array(readFileSync(join(raiz, f.archivo)))]);
  const logo = destinoDeLogo(spec.marca);
  return Object.fromEntries(logo && spec.marca.logo ? [...fuentes, [logo, new Uint8Array(readFileSync(join(raiz, spec.marca.logo)))]] : fuentes);
}
