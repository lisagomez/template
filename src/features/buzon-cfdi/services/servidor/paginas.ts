/**
 * Leer TODO lo que pide una consulta del buzón. PostgREST corta cada respuesta en `max_rows` (1000 en el Supabase del
 * despacho: `PGRST_DB_MAX_ROWS` y `max_rows` de `supabase/config.toml`) SIN avisar: la fila 1001 no llega, la
 * respuesta sale en 200 y nada lo dice. Con cinco pymes de unos cien CFDI al mes, el buzón pasa de 1000 en dos meses de
 * piloto, y entonces el estatus de un CFDI cancelado no se asignaba (RF-39) y la lista de lo que vuelve a captura
 * manual salía corta (RF-26). Lo cazó la revisión del 2026-11-29; PGlite no tiene ese tope, y por eso
 * `prueba-buzon-paginas.mjs` lo prueba contra un PostgREST falso que sí lo tiene.
 *
 * Toda lectura del buzón que pueda crecer con los documentos pasa por aquí.
 */

const PAGINA = 1000
/** Ids por tanda en un filtro `in`: van en la URL, y cien folios son unos 3,7 KB. Cientos de ellos rebasan el límite. */
export const TANDA = 100

interface Respuesta<T> { readonly data: T[] | null; readonly error: { readonly message: string } | null }

/** Lo mínimo de un `PostgrestFilterBuilder` que hace falta para paginar por llave. */
export interface Consulta<T> extends PromiseLike<Respuesta<T>> {
  gt(columna: string, valor: string): Consulta<T>
  order(columna: string, opciones?: { ascending?: boolean }): Consulta<T>
  limit(n: number): Consulta<T>
}

/**
 * Todas las filas, por páginas ordenadas por `id` (paginación por llave: `id` mayor que el último visto). No depende de
 * que la página pedida coincida con el tope del servidor, porque solo para con una página VACÍA, y no se descuadra si
 * entra una fila a media lectura.
 *
 * `consulta` arma la consulta de cero en cada página (un builder de supabase-js se gasta al esperarlo), selecciona
 * `id` y NO ordena: el orden es el de la llave, y quien llama ordena después lo que necesite.
 *
 * Un error no se lee como «no hay filas»: se lanza. Una lista corta que parece completa es justo lo que esto evita.
 */
export async function todas<T extends { id: unknown }>(consulta: () => Consulta<T>): Promise<T[]> {
  const filas: T[] = []
  let ultimo: string | null = null
  for (;;) {
    const base = consulta()
    const pagina: Consulta<T> = ultimo === null ? base : base.gt('id', ultimo)
    const { data, error }: Respuesta<T> = await pagina.order('id', { ascending: true }).limit(PAGINA)
    if (error) throw new Error(`el buzón no pudo leer la base: ${error.message}`)
    if (!data || data.length === 0) return filas
    filas.push(...data)
    ultimo = String(data[data.length - 1].id)
  }
}

/** Una lista de valores para un filtro `in`, en tandas de `TANDA`, y las filas de todas juntas. Sin valores, nada. */
export async function enTandas<V, T>(valores: readonly V[], lee: (tanda: V[]) => Promise<T[]>): Promise<T[]> {
  const filas: T[] = []
  for (let i = 0; i < valores.length; i += TANDA) filas.push(...(await lee(valores.slice(i, i + TANDA))))
  return filas
}
