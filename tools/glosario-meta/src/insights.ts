/**
 * Del formato de Insights al de las fórmulas: una fila de la Marketing API (números como cadenas, acciones como
 * listas `{ action_type, value, "7d_click", … }`) se aplana en las variables que pide una entrada.
 *
 * Una acción que NO aparece en la lista se lee como `null` (sin dato), no como cero: la referencia no dice que una
 * acción ausente valga cero, y `agrega` cuenta esa fila como hueco en vez de esconderla.
 */
import type { Fila } from './agrega.js'
import type { Entrada } from './tipos.js'

export interface OpcionesInsights {
  /** Ventana pedida con `action_attribution_windows` (`7d_click`); sin ella se lee `value` (la ventana de la cuenta). */
  readonly ventana?: string
  /** El `action_type` para las entradas genéricas (`actions[t]`, `cost_per_action_type`): lo elige quien consulta. */
  readonly accion?: string
}

function deLista(lista: unknown, accion: string, clave: string): unknown {
  if (!Array.isArray(lista)) return null
  const x = lista.find((a) => a && typeof a === 'object' && (a as Record<string, unknown>)['action_type'] === accion) as Record<string, unknown> | undefined
  return x ? (x[clave] ?? null) : null
}

/**
 * Las variables de `e` leídas de una fila cruda de Insights, más el valor que Meta ya calculó (`campoMeta`), la ventana
 * (`ventana`: la pedida, o el `attribution_setting` de la fila) y el tipo de acción (`tipo`).
 */
export function aplanaInsights(fila: Fila, e: Entrada, o: OpcionesInsights = {}): Fila {
  const plana: Record<string, unknown> = {}
  for (const x of e.formula?.variables ?? []) {
    const accion = x.accion === '*' ? o.accion : x.accion
    if (x.accion === '*' && !accion) throw new Error(`«${e.id}» es genérica por tipo de acción: pasa \`accion\` (p. ej. 'purchase')`)
    plana[x.nombre] = accion ? deLista(fila[x.campo], accion, o.ventana ?? 'value') : (fila[x.campo] ?? null)
  }
  if (e.campoMeta && e.campoMeta in fila && !Array.isArray(fila[e.campoMeta])) plana[e.campoMeta] = fila[e.campoMeta]
  const ventana = o.ventana ?? fila['attribution_setting']
  if (ventana !== undefined) plana['ventana'] = ventana
  const tipos = (e.formula?.variables ?? []).map((x) => (x.accion === '*' ? o.accion : x.accion)).filter(Boolean)
  const tipo = fila['tipo'] ?? tipos[0]
  if (tipo !== undefined) plana['tipo'] = tipo
  return plana
}
