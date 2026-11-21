/**
 * Las soluciones son RUNBOOKS versionados: para una huella de error, qué pasos de mantenimiento y qué verificación.
 * Viven en el código de la plataforma (revisables, con su versión), no en una conversación: un agente puede proponer
 * uno, nunca inventarlo. La huella se calcula con la misma función que el runtime usa para el error visible.
 */
import { huellaError, type Area } from '../obs/errores.js'

export interface Paso { readonly tipo: 'mantenimiento'; readonly op: 'reconstruye_indice' }
export interface Verificacion { readonly herramienta: string; readonly args: Record<string, unknown>; readonly espera: string }
export interface Runbook { readonly id: string; readonly version: number; readonly huella: string; readonly descripcion: string; readonly error: { readonly area: Area; readonly origen: string; readonly mensaje: string }; readonly pasos: readonly Paso[]; readonly verificacion: readonly Verificacion[] }

const def = (r: Omit<Runbook, 'huella'>): Runbook => ({ ...r, huella: huellaError(r.error.area, r.error.origen, r.error.mensaje) })

export const RUNBOOKS: readonly Runbook[] = [
  def({
    id: 'reconstruye-indice', version: 1,
    descripcion: 'El índice de búsqueda del Oráculo (FTS5) se perdió: se recrea y se reindexa desde lo que persiste (documentos, entidades, reglas) y los fragmentos de los archivos de origen.',
    error: { area: 'datos', origen: 'oraculo_preguntar', mensaje: 'Error en oraculo_preguntar: no such table: indice_busqueda' },
    pasos: [{ tipo: 'mantenimiento', op: 'reconstruye_indice' }],
    verificacion: [
      { herramienta: 'oraculo_preguntar', args: { pregunta: '¿Qué dice la política de descuentos?' }, espera: 'COM-0' },
      { herramienta: 'oraculo_sql', args: { sql: 'select count(*) n from indice_busqueda' }, espera: '"n": ' },
    ],
  }),
]

export const runbook = (id: string) => RUNBOOKS.find((r) => `${r.id}@${r.version}` === id) ?? null
