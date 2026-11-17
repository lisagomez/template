/**
 * De un correo bajado (su texto y sus adjuntos) al informe que el Oráculo guarda (PRP-016): la huella técnica de cada
 * parte, lo que no se leyó con su tipo y su motivo, el sistema que nombra el correo y lo que dice el triage en cada uno.
 *
 * Del correo SOLO sale la huella: ni el texto, ni el asunto, ni el nombre o las celdas de un adjunto. Cada código se
 * vuelve a comprobar antes de salir (su forma, y el anonimizador de siempre), y el informe solo lleva campos de una
 * lista cerrada. El triage corre con la huella como DOCUMENTO (PRP-010 H-24), sin texto declarado, así que la urgencia y
 * el impacto no se evalúan: el informe dice «no evaluada» y no da prioridad. Tampoco saca los parámetros de la matriz
 * (`extraeParametros`): de un correo saldrían sociedades, usuarios o RFC.
 *
 * Las capturas (PRP-017): con el puerto `ocr` (el motor local que arma `ss-triage` desde el entorno, aislado), cada
 * imagen PNG, JPEG o WebP, hasta `IMAGENES_POR_CORREO`, pasa por el OCR, la huella, la confirmación del catálogo
 * (`confirma-ocr.ts`, decisión OCR-1) y la segunda comprobación, y sale como parte `imagen`. Su texto no sale de aquí, ni
 * en un error. Sin el puerto, el informe es exactamente el de antes: ni campos nuevos ni aviso.
 *
 * Solo Node (lee la carpeta del disco): por eso no sale en `index.ts`, que la app importa.
 */
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { anonimiza, SENALES, type Validadores } from './anonimiza.js'
import { categoriza } from './categoriza.js'
import { huellaDeOcr } from './confirma-ocr.js'
import { BYTES_MAXIMOS, fueraDeForma, huellaTecnica, type HuellaTecnica } from './huella.js'
import { leeAdjunto, type AdjuntoLeido, type CapaCeroPdf } from './lee-adjunto.js'
import { consultaMatriz, type EntradaMatriz, type MotorReglas } from './matriz.js'
import { sistemaDe, type PorQueSistema, type SistemaSap } from './sistema.js'

/** Cuántos adjuntos de un correo se leen; los demás se dicen. */
export const ADJUNTOS_POR_CORREO = 20
export const TIPOS_NO_LEIDOS = ['png', 'jpg', 'gif', 'webp', 'tiff', 'bmp', 'html', 'xls', 'pdf', 'xlsx', 'csv', 'txt', 'zip', 'texto', 'otro'] as const
/** `ocr-fallo` (el motor falló o se agotó su tiempo), `ocr-tope` (más imágenes que el tope), `pixeles` (más que el tope
 * del motor) y `sin-aislamiento` (no hay `bwrap`): PRP-017. `imagen-sin-ocr` sigue para «sin motor» y GIF, TIFF o BMP. */
export const MOTIVOS_NO_LEIDO = ['grande', 'vacio', 'imagen-sin-ocr', 'html', 'xls-viejo', 'pdf-sin-texto', 'xlsx-ilegible', 'tipo-no-leido', 'demasiados', 'ocr-fallo', 'ocr-tope', 'pixeles', 'sin-aislamiento'] as const
/** Cuántas imágenes de un correo pasan por el OCR (PRP-017, fase 1): por el tiempo por imagen del motor
 * (`MS_POR_IMAGEN`, 15 s), 6 × 15 s caben con margen en los 120 s que el Oráculo da a cada correo; el correo real que
 * motivó el PRP traía 3. Las demás se dicen (`ocr-tope`). */
export const IMAGENES_POR_CORREO = 6
/** El cuarto aviso, solo si alguna parte salió de una imagen. */
export const AVISO_OCR = 'OCR: lo leído de una imagen puede faltar o estar mal leído. De una imagen solo sale una transacción que confirma el catálogo; un mensaje, un error de ABAP o un nombre Z mal leídos salen así, y una captura leída no es una captura completa.'
export const AVISOS_DEL_TRIAGE = [
  'La matriz es la sintética del laboratorio: sus casos y sus notas son inventados (la fuente es una nota .invalid). Un caso de la matriz quiere decir que el dump se parece a uno de prueba, no que esa sea su solución.',
  'ss-triage no está medido (grado: no medido): este reporte es análisis interno del laboratorio, no una respuesta para un cliente.',
  'D6: nadie aplica nada en un SAP desde aquí. Lo aplica una persona, con su propio acceso y el control de cambios del cliente.',
] as const

