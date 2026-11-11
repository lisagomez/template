/**
 * Lo que el template tiene de A2A, en solo lectura (skill `actualizar-a2a`, script `scripts/a2a/actualiza.mjs`):
 *   - dónde está fijado `@a2a-js/sdk` (el `package.json` de la raíz y los de `tools/*`) y qué dice el lockfile;
 *   - qué símbolos importa el código de cada entrada del SDK (`@a2a-js/sdk`, `@a2a-js/sdk/server`…), y desde qué
 *     archivos: es lo que se compara contra la versión nueva para saber si algo que usamos desaparece.
 * Nada de aquí escribe.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

export const PAQUETE = '@a2a-js/sdk';
const CAMPOS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
const IGNORA = new Set(['node_modules', '.git', '.next', 'dist', 'build', 'coverage', 'worktrees', '.turbo']);
const EXTENSIONES = /\.(?:ts|tsx|mts|cts|js|mjs|cjs)$/;
const EXACTA = /^\d+\.\d+\.\d+$/;

const leeJson = (ruta) => (existsSync(ruta) ? JSON.parse(readFileSync(ruta, 'utf8')) : null);

/** Los `package.json` que pueden fijar el SDK: la raíz y uno por herramienta. */
function manifiestos(raiz) {
  const lista = [join(raiz, 'package.json')];
  const tools = join(raiz, 'tools');
  if (existsSync(tools)) {
    for (const e of readdirSync(tools, { withFileTypes: true })) {
      if (e.isDirectory()) lista.push(join(tools, e.name, 'package.json'));
    }
  }
  return lista.filter((r) => existsSync(r));
}

/** Cada sitio donde se declara el SDK, con su rango tal cual. */
export function leePines(raiz) {
  const pines = [];
  for (const ruta of manifiestos(raiz)) {
    const pkg = leeJson(ruta);
    for (const campo of CAMPOS) {
      const rango = pkg?.[campo]?.[PAQUETE];
      if (rango !== undefined) pines.push({ archivo: relative(raiz, ruta), campo, rango });
    }
  }
  return pines;
}

/** La versión que instala el lockfile de la raíz (null si no hay lockfile o no lo trae). */
export function versionDelLock(raiz) {
  const lock = leeJson(join(raiz, 'package-lock.json'));
  return lock?.packages?.[`node_modules/${PAQUETE}`]?.version ?? null;
}

/**
 * Problemas que impiden mirar arriba: sin pin, un rango que no es exacto o versiones distintas entre paquetes.
 * Devuelve { version, problemas }: `version` es la fijada si todo cuadra.
 */
export function revisaPines(pines, delLock) {
  const problemas = [];
  if (pines.length === 0) problemas.push(`ningún package.json declara ${PAQUETE}`);
  for (const p of pines) {
    if (!EXACTA.test(p.rango)) problemas.push(`${p.archivo} (${p.campo}) fija «${p.rango}»: va exacta, nunca ^, ~ ni latest`);
  }
  const versiones = [...new Set(pines.map((p) => p.rango))];
  if (versiones.length > 1) problemas.push(`versiones distintas entre paquetes: ${versiones.join(', ')}`);
  const version = versiones.length === 1 && EXACTA.test(versiones[0]) ? versiones[0] : null;
  if (version && delLock && delLock !== version) problemas.push(`el lockfile instala ${delLock} y los package.json fijan ${version}`);
  return { version: problemas.length ? null : version, problemas };
}

/** Recorre el árbol del repo y devuelve los archivos de código. */
function archivosDeCodigo(dir, raiz = dir, salida = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (IGNORA.has(e.name)) continue;
    const ruta = join(dir, e.name);
    if (e.isDirectory()) archivosDeCodigo(ruta, raiz, salida);
    else if (EXTENSIONES.test(e.name)) salida.push(ruta);
  }
  return salida;
}

/** Los nombres de una lista `{ a, type B, c as d }`: el nombre que se importa, sin `type` ni alias. */
export function nombresImportados(lista) {
  return lista
    .split(',')
    .map((s) => s.trim().replace(/^type\s+/, ''))
    .filter(Boolean)
    .map((s) => s.split(/\s+as\s+/)[0].trim());
}

const IMPORTA = /(?:import|export)\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"](@a2a-js\/sdk(?:\/[\w./-]+)?)['"]/g;
const ESPACIO = /(?:import|export)\s+\*\s+as\s+\w+\s+from\s*['"](@a2a-js\/sdk(?:\/[\w./-]+)?)['"]/g;

/** Símbolos usados por entrada: Map<entrada, Map<símbolo, Set<archivo>>>. `*` = importación de espacio entero. */
export function usosDelRepo(raiz) {
  const usos = new Map();
  const anota = (entrada, simbolo, archivo) => {
    if (!usos.has(entrada)) usos.set(entrada, new Map());
    const porSimbolo = usos.get(entrada);
    if (!porSimbolo.has(simbolo)) porSimbolo.set(simbolo, new Set());
    porSimbolo.get(simbolo).add(archivo);
  };
  for (const ruta of archivosDeCodigo(raiz)) {
    const texto = readFileSync(ruta, 'utf8');
    if (!texto.includes(PAQUETE)) continue;
    const archivo = relative(raiz, ruta);
    for (const [, lista, entrada] of texto.matchAll(IMPORTA)) {
      for (const nombre of nombresImportados(lista)) anota(entrada, nombre, archivo);
    }
    for (const [, entrada] of texto.matchAll(ESPACIO)) anota(entrada, '*', archivo);
  }
  return usos;
}
