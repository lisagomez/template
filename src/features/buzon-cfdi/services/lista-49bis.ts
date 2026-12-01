/**
 * La lista del artículo 49 Bis del CFF: emisores con CFDI declarados falsos, que el SAT publica en el DOF (spec 015,
 * enmienda del 2026-11-28: RF-44 a RF-50). Puro: validar la captura, decir qué se muestra y a cuánto alcanza. Lo
 * prueba `prueba:buzon`.
 *
 * La captura es a mano a partir de la publicación (la red de los documentos no sale, y el DOF no la da en datos
 * abiertos). La fecha es la de la publicación, nunca la de la captura (RF-46). No se calcula ninguna fecha límite
 * (RF-49): se muestra la regla de la ley tal cual (RF-48). Y como toda bandera de una lista del SAT, no es veredicto
 * (RF-19).
 */
import { z } from 'zod'
import { RFC } from '../types/index.ts'

/** El art. 49 Bis rige desde el 2026-01-01 (reforma DOF 07-11-2025): no hay publicación anterior. */
export const DESDE = '2026-01-01'

export const altaDePublicacion = (hoy: string) => z.object({
  oficio: z.string().trim().min(1).max(120),
  publicada_el: z.iso.date().refine((f) => f >= DESDE, 'el art. 49 Bis rige desde el 2026-01-01: no hay publicación anterior')
    .refine((f) => f <= hoy, 'la fecha de publicación en el DOF es del futuro'),
  fuente: z.string().trim().min(1).max(300),
  rfcs: z.array(z.string().trim().toUpperCase().regex(RFC, 'RFC con formato de persona moral o física')).min(1).max(50)
    .transform((xs) => [...new Set(xs)]),
})
export type AltaDePublicacion = z.infer<ReturnType<typeof altaDePublicacion>>

/** Los RFC de un texto pegado de la publicación: uno por línea, o separados por coma o espacio. */
export const rfcsDelTexto = (texto: string): string[] => texto.split(/[\s,;]+/).map((r) => r.trim().toUpperCase()).filter(Boolean)

export interface Publicacion49Bis { readonly oficio: string; readonly publicada_el: string; readonly fuente: string }
export interface Bandera49Bis { readonly rfc: string; readonly texto: string; readonly publicaciones: readonly Publicacion49Bis[] }

export const REGLA_DEL_PLAZO = 'La ley da a quien recibió estos CFDI treinta días naturales a partir de la publicación en el DOF para corregir (CFF art. 49 Bis fr. X).'
export const NO_ABARCA = 'El oficio puede no abarcar todos los CFDI de este emisor.'

/** Lo que se ve en cada CFDI de un emisor publicado (RF-44, RF-45, RF-47, RF-48). Sin publicaciones, nada. */
export function bandera49Bis(rfc: string, publicaciones: readonly Publicacion49Bis[]): Bandera49Bis | null {
  if (publicaciones.length === 0) return null
  const ordenadas = [...publicaciones].sort((a, b) => a.publicada_el.localeCompare(b.publicada_el))
  const cuales = ordenadas.map((p) => `oficio ${p.oficio}, publicado en el DOF el ${p.publicada_el} (fuente: ${p.fuente})`).join('; ')
  const texto = `El RFC del emisor aparece en una publicación del DOF hecha conforme al artículo 49 Bis del CFF: ${cuales}. `
    + `${NO_ABARCA} ${REGLA_DEL_PLAZO} No es un veredicto sobre el proveedor ni sobre este CFDI.`
  return { rfc, texto, publicaciones: ordenadas }
}

export interface DocumentoConEmisor { readonly pyme_id: string; readonly rfc_emisor: string }

/** A cuánto alcanza una captura antes de guardarla: «esto marcará N CFDI de M pymes» (TAR-30, contra el RFC mal tecleado). */
export function alcance(rfcs: readonly string[], documentos: readonly DocumentoConEmisor[]): { cfdi: number; pymes: number } {
  const buscados = new Set(rfcs.map((r) => r.trim().toUpperCase()))
  const tocados = documentos.filter((d) => buscados.has(d.rfc_emisor.trim().toUpperCase()))
  return { cfdi: tocados.length, pymes: new Set(tocados.map((d) => d.pyme_id)).size }
}
