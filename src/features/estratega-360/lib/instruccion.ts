/**
 * Intérprete determinista de una instrucción al tablero (sin modelo de lenguaje): saca tipo de componente, métricas,
 * dimensión y periodo. Lo que no reconoce como métrica del catálogo NO lo sustituye por otra: lo pasa tal cual para
 * que la validación del Estudio lo rechace y diga qué falta (RF-21).
 */
export interface Entendido { tipo: 'kpis' | 'linea' | 'barras' | 'tabla'; metricas: string[]; dimension: string | null; periodo: { desde: string; hasta: string } | null; texto: string }

const SINONIMOS: [RegExp, string][] = [
  [/ingreso(s)? contratado|ingresos?\b|ventas/, 'ingreso_contratado'], [/producci[oó]n/, 'produccion_bruta'], [/ajustes?/, 'ajustes_contractuales'],
  [/castigos?/, 'castigos'], [/ebitda/, 'ebitda'], [/margen/, 'margen_ebitda_pct'], [/flujo operativo|fco/, 'flujo_operativo'], [/fcl|flujo libre/, 'fcl'],
  [/entradas de efectivo|cash inflow|cobros?/, 'cash_inflow'], [/salidas de efectivo|cash outflow|pagos?/, 'cash_outflow'], [/flujo neto/, 'flujo_neto'],
  [/cobranza/, 'tasa_cobranza_neta'], [/conversi[oó]n a caja/, 'conversion_a_caja'], [/caja/, 'caja'], [/deuda/, 'deuda'], [/mrr/, 'mrr'], [/clientes/, 'clientes_activos'],
]
const DIMENSIONES: [RegExp, string][] = [[/libro|unidad|sociedad/, 'libro'], [/actividad/, 'actividad'], [/categor[ií]a/, 'categoria'], [/contraparte/, 'contraparte_tipo'], [/a[nñ]o/, 'metric_time__year'], [/mes/, 'metric_time__month']]

const slug = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')

export function interpreta(instruccion: string): Entendido {
  const t = instruccion.toLowerCase().trim()
  const [antes, despues = ''] = t.split(/\s+por\s+/)
  const cuerpo = antes!.replace(/^(muestra|mu[eé]strame|agrega|a[nñ]ade|pon|quiero ver|ver)\s+(el|la|los|las|un|una)?\s*/, '').replace(/\b(en|de|del)\s+\d{4}.*$/, '')
  const metricas = cuerpo.split(/,|\sy\s/).map((x) => x.trim()).filter(Boolean).map((x) => SINONIMOS.find(([r]) => r.test(x))?.[1] ?? slug(x))
  const dimension = despues ? DIMENSIONES.find(([r]) => r.test(despues))?.[1] ?? slug(despues) : null
  const anios = [...t.matchAll(/\b(20\d{2})\b/g)].map((m) => m[1]!)
  const periodo = anios.length ? { desde: `${anios[0]}-01`, hasta: `${anios.at(-1)}-12` } : null
  const tipo: Entendido['tipo'] = /tendencia|l[ií]nea|evoluci[oó]n|mes a mes/.test(t) ? 'linea' : dimension && dimension !== 'metric_time__year' ? (metricas.length > 1 ? 'tabla' : 'barras') : 'kpis'
  return { tipo, metricas: [...new Set(metricas)], dimension, periodo, texto: instruccion }
}

export const textoEntendido = (e: Entendido): string =>
  [`tipo ${e.tipo}`, `métricas ${e.metricas.join(', ') || '—'}`, `dimensión ${e.dimension ?? '—'}`, `periodo ${e.periodo ? `${e.periodo.desde} a ${e.periodo.hasta}` : 'el del tablero'}`].join(' · ')
