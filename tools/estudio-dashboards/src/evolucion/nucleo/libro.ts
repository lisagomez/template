/**
 * El libro de la capa de un cliente (spec 022, RF-2, RF-3, RF-13): dos series de solo agregar, encadenadas.
 *
 *   eventos   propuesta, aprobación, rechazo, activación, reversión… de cada cápsula, con las dos fechas
 *   historia  cada vuelta del cliente: instrucción, contexto, plan, versión del prompt y si la aplicó sin corregir
 *
 * Cada fila lleva su número, la huella de la anterior y la suya, SHA-256 sobre la fila entera canonicalizada (sin el
 * campo `hash`): cambiar el actor o una fecha también rompe la cadena. Es el diseño de `tools/soporte-sap/src/cadena.ts`.
 * Tamper-EVIDENT, no tamper-proof: quien escribe el almacén puede recalcular la cadena entera, y borrar la ÚLTIMA fila
 * solo se nota contra un ancla guardada fuera (`verifica({ eventos: ancla })`). El ancla externa queda para producción.
 *
 * `libroEnArchivos` es la versión del laboratorio: un directorio por región y cliente, un escritor por cliente. Nada se
 * escribe fuera de `<raiz>/<region>/<cliente>/evolucion/`.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { z } from 'zod'
import { esquemaCapsula, esquemaEvento, RE_HUELLA, type Capsula, type Evento } from './esquemas.js'
import { canonico, sha256 } from './revisa.js'

export const GENESIS = `sha256:${'0'.repeat(64)}`
export const SERIES = ['eventos', 'historia'] as const
export type Serie = (typeof SERIES)[number]

const RE_CLIENTE = /^[a-z0-9][a-z0-9_-]{0,62}$/
const RE_REGION = /^[a-z0-9][a-z0-9-]{0,40}$/
const instante = z.iso.datetime({ offset: true })

export const esquemaVuelta = z.strictObject({
  n: z.number().int().min(1),
  /** La huella de la vuelta: la cita la evidencia de una cápsula. */
  huella: z.string().regex(RE_HUELLA),
  instruccion: z.string().min(1).max(2000),
  /** Lo que el dominio necesita para repetirla (el tablero base, la selección…). */
  contexto: z.record(z.string(), z.unknown()),
  /** Lo que salió: en el Estudio, el plan. */
  salida: z.record(z.string(), z.unknown()),
  /** La versión del prompt (o del núcleo) que la produjo. */
  prompt: z.string().min(1).max(80),
  fecha: instante,
  /** La persona la aplicó sin corregir. */
  aplicada: z.boolean(),
  anterior: z.string().regex(RE_HUELLA),
  hash: z.string().regex(RE_HUELLA),
})
export type Vuelta = z.infer<typeof esquemaVuelta>

export type EventoNuevo = Omit<Evento, 'n' | 'cliente' | 'anterior' | 'hash'>
export type VueltaNueva = Omit<Vuelta, 'n' | 'huella' | 'anterior' | 'hash'>
export interface Ancla { readonly n: number; readonly hash: string }
export type Verificacion =
  | { readonly ok: true; readonly cabezas: Readonly<Record<Serie, Ancla | null>> }
  | { readonly ok: false; readonly serie: Serie; readonly n: number; readonly motivo: string }

/** El puerto: la versión en archivos es la del laboratorio; producción pone la suya detrás de la misma forma. */
export interface LibroCapa {
  readonly cliente: string
  eventos(): Promise<Evento[]>
  agregaEvento(e: EventoNuevo): Promise<Evento>
  historia(): Promise<Vuelta[]>
  agregaVuelta(v: VueltaNueva): Promise<Vuelta>
  verifica(anclas?: Partial<Record<Serie, Ancla>>): Promise<Verificacion>
}

export class LibroInvalido extends Error {
  override readonly name = 'LibroInvalido'
}

const hashDe = (fila: Record<string, unknown>): string =>
  `sha256:${sha256(canonico(Object.fromEntries(Object.entries(fila).filter(([k]) => k !== 'hash'))))}`

