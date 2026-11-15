/**
 * Los adjuntos de la mesa (revisión 15 de la AISIA): el archivo del experto se lee EN SU NAVEGADOR y de él solo sale lo
 * técnico: transacciones, mensajes y objetos. No es un filtro que quita lo que parece personal (a un nombre de empresa no lo ve): es la lista de lo que SÍ
 * entra, y todo tiene forma de código SAP. Las celdas, los encabezados y el nombre del archivo se quedan en su
 * computadora. El servidor vuelve a comprobar cada código con las mismas formas y lo pasa además por el filtro de siempre.
 *
 * Una forma entra solo si ningún nombre la tiene: cifras («ME21N», «M7 053»), el espacio de nombres («/UI2/FLP»), el
 * prefijo de un objeto propio con su módulo («ZFI_…») o el de un error de ABAP («DBSQL_…»). Una transacción de solo
 * letras entra si está en el catálogo de la mesa: «MIGO» y «JUAN» tienen la misma forma.
 *
 * Los números de SAP Note NO salen: el filtro de la mesa trata un número de siete cifras como dato personal (un teléfono,
 * una cuenta) y rechazaría el caso entero. El filtro no se afloja por esto.
 *
 * Aquí no hay nada del navegador ni de Node: lo usan la pantalla, para leer, y el servidor, para comprobar.
 */
import { z } from 'zod'

export const TIPOS_DE_ADJUNTO = ['csv', 'xlsx', 'pdf'] as const
export type TipoDeAdjunto = (typeof TIPOS_DE_ADJUNTO)[number]
export const ADJUNTOS_MAXIMOS = 3
export const BYTES_MAXIMOS = 10 * 1024 * 1024
const POR_CLASE = 20

const TX_CON_CIFRA = /^[A-Z]{2,4}\d{1,2}[A-Z]?$/
const TX_CON_NOMBRE = /^\/[A-Z0-9]{1,10}\/[A-Z0-9_]{1,30}$/
/** Un reporte con transacción propia: `S_ALR_87012357`, `PC00_M32_CALC`. */
const TX_REPORTE = /^(?:S|[A-Z]{2,4}\d{1,2}[A-Z]?)_[A-Z0-9_]{1,30}$/
const MODULOS = 'FI|CO|MM|SD|PP|PM|QM|WM|EWM|HR|HCM|PY|PA|BC|CA|PS|LE|TR|AA|GL|AP|AR|BW|CRM|SRM|ABAP'
/** Un objeto propio (`ZFI_CIERRE`, `Z_REPORTE`) o un error de ABAP (`DBSQL_SQL_ERROR`, `MESSAGE_TYPE_X`). */
const OBJETO = new RegExp(`^(?:[ZY](?:${MODULOS})?|DBSQL|SAPSQL|CX_SY|RFC|CALL_FUNCTION|MESSAGE_TYPE|CONVT|COMPUTE|ITAB|TSV|SYSTEM|RAISE|DYNPRO|GETWA|ASSIGN|LOAD|SYNTAX)_[A-Z0-9_]{1,40}$`)
const MENSAJE = /^(?:[A-Z][A-Z0-9]{1,3} \d{3}|CFDI\d{5})$/
const NAMESPACE = /(?<![A-Za-z0-9_/])\/[A-Z0-9]{1,10}\/[A-Z0-9_]{1,30}(?![A-Za-z0-9_/])/g

export interface HuellaTecnica { transacciones: string[]; mensajes: string[]; objetos: string[] }

export const esTransaccion = (t: string, catalogo: ReadonlySet<string>): boolean =>
  catalogo.has(t) || TX_CON_CIFRA.test(t) || TX_CON_NOMBRE.test(t) || TX_REPORTE.test(t)
export const esObjeto = (t: string): boolean => OBJETO.test(t) && !TX_REPORTE.test(t)

/** Lo que más se repite primero, hasta `POR_CLASE`. */
function cuenta() {
  const m = new Map<string, number>()
  return { suma: (x: string) => m.set(x, (m.get(x) ?? 0) + 1), lista: () => [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, POR_CLASE).map(([x]) => x) }
}

