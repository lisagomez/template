/**
 * Un PostgREST de mentira sobre tablas en memoria, con lo que PGlite no tiene y el Supabase del despacho sí:
 *
 * - el TOPE de filas por respuesta (`max_rows`, 1000 en `PGRST_DB_MAX_ROWS`), que corta SIN avisar: responde bien y
 *   con menos filas;
 * - el LARGO de la URL: un filtro `in` con cientos de ids la rebasa y el servidor contesta con error (414);
 * - una COLUMNA que no existe: si la consulta pide una que las filas de la tabla no tienen, error 42703, como el real
 *   (las filas de prueba llevan las columnas de la tabla real; así se cazó un `id` pedido a una tabla sin él).
 *
 * Entiende solo lo que usa el buzón: select (devuelve la fila entera; un embebido va ya dentro de la fila), eq, neq,
 * is, not(col, 'is', null), in, gt, order, limit y maybeSingle; y `rpc`, que solo anota la llamada. No es un archivo
 * de pruebas: lo importa `prueba-buzon-paginas.mjs`.
 */

/** Las columnas de un `select`, sin los embebidos (`tabla(col, col)`), que van ya dentro de la fila. */
const columnasDe = (texto) => texto.replace(/\w+\([^)]*\)/g, '').split(',').map((c) => c.trim()).filter(Boolean);

/** Comparación de texto simple, la misma para `gt` y para `order`: así la paginación por llave es coherente. */
const compara = (a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0);

export function postgrestFalso(tablas, { tope = 1000, largoMaximo = 8000 } = {}) {
  const llamadas = [];
  const peticiones = [];
  const from = (tabla) => {
    const filtros = [];
    const orden = [];
    let limite = Infinity;
    let largo = 80 + tabla.length;
    let pedidas = [];
    const b = {
      select(columnas) { largo += columnas.length; pedidas = columnasDe(columnas); return b; },
      eq(c, v) { filtros.push((f) => f[c] === v); largo += c.length + String(v).length + 5; return b; },
      neq(c, v) { filtros.push((f) => f[c] !== v); largo += c.length + String(v).length + 6; return b; },
      is(c, v) { filtros.push((f) => (f[c] ?? null) === v); largo += c.length + 8; return b; },
      not(c, op, v) {
        if (op !== 'is') throw new Error(`el falso no entiende not.${op}`);
        filtros.push((f) => (f[c] ?? null) !== v);
        largo += c.length + 12;
        return b;
      },
      in(c, valores) { filtros.push((f) => valores.includes(f[c])); largo += c.length + valores.join(',').length + 6; return b; },
      gt(c, v) { filtros.push((f) => compara(f[c], v) > 0); largo += c.length + String(v).length + 5; return b; },
      order(c, opciones = {}) { orden.push([c, opciones.ascending !== false]); return b; },
      limit(n) { limite = n; return b; },
      async maybeSingle() { const r = await ejecuta(); return { data: r.data?.[0] ?? null, error: r.error }; },
      then(bien, mal) { return ejecuta().then(bien, mal); },
    };
    async function ejecuta() {
      peticiones.push({ tabla, largo });
      if (largo > largoMaximo) return { data: null, error: { message: `URI Too Long (${largo} > ${largoMaximo})`, code: '414' } };
      const [muestra] = tablas[tabla] ?? [];
      const falta = muestra && [...pedidas, ...orden.map(([c]) => c)].find((c) => !(c in muestra));
      if (falta) return { data: null, error: { message: `column ${tabla}.${falta} does not exist`, code: '42703' } };
      const filas = (tablas[tabla] ?? []).filter((f) => filtros.every((p) => p(f)));
      filas.sort((x, y) => {
        for (const [c, asc] of orden) {
          const r = compara(x[c], y[c]);
          if (r) return asc ? r : -r;
        }
        return 0;
      });
      return { data: filas.slice(0, Math.min(limite, tope)).map((f) => ({ ...f })), error: null };
    }
    return b;
  };
  return {
    from,
    async rpc(funcion, argumentos) { llamadas.push({ funcion, argumentos }); return { data: 'importacion-1', error: null }; },
    llamadas,
    peticiones,
  };
}
