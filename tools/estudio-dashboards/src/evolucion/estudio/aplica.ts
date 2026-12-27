/**
 * Aplicar una cápsula a un plan del Estudio (spec 022). Es lo único que la cápsula hace: tocar el plan DESPUÉS del
 * modelo, nunca el prompt. El resultado se vuelve a validar con `validaEntendi` en quien lo use.
 *
 * `sustituye_metrica` cambia `de` por `a` cuando:
 *   - el plan usa `de` (en lo entendido o en un componente de sus operaciones),
 *   - la instrucción dice el término del cliente, como palabra entera y sin importar mayúsculas ni tildes, y
 *   - la persona NO nombró `de` (ni su nombre ni su etiqueta del catálogo): «¿qué diferencia hay entre ventas brutas y
 *     ventas netas?» habla de las dos, y la cápsula de «ventas» no la toca.
 * Cambia la métrica en `entendi.metricas`, en cada `metrica`/`metricas` de las operaciones y la etiqueta en el título y
 * en el resumen (si el plan lo trae), para que lo que lee la persona diga lo mismo que el plan.
 */
import type { Plan } from '../../agente/plan.js'
import { metrica, unidadDe, type Catalogo } from '../../catalogo.js'
import { RE_PARAMETRO, type Capsula, type Gene } from '../nucleo/esquemas.js'

/** Lo que una cápsula del Estudio lee y toca de un plan. */
export type PlanConMetricas = Pick<Plan, 'entendi' | 'operaciones' | 'titulo'> & { readonly resumen?: string }

export type Aplicacion<P extends PlanConMetricas> =
  | { readonly dispara: false; readonly motivo: string }
  | { readonly dispara: true; readonly plan: P; readonly antes: readonly string[]; readonly despues: readonly string[] }

export const normaliza = (s: string): string => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[_\s]+/g, ' ').trim()
const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** La frase como palabras enteras dentro del texto (los dos ya normalizados). */
const dice = (texto: string, frase: string): boolean => frase !== '' && new RegExp(`(^|[^\\p{L}\\p{N}])${escapa(frase)}($|[^\\p{L}\\p{N}])`, 'u').test(texto)
const unicos = (xs: readonly string[]) => [...new Set(xs)]

function reemplazaEnOperaciones(v: unknown, de: string, a: string): unknown {
  if (Array.isArray(v)) return v.map((x) => reemplazaEnOperaciones(x, de, a))
  if (!v || typeof v !== 'object') return v
  return Object.fromEntries(Object.entries(v).map(([k, x]) => {
    if (k === 'metrica' && x === de) return [k, a]
    if (k === 'metricas' && Array.isArray(x)) return [k, unicos(x.map((y) => (y === de ? a : String(y))))]
    return [k, reemplazaEnOperaciones(x, de, a)]
  }))
}

type Args = Readonly<Record<string, string>>
type Operacion = <P extends PlanConMetricas>(plan: P, args: Args, instruccion: string, cat: Catalogo) => Aplicacion<P>

const sustituyeMetrica: Operacion = (plan, args, instruccion, cat) => {
  const de = args['de'] ?? '', a = args['a'] ?? '', termino = args['cuando_termino'] ?? ''
  const usa = plan.entendi.metricas.includes(de) || JSON.stringify(plan.operaciones ?? []).includes(JSON.stringify(de))
  if (!usa) return { dispara: false, motivo: `el plan no usa ${de}` }
  const t = normaliza(instruccion)
  if (!dice(t, normaliza(termino))) return { dispara: false, motivo: `la instrucción no dice «${termino}»` }
  const etiquetaDe = metrica(cat, de)?.etiqueta ?? de
  if (dice(t, normaliza(de)) || dice(t, normaliza(etiquetaDe))) return { dispara: false, motivo: `la persona nombró ${de}` }
  const etiquetaA = metrica(cat, a)?.etiqueta ?? a
  const cambiaEtiqueta = (t: string) => t.replace(new RegExp(escapa(etiquetaDe), 'giu'), etiquetaA)
  const titulo = plan.titulo ? cambiaEtiqueta(plan.titulo) : plan.titulo
  const despues = unicos(plan.entendi.metricas.map((m) => (m === de ? a : m)))
  const nuevo = { ...plan, entendi: { ...plan.entendi, metricas: despues }, operaciones: reemplazaEnOperaciones(plan.operaciones ?? [], de, a) as unknown[], titulo, ...(plan.resumen ? { resumen: cambiaEtiqueta(plan.resumen) } : {}) }
  return { dispara: true, plan: nuevo, antes: plan.entendi.metricas, despues }
}

/** Las operaciones del Estudio. Deben ser las mismas que nombra `DOMINIO_ESTUDIO.operaciones`. */
export const OPERACIONES_ESTUDIO: Readonly<Record<string, Operacion>> = { sustituye_metrica: sustituyeMetrica }

/** Los argumentos de un paso con cada `$parametro` puesto. */
export function argumentosDe(paso: Gene['pasos'][number], c: Pick<Capsula, 'parametros'>): Args {
  const args: Record<string, string> = {}
  for (const [k, v] of Object.entries(paso)) {
    if (k === 'op' || typeof v !== 'string') continue
    const m = RE_PARAMETRO.exec(v)
    args[k] = m ? (c.parametros[m[1]!] ?? '') : v
  }
  return args
}

/** Aplica los pasos del gene en orden. Si alguno no dispara, la cápsula no cambia el plan. Basta con los parámetros:
 * así se aplica igual una cápsula del cliente que un gene del paquete con los suyos fijos. */
export function aplicaCapsula<P extends PlanConMetricas>(plan: P, instruccion: string, c: Pick<Capsula, 'parametros'>, gene: Gene, cat: Catalogo): Aplicacion<P> {
  let actual: P = plan
  for (const paso of gene.pasos) {
    const op = OPERACIONES_ESTUDIO[paso.op]
    if (!op) throw new Error(`operación desconocida «${paso.op}»: el gene no debió cargar`)
    const r = op(actual, argumentosDe(paso, c), instruccion, cat)
    if (!r.dispara) return r
    actual = r.plan
  }
  return { dispara: true, plan: actual, antes: plan.entendi.metricas, despues: actual.entendi.metricas }
}

/** Las métricas que un gene toca: los `de` de sus pasos. */
export function metricasTocadas(c: Capsula, gene: Gene): string[] {
  return unicos(gene.pasos.map((p) => argumentosDe(p, c)['de'] ?? '').filter(Boolean))
}

/** Las precondiciones del gene contra el catálogo del cliente. Devuelve lo que falla; vacío = se cumplen. */
export function precondicionesFallidas(c: Capsula, gene: Gene, cat: Catalogo): string[] {
  const metricas = Object.entries(gene.parametros).filter(([, t]) => t === 'metrica').map(([p]) => c.parametros[p] ?? '')
  const fallas: string[] = []
  for (const p of gene.precondiciones) {
    if (p === 'metricas_existen') for (const m of metricas) if (!metrica(cat, m)) fallas.push(`metricas_existen: ${m} no está en el catálogo del cliente`)
    if (p === 'misma_unidad') {
      const unidades = unicos(metricas.map((m) => { const x = metrica(cat, m); return x ? unidadDe(x) : '?' }))
      if (unidades.length > 1) fallas.push(`misma_unidad: ${metricas.join(' y ')} tienen unidades distintas (${unidades.join(', ')})`)
    }
  }
  return fallas
}