/** La huella de una vuelta: lo que la identifica, sin su lugar en la cadena. */
export function huellaVuelta(v: Pick<Vuelta, 'instruccion' | 'contexto' | 'salida' | 'prompt' | 'fecha'>): string {
  return `sha256:${sha256(canonico({ instruccion: v.instruccion, contexto: v.contexto, salida: v.salida, prompt: v.prompt, fecha: v.fecha }))}`
}

/** Pone número, anterior y hash a una fila nueva detrás de la última. */
export function encadena<T extends Record<string, unknown>>(ultima: Ancla | null, cuerpo: T): T & { n: number; anterior: string; hash: string } {
  const fila = { ...cuerpo, n: (ultima?.n ?? 0) + 1, anterior: ultima?.hash ?? GENESIS }
  return { ...fila, hash: hashDe(fila) }
}

/**
 * Recorre una serie: cada fila valida su esquema, sigue en número, apunta a la anterior y su hash es el suyo. Con
 * ancla, además la cabeza tiene que ser esa: así se nota que borraron la última.
 */
export function verificaSerie(serie: Serie, filas: readonly unknown[], esquema: z.ZodType, ancla?: Ancla): Verificacion | Ancla | null {
  let previa: Ancla | null = null
  for (const [i, crudo] of filas.entries()) {
    const r = esquema.safeParse(crudo)
    if (!r.success) return { ok: false, serie, n: i + 1, motivo: `fila mal formada: ${r.error.issues[0]?.path.join('.') ?? 'raíz'}` }
    const f = r.data as { n: number; anterior: string; hash: string }
    if (f.n !== i + 1) return { ok: false, serie, n: i + 1, motivo: `número ${f.n} donde iba ${i + 1}: falta o sobra una fila` }
    if (f.anterior !== (previa?.hash ?? GENESIS)) return { ok: false, serie, n: f.n, motivo: 'no apunta a la fila anterior' }
    if (f.hash !== hashDe(crudo as Record<string, unknown>)) return { ok: false, serie, n: f.n, motivo: 'su hash no es el de su contenido: la editaron' }
    previa = { n: f.n, hash: f.hash }
  }
  if (ancla && (previa?.n !== ancla.n || previa.hash !== ancla.hash)) {
    return { ok: false, serie, n: previa?.n ?? 0, motivo: `la cabeza no es el ancla (${ancla.n}): borraron o agregaron al final` }
  }
  return previa
}

const esFallo = (v: Verificacion | Ancla | null): v is Extract<Verificacion, { ok: false }> => v !== null && 'ok' in v && !v.ok

export interface OpcionesLibroArchivos {
  readonly raiz: string
  /** La región que declara la configuración del cliente (RF-13). */
  readonly region: string
  readonly cliente: string
}

/** El directorio de la capa de un cliente. Lanza si el cliente o la región no tienen forma de slug. */
export function dirCapa(o: OpcionesLibroArchivos): string {
  if (!RE_CLIENTE.test(o.cliente)) throw new LibroInvalido(`cliente inválido: «${o.cliente}»`)
  if (!RE_REGION.test(o.region)) throw new LibroInvalido(`región inválida: «${o.region}»`)
  const base = resolve(o.raiz)
  const dir = resolve(base, o.region, o.cliente, 'evolucion')
  if (!dir.startsWith(base + sep)) throw new LibroInvalido('la capa saldría de la raíz')
  return dir
}

const leeJsonl = (ruta: string): unknown[] =>
  existsSync(ruta) ? readFileSync(ruta, 'utf8').split('\n').filter((l) => l.trim() !== '').map((l) => JSON.parse(l) as unknown) : []

/** La cápsula de un evento, si la trae, tiene que ser de este cliente (RF-13). */
function exigeMismoCliente(cliente: string, datos: Record<string, unknown>): void {
  const c = datos['capsula']
  if (c && typeof c === 'object' && 'cliente' in c && (c as { cliente: unknown }).cliente !== cliente) {
    throw new LibroInvalido('esta cápsula es de otro cliente: no entra en esta capa')
  }
}

