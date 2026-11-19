/**
 * Confirmar lo que lee el OCR de una imagen (PRP-017, decisión OCR-1 del laboratorio). El OCR confunde caracteres: lee
 * `VA01` como `VAO1`, y `VAO1` tiene forma de transacción (la huella la deja pasar). De una imagen solo sale una
 * transacción del CATÁLOGO de la mesa (las mismas que carga la huella): la leída si es la única de su clase de
 * confusión que está en el catálogo, o la única variante que está (`VAO1` → `VA01`). Si su clase tiene dos del catálogo
 * (`SCC1` y `SCCL` se leen igual), o ninguna, no sale, y se cuenta sin decir cuál.
 *
 * Los errores de ABAP, los nombres Z y los mensajes siguen las mismas reglas que el texto (decisión OCR-1): no hay
 * catálogo contra el cual confirmarlos, y corregirlos sería adivinar. Pasan tal cual les deja la huella.
 *
 * Solo se aplica a las partes que salen de una imagen: la mesa no lo importa, y el texto de un correo no pasa por aquí.
 * Puro: sin Node ni navegador. No inventa formas: decide entre candidatos que ya pasaron `esTransaccion`.
 */
import { huellaTecnica, type HuellaTecnica } from './huella.js'

/**
 * Las clases de confusión del OCR: los caracteres de una clase se leen uno por otro. Las de la decisión OCR-1 (O/0,
 * I/1, L/1, S/5, B/8, Z/2, G/6), más la Q, que el Tesseract de la máquina lee por 0 en las capturas del corpus del
 * PRP-017 (`VAQ1`, `STQ5`, `CQ11N`, medido en la fase 1).
 */
export const CLASES_DE_CONFUSION: readonly string[] = ['O0Q', 'I1L', 'S5', 'B8', 'Z2', 'G6']

const REPRESENTANTE: ReadonlyMap<string, string> = new Map(CLASES_DE_CONFUSION.flatMap((c) => [...c].map((x) => [x, c[0]!] as const)))

/** La forma canónica: cada carácter por el primero de su clase. Dos transacciones que el OCR confunde la comparten. */
export const canonica = (t: string): string => [...t].map((x) => REPRESENTANTE.get(x) ?? x).join('')

/** Las transacciones del catálogo por su forma canónica. */
export function porForma(catalogo: ReadonlySet<string>): ReadonlyMap<string, readonly string[]> {
  const m = new Map<string, string[]>()
  for (const t of catalogo) m.set(canonica(t), [...(m.get(canonica(t)) ?? []), t])
  return m
}

/** Los grupos del catálogo que el OCR no distingue (dos o más con la misma forma canónica): de una imagen no sale ninguno. */
export const ambiguas = (catalogo: ReadonlySet<string>): string[][] => [...porForma(catalogo).values()].filter((g) => g.length > 1).map((g) => [...g].sort())

/**
 * La huella de una parte leída por OCR, confirmada: las transacciones, por el catálogo; lo demás, como lo dejó la huella.
 * `sinConfirmar` cuenta las transacciones que no salieron (fuera del catálogo o ambiguas), nunca cuáles.
 */
export function confirmaOcr(h: Readonly<HuellaTecnica>, catalogo: ReadonlySet<string>): { huella: HuellaTecnica; sinConfirmar: number } {
  const formas = porForma(catalogo)
  const transacciones: string[] = []
  let sinConfirmar = 0
  for (const t of h.transacciones) {
    const candidatas = formas.get(canonica(t)) ?? []
    if (candidatas.length === 1) { if (!transacciones.includes(candidatas[0]!)) transacciones.push(candidatas[0]!) } else sinConfirmar++
  }
  return { huella: { transacciones, mensajes: [...h.mensajes], objetos: [...h.objetos] }, sinConfirmar }
}

/**
 * Tesseract parte un nombre por su guion bajo (`DBSQL_ DUPLICATE_KEY_ERROR`, medido en la fase 1): un espacio pegado a
 * un «_» entre mayúsculas o cifras no es del nombre, y se quita. No pone el guion bajo que el OCR perdió
 * (`DBSQL DUPLICATE KEY ERROR` sigue partido): eso sería adivinar.
 */
export const uneGuionesBajos = (texto: string): string =>
  texto.replace(/(?<=[A-Z0-9])_[ \t]+(?=[A-Z0-9])/g, '_').replace(/(?<=[A-Z0-9])[ \t]+_(?=[A-Z0-9])/g, '_')

/** La huella del texto de una imagen: con los guiones bajos unidos y las transacciones confirmadas por el catálogo. */
export const huellaDeOcr = (texto: string, catalogo: ReadonlySet<string>): { huella: HuellaTecnica; sinConfirmar: number } =>
  confirmaOcr(huellaTecnica(uneGuionesBajos(texto), catalogo), catalogo)