/** Lo técnico de un texto: transacciones, mensajes y objetos. Nada más sale de un adjunto. */
export function huellaTecnica(texto: string, catalogo: ReadonlySet<string>): HuellaTecnica {
  const tx = cuenta(), ms = cuenta(), ob = cuenta()
  for (const m of texto.matchAll(NAMESPACE)) tx.suma(m[0])
  // Sin los de espacio de nombres: partidos por «/», «/UI2/FLP» dejaría un «UI2» suelto.
  for (const t of texto.replace(NAMESPACE, ' ').split(/[^A-Za-z0-9_-]+/)) {
    if (!t || t.length > 42) continue
    if (esTransaccion(t, catalogo)) tx.suma(t)
    else if (esObjeto(t)) ob.suma(t)
  }
  for (const m of texto.matchAll(/(?<![A-Za-z0-9_/-])([A-Z][A-Z0-9]{1,3}?) ?(\d{3})(?![A-Za-z0-9_])/g)) ms.suma(`${m[1]} ${m[2]}`)
  for (const m of texto.matchAll(/(?<![A-Za-z0-9])(CFDI\d{5})(?![A-Za-z0-9])/g)) ms.suma(m[1]!)
  return { transacciones: tx.lista(), mensajes: ms.lista(), objetos: ob.lista() }
}

const cifra = (max: number) => z.number().int().min(0).max(max).nullable()
/** Lo que viaja de un adjunto: su tipo, su tamaño en filas, columnas o páginas, y su huella técnica. Ni nombre ni celdas. */
export const ADJUNTO = z.object({
  tipo: z.enum(TIPOS_DE_ADJUNTO),
  filas: cifra(10_000_000),
  columnas: cifra(100_000),
  paginas: cifra(100_000),
  transacciones: z.array(z.string().max(42)).max(POR_CLASE),
  mensajes: z.array(z.string().regex(MENSAJE, 'un mensaje va como «M7 053»')).max(POR_CLASE),
  objetos: z.array(z.string().max(42)).max(POR_CLASE),
}).strict()
export type Adjunto = z.infer<typeof ADJUNTO>

/** El servidor no le cree a la pantalla: cada transacción y cada objeto tienen que tener su forma. Devuelve el motivo o `null`. */
export function adjuntoFueraDeForma(a: Adjunto, catalogo: ReadonlySet<string>): string | null {
  const tx = a.transacciones.filter((t) => !esTransaccion(t, catalogo))
  const ob = a.objetos.filter((t) => !esObjeto(t))
  return tx.length || ob.length ? `un adjunto solo manda códigos técnicos, y ${tx.length + ob.length} de los suyos no tienen forma de transacción ni de objeto de SAP` : null
}

const NOMBRE_DEL_TIPO: Readonly<Record<TipoDeAdjunto, string>> = { csv: 'CSV', xlsx: 'Excel', pdf: 'PDF' }

/** Cómo se dice el tamaño: «120 filas · 8 columnas» o «3 páginas». */
export function tamanoDe(a: Pick<Adjunto, 'filas' | 'columnas' | 'paginas'>): string {
  const p = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`
  return [a.filas !== null && p(a.filas, 'fila', 'filas'), a.columnas !== null && p(a.columnas, 'columna', 'columnas'), a.paginas !== null && p(a.paginas, 'página', 'páginas')].filter(Boolean).join(' · ')
}

/** Lo técnico en piezas legibles: «transacción MIGO», «mensaje M7 053». Para la pantalla y para la línea de tiempo. */
export function piezasDe(a: Adjunto): string[] {
  return [
    ...a.transacciones.map((x) => `transacción ${x}`), ...a.mensajes.map((x) => `mensaje ${x}`), ...a.objetos.map((x) => `objeto ${x}`),
  ]
}

/** El adjunto como documento para el agente: lo que leería de un archivo, sin el archivo. */
export function documentoDe(a: Adjunto): string {
  const linea = (que: string, xs: readonly string[]) => (xs.length ? `${que}: ${xs.join(', ')}.` : null)
  return [
    `${NOMBRE_DEL_TIPO[a.tipo]} leído en el navegador del experto; solo lo técnico (${tamanoDe(a) || 'sin tamaño'}).`,
    linea('Transacciones', a.transacciones), linea('Mensajes', a.mensajes), linea('Objetos', a.objetos),
  ].filter(Boolean).join('\n')
}
