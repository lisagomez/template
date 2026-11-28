/**
 * Lógica pura de `verifica:cobertura`: leer un lcov, cruzarlo con los archivos de `src/` y compararlo con la línea base.
 *
 * Sin disco ni procesos: `scripts/verifica-cobertura.mjs` le pasa el texto del lcov y la lista de archivos, y
 * `scripts/prueba-cobertura.mjs` la prueba con entradas armadas a mano.
 */

/** lcov → Map(ruta relativa → { lineas, cubiertas }). Las rutas se normalizan contra `raiz`. */
export function leeLcov(texto, raiz) {
  const archivos = new Map();
  let ruta = null;
  let lineas = 0;
  let cubiertas = 0;
  for (const linea of texto.split('\n')) {
    if (linea.startsWith('SF:')) {
      ruta = relativa(linea.slice(3).trim(), raiz);
      lineas = 0;
      cubiertas = 0;
    } else if (linea.startsWith('LF:')) lineas = Number(linea.slice(3));
    else if (linea.startsWith('LH:')) cubiertas = Number(linea.slice(3));
    else if (linea.trim() === 'end_of_record' && ruta) {
      archivos.set(ruta, { lineas, cubiertas });
      ruta = null;
    }
  }
  return archivos;
}

function relativa(ruta, raiz) {
  const limpia = ruta.replace(/^file:\/\//, '').replaceAll('\\', '/');
  const base = raiz.replaceAll('\\', '/').replace(/\/$/, '') + '/';
  return limpia.startsWith(base) ? limpia.slice(base.length) : limpia;
}

/** `src/features/<modulo>/...` → `<modulo>`; lo demás de `src/` cuenta como `(compartido)`. */
export function moduloDe(ruta) {
  const m = /^src\/features\/([^/]+)\//.exec(ruta);
  return m ? m[1] : '(compartido)';
}

/**
 * Cruza el lcov con el universo de archivos de `src/`. Un archivo que ninguna prueba carga no sale en el lcov:
 * aquí cuenta como NO cargado, nunca como ausente. Las líneas solo se miden en lo cargado, y se dice.
 */
export function resume(universo, lcov) {
  const cargados = universo.filter((r) => lcov.has(r));
  let lineas = 0;
  let cubiertas = 0;
  for (const r of cargados) {
    lineas += lcov.get(r).lineas;
    cubiertas += lcov.get(r).cubiertas;
  }
  const modulos = [...new Set(universo.filter((r) => r.startsWith('src/features/')).map(moduloDe))].sort();
  const conPrueba = new Set(cargados.filter((r) => r.startsWith('src/features/')).map(moduloDe));
  return {
    archivos: { total: universo.length, cargados: cargados.length, pct: pct(cargados.length, universo.length) },
    lineas_en_cargados: { total: lineas, cubiertas, pct: pct(cubiertas, lineas) },
    modulos: {
      total: modulos.length,
      con_prueba: modulos.filter((m) => conPrueba.has(m)),
      sin_prueba: modulos.filter((m) => !conPrueba.has(m)),
    },
  };
}

const pct = (a, b) => (b === 0 ? 0 : Math.round((a / b) * 10000) / 100);

/**
 * Trinquete contra la línea base: rojo si una cifra BAJA más que la tolerancia, o si un módulo que tenía prueba la
 * pierde. Subir nunca es rojo: es aviso de que la línea base se puede subir (y subirla va en el diff).
 */
export function compara(actual, base) {
  const tol = base.tolerancia_pp;
  const rojos = [];
  const avisos = [];
  const cifras = [
    ['archivos cargados por alguna prueba', actual.archivos.pct, base.archivos_pct],
    ['líneas cubiertas en lo cargado', actual.lineas_en_cargados.pct, base.lineas_en_cargados_pct],
  ];
  for (const [nombre, hoy, antes] of cifras) {
    if (hoy < antes - tol) rojos.push(`${nombre}: ${hoy} % < ${antes} % de la línea base (tolerancia ${tol} pp)`);
    else if (hoy > antes + tol) avisos.push(`${nombre}: ${hoy} % > ${antes} %: la línea base se puede subir`);
  }
  const sinPrueba = new Set(actual.modulos.sin_prueba);
  for (const m of base.modulos_con_prueba) {
    if (sinPrueba.has(m)) rojos.push(`el módulo «${m}» tenía prueba en la línea base y ya no la tiene`);
  }
  return { rojos, avisos };
}

/** Lo que `--propone` imprime para pegar en `.claude/cobertura.json` (los campos de comentario se conservan a mano). */
export function propone(actual, tolerancia) {
  return {
    tolerancia_pp: tolerancia,
    archivos_pct: actual.archivos.pct,
    lineas_en_cargados_pct: actual.lineas_en_cargados.pct,
    modulos_con_prueba: actual.modulos.con_prueba,
  };
}
