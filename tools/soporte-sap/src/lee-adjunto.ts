/**
 * Leer un adjunto sin dependencias y sin servidor: CSV o `.txt` como texto, Excel (.xlsx) por su ZIP y su XML, y PDF
 * por su capa de texto. De lo leído solo queda la huella técnica (`huella.ts`); el texto no sale de aquí.
 *
 * Una sola copia (PRP-016): la mesa del experto lo corre en el navegador del experto (revisión 15 de la AISIA) y
 * `ss-triage --correo` en Node, con los adjuntos de un correo. Solo usa APIs web (`DecompressionStream`, `Blob`,
 * `TextDecoder`), que existen en los dos. La capa 0 del PDF (la del extractor documental) se INYECTA: la herramienta no
 * depende de él.
 *
 * Lo que no se lee, se dice: un .xls viejo, un PDF escaneado (aquí no hay OCR), un ZIP64 o un archivo que infla más
 * que su tope. Nunca se devuelve una lectura a medias como si estuviera completa.
 */
import { BYTES_MAXIMOS, huellaTecnica, type HuellaTecnica, type TipoDeAdjunto } from './huella.js'

/** Lo más que puede inflar un .xlsx, sumando sus partes: un ZIP de 10 MB puede esconder gigas. */
export const TOPE_INFLADO = 64 * 1024 * 1024
const HOJAS_MAXIMAS = 20

/** La capa 0 del PDF: su texto, si lo trae, y cuántas páginas tiene. */
export interface CapaCeroPdf {
  readonly leeCapaCero: (pdf: Uint8Array) => Promise<{ readonly hayTexto: boolean; readonly paginas: readonly string[]; readonly motivo: string | null }>
  readonly cuentaPaginasPdf: (pdf: Uint8Array) => number | null
}

/** Lo que sale de un adjunto: su tipo, su tamaño en filas, columnas o páginas, y su huella técnica. Ni nombre ni celdas. */
export interface AdjuntoLeido extends HuellaTecnica {
  tipo: TipoDeAdjunto
  filas: number | null
  columnas: number | null
  paginas: number | null
}

type Leido = { readonly texto: string; readonly filas: number | null; readonly columnas: number | null; readonly paginas: number | null }
export type Lectura = { readonly adjunto: AdjuntoLeido } | { readonly error: string }

const u16 = (b: Uint8Array, i: number) => b[i]! | (b[i + 1]! << 8)
const u32 = (b: Uint8Array, i: number) => (b[i]! | (b[i + 1]! << 8) | (b[i + 2]! << 16) | (b[i + 3]! << 24)) >>> 0

/** Inflado `deflate-raw` por la API web, por trozos y con presupuesto: pasado el tope, corta y lo dice. */
async function inflaRaw(datos: Uint8Array, presupuesto: { quedan: number }): Promise<Uint8Array> {
  // El tipo de las partes cambia entre el DOM y Node: el que diga el constructor de aquí.
  const lector = new Blob([datos] as ConstructorParameters<typeof Blob>[0]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  const trozos: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await lector.read()
    if (done) break
    total += value.length
    presupuesto.quedan -= value.length
    if (presupuesto.quedan < 0) { await lector.cancel(); throw new Error(`el Excel infla más de ${TOPE_INFLADO / 1024 / 1024} MB: no se lee`) }
    trozos.push(value)
  }
  const salida = new Uint8Array(total)
  let k = 0
  for (const t of trozos) { salida.set(t, k); k += t.length }
  return salida
}

/** Las partes de un ZIP que pide `quiere`, por su directorio central. Sin ZIP64 ni cifrado: se dice y no se lee. */
export async function partesDelZip(zip: Uint8Array, quiere: (nombre: string) => boolean, tope = TOPE_INFLADO): Promise<Map<string, Uint8Array>> {
  let fin = -1
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 22 - 65_535); i--) if (u32(zip, i) === 0x06054b50) { fin = i; break }
  if (fin < 0) throw new Error('no es un Excel (.xlsx) válido')
  const total = u16(zip, fin + 10)
  let p = u32(zip, fin + 16)
  if (total === 0xffff || p === 0xffffffff) throw new Error('el Excel es demasiado grande (ZIP64): guárdalo como CSV')
  const presupuesto = { quedan: tope }
  const partes = new Map<string, Uint8Array>()
  const nombres = new TextDecoder()
  for (let n = 0; n < total; n++) {
    if (p + 46 > zip.length || u32(zip, p) !== 0x02014b50) throw new Error('el Excel (.xlsx) está dañado')
    const banderas = u16(zip, p + 8), metodo = u16(zip, p + 10), comprimido = u32(zip, p + 20)
    const largoNombre = u16(zip, p + 28), extra = u16(zip, p + 30), comentario = u16(zip, p + 32), local = u32(zip, p + 42)
    const nombre = nombres.decode(zip.subarray(p + 46, p + 46 + largoNombre))
    p += 46 + largoNombre + extra + comentario
    if (!quiere(nombre)) continue
    if (banderas & 1) throw new Error('el Excel está cifrado: quítale la contraseña o guárdalo como CSV')
    if (u32(zip, local) !== 0x04034b50) throw new Error('el Excel (.xlsx) está dañado')
    const inicio = local + 30 + u16(zip, local + 26) + u16(zip, local + 28)
    const datos = zip.subarray(inicio, inicio + comprimido)
    if (metodo === 0) { presupuesto.quedan -= datos.length; if (presupuesto.quedan < 0) throw new Error('el Excel infla más que su tope: no se lee'); partes.set(nombre, datos) }
    else if (metodo === 8) partes.set(nombre, await inflaRaw(datos, presupuesto))
    else throw new Error('el Excel usa una compresión que aquí no se lee: guárdalo como CSV')
  }
  return partes
}