export type TipoNoLeido = (typeof TIPOS_NO_LEIDOS)[number]
export type MotivoNoLeido = (typeof MOTIVOS_NO_LEIDO)[number]
export interface ParteDelCorreo extends HuellaTecnica { origen: 'cuerpo' | 'adjunto'; tipo: 'texto' | 'imagen' | AdjuntoLeido['tipo']; filas: number | null; columnas: number | null; paginas: number | null }
export type MatrizDelTriage =
  | { tipo: 'solucion' | 'grado_insuficiente'; regla: string; grado: string; fuente: { cita: string; url: string } }
  | { tipo: 'sin_solucion'; motivo: string }
export interface TriageDeSistema { sistema: SistemaSap; modulo: string | null; transaccion: string | null; mensaje: string | null; pisoNomina: boolean; prioridad: 'no evaluada'; matriz: MatrizDelTriage }
export interface InformeCorreo {
  sistemas: SistemaSap[]
  sistemaPorque: PorQueSistema
  lectura: 'con huella' | 'nada técnico legible'
  partes: ParteDelCorreo[]
  noLeidos: Array<{ tipo: TipoNoLeido; motivo: MotivoNoLeido }>
  descartados: number
  triage: TriageDeSistema[]
  avisos: string[]
  /** Solo con el puerto `ocr`: el id pineado del motor (`null` si no corrió) y cuántas transacciones no confirmó el catálogo. */
  motorOcr?: string | null
  ocrSinConfirmar?: number
}

/** Un correo tal como lo deja el Oráculo en su carpeta temporal: `correo.txt` (asunto y cuerpo) y `adjuntos/`. */
export interface CorreoBajado {
  readonly texto: string | null
  /** El texto pasa del tope y no se leyó. */
  readonly textoGrande: boolean
  /** `bytes` es `null` si el adjunto pasa del tope: no se abre. */
  readonly adjuntos: ReadonlyArray<{ readonly nombre: string; readonly bytes: Uint8Array | null }>
}

/** El tamaño de un archivo regular, o `null` (no existe, es un directorio o un enlace, que no se sigue). */
const tamanoDe = (ruta: string): number | null => { try { const s = lstatSync(ruta); return s.isFile() ? s.size : null } catch { return null } }
const esDirectorio = (ruta: string): boolean => { try { return lstatSync(ruta).isDirectory() } catch { return false } }

/** Lee la carpeta: solo archivos regulares, y los que pasan del tope no se abren. */
export function leeCarpetaDeCorreo(carpeta: string): CorreoBajado {
  if (!esDirectorio(carpeta)) throw new Error('el correo no es una carpeta')
  const rutaTexto = join(carpeta, 'correo.txt'), tamTexto = tamanoDe(rutaTexto)
  const textoGrande = tamTexto !== null && tamTexto > BYTES_MAXIMOS
  const texto = tamTexto === null || textoGrande ? null : readFileSync(rutaTexto, 'utf8')
  const dir = join(carpeta, 'adjuntos')
  const nombres = esDirectorio(dir) ? readdirSync(dir).sort() : []
  const adjuntos = nombres.flatMap((nombre) => {
    const tamano = tamanoDe(join(dir, nombre))
    if (tamano === null) return []
    return [{ nombre, bytes: tamano > BYTES_MAXIMOS ? null : new Uint8Array(readFileSync(join(dir, nombre))) }]
  })
  return { texto, textoGrande, adjuntos }
}

const empieza = (b: Uint8Array, ...x: number[]) => x.every((v, i) => b[i] === v)
/** El tipo de lo que no se lee, de una lista cerrada: por sus bytes y, si no, por su extensión. Nunca su nombre. */
export function tipoNoLeido(nombre: string, bytes: Uint8Array | null): TipoNoLeido {
  if (bytes) {
    if (empieza(bytes, 0x89, 0x50, 0x4e, 0x47)) return 'png'
    if (empieza(bytes, 0xff, 0xd8, 0xff)) return 'jpg'
    if (empieza(bytes, 0x47, 0x49, 0x46, 0x38)) return 'gif'
    if (empieza(bytes, 0x52, 0x49, 0x46, 0x46) && empieza(bytes.subarray(8), 0x57, 0x45, 0x42, 0x50)) return 'webp'
    if (empieza(bytes, 0x49, 0x49, 0x2a, 0) || empieza(bytes, 0x4d, 0x4d, 0, 0x2a)) return 'tiff'
    if (empieza(bytes, 0x42, 0x4d)) return 'bmp'
    if (empieza(bytes, 0xd0, 0xcf, 0x11, 0xe0)) return 'xls'
    if (empieza(bytes, 0x25, 0x50, 0x44, 0x46)) return 'pdf'
    if (/^\s*<(?:!doctype html|html)/i.test(new TextDecoder().decode(bytes.subarray(0, 512)))) return 'html'
  }
  const ext = /\.([a-z0-9]{1,5})$/i.exec(nombre)?.[1]?.toLowerCase()
  const porExtension: Readonly<Record<string, TipoNoLeido>> = { jpeg: 'jpg', tif: 'tiff', htm: 'html' }
  const t = ext ? (porExtension[ext] ?? ext) : 'otro'
  return (TIPOS_NO_LEIDOS as readonly string[]).includes(t) && t !== 'texto' ? (t as TipoNoLeido) : 'otro'
}

