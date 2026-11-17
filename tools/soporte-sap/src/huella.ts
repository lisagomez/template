/**
 * La huella técnica de un texto (revisión 15 de la AISIA de Soporte SAP): de lo que se lee solo sale lo técnico,
 * transacciones, mensajes y objetos. No es un filtro que quita lo que parece personal (a un nombre de empresa no lo ve):
 * es la lista de lo que SÍ entra, y todo tiene forma de código SAP. Las celdas, los encabezados y el nombre del archivo
 * se quedan donde se leyeron.
 *
 * Una sola copia del filtro (PRP-016): la usan la mesa del experto, en el navegador para leer y en el servidor para
 * comprobar, y `ss-triage --correo`, que lee un correo bajado por el Oráculo. Aquí no hay nada del navegador ni de
 * Node: corre en los dos.
 *
 * Una forma entra solo si ningún nombre la tiene: cifras («ME21N», «M7 053»), el espacio de nombres («/UI2/FLP»), el
 * prefijo de un objeto propio con su módulo («ZFI_…») o el de un error de ABAP («DBSQL_…»). Una transacción de solo
 * letras entra si está en el catálogo de la mesa: «MIGO» y «JUAN» tienen la misma forma. Y un error de ABAP que no
 * tiene uno de esos prefijos entra solo si es uno de la lista cerrada de nombres exactos (decisión B2 del PRP-016).
 *
 * Los números de SAP Note NO salen: el filtro de la mesa trata un número de siete cifras como dato personal (un
 * teléfono, una cuenta) y rechazaría el caso entero. El filtro no se afloja por esto.
 */

export const TIPOS_DE_ADJUNTO = ['csv', 'xlsx', 'pdf'] as const
export type TipoDeAdjunto = (typeof TIPOS_DE_ADJUNTO)[number]
export const BYTES_MAXIMOS = 10 * 1024 * 1024
/** Cuántos códigos de cada clase salen de un texto, los que más se repiten. */
export const POR_CLASE = 20

const TX_CON_CIFRA = /^[A-Z]{2,4}\d{1,2}[A-Z]?$/
const TX_CON_NOMBRE = /^\/[A-Z0-9]{1,10}\/[A-Z0-9_]{1,30}$/
/** Un reporte con transacción propia: `S_ALR_87012357`, `PC00_M32_CALC`. */
const TX_REPORTE = /^(?:S|[A-Z]{2,4}\d{1,2}[A-Z]?)_[A-Z0-9_]{1,30}$/
const MODULOS = 'FI|CO|MM|SD|PP|PM|QM|WM|EWM|HR|HCM|PY|PA|BC|CA|PS|LE|TR|AA|GL|AP|AR|BW|CRM|SRM|ABAP'
/** Un objeto propio (`ZFI_CIERRE`, `Z_REPORTE`) o un error de ABAP (`DBSQL_SQL_ERROR`, `MESSAGE_TYPE_X`). */
const OBJETO = new RegExp(`^(?:[ZY](?:${MODULOS})?|DBSQL|SAPSQL|CX_SY|RFC|CALL_FUNCTION|MESSAGE_TYPE|CONVT|COMPUTE|ITAB|TSV|SYSTEM|RAISE|DYNPRO|GETWA|ASSIGN|LOAD|SYNTAX)_[A-Z0-9_]{1,40}$`)
export const MENSAJE = /^(?:[A-Z][A-Z0-9]{1,3} \d{3}|CFDI\d{5})$/
const NAMESPACE = /(?<![A-Za-z0-9_/])\/[A-Z0-9]{1,10}\/[A-Z0-9_]{1,30}(?![A-Za-z0-9_/])/g

/**
 * Los errores de ABAP que la forma de arriba no deja pasar, por su NOMBRE EXACTO (decisión B2 del PRP-016): sin
 * prefijos, que dejarían entrar cualquier palabra con guion bajo. Son los 12 de la muestra de 23 nombres de ST22 del
 * PRP-016 que no pasaban. Contrastados el 2026-11-16 con la documentación de ABAP (espejo `marianfoo/abap-docs` en
 * 35deda4e, de help.sap.com): siete aparecen ahí como error de ejecución; `TIME_OUT`, `STORAGE_PARAMETERS_WRONG_SET`,
 * `MEMORY_NO_MORE_PAGING` y `PERFORM_NOT_FOUND` no, y `CX_SALV_NOT_FOUND` es una clase de excepción (ST22 la nombra
 * bajo `UNCAUGHT_EXCEPTION`). Ningún nombre de persona ni de empresa coincide con uno de ellos.
 */
