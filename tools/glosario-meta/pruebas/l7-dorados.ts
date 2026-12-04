/**
 * L7 · agregar bien. Casos dorados (`dorados/*.json`): filas sintéticas con la forma documentada de Insights, cada una
 * con una trampa plantada (alcance sumado entre días, promedio de razones, null tomado como cero, tipos de resultado o
 * ventanas mezclados, división entre cero) y su esperado calculado APARTE, sin el código del glosario. La prueba exige
 * dos cosas por caso: que el glosario dé el esperado, y que la cuenta ingenua (la de la trampa) dé otra cosa — si no,
 * la trampa no estaba plantada y el caso no prueba nada.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { agrega, aplanaInsights, ejecuta, entrada, type Fila } from '../dist/index.js'
import { HERR, json } from './_comun.ts'

export interface Caso {
  readonly caso: string
  readonly trampa: string
  readonly entrada: string
  /** Filas planas (variables por nombre) o crudas de Insights (`insights: true`). */
  readonly filas: readonly Fila[]
  readonly insights?: boolean
  readonly ventana?: string
  readonly accion?: string
  readonly esperado: { readonly valor: number | null; readonly motivoContiene?: string; readonly completa?: boolean }
  /** Lo que da la cuenta de la trampa: un número, o `{ valor, completa }` cuando la trampa es esconder el hueco. */
  readonly ingenuo: number | null | { readonly valor: number | null; readonly completa: boolean }
  readonly comoSeCalculo: string
}

const casos = (): { archivo: string; c: Caso }[] =>
  readdirSync(join(HERR, 'dorados')).filter((n) => n.endsWith('.json')).sort().flatMap((n) => json<{ casos: Caso[] }>(join('dorados', n)).casos.map((c) => ({ archivo: n, c })))

const cerca = (a: number | null, b: number | null) => (a === null || b === null ? a === b : Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)))
/** ¿La cuenta de la trampa coincide con el esperado? Con un ingenuo `{ valor, completa }` se compara también `completa`. */
const igualAlEsperado = (c: Caso, ingenuo: Caso['ingenuo']) => (ingenuo !== null && typeof ingenuo === 'object'
  ? cerca(ingenuo.valor, c.esperado.valor) && ingenuo.completa === (c.esperado.completa ?? true)
  : cerca(ingenuo, c.esperado.valor))

export function corre(c: Caso) {
  const e = entrada(c.entrada)
  const filas = c.insights ? c.filas.map((f) => aplanaInsights(f, e, { ...(c.ventana ? { ventana: c.ventana } : {}), ...(c.accion ? { accion: c.accion } : {}) })) : c.filas
  return agrega(c.entrada, filas)
}

test('L7: cada caso dorado da su esperado, y la cuenta de la trampa da otra cosa', () => {
  const todos = casos()
  assert.ok(todos.length >= 8, `hay ${todos.length} casos dorados`)
  const fallos: string[] = []
  for (const { archivo, c } of todos) {
    const r = corre(c)
    if (!cerca(r.valor, c.esperado.valor)) fallos.push(`${archivo} «${c.caso}»: glosario ${r.valor} ≠ esperado ${c.esperado.valor} (${r.motivo ?? 'sin motivo'})`)
    if (c.esperado.motivoContiene && !(r.motivo ?? '').includes(c.esperado.motivoContiene)) fallos.push(`${archivo} «${c.caso}»: el motivo «${r.motivo}» no dice «${c.esperado.motivoContiene}»`)
    if (c.esperado.completa !== undefined && r.completa !== c.esperado.completa) fallos.push(`${archivo} «${c.caso}»: completa=${r.completa}, se esperaba ${c.esperado.completa}`)
    if (igualAlEsperado(c, c.ingenuo)) fallos.push(`${archivo} «${c.caso}»: la trampa no está plantada (ingenuo = esperado = ${JSON.stringify(c.ingenuo)})`)
    console.log(`  ${cerca(r.valor, c.esperado.valor) ? '✓' : '✗'} [${c.trampa}] ${c.entrada} · ${c.caso}: ingenuo ${JSON.stringify(c.ingenuo)} · glosario ${r.valor}${r.motivo ? ` (${r.motivo})` : ''}`)
  }
  assert.deepEqual(fallos, [], fallos.join('\n'))
  const trampas = [...new Set(todos.map((x) => x.c.trampa))]
  console.log(`L7: ${todos.length} casos, ${trampas.length} trampas cazadas: ${trampas.join(' · ')}`)
})

/**
 * La cuenta mala de cada trampa, hecha aquí con la misma expresión: sumar lo no aditivo, promediar las razones fila a
 * fila, tomar null como cero (y ÷0 como 0), ignorar tipos y ventanas, sumar fotos en el tiempo.
 */
export function ingenua(c: Caso): Caso['ingenuo'] {
  const e = entrada(c.entrada)
  const filas = (c.insights ? c.filas.map((f) => aplanaInsights(f, e, { ...(c.ventana ? { ventana: c.ventana } : {}), ...(c.accion ? { accion: c.accion } : {}) })) : c.filas) as Record<string, unknown>[]
  const num = (x: unknown) => (x === null || x === undefined || x === '' ? null : Number(x))
  const vars = e.formula!.variables.map((v) => v.nombre)
  const suma = (k: string) => filas.reduce<number>((s, f) => s + (num(f[k]) ?? 0), 0)
  // Ignorar tipos y ventanas (y el valor de Meta ya hecho, salvo que sea la propia variable, como en `results`).
  const fuera = ['tipo', 'ventana', ...(e.campoMeta && !vars.includes(e.campoMeta) ? [e.campoMeta] : [])]
  const sinMeta = (f: Record<string, unknown>) => Object.fromEntries(Object.entries(f).filter(([k]) => !fuera.includes(k)))
  switch (c.trampa) {
    case 'alcance sumado':
    case 'foto sumada en el tiempo':
      return ejecuta(e.formula!.expr, Object.fromEntries(vars.map((k) => [k, suma(k)])))
    case 'promedio de razones': {
      const rs = filas.map((f) => ejecuta(e.formula!.expr, Object.fromEntries(vars.map((k) => [k, num(f[k])])))).filter((x): x is number => x !== null)
      return rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : null
    }
    case 'null como cero':
    case 'división entre cero': {
      const v = Object.fromEntries(vars.map((k) => [k, suma(k)]))
      const r = ejecuta(e.formula!.expr, v)
      return r === null ? 0 : r
    }
    case 'mezcla de tipos':
    case 'mezcla de ventanas':
      return agrega(c.entrada, filas.map(sinMeta)).valor
    default:
      throw new Error(`trampa sin cuenta ingenua: ${c.trampa}`)
  }
}

test('L7 (contraprueba): la cuenta de cada trampa, corrida aquí sobre los mismos casos, NO da el esperado', () => {
  const todos = casos()
  // Con el null tomado como cero una suma con huecos sale «completa»: esa es la cuenta mala cuando el esperado no lo es.
  const cuenta = (c: Caso): Caso['ingenuo'] => { const v = ingenua(c); return c.trampa === 'null como cero' && c.esperado.completa === false && typeof v === 'number' ? { valor: v, completa: true } : v }
  const pasan = todos.filter(({ c }) => igualAlEsperado(c, cuenta(c))).map(({ c }) => `«${c.caso}» (${c.trampa})`)
  assert.deepEqual(pasan, [], `la cuenta mala daría el esperado en: ${pasan.join(', ')}`)
  for (const t of ['alcance sumado', 'promedio de razones', 'null como cero']) assert.ok(todos.some(({ c }) => c.trampa === t), `falta un caso de «${t}»`)
})
