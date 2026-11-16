/**
 * Los adjuntos de la mesa (revisión 15 de la AISIA): el archivo del experto se lee EN SU NAVEGADOR y de él solo sale lo
 * técnico: transacciones, mensajes y objetos. La huella (la lista de lo que SÍ entra, todo con forma de código SAP) vive
 * en `tools/soporte-sap/src/huella.ts`: una sola copia para la mesa y para `ss-triage --correo` (PRP-016), con la lista
 * cerrada de errores de ABAP de la decisión B2. Aquí se quedan el contrato de lo que viaja (Zod), la comprobación del
 * servidor y cómo se dice en pantalla. Las celdas, los encabezados y el nombre del archivo se quedan en su computadora.
 *
 * Aquí no hay nada del navegador ni de Node: lo usan la pantalla, para leer, y el servidor, para comprobar.
 */
import { z } from 'zod'
import { BYTES_MAXIMOS, MENSAJE, POR_CLASE, TIPOS_DE_ADJUNTO, esObjeto, esTransaccion, fueraDeForma, huellaTecnica, transaccionesDe, type HuellaTecnica, type TipoDeAdjunto } from '../../../../../tools/soporte-sap/dist/huella.js'

export { BYTES_MAXIMOS, TIPOS_DE_ADJUNTO, esObjeto, esTransaccion, huellaTecnica, transaccionesDe, type HuellaTecnica, type TipoDeAdjunto }
export const ADJUNTOS_MAXIMOS = 3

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
  const n = fueraDeForma(a, catalogo)
  return n ? `un adjunto solo manda códigos técnicos, y ${n} de los suyos no tienen forma de transacción ni de objeto de SAP` : null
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
