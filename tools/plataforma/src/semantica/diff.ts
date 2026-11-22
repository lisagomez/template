/**
 * El diff semántico entre dos capas: qué métricas aparecen, desaparecen o cambian de definición (incluida la de las
 * medidas que usan), y qué tableros del tenant tocan. Es lo que el admin del cliente lee antes de aprobar.
 */
import { canonico } from '../contrato/generadores.js'

type Medida = { name: string; agg?: string; expr?: string | null }
type ModeloSem = { name: string; measures?: Medida[] }
type Metrica = { name: string; type?: string; type_params?: Record<string, unknown>; filter?: unknown }
type Manifiesto = { semantic_models?: ModeloSem[]; metrics?: Metrica[] }

function medidasDe(m: Manifiesto): Map<string, string> {
  const out = new Map<string, string>()
  for (const s of m.semantic_models ?? []) for (const x of s.measures ?? []) out.set(x.name, canonico({ agg: x.agg ?? null, expr: x.expr ?? x.name, modelo: s.name }))
  return out
}

/**
 * La definición EFECTIVA de una métrica: la suya, la de cada medida que nombra y —transitivamente— la de cada métrica
 * de la que depende (un ratio cambia si cambia su numerador, aunque su YAML no se toque).
 */
function definiciones(m: Manifiesto): Map<string, string> {
  const medidas = medidasDe(m)
  const metricas = new Map((m.metrics ?? []).map((x) => [x.name, x]))
  const memo = new Map<string, string>()
  const def = (nombre: string, visitando: Set<string>): string => {
    const hecho = memo.get(nombre)
    if (hecho) return hecho
    const x = metricas.get(nombre)
    if (!x || visitando.has(nombre)) return 'ciclo-o-ausente'
    const nombres = JSON.stringify(x.type_params ?? {}).match(/"name":"([a-z0-9_]+)"/g)?.map((s) => s.slice(8, -1)) ?? []
    const sub = new Set([...visitando, nombre])
    const r = canonico({
      tipo: x.type ?? null, params: x.type_params ?? null, filtro: x.filter ?? null,
      medidas: nombres.filter((n) => medidas.has(n)).map((n) => [n, medidas.get(n)]),
      metricas: nombres.filter((n) => metricas.has(n) && n !== nombre).map((n) => [n, def(n, sub)]),
    })
    memo.set(nombre, r)
    return r
  }
  return new Map([...metricas.keys()].map((n) => [n, def(n, new Set())]))
}

export interface DiffSemantico { readonly agregadas: string[]; readonly quitadas: string[]; readonly cambiadas: string[]; readonly tablerosTocados: Record<string, string[]> }

export function diffSemantico(antes: Record<string, unknown>, despues: Record<string, unknown>, tableros: Readonly<Record<string, unknown>>): DiffSemantico {
  const a = definiciones(antes as Manifiesto)
  const d = definiciones(despues as Manifiesto)
  const agregadas = [...d.keys()].filter((k) => !a.has(k)).sort()
  const quitadas = [...a.keys()].filter((k) => !d.has(k)).sort()
  const cambiadas = [...a.keys()].filter((k) => d.has(k) && d.get(k) !== a.get(k)).sort()
  const tocadas = new Set([...quitadas, ...cambiadas])
  const tablerosTocados: Record<string, string[]> = {}
  for (const [t, def] of Object.entries(tableros)) {
    const usadas = [...new Set(JSON.stringify(def).match(/"([a-z0-9_]+)"/g)?.map((s) => s.slice(1, -1)) ?? [])].filter((n) => tocadas.has(n))
    if (usadas.length) tablerosTocados[t] = usadas.sort()
  }
  return { agregadas, quitadas, cambiadas, tablerosTocados }
}