const IMAGENES: ReadonlySet<TipoNoLeido> = new Set(['png', 'jpg', 'gif', 'webp', 'tiff', 'bmp'])
/** Las que lee el OCR, por sus bytes. Un GIF, un TIFF (puede ser un escaneo de varias páginas) o un BMP se dicen. */
const IMAGENES_OCR: ReadonlySet<TipoNoLeido> = new Set(['png', 'jpg', 'webp'])
/** Por qué no se leyó, de una lista cerrada: el mensaje del lector no sale (podría citar algo del archivo). */
function motivoDe(tipo: TipoNoLeido): MotivoNoLeido {
  if (IMAGENES.has(tipo)) return 'imagen-sin-ocr'
  if (tipo === 'html') return 'html'
  if (tipo === 'xls') return 'xls-viejo'
  return tipo === 'pdf' ? 'pdf-sin-texto' : tipo === 'xlsx' ? 'xlsx-ilegible' : 'tipo-no-leido'
}

/** Lo que devuelve el motor de una imagen: su texto (no sale de `ss-triage`) o por qué no, de una lista cerrada. */
export type LecturaOcr = { readonly texto: string } | { readonly motivo: 'ocr-fallo' | 'pixeles' }
/** El OCR, inyectado: el motor con su id pineado, o por qué no hay motor aunque se pidió (sin `bwrap`, no se lee). */
export type PuertoOcr =
  | { readonly motor: string; readonly lee: (imagen: Uint8Array) => Promise<LecturaOcr> }
  | { readonly motor: null; readonly motivo: 'sin-aislamiento' | 'ocr-fallo' }

export interface PuertosCorreo {
  readonly catalogo: ReadonlySet<string>
  readonly capa: CapaCeroPdf
  readonly motor: MotorReglas
  readonly matriz: readonly EntradaMatriz[]
  readonly validadores: Validadores
  /** Sin él, las imágenes son `imagen-sin-ocr` y el informe es el de antes. */
  readonly ocr?: PuertoOcr
}

/** Un código sale solo si tiene forma técnica y el anonimizador no le ve forma de dato personal. */
function limpia(h: HuellaTecnica, p: PuertosCorreo, cuenta: Pick<Cuenta, 'descartados'>): HuellaTecnica {
  const pasa = (clase: keyof HuellaTecnica) => (c: string) => {
    const vacia = { transacciones: [], mensajes: [], objetos: [] } as HuellaTecnica
    const a = anonimiza(c, p.validadores)
    const bien = fueraDeForma({ ...vacia, [clase]: [c] }, p.catalogo) === 0 && !Object.keys(a.reemplazos).length && !a.senales.some((s) => s !== SENALES.personal)
    if (!bien) cuenta.descartados++
    return bien
  }
  return { transacciones: h.transacciones.filter(pasa('transacciones')), mensajes: h.mensajes.filter(pasa('mensajes')), objetos: h.objetos.filter(pasa('objetos')) }
}

type Cuenta = { descartados: number; imagenes: number; sinConfirmar: number }

/** Una imagen por el OCR: su huella confirmada y comprobada, o por qué no se leyó. Su texto no sale de aquí. */
async function imagenPorOcr(bytes: Uint8Array, ocr: PuertoOcr, p: PuertosCorreo, cuenta: Cuenta): Promise<ParteDelCorreo | MotivoNoLeido> {
  if (ocr.motor === null) return ocr.motivo
  if (cuenta.imagenes >= IMAGENES_POR_CORREO) return 'ocr-tope'
  cuenta.imagenes++
  let l: LecturaOcr
  try { l = await ocr.lee(bytes) } catch { return 'ocr-fallo' }
  if (!('texto' in l)) return l.motivo === 'pixeles' ? 'pixeles' : 'ocr-fallo'
  const { huella, sinConfirmar } = huellaDeOcr(l.texto, p.catalogo)
  cuenta.sinConfirmar += sinConfirmar
  return { origen: 'adjunto', tipo: 'imagen', filas: null, columnas: null, paginas: 1, ...limpia(huella, p, cuenta) }
}

