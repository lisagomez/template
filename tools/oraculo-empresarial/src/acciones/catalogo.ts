/**
 * Las acciones que puede tener una etiqueta de Gmail (PRP-016): un catálogo CERRADO que elige el laboratorio con
 * `configurar accion <etiqueta> <accion>`. Una etiqueta con acción no se carga en la base del Oráculo: la acción decide
 * qué sale del correo. Hoy hay una, el triage de Soporte SAP. Otra acción es otra revisión de la AISIA.
 *
 * Se llama «acción» y no «regla» a propósito: `reglas` ya es un comando del Oráculo (las reglas de negocio).
 */

export const ACCIONES = {
  'triage-sap': 'el triage de Soporte SAP: solo la huella técnica del correo y de sus adjuntos, en un reporte local',
} as const

export type Accion = keyof typeof ACCIONES

export const esAccion = (x: string): x is Accion => Object.hasOwn(ACCIONES, x)
