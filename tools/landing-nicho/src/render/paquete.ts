/**
 * El paquete: `sitio/` es lo que se sube, `revision/` es lo que ve quien aprueba y no se publica.
 * Determinista: sin fecha, sin azar. Misma especificación, misma huella.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Especificacion } from '../contratos.js';
import { hojaDeEstilo } from './css.js';
import { pagina, type OpcionesRender } from './html.js';

export type Archivos = ReadonlyMap<string, string | Uint8Array>;

function sitemap(spec: Especificacion): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${spec.seo.sitemap.map((u) => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`;
}

const robots = (spec: Especificacion) => `User-agent: *\nAllow: /\nSitemap: ${spec.seo.sitemap[0]?.replace(/\/$/, '')}/sitemap.xml\n`;

/**
 * Renderiza a memoria. `recursos` son los bytes de las fuentes, ya leídos: esto no toca el disco.
 * Con `marcas` es la vista del lienzo del editor y no un paquete: no se aprueba ni se publica.
 */
export function renderiza(spec: Especificacion, recursos: Readonly<Record<string, Uint8Array>> = {}, o: OpcionesRender = {}): Archivos {
  const a = new Map<string, string | Uint8Array>([
    ['sitio/index.html', pagina(spec, o)],
    ['sitio/estilos.css', hojaDeEstilo(spec.marca, spec.diseno, spec.bloques)],
    ['sitio/robots.txt', robots(spec)],
    ['sitio/sitemap.xml', sitemap(spec)],
    ['revision/especificacion.json', `${JSON.stringify(spec, null, 1)}\n`],
    ['revision/procedencia.json', `${JSON.stringify({ textos: spec.procedencia, imagenes: spec.imagenes }, null, 1)}\n`],
    ['revision/pendientes.json', `${JSON.stringify({ pendientes: spec.pendientes, huecos: spec.huecos, conflictos: spec.marca.conflictos }, null, 1)}\n`],
  ]);
  for (const f of spec.marca.tipografia.archivos) {
    const bytes = recursos[f.destino];
    if (!bytes) throw new Error(`falta la fuente ${f.destino}`);
    a.set(`sitio/${f.destino}`, bytes);
  }
  return a;
}

export function escribePaquete(dir: string, archivos: Archivos): void {
  for (const [ruta, contenido] of archivos) {
    const destino = join(dir, ruta);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, contenido);
  }
}

/** Lee del disco los archivos de fuente de una marca, relativos a `raiz`. */
export function leeRecursos(spec: Pick<Especificacion, 'marca'>, raiz: string): Record<string, Uint8Array> {
  return Object.fromEntries(spec.marca.tipografia.archivos.map((f) => [f.destino, new Uint8Array(readFileSync(join(raiz, f.archivo)))]));
}