/** Lee las partes del correo: el texto y cada adjunto, hasta el tope. */
async function partesDe(c: CorreoBajado, p: PuertosCorreo, cuenta: Cuenta) {
  const partes: ParteDelCorreo[] = []
  const noLeidos: InformeCorreo['noLeidos'] = []
  if (c.textoGrande) noLeidos.push({ tipo: 'texto', motivo: 'grande' })
  if (c.texto !== null && c.texto.trim()) partes.push({ origen: 'cuerpo', tipo: 'texto', filas: null, columnas: null, paginas: null, ...limpia(huellaTecnica(c.texto, p.catalogo), p, cuenta) })
  for (const [i, a] of c.adjuntos.entries()) {
    if (i >= ADJUNTOS_POR_CORREO) { noLeidos.push({ tipo: tipoNoLeido(a.nombre, a.bytes), motivo: 'demasiados' }); continue }
    if (!a.bytes) { noLeidos.push({ tipo: tipoNoLeido(a.nombre, null), motivo: 'grande' }); continue }
    if (!a.bytes.length) { noLeidos.push({ tipo: tipoNoLeido(a.nombre, a.bytes), motivo: 'vacio' }); continue }
    const r = await leeAdjunto(a.nombre, a.bytes, p.catalogo, p.capa)
    if ('adjunto' in r) { const { tipo, filas, columnas, paginas, ...h } = r.adjunto; partes.push({ origen: 'adjunto', tipo, filas, columnas, paginas, ...limpia(h, p, cuenta) }); continue }
    const tipo = tipoNoLeido(a.nombre, a.bytes)
    const porOcr = p.ocr && IMAGENES_OCR.has(tipo) ? await imagenPorOcr(a.bytes, p.ocr, p, cuenta) : motivoDe(tipo)
    if (typeof porOcr === 'string') noLeidos.push({ tipo, motivo: porOcr })
    else partes.push(porOcr)
  }
  return { partes, noLeidos }
}

/** Lo técnico de todas las partes, como el documento que lee el triage: «Transacciones: VA01. Objetos: …». */
function documentoDe(h: HuellaTecnica): string {
  const linea = (que: string, xs: readonly string[]) => (xs.length ? `${que}: ${xs.join(', ')}.` : null)
  return [linea('Transacciones', h.transacciones), linea('Mensajes', h.mensajes), linea('Objetos', h.objetos)].filter(Boolean).join('\n')
}

/** El triage en un sistema, con la huella como documento. Lo que no salga de la huella no sale (fail-closed). */
function triageEn(sistema: SistemaSap, h: HuellaTecnica, p: PuertosCorreo): TriageDeSistema {
  const doc = documentoDe(h)
  const codigos = new Set([...h.transacciones, ...h.mensajes, ...h.objetos])
  const c = categoriza('', doc)
  const m = consultaMatriz(p.motor, p.matriz, doc, sistema)
  const matriz: MatrizDelTriage = m.tipo === 'sin_solucion'
    ? { tipo: 'sin_solucion', motivo: /^[a-z_]{1,40}$/.test(m.motivo) ? m.motivo : 'sin_regla' }
    : { tipo: m.tipo, regla: m.entrada.regla, grado: m.entrada.grado, fuente: { cita: m.entrada.fuente.cita, url: m.entrada.fuente.url } }
  const deLaHuella = (x: string | null) => (x && codigos.has(x) ? x : null)
  return { sistema, modulo: c.modulo, transaccion: deLaHuella(c.transaccion), mensaje: deLaHuella(c.mensaje), pisoNomina: c.pisoNomina, prioridad: 'no evaluada', matriz }
}

/** El informe de un correo. El texto leído no sale de aquí: solo la huella, comprobada otra vez. */
export async function informeDeCorreo(c: CorreoBajado, p: PuertosCorreo): Promise<InformeCorreo> {
  const cuenta: Cuenta = { descartados: 0, imagenes: 0, sinConfirmar: 0 }
  const { partes, noLeidos } = await partesDe(c, p, cuenta)
  const unicos = (k: keyof HuellaTecnica) => [...new Set(partes.flatMap((x) => x[k]))]
  const h: HuellaTecnica = { transacciones: unicos('transacciones'), mensajes: unicos('mensajes'), objetos: unicos('objetos') }
  const { sistemas, porque } = sistemaDe(c.texto ?? '')
  const vacia = !h.transacciones.length && !h.mensajes.length && !h.objetos.length
  const informe: InformeCorreo = {
    sistemas: [...sistemas], sistemaPorque: porque, lectura: vacia ? 'nada técnico legible' : 'con huella', partes, noLeidos, descartados: cuenta.descartados,
    triage: vacia ? [] : sistemas.map((s) => triageEn(s, h, p)), avisos: [...AVISOS_DEL_TRIAGE],
  }
  if (!p.ocr) return informe
  const deImagen = partes.some((x) => x.tipo === 'imagen')
  return { ...informe, avisos: deImagen ? [...AVISOS_DEL_TRIAGE, AVISO_OCR] : informe.avisos, motorOcr: p.ocr.motor, ocrSinConfirmar: cuenta.sinConfirmar }
}
