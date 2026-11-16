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
 * Solo Node (lee la carpeta del disco): por eso no sale en `index.ts`, que la app importa.
 */
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { anonimiza, SENALES, type Validadores } from './anonimiza.js'
import { categoriza } from './categoriza.js'
import { BYTES_MAXIMOS, fueraDeForma, huellaTecnica, type HuellaTecnica } from './huella.js'
import { leeAdjunto, type AdjuntoLeido, type CapaCeroPdf } from './lee-adjunto.js'
import { consultaMatriz, type EntradaMatriz, type MotorReglas } from './matriz.js'
import { sistemaDe, type PorQueSistema, type SistemaSap } from './sistema.js'

/** Cuántos adjuntos de un correo se leen; los demás se dicen. */
export const ADJUNTOS_POR_CORREO = 20
export const TIPOS_NO_LEIDOS = ['png', 'jpg', 'gif', 'webp', 'tiff', 'bmp', 'html', 'xls', 'pdf', 'xlsx', 'csv', 'txt', 'zip', 'texto', 'otro'] as const
export const MOTIVOS_NO_LEIDO = ['grande', 'vacio', 'imagen-sin-ocr', 'html', 'xls-viejo', 'pdf-sin-texto', 'xlsx-ilegible', 'tipo-no-leido', 'demasiados'] as const
export const AVISOS_DEL_TRIAGE = [
  'La matriz es la sintética del laboratorio: sus casos y sus notas son inventados (la fuente es una nota .invalid). Un caso de la matriz quiere decir que el dump se parece a uno de prueba, no que esa sea su solución.',
  'ss-triage no está medido (grado: no medido): este reporte es análisis interno del laboratorio, no una respuesta para un cliente.',
  'D6: nadie aplica nada en un SAP desde aquí. Lo aplica una persona, con su propio acceso y el control de cambios del cliente.',
] as const

export type TipoNoLeido = (typeof TIPOS_NO_LEIDOS)[number]
export type MotivoNoLeido = (typeof MOTIVOS_NO_LEIDO)[number]
export interface ParteDelCorreo extends HuellaTecnica { origen: 'cuerpo' | 'adjunto'; tipo: 'texto' | AdjuntoLeido['tipo']; filas: number | null; columnas: number | null; paginas: number | null }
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
/** Por qué no se leyó, de una lista cerrada: el mensaje del lector no sale (podría citar algo del archivo). */
function motivoDe(tipo: TipoNoLeido): MotivoNoLeido {
  if (IMAGENES.has(tipo)) return 'imagen-sin-ocr'
  if (tipo === 'html') return 'html'
  if (tipo === 'xls') return 'xls-viejo'
  return tipo === 'pdf' ? 'pdf-sin-texto' : tipo === 'xlsx' ? 'xlsx-ilegible' : 'tipo-no-leido'
}

export interface PuertosCorreo {
  readonly catalogo: ReadonlySet<string>
  readonly capa: CapaCeroPdf
  readonly motor: MotorReglas
  readonly matriz: readonly EntradaMatriz[]
  readonly validadores: Validadores
}

/** Un código sale solo si tiene forma técnica y el anonimizador no le ve forma de dato personal. */
function limpia(h: HuellaTecnica, p: PuertosCorreo, cuenta: { descartados: number }): HuellaTecnica {
  const pasa = (clase: keyof HuellaTecnica) => (c: string) => {
    const vacia = { transacciones: [], mensajes: [], objetos: [] } as HuellaTecnica
    const a = anonimiza(c, p.validadores)
    const bien = fueraDeForma({ ...vacia, [clase]: [c] }, p.catalogo) === 0 && !Object.keys(a.reemplazos).length && !a.senales.some((s) => s !== SENALES.personal)
    if (!bien) cuenta.descartados++
    return bien
  }
  return { transacciones: h.transacciones.filter(pasa('transacciones')), mensajes: h.mensajes.filter(pasa('mensajes')), objetos: h.objetos.filter(pasa('objetos')) }
}

/** Lee las partes del correo: el texto y cada adjunto, hasta el tope. */
async function partesDe(c: CorreoBajado, p: PuertosCorreo, cuenta: { descartados: number }) {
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
    noLeidos.push({ tipo, motivo: motivoDe(tipo) })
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
  const cuenta = { descartados: 0 }
  const { partes, noLeidos } = await partesDe(c, p, cuenta)
  const unicos = (k: keyof HuellaTecnica) => [...new Set(partes.flatMap((x) => x[k]))]
  const h: HuellaTecnica = { transacciones: unicos('transacciones'), mensajes: unicos('mensajes'), objetos: unicos('objetos') }
  const { sistemas, porque } = sistemaDe(c.texto ?? '')
  const vacia = !h.transacciones.length && !h.mensajes.length && !h.objetos.length
  return {
    sistemas: [...sistemas], sistemaPorque: porque, lectura: vacia ? 'nada técnico legible' : 'con huella', partes, noLeidos, descartados: cuenta.descartados,
    triage: vacia ? [] : sistemas.map((s) => triageEn(s, h, p)), avisos: [...AVISOS_DEL_TRIAGE],
  }
}
