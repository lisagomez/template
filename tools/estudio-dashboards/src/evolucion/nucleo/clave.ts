/**
 * La clave de equivalencia (RF-19): mismo gene, mismo código de razón y misma entidad del paquete. Es lo único de una
 * cápsula que sale de la capa del cliente para la regla de tres (RF-18), así que no lleva nada que sea del cliente: el
 * término que usa su gente no entra, y la entidad es del paquete.
 */
import type { Capsula } from './esquemas.js'
import { sha256 } from './revisa.js'

/** `null` para una cápsula sin gene: no es equivalente a nada y no cuenta para la regla de tres (RF-23). */
export function claveEquivalencia(c: Pick<Capsula, 'gene' | 'razon' | 'entidad'>): string | null {
  if (!c.gene || !c.entidad) return null
  return `sha256:${sha256(`${c.gene}|${c.razon}|${c.entidad}`)}`
}
