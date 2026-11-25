/**
 * Comparar contratos: lo que hace la prueba de contrato (¿la superficie que corre es la que dice el contrato?) y lo
 * que hace el preflight (¿el contrato nuevo rompe a quien ya lo usa?). Incompatible = cambio mayor: un release que lo
 * declara menor no pasa.
 */
import { canonico } from './generadores.js'
import type { HerramientaMcp } from './tipos.js'

export interface Divergencia {
  readonly herramienta: string
  readonly campo: 'falta' | 'sobra' | 'name' | 'title' | 'description' | 'inputSchema' | 'annotations'
  readonly esperado?: unknown
  readonly real?: unknown
}

/** Diferencias entre lo que el contrato genera y lo que una superficie anuncia de verdad. Vacío = coinciden. */
export function divergencias(esperado: readonly HerramientaMcp[], real: readonly Partial<HerramientaMcp>[]): Divergencia[] {
  const out: Divergencia[] = []
  const reales = new Map(real.map((r) => [String(r.name), r]))
  for (const e of esperado) {
    const r = reales.get(e.name)
    if (!r) { out.push({ herramienta: e.name, campo: 'falta' }); continue }
    for (const campo of ['title', 'description', 'inputSchema', 'annotations'] as const) {
      if (canonico(e[campo]) !== canonico(r[campo])) out.push({ herramienta: e.name, campo, esperado: e[campo], real: r[campo] })
    }
    reales.delete(e.name)
  }
  for (const nombre of reales.keys()) out.push({ herramienta: nombre, campo: 'sobra' })
  return out
}

export type Cambio = 'ninguno' | 'parche' | 'menor' | 'mayor'
const ORDEN: readonly Cambio[] = ['ninguno', 'parche', 'menor', 'mayor']
const peor = (a: Cambio, b: Cambio): Cambio => (ORDEN.indexOf(a) >= ORDEN.indexOf(b) ? a : b)

type Esquema = { properties?: Record<string, unknown>; required?: string[]; additionalProperties?: unknown }

function cambioEsquema(antes: Esquema, despues: Esquema): Cambio {
  if (canonico(antes) === canonico(despues)) return 'ninguno'
  const reqAntes = new Set(antes.required ?? [])
  const reqDespues = new Set(despues.required ?? [])
  const propsAntes = antes.properties ?? {}
  const propsDespues = despues.properties ?? {}
  for (const r of reqDespues) if (!reqAntes.has(r)) return 'mayor' // un campo nuevo obligatorio rompe a quien no lo manda
  for (const p of Object.keys(propsAntes)) {
    if (!(p in propsDespues)) return 'mayor' // quitar un campo rompe a quien lo manda (additionalProperties: false)
    if (canonico(propsAntes[p]) !== canonico(propsDespues[p])) return 'mayor' // cambiar su tipo o su dominio
  }
  return 'menor' // solo campos opcionales nuevos o requisitos relajados
}

/** El cambio de un contrato a otro, y por qué: lo que lee el preflight para decidir si el release miente. */
export function clasifica(antes: readonly HerramientaMcp[], despues: readonly HerramientaMcp[]): { cambio: Cambio; motivos: string[] } {
  let cambio: Cambio = 'ninguno'
  const motivos: string[] = []
  const nuevas = new Map(despues.map((h) => [h.name, h]))
  for (const a of antes) {
    const d = nuevas.get(a.name)
    if (!d) { cambio = 'mayor'; motivos.push(`se quita ${a.name}`); continue }
    const c = cambioEsquema(a.inputSchema as Esquema, d.inputSchema as Esquema)
    if (c !== 'ninguno') motivos.push(`${a.name}: entrada ${c}`)
    cambio = peor(cambio, c)
    if (canonico(a.annotations) !== canonico(d.annotations)) { cambio = 'mayor'; motivos.push(`${a.name}: cambia su efecto`) }
    if (a.description !== d.description || a.title !== d.title) { cambio = peor(cambio, 'parche'); motivos.push(`${a.name}: texto`) }
    nuevas.delete(a.name)
  }
  for (const n of nuevas.keys()) { cambio = peor(cambio, 'menor'); motivos.push(`se añade ${n}`) }
  return { cambio, motivos }
}

/** ¿El salto de versión declarado cubre el cambio medido? `1.2.3 → 1.3.0` cubre `menor`, no `mayor`. */
export function saltoCubre(desde: string, hasta: string, cambio: Cambio): boolean {
  const [a, b] = [desde, hasta].map((v) => v.split('.').map(Number)) as [number[], number[]]
  const i = [0, 1, 2].find((k) => a[k] !== b[k])
  // Hacia atrás no cubre nada: `2.0.0 → 1.7.0` no es un salto «menor» (revisor fresco, 2026-11-25).
  if (i !== undefined && b[i]! < a[i]!) return false
  const salto: Cambio = i === 0 ? 'mayor' : i === 1 ? 'menor' : i === 2 ? 'parche' : 'ninguno'
  if (a[0] === 0 && b[0] === 0 && salto === 'menor') return true // 0.x: el menor es el mayor (semver §4)
  return ORDEN.indexOf(salto) >= ORDEN.indexOf(cambio)
}
