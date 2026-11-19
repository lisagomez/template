/**
 * Dónde vive el Oráculo y dónde guarda sus datos (1.5.0).
 *
 * En el repo, la casa por defecto es `.oraculo/` dentro de la herramienta, como siempre: ahí están los datos del
 * laboratorio que cubre la AISIA. En la distribución que recibe una empresa (`npm run empaqueta:oraculo`), la raíz del
 * paquete lleva `oraculo-distribucion.json`, y entonces la casa por defecto sale del paquete a `~/.oraculo-empresarial`:
 * actualizar a otra versión es borrar la carpeta del paquete y poner la nueva, y los datos no pueden ir dentro.
 * `ORACULO_HOME` manda sobre las dos.
 */
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** El manifiesto que deja el empaquetador en la raíz de la distribución: también es su marca. */
export const MANIFIESTO_DISTRIBUCION = 'oraculo-distribucion.json';

/** `tools/oraculo-empresarial`, en el repo y en la distribución (que conserva esa ruta). */
export const RAIZ_HERRAMIENTA = join(dirname(fileURLToPath(import.meta.url)), '..');

/** La raíz de la distribución, o `null` si se corre desde el repo. */
export function raizDistribucion(raizHerramienta = RAIZ_HERRAMIENTA): string | null {
  const raiz = join(raizHerramienta, '..', '..');
  return existsSync(join(raiz, MANIFIESTO_DISTRIBUCION)) ? raiz : null;
}

/** La casa cuando no hay `ORACULO_HOME`. */
export function casaPorDefecto(raizHerramienta = RAIZ_HERRAMIENTA): string {
  return raizDistribucion(raizHerramienta) ? join(homedir(), '.oraculo-empresarial') : join(raizHerramienta, '.oraculo');
}

/** La versión del Oráculo, de su `package.json`. */
export function versionDelOraculo(raizHerramienta = RAIZ_HERRAMIENTA): string {
  const pkg = JSON.parse(readFileSync(join(raizHerramienta, 'package.json'), 'utf8')) as { version?: string };
  return pkg.version ?? '0.0.0';
}
