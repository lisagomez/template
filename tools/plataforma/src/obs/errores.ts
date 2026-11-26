/**
 * El error que ve una persona: `t25-<área>-<n> · traza <id>`, con una HUELLA estable (la misma falla en dos tenants da
 * la misma huella: es la llave del grafo de soluciones) y una taxonomía de cinco áreas. La huella se calcula sobre el
 * código y la forma del mensaje, con números e identificadores quitados: nunca sobre datos del tenant.
 */
import { createHash } from 'node:crypto'

export const AREAS = { datos: 'DAT', semantica: 'SEM', agente: 'AGE', plataforma: 'PLA', permisos: 'PER' } as const
export type Area = keyof typeof AREAS

export interface ErrorVisible { readonly codigo: string; readonly area: Area; readonly huella: string; readonly traza: string; readonly texto: string }

/** La forma del mensaje: sin números, sin rutas, sin comillas con valores. Dos tenants, misma falla → misma forma. */
export const forma = (m: string) => m.replace(/'[^']*'|"[^"]*"|«[^»]*»/g, '‹v›').replace(/\/[\w./-]+/g, '‹ruta›').replace(/\b[\w-]*\d[\w.-]*\b/g, '‹n›').replace(/\s+/g, ' ').trim().slice(0, 200)

export function huellaError(area: Area, origen: string, mensaje: string): string {
  return createHash('sha256').update(`${area}|${origen}|${forma(mensaje)}`).digest('hex').slice(0, 16)
}

export function errorVisible(area: Area, n: number, origen: string, mensaje: string, traceId: string): ErrorVisible {
  // En minúsculas: «T» seguida de dos dígitos es la forma de un identificador de caso-trampa, y la gobernanza la
  // prohíbe en el árbol (verify:gobernanza). La propuesta lo escribía en mayúsculas.
  const codigo = `t25-${AREAS[area].toLowerCase()}-${String(n).padStart(3, '0')}`
  return { codigo, area, huella: huellaError(area, origen, mensaje), traza: traceId, texto: `${codigo} · traza ${traceId}` }
}

/** Clasifica una falla por su origen y su mensaje (la taxonomía de la propuesta §5). */
export function clasificaError(origen: string, mensaje: string): { area: Area; n: number } {
  if (/permiso|no autorizado|acceso negado|401|403/i.test(mensaje)) return { area: 'permisos', n: 1 }
  if (/presupuesto|modelo no disponible|openrouter/i.test(mensaje)) return { area: 'agente', n: 2 }
  if (/métrica|metricflow|semantic|dimensi/i.test(mensaje) || origen.includes('consultar')) return { area: 'semantica', n: 3 }
  if (/sql|tabla|columna|no such|sqlite/i.test(mensaje) || origen.startsWith('oraculo')) return { area: 'datos', n: 4 }
  return { area: 'plataforma', n: 5 }
}
