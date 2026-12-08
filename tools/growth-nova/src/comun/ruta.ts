/**
 * La ruta de un archivo del paquete, relativa al módulo que la pide. Se escribe así y no como
 * `fileURLToPath(new URL(rel, import.meta.url))` porque Turbopack reescribe esa forma como un recurso del bundle, con su
 * propia clase `URL`, y `node:fs` la rechaza: la vista del laboratorio (PRP-025, fase 7) importa el `dist` desde Next.
 * `import.meta.url` a secas sí llega como la ruta real del módulo. Conserva la barra final de `rel`.
 */
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export function rutaDesde(url: string, rel: string): string {
  const r = join(dirname(fileURLToPath(url)), rel);
  return rel.endsWith('/') && !r.endsWith(sep) ? r + sep : r;
}
