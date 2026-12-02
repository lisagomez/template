/**
 * Spec 021, RF-23, RF-26 y RF-27: lo que la fuente Jira responde cuando se le pide lo que no hace. Es lo mismo por
 * todas las superficies (MCP, A2A y CLI), así que vive en un solo sitio.
 */
import type { HerramientaContrato } from '../../contrato/tipos.js'

export const SOLO_LECTURA = 'La fuente Jira es de solo lectura: la plataforma no crea, edita, mueve, asigna, comenta ni borra ningún ticket (RF-26, RF-27).'
export const SOLO_GRUPOS = 'Las métricas de Jira se piden solo por proyecto, tablero, sprint o etiqueta: nunca por persona, ni filtradas u ordenadas por persona (RF-23).'

export const esNombreJira = (nombre: string): boolean => nombre.startsWith('jira_')

export type Revision = { readonly ok: true; readonly args: Record<string, unknown> } | { readonly ok: false; readonly mensaje: string }

/**
 * Valida la entrada con el esquema del contrato. El error dice qué campos fallan, nunca sus valores. En `jira_metricas`,
 * pedir otra agrupación o un campo que no existe (una persona, un orden, un filtro) da el mensaje de RF-23.
 */
export function revisaEntrada(h: HerramientaContrato, args: unknown): Revision {
  const p = h.entrada.safeParse(args ?? {})
  if (p.success) return { ok: true, args: p.data as Record<string, unknown> }
  const issues = p.error.issues
  const campos = [...new Set(issues.flatMap((i) => (i.code === 'unrecognized_keys' ? i.keys : [i.path.join('.') || '(entrada)'])))]
  const porPersona = h.nombre === 'jira_metricas' && issues.some((i) => i.code === 'unrecognized_keys' || i.path[0] === 'agrupacion')
  return { ok: false, mensaje: `${porPersona ? SOLO_GRUPOS : 'Entrada no válida.'} Campos: ${campos.join(', ')}.` }
}
