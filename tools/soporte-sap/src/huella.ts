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
 *
 * Lo estándar de SAP de una pila de llamadas (PRP-018, decisión HUELLA-1 = 1a) entra en `objetos` por su forma, solo en
 * el espacio de nombres de SAP: `esEstandar`. Lo del cliente con esas formas (`ZCL_…`, `SAPLZ…`) no entra (HUELLA-2 =
 * 2b). Una clase con espacio de nombres (`/IWBEP/CL_MGW_ABS_DATA`) es un objeto, no una transacción, y un nombre que
 * genera SAP (`/1BCWDY/…`) no sale: no dice nada del caso. En `objetos` va primero lo que ya salía (los errores de ABAP
 * y los nombres propios) y después lo estándar, cada grupo por frecuencia: una pila larga no desplaza lo de antes.
 */

export const TIPOS_DE_ADJUNTO = ['csv', 'xlsx', 'pdf'] as const
export type TipoDeAdjunto = (typeof TIPOS_DE_ADJUNTO)[number]
export const BYTES_MAXIMOS = 10 * 1024 * 1024
/** Cuántos códigos de cada clase salen de un texto, los que más se repiten. */
export const POR_CLASE = 20

const TX_CON_CIFRA = /^[A-Z]{2,4}\d{1,2}[A-Z]?$/
/**
 * Una transacción con espacio de nombres (`/UI2/FLP`): ni una clase (`/IWBEP/CL_…`, que es un objeto) ni un nombre que
 * genera SAP. Los espacios de nombres que empiezan por 1 son de lo generado (`/1BCWDY/` de Web Dynpro, `/1BCDWB/` de
 * Smart Forms): no dicen nada del caso, y no salen en ninguna clase.
 */
const TX_CON_NOMBRE = /^\/(?!1)[A-Z0-9]{1,10}\/(?!(?:CL|CX|IF)_)[A-Z0-9_]{1,30}$/
/** Un reporte con transacción propia: `S_ALR_87012357`, `PC00_M32_CALC`. */
const TX_REPORTE = /^(?:S|[A-Z]{2,4}\d{1,2}[A-Z]?)_[A-Z0-9_]{1,30}$/
const MODULOS = 'FI|CO|MM|SD|PP|PM|QM|WM|EWM|HR|HCM|PY|PA|BC|CA|PS|LE|TR|AA|GL|AP|AR|BW|CRM|SRM|ABAP'
/** Un objeto propio (`ZFI_CIERRE`, `Z_REPORTE`) o un error de ABAP (`DBSQL_SQL_ERROR`, `MESSAGE_TYPE_X`). */
const OBJETO = new RegExp(`^(?:[ZY](?:${MODULOS})?|DBSQL|SAPSQL|CX_SY|RFC|CALL_FUNCTION|MESSAGE_TYPE|CONVT|COMPUTE|ITAB|TSV|SYSTEM|RAISE|DYNPRO|GETWA|ASSIGN|LOAD|SYNTAX)_[A-Z0-9_]{1,40}$`)
export const MENSAJE = /^(?:[A-Z][A-Z0-9]{1,3} \d{3}|CFDI\d{5})$/
/** Una clase, una excepción o una interfaz de SAP: hasta 30 caracteres, el largo de un nombre de clase. */
const CLASE_SAP = /^(?:CL|CX|IF)_[A-Z0-9_]{1,27}$/
/**
 * La misma con un espacio de nombres delante (`/IWBEP/CL_MGW_ABS_DATA`), que cuenta en los 30. La forma no distingue uno
 * de SAP (`/IWBEP/`, `/BOBF/`) del de un cliente (`/ACME/`): esa clase sale como objeto (de un texto salía como
 * transacción; de una imagen no salía, porque el catálogo no la confirmaba).
 */
const CLASE_CON_NOMBRE = /^\/(?!1)[A-Z0-9]{1,10}\/(?:CL|CX|IF)_[A-Z0-9_]{1,27}$/
/** El programa de un grupo de funciones (`SAPLV45A`, hasta 30) o un module pool (`SAPMV45A`, hasta 40), que no son del cliente. */
const PROGRAMA_SAP = /^SAP(?:L(?![ZY])[A-Z0-9_]{1,26}|M(?![ZY])[A-Z0-9_]{1,36})$/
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
/** Lo que ya salía antes del PRP-018: un error de ABAP (por prefijo o de la lista B2) o un nombre propio Z/Y. */
const esPropio = (t: string): boolean => ERRORES_ABAP.has(t) || (OBJETO.test(t) && !TX_REPORTE.test(t))
/**
 * Lo estándar de SAP de una pila, por forma (HUELLA-1 = 1a): `CL_…`, `CX_…`, `IF_…` (también con un espacio de nombres
 * delante), `SAPL…` y `SAPM…` que no empiezan por Z ni Y. Un error de ABAP con esa forma (`CX_SY_…`, `CX_SALV_NOT_FOUND`)
 * sigue siendo error, no estándar. Brecha por forma, declarada: un `CL_JUAN_PEREZ` escrito por cualquiera sale.
 */
export const esEstandar = (t: string): boolean =>
  !esPropio(t) && (CLASE_SAP.test(t) || (CLASE_CON_NOMBRE.test(t) && t.length <= 30) || PROGRAMA_SAP.test(t))
export const esObjeto = (t: string): boolean => esPropio(t) || esEstandar(t)
export const esMensaje = (t: string): boolean => MENSAJE.test(t)

/** Las transacciones de un catálogo de candidatos (el de la mesa): las únicas de solo letras que pasan. */
export const transaccionesDe = (candidatos: ReadonlyArray<{ readonly tipo: string; readonly clave: string }>): ReadonlySet<string> =>
  new Set(candidatos.filter((c) => c.tipo === 'tcode').map((c) => c.clave))

/** Lo que más se repite primero, hasta `POR_CLASE`; con `rango`, primero por rango (el menor), y dentro, por frecuencia. */
function cuenta(rango: (x: string) => number = () => 0) {
  const m = new Map<string, number>()
  return {
    suma: (x: string) => m.set(x, (m.get(x) ?? 0) + 1),
    lista: () => [...m].sort((a, b) => rango(a[0]) - rango(b[0]) || b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, POR_CLASE).map(([x]) => x),
  }
}
/** El rango de un objeto: 0, lo que ya salía (errores de ABAP y nombres propios); 1, lo estándar de SAP. */
const rangoDeObjeto = (x: string): number => (esEstandar(x) ? 1 : 0)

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
  const tx = cuenta(), ms = cuenta(), ob = cuenta(rangoDeObjeto)
  const limpio = sinSufijosDeClase(texto)
  for (const [t] of limpio.matchAll(NAMESPACE)) {
    if (esObjeto(t)) ob.suma(t)
    else if (TX_CON_NOMBRE.test(t)) tx.suma(t)
  }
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