const ENTIDADES: Readonly<Record<string, string>> = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }
const desescapa = (x: string) => x.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) =>
  e[0] === '#' ? String.fromCodePoint(Number.parseInt(e[1] === 'x' || e[1] === 'X' ? e.slice(2) : e.slice(1), e[1] === 'x' || e[1] === 'X' ? 16 : 10)) : (ENTIDADES[e] ?? m))
const textos = (xml: string) => [...xml.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map((m) => desescapa(m[1]!)).join('')

/** El texto de un .xlsx: celdas separadas por tabulador y filas por salto, con cuántas filas y columnas tiene. */
export async function leeXlsx(bytes: Uint8Array): Promise<Leido> {
  const hoja = /^xl\/worksheets\/sheet\d+\.xml$/
  const partes = await partesDelZip(bytes, (n) => n === 'xl/sharedStrings.xml' || hoja.test(n))
  const xml = new TextDecoder()
  const compartidas = [...xml.decode(partes.get('xl/sharedStrings.xml') ?? new Uint8Array()).matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textos(m[1]!))
  const hojas = [...partes.keys()].filter((n) => hoja.test(n)).sort().slice(0, HOJAS_MAXIMAS)
  if (!hojas.length) throw new Error('el Excel no tiene hojas que leer')
  const lineas: string[] = []
  let columnas = 0
  for (const h of hojas) {
    for (const fila of xml.decode(partes.get(h)).matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const celdas: string[] = []
      for (const c of fila[1]!.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const tipo = /\st="([^"]+)"/.exec(c[1]!)?.[1], dentro = c[2] ?? ''
        const v = /<v>([^<]*)<\/v>/.exec(dentro)?.[1]
        celdas.push(tipo === 's' ? (compartidas[Number(v)] ?? '') : tipo === 'inlineStr' ? textos(dentro) : desescapa(v ?? ''))
      }
      if (celdas.some((x) => x.trim())) { lineas.push(celdas.join('\t')); columnas = Math.max(columnas, celdas.length) }
    }
  }
  return { texto: lineas.join('\n'), filas: lineas.length, columnas, paginas: null }
}

/** El texto de un CSV: UTF-8, o Windows-1252 si no lo es (lo que exporta Excel en español), con filas y columnas. */
export function leeCsv(bytes: Uint8Array): Leido {
  let texto = new TextDecoder('utf-8').decode(bytes)
  if (texto.includes('�')) texto = new TextDecoder('windows-1252').decode(bytes)
  const lineas = texto.split(/\r?\n/).filter((l) => l.trim())
  const muestra = lineas.slice(0, 50)
  const separador = [';', ',', '\t', '|'].map((s) => ({ s, n: Math.min(...muestra.map((l) => l.split(s).length)) })).sort((a, b) => b.n - a.n)[0]!
  return { texto, filas: lineas.length, columnas: muestra.length ? Math.max(...muestra.map((l) => l.split(separador.s).length)) : 0, paginas: null }
}

/** El texto de un PDF por su capa de texto. Un escaneo no tiene: aquí no hay OCR, y se dice. */
export async function leePdf(bytes: Uint8Array, capa: CapaCeroPdf): Promise<Leido> {
  const r = await capa.leeCapaCero(bytes)
  if (!r.hayTexto) throw new Error(`este PDF no tiene texto que se pueda leer aquí (${r.motivo ?? 'sin capa de texto'}); si es un escaneo, escribe a mano la transacción y el mensaje`)
  return { texto: r.paginas.join('\n'), filas: null, columnas: null, paginas: capa.cuentaPaginasPdf(bytes) ?? r.paginas.length }
}

/** El tipo por sus bytes, no por su nombre: un .csv que en realidad es un PDF se lee como PDF. */
export function tipoDe(bytes: Uint8Array, nombre: string): TipoDeAdjunto | { error: string } {
  const empieza = (...x: number[]) => x.every((b, i) => bytes[i] === b)
  if (empieza(0x25, 0x50, 0x44, 0x46, 0x2d)) return 'pdf'
  if (empieza(0x50, 0x4b, 0x03, 0x04)) return 'xlsx'
  if (empieza(0xd0, 0xcf, 0x11, 0xe0)) return { error: 'es un Excel 97-2003 (.xls), que aquí no se lee: guárdalo como .xlsx o como CSV' }
  if (/\.(csv|txt)$/i.test(nombre) && !bytes.subarray(0, 4096).includes(0)) return 'csv'
  return { error: 'solo se leen CSV, Excel (.xlsx) y PDF' }
}

/** Lee un adjunto y devuelve su huella técnica, o por qué no se pudo. El texto leído no sale de esta función. */
export async function leeAdjunto(nombre: string, bytes: Uint8Array, catalogo: ReadonlySet<string>, capa: CapaCeroPdf): Promise<Lectura> {
  if (bytes.length > BYTES_MAXIMOS) return { error: `pesa más de ${BYTES_MAXIMOS / 1024 / 1024} MB` }
  if (!bytes.length) return { error: 'está vacío' }
  const tipo = tipoDe(bytes, nombre)
  if (typeof tipo !== 'string') return tipo
  try {
    const l = tipo === 'pdf' ? await leePdf(bytes, capa) : tipo === 'xlsx' ? await leeXlsx(bytes) : leeCsv(bytes)
    return { adjunto: { tipo, filas: l.filas, columnas: l.columnas, paginas: l.paginas, ...huellaTecnica(l.texto, catalogo) } }
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'no se pudo leer' }
  }
}
