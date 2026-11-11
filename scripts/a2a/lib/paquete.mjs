/**
 * Lo que publica un paquete del SDK de A2A, leído de sus archivos (sin ejecutarlo):
 *   - qué nombres exporta cada entrada, leyendo el `.d.ts` que declara su `exports[entrada].types`;
 *   - qué versión del protocolo habla (`A2A_PROTOCOL_VERSION`), leída del JavaScript compilado.
 * El código del paquete es DATO: aquí no se importa ni se ejecuta nada de él.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CONSTANTE = /A2A_PROTOCOL_VERSION\s*=\s*["']([^"']+)["']/;

/** `@a2a-js/sdk/server` → `./server`; `@a2a-js/sdk` → `.` */
export const subruta = (entrada, paquete) => (entrada === paquete ? '.' : `.${entrada.slice(paquete.length)}`);

/** El archivo de tipos de una entrada según `exports`, o null si el paquete ya no la publica. */
export function tiposDeEntrada(pkg, sub) {
  const salida = pkg.exports?.[sub];
  if (salida === undefined) return sub === '.' ? (pkg.types ?? pkg.typings ?? null) : null;
  if (typeof salida === 'string') return salida.replace(/\.(m|c)?js$/, '.d.ts');
  const tipos = salida.types ?? salida.import?.types ?? salida.default?.types;
  return typeof tipos === 'string' ? tipos : null;
}

/** Nombres exportados por un `.d.ts`. `reexportaTodo` avisa de un `export *` que esta lectura no sigue. */
export function exportaciones(dts) {
  const nombres = new Set();
  for (const [, lista] of dts.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
    for (const parte of lista.split(',')) {
      const limpia = parte.trim().replace(/^type\s+/, '');
      if (!limpia) continue;
      const alias = limpia.split(/\s+as\s+/);
      nombres.add((alias[1] ?? alias[0]).trim());
    }
  }
  const declara = /export\s+(?:declare\s+)?(?:abstract\s+)?(?:const|let|var|function|class|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)/g;
  for (const [, nombre] of dts.matchAll(declara)) nombres.add(nombre);
  return { nombres, reexportaTodo: /export\s+\*\s+from/.test(dts) };
}

/** Busca la constante del protocolo en el JavaScript compilado del paquete. */
export function versionProtocolo(dirPaquete) {
  const dist = join(dirPaquete, 'dist');
  const pendientes = [existsSync(dist) ? dist : dirPaquete];
  while (pendientes.length) {
    const dir = pendientes.pop();
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const ruta = join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== 'node_modules') pendientes.push(ruta); continue; }
      if (!/\.(?:m|c)?js$/.test(e.name)) continue;
      const hallada = readFileSync(ruta, 'utf8').match(CONSTANTE);
      if (hallada) return hallada[1];
    }
  }
  return null;
}

/**
 * Compara lo que el repo importa con lo que el paquete exporta.
 * Devuelve { faltan: [{entrada, simbolo, archivos}], sinVerificar: [{entrada, motivo}] }.
 */
export function compruebaApi(usos, dirPaquete, paquete) {
  const pkg = JSON.parse(readFileSync(join(dirPaquete, 'package.json'), 'utf8'));
  const faltan = [];
  const sinVerificar = [];
  for (const [entrada, simbolos] of usos) {
    const tipos = tiposDeEntrada(pkg, subruta(entrada, paquete));
    if (!tipos || !existsSync(join(dirPaquete, tipos))) {
      for (const [simbolo, archivos] of simbolos) faltan.push({ entrada, simbolo, archivos: [...archivos], entradaQuitada: true });
      continue;
    }
    const { nombres, reexportaTodo } = exportaciones(readFileSync(join(dirPaquete, tipos), 'utf8'));
    for (const [simbolo, archivos] of simbolos) {
      if (simbolo === '*' || nombres.has(simbolo)) continue;
      if (reexportaTodo) { sinVerificar.push({ entrada, motivo: `«${simbolo}» puede venir de un export * que no se sigue` }); continue; }
      faltan.push({ entrada, simbolo, archivos: [...archivos], entradaQuitada: false });
    }
  }
  return { faltan, sinVerificar };
}
