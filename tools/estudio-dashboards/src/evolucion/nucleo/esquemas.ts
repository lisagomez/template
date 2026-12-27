/**
 * Los formatos de la evolución (spec 022): el gene, la cápsula y el evento. Declarativos y sin código (RF-1): un paso
 * nombra una operación de una lista cerrada y sus argumentos son literales o `$parametro`; las precondiciones y las
 * validaciones son nombres que el código conoce. Un nombre desconocido no se ignora: invalida el archivo entero.
 *
 * Este módulo no importa nada del Estudio. Lo propio de un dominio entra por `Dominio`: sus códigos de razón (RF-14),
 * sus operaciones con los argumentos que admite cada una, sus precondiciones y sus validaciones.
 */
import { z } from 'zod'

/** RF-20: solo dos. Los nombres son los de la spec (vienen de evolver). */
export const ESTRATEGIAS = ['balanced', 'harden'] as const
export const ESTRATEGIA_DEFAULT = 'balanced'
export const CATEGORIAS = ['reparacion', 'mejora'] as const
export const TIPOS_EVENTO = ['propuesta', 'aprobacion', 'rechazo', 'activacion', 'reversion', 'escalada', 'caducada', 'conflicto'] as const
export const TIPOS_PARAMETRO = ['metrica', 'termino'] as const

export const esquemaEstrategia = z.enum(ESTRATEGIAS)
export type Estrategia = z.infer<typeof esquemaEstrategia>

export interface Dominio {
  readonly nombre: string
  readonly razones: readonly string[]
  /** Operación → los argumentos que admite. Lo que no está aquí no existe. */
  readonly operaciones: Readonly<Record<string, readonly string[]>>
  readonly precondiciones: readonly string[]
  readonly validaciones: readonly string[]
}

export interface ErrorFormato { readonly ruta: string; readonly mensaje: string }
export type Revision<T> = { readonly ok: true; readonly valor: T } | { readonly ok: false; readonly errores: readonly ErrorFormato[] }

export const RE_PARAMETRO = /^\$([a-z][a-z0-9_]{0,40})$/
/** Un literal solo lleva letras, dígitos, espacios y `_ . , : % -`: sin paréntesis, llaves, comillas ni operadores. */
const RE_LITERAL = /^[\p{L}\p{N} _.,:%-]*$/u
const RE_SQL = /\b(select\b[\s\S]*\bfrom|insert\s+into|update\b[\s\S]*\bset|delete\s+from|drop\s+(table|schema|view)|alter\s+table|union\s+select)\b/i
export const RE_HUELLA = /^sha256:[0-9a-f]{64}$/
export const RE_SEUDONIMO = /^[a-z0-9][a-z0-9_-]{2,40}$/
const MAX_TERMINO_PALABRAS = 3

const slug = z.string().regex(/^[a-z][a-z0-9_]{0,40}$/, 'nombre inválido: minúsculas, dígitos y _')
const instante = z.iso.datetime({ offset: true })

/** El texto de un literal no puede expresar código: ni caracteres de código ni SQL escrito con palabras. */
export function esLiteralSeguro(texto: string): boolean {
  return texto.length <= 80 && RE_LITERAL.test(texto) && !RE_SQL.test(texto)
}

export function esTerminoValido(texto: string): boolean {
  const palabras = texto.trim().split(/\s+/).filter(Boolean)
  return texto.length <= 40 && palabras.length >= 1 && palabras.length <= MAX_TERMINO_PALABRAS && /^[\p{L}\p{N} ]+$/u.test(texto)
}

const firma = z.strictObject({
  por: z.string().regex(RE_SEUDONIMO),
  fecha: z.iso.date(),
  huella: z.string().regex(RE_HUELLA, 'huella: sha256:<64 hex>'),
})

const paso = z.object({ op: slug }).catchall(z.string().max(80))

export const esquemaGene = z.strictObject({
  id: z.string().regex(/^[a-z][a-z0-9-]{0,40}$/),
  version: z.number().int().min(1),
  paquete: z.string().regex(/^[a-z][a-z0-9-]{0,40}$/),
  categoria: z.enum(CATEGORIAS),
  descripcion: z.string().min(1).max(400),
  senales: z.strictObject({ razon: z.array(slug).min(1) }),
  parametros: z.record(slug, z.enum(TIPOS_PARAMETRO)),
  /** Cómo se arma la entidad del paquete con los parámetros (RF-19): solo `$parametro`. */
  entidad: z.array(z.string().regex(RE_PARAMETRO)).min(1),
  precondiciones: z.array(slug),
  pasos: z.array(paso).min(1),
  limites: z.strictObject({
    metricas: z.number().int().min(0),
    tableros: z.number().int().min(0),
    procesos: z.number().int().min(0),
    vueltas: z.number().int().min(0),
  }),
  validaciones: z.array(slug).min(1),
  firma: firma.nullable(),
})
export type Gene = z.infer<typeof esquemaGene>

export const esquemaCapsula = z.strictObject({
  id: z.string().regex(/^cap-[a-z0-9-]{4,60}$/),
  cliente: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,62}$/),
  /** `id@version`, o `null` si ningún gene la cubre (RF-23). */
  gene: z.string().regex(/^[a-z][a-z0-9-]{0,40}@\d+$/).nullable(),
  razon: slug,
  entidad: z.string().max(200).nullable(),
  parametros: z.record(slug, z.string().max(80)),
  evidencia: z.strictObject({
    vuelta: z.string().regex(RE_HUELLA),
    antes: z.record(slug, z.array(z.string().max(80)).max(10)),
    despues: z.record(slug, z.array(z.string().max(80)).max(10)),
  }),
  autor: z.string().regex(RE_SEUDONIMO, 'autor: un seudónimo, nunca un nombre'),
  /** Cuándo era verdad y cuándo se supo (RF-2). */
  vigente_desde: instante,
  registrado: instante,
  activable: z.boolean(),
})
export type Capsula = z.infer<typeof esquemaCapsula>

export const esquemaEvento = z.strictObject({
  n: z.number().int().min(1),
  tipo: z.enum(TIPOS_EVENTO),
  capsula: z.string().regex(/^cap-[a-z0-9-]{4,60}$/),
  cliente: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,62}$/),
  actor: z.string().regex(RE_SEUDONIMO),
  vigente_desde: instante,
  registrado: instante,
  datos: z.record(z.string(), z.unknown()),
  anterior: z.string().regex(RE_HUELLA),
  hash: z.string().regex(RE_HUELLA),
})
export type Evento = z.infer<typeof esquemaEvento>

export function erroresZod(e: z.ZodError): ErrorFormato[] {
  return e.issues.map((i) => ({ ruta: i.path.join('.') || 'raíz', mensaje: i.message }))
}