export const ERRORES_ABAP: ReadonlySet<string> = new Set([
  'DBIF_RSQL_SQL_ERROR', 'OBJECTS_OBJREF_NOT_ASSIGNED', 'TIME_OUT', 'UNCAUGHT_EXCEPTION', 'STORAGE_PARAMETERS_WRONG_SET',
  'MEMORY_NO_MORE_PAGING', 'POSTING_ILLEGAL_STATEMENT', 'BCD_ZERODIVIDE', 'PERFORM_NOT_FOUND', 'OPEN_DATASET_NO_AUTHORITY',
  'TABLE_INVALID_INDEX', 'CX_SALV_NOT_FOUND',
])

export interface HuellaTecnica { transacciones: string[]; mensajes: string[]; objetos: string[] }

export const esTransaccion = (t: string, catalogo: ReadonlySet<string>): boolean =>
  catalogo.has(t) || TX_CON_CIFRA.test(t) || TX_CON_NOMBRE.test(t) || TX_REPORTE.test(t)
export const esObjeto = (t: string): boolean => ERRORES_ABAP.has(t) || (OBJETO.test(t) && !TX_REPORTE.test(t))
export const esMensaje = (t: string): boolean => MENSAJE.test(t)

/** Las transacciones de un catálogo de candidatos (el de la mesa): las únicas de solo letras que pasan. */
export const transaccionesDe = (candidatos: ReadonlyArray<{ readonly tipo: string; readonly clave: string }>): ReadonlySet<string> =>
  new Set(candidatos.filter((c) => c.tipo === 'tcode').map((c) => c.clave))

/** Lo que más se repite primero, hasta `POR_CLASE`. */
function cuenta() {
  const m = new Map<string, number>()
  return { suma: (x: string) => m.set(x, (m.get(x) ?? 0) + 1), lista: () => [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, POR_CLASE).map(([x]) => x) }
}

/**
 * El include de una clase de ABAP: el nombre de la clase rellenado con «=» hasta 30 caracteres y un sufijo de 2 a 5
 * (`CL_WDR_MAIN_TASK==============CM002`, `…===CP`, `…=CCIMP`). La pila de llamadas de ST22 lo trae en cada línea, y
 * su sufijo tiene forma de transacción (`CM00V`) o de mensaje (`CM002` salía como «CM 002»): se quita antes de buscar,
 * y la clase se queda. Un solo «=» cuenta solo si completa los 30 caracteres: así `~transaction=VA01` conserva su
 * transacción. Dentro del relleno se admite un «-», que es como el OCR lee a veces un «=».
 */
const SUFIJO_DE_CLASE = /([A-Za-z0-9_/]+)(=(?:[=-]*=)?)([A-Z0-9]{2,5})(?![A-Za-z0-9_])/g
export const sinSufijosDeClase = (texto: string): string =>
  texto.replace(SUFIJO_DE_CLASE, (todo, clase: string, relleno: string) => (relleno.length >= 2 || clase.length + relleno.length === 30 ? `${clase} ` : todo))

/** Lo técnico de un texto: transacciones, mensajes y objetos. Nada más sale de lo leído. */
export function huellaTecnica(texto: string, catalogo: ReadonlySet<string>): HuellaTecnica {
  const tx = cuenta(), ms = cuenta(), ob = cuenta()
  const limpio = sinSufijosDeClase(texto)
  for (const m of limpio.matchAll(NAMESPACE)) tx.suma(m[0])
  // Sin los de espacio de nombres: partidos por «/», «/UI2/FLP» dejaría un «UI2» suelto.
  for (const t of limpio.replace(NAMESPACE, ' ').split(/[^A-Za-z0-9_-]+/)) {
    if (!t || t.length > 42) continue
    if (esTransaccion(t, catalogo)) tx.suma(t)
    else if (esObjeto(t)) ob.suma(t)
  }
  for (const m of limpio.matchAll(/(?<![A-Za-z0-9_/-])([A-Z][A-Z0-9]{1,3}?) ?(\d{3})(?![A-Za-z0-9_])/g)) ms.suma(`${m[1]} ${m[2]}`)
  for (const m of limpio.matchAll(/(?<![A-Za-z0-9])(CFDI\d{5})(?![A-Za-z0-9])/g)) ms.suma(m[1]!)
  return { transacciones: tx.lista(), mensajes: ms.lista(), objetos: ob.lista() }
}

/**
 * La segunda comprobación: quien recibe una huella no le cree a quien la leyó. Cuenta los códigos sin forma técnica
 * (nunca los devuelve: un código sin forma puede ser el dato que no debía salir).
 */
export function fueraDeForma(h: Readonly<HuellaTecnica>, catalogo: ReadonlySet<string>): number {
  return h.transacciones.filter((t) => !esTransaccion(t, catalogo)).length + h.objetos.filter((t) => !esObjeto(t)).length +
    h.mensajes.filter((t) => !esMensaje(t)).length
}
