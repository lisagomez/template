/**
 * `clona` copia el caso en cada corrida del motor. Dejó de pasar por texto para que la búsqueda de palancas corra en la
 * mitad del tiempo, y su contrato es dar EXACTAMENTE lo que daba `JSON.parse(JSON.stringify(o))`: sin `undefined` ni
 * funciones, -0 como 0, NaN e Infinity como null, y lo que no es dato plano con el resultado o el error de JSON.
 * Si una copia difiriera, las cifras del motor cambiarían sin que nada lo pidiera.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clona } from '../dist/motor/util.js'
import { caso } from './_casos.ts'

const comoJson = (o: unknown): unknown => JSON.parse(JSON.stringify(o))

test('da lo mismo que pasar por JSON, caso límite por caso límite', () => {
  const ralo: unknown[] = [1]
  ralo[2] = 3
  const sinProto = Object.assign(Object.create(null) as object, { a: 1, b: [2] })
  const casos: [string, unknown][] = [
    ['undefined, funciones y símbolos en un objeto', { a: 1, b: undefined, c: () => 1, d: Symbol('x'), e: null, f: 'x', g: true }],
    ['undefined, funciones y no finitos en un arreglo', [1, undefined, () => 1, Symbol('s'), NaN, Infinity, -Infinity, -0]],
    ['-0, NaN e Infinity como valores', { n: -0, m: NaN, i: -Infinity, ok: 0.1 + 0.2 }],
    ['anidado', { x: [{ y: [{ z: undefined, w: [-0] }] }] }],
    ['arreglo con hueco', ralo],
    ['fecha (toJSON)', { d: new Date(0) }],
    ['Map y Set', { m: new Map([[1, 2]]), s: new Set([1]) }],
    ['primitivos en caja', { n: Object(3), s: Object('a'), b: Object(false) }],
    ['toJSON propio', { t: { toJSON: () => 'hola' } }],
    ['objeto sin prototipo', { o: sinProto }],
    ['llave __proto__ propia', JSON.parse('{"__proto__": {"x": 1}, "y": 2}')],
    ['el caso de Ceiba entero', caso('ceiba')],
  ]
  for (const [nombre, o] of casos) assert.deepStrictEqual(clona(o), comoJson(o), nombre)
  assert.ok(Object.is((clona({ c: -0 }) as { c: number }).c, 0), '-0 se copia como 0, igual que en JSON')
  assert.ok(!('b' in (clona({ a: 1, b: undefined }) as object)), 'una llave con undefined desaparece, igual que en JSON')
})

test('falla donde JSON falla, con el mismo error', () => {
  const ciclo: Record<string, unknown> = {}
  ciclo.yo = ciclo
  assert.throws(() => clona(ciclo), TypeError)
  assert.throws(() => clona({ n: BigInt(1) }), TypeError)
  assert.throws(() => clona(undefined), SyntaxError)
})

test('la copia es independiente: cambiarla no toca el caso', () => {
  const c = caso('ceiba')
  const copia = clona(c)
  assert.notEqual(copia, c)
  assert.notEqual(copia.partes, c.partes)
  const antes = c.partes[0]!.pct
  copia.partes[0]!.pct = antes + 1
  assert.equal(c.partes[0]!.pct, antes)
})