export function libroEnArchivos(o: OpcionesLibroArchivos): LibroCapa {
  const dir = dirCapa(o)
  const ruta = (s: Serie) => join(dir, `${s}.jsonl`)
  const ultima = (s: Serie, esquema: z.ZodType): Ancla | null => {
    const v = verificaSerie(s, leeJsonl(ruta(s)), esquema)
    if (esFallo(v)) throw new LibroInvalido(`la serie ${s} no verifica en la fila ${v.n}: ${v.motivo}. No se agrega nada`)
    return v as Ancla | null
  }
  const agrega = (s: Serie, fila: Record<string, unknown>) => {
    mkdirSync(dir, { recursive: true })
    appendFileSync(ruta(s), `${JSON.stringify(fila)}\n`)
  }
  return {
    cliente: o.cliente,
    async eventos() { return leeJsonl(ruta('eventos')).map((f) => esquemaEvento.parse(f)) },
    async historia() { return leeJsonl(ruta('historia')).map((f) => esquemaVuelta.parse(f)) },
    async agregaEvento(e) {
      exigeMismoCliente(o.cliente, e.datos)
      const fila = esquemaEvento.parse(encadena(ultima('eventos', esquemaEvento), { ...e, cliente: o.cliente }))
      agrega('eventos', fila)
      return fila
    },
    async agregaVuelta(v) {
      const fila = esquemaVuelta.parse(encadena(ultima('historia', esquemaVuelta), { ...v, huella: huellaVuelta(v) }))
      agrega('historia', fila)
      return fila
    },
    async verifica(anclas = {}) {
      const cabezas: Record<Serie, Ancla | null> = { eventos: null, historia: null }
      for (const [s, esquema] of [['eventos', esquemaEvento], ['historia', esquemaVuelta]] as const) {
        const v = verificaSerie(s, leeJsonl(ruta(s)), esquema, anclas[s])
        if (esFallo(v)) return v
        cabezas[s] = v as Ancla | null
      }
      return { ok: true, cabezas }
    },
  }
}

export const ARCHIVO_ESTRATEGIA = 'estrategia.json'

/**
 * La estrategia que declaró el cliente en su capa (`<capa>/estrategia.json`, `{ "estrategia": "harden" }`), o `null` si
 * no declaró ninguna: entonces es `balanced` (RF-10). Lo que traiga lo valida `estrategiaDe`. Un archivo ilegible
 * devuelve su texto, que no es ni balanced ni harden, y queda rechazado (RF-20): no se adivina.
 */
export function estrategiaDeclarada(o: OpcionesLibroArchivos): unknown {
  const ruta = join(dirCapa(o), ARCHIVO_ESTRATEGIA)
  if (!existsSync(ruta)) return null
  const texto = readFileSync(ruta, 'utf8')
  try {
    const j = JSON.parse(texto) as unknown
    return j && typeof j === 'object' && 'estrategia' in j ? (j as { estrategia: unknown }).estrategia : texto
  } catch {
    return texto
  }
}

/** La cápsula de un evento `propuesta`, o `null` si el evento no la trae bien formada. */
export function capsulaDe(e: Evento): Capsula | null {
  const r = esquemaCapsula.safeParse(e.datos['capsula'])
  return e.tipo === 'propuesta' && r.success ? r.data : null
}

/** La versión de la capa: cada activación y cada reversión hacen una nueva, y la anterior queda en el libro (RF-15, RF-16). */
export const versionCapa = (eventos: readonly Evento[]): number => eventos.filter((e) => e.tipo === 'activacion' || e.tipo === 'reversion').length

/** Las cápsulas activas, en el orden en que se activaron: su último evento de activación o reversión es una activación (RF-15, RF-16). */
export function activas(eventos: readonly Evento[]): Capsula[] {
  const propuestas = new Map(eventos.flatMap((e) => { const c = capsulaDe(e); return c ? [[c.id, c] as const] : [] }))
  const ultimo = new Map<string, Evento['tipo']>()
  for (const e of eventos) if (e.tipo === 'activacion' || e.tipo === 'reversion') ultimo.set(e.capsula, e.tipo)
  return [...ultimo].filter(([, t]) => t === 'activacion').flatMap(([id]) => { const c = propuestas.get(id); return c ? [c] : [] })
}
