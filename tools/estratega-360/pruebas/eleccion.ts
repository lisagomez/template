/**
 * TAR-26: la elección (spec 017, RF-50 a RF-58, RF-65 y RF-66) sobre tablas sembradas a mano: cada regla, aislada,
 * sin correr el motor. Tres escenarios: base, malo y bueno.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aceptaMarca, elige, registraEleccion, type EnEscenario, type Marca, type OpcionEvaluada } from '../dist/estrategia/index.js'

const ESC = ['base', 'malo', 'bueno']
/** Una opción sembrada: su pérdida de equilibrio y de caja por escenario, en el orden de ESC. */
/** (los ajustes llevan el id: cada opción sembrada es distinta, salvo que la prueba repita unos a propósito) */
const op = (id: string, eq: number[], caja: number[], ajustes: Record<string, unknown> = { etiqueta: id }): OpcionEvaluada => ({
  id, nombre: `Opción ${id}`, ajustes,
  porEscenario: ESC.map((escenario, i): EnEscenario => ({ escenario, partes: 4, enBanda: eq[i]! > 0 ? 3 : 4, fuera: eq[i]! > 0 ? ['P1'] : [], perdidaEquilibrio: eq[i]!, cajaNeta: 1e6 - caja[i]!, perdidaCaja: caja[i]!, maxDeuda: 0, eq: {}, vpRecibe: {} })),
})
const bajoPiso = (eslabon: string, escenario: string | null): Marca => ({ eslabon, escenario, motivo: escenario ? 'bajo-piso' : 'piso-desconocido', texto: `${eslabon} bajo su piso${escenario ? ` en ${escenario}` : ''}` })

// a gana en el base y se cae en el malo; b aguanta el malo; c es peor en todo que b
const A = op('a', [0, 0.9, 0], [0, 0, 0]), B = op('b', [0.1, 0.2, 0.1], [50000, 80000, 20000]), C = op('c', [0.3, 0.4, 0.2], [60000, 90000, 30000])

test('RF-50 y RF-53: con pesos ordena por la pérdida esperada de equilibrio, y la dice junto a los pesos que la producen', () => {
  const e = elige([A, B, C], { pesos: { base: 5, malo: 3, bueno: 2 } })
  // a: 0.3×0.9 = 0.27; b: 0.5×0.1 + 0.3×0.2 + 0.2×0.1 = 0.13
  assert.equal(e.recomendada, 'b')
  assert.deepEqual(e.pesos, { base: 0.5, malo: 0.3, bueno: 0.2 }, 'los pesos se normalizan')
  assert.match(e.porque, /con tus pesos \(base 50 %, malo 30 %, bueno 20 %\); es consecuencia de esos pesos, no un pronóstico/)
  assert.equal(e.opciones.find((o) => o.id === 'b')!.esperadaEquilibrio!.toFixed(2), '0.13')
  // si el malo casi no pesa, gana a
  assert.equal(elige([A, B, C], { pesos: { base: 9, malo: 0.5, bueno: 0.5 } }).recomendada, 'a')
})

test('peso cero: el escenario se muestra pero no cuenta para la recomendación ni para el peor caso', () => {
  const e = elige([A, B], { pesos: { base: 1, malo: 0, bueno: 1 } })
  assert.deepEqual(e.cuentan, ['base', 'bueno'])
  assert.equal(e.recomendada, 'a')
  const a = e.opciones.find((o) => o.id === 'a')!
  assert.equal(a.porEscenario.length, 3, 'el escenario con peso cero sigue a la vista')
  assert.notEqual(a.peor.escenario, 'malo')
})

test('pesos parciales, ajenos o en cero no se adivinan', () => {
  assert.throws(() => elige([A, B], { pesos: { base: 1, malo: 1 } }), /faltan los pesos de: bueno/)
  assert.throws(() => elige([A, B], { pesos: { base: 1, malo: 1, bueno: 1, otro: 1 } }), /no tiene: otro/)
  assert.throws(() => elige([A, B], { pesos: { base: 0, malo: 0, bueno: 0 } }), /suman cero/)
  assert.throws(() => elige([A, B], { pesos: { base: -1, malo: 1, bueno: 1 } }))
})

test('RF-51 y RF-52: el tope de caja descarta a quien lo pasa en un escenario que cuenta; sin tope, se dice', () => {
  const pesos = { base: 1, malo: 1, bueno: 1 }
  const e = elige([B, A], { pesos, topeCaja: 60000 })
  assert.equal(e.recomendada, 'a', 'b pierde 80 000 de caja en el malo')
  assert.deepEqual(e.opciones.find((o) => o.id === 'b')!.sobreTope, ['malo'])
  assert.match(e.opciones.find((o) => o.id === 'b')!.porQueNo.join(), /en malo pierde más caja que el tope/)
  assert.equal(elige([B, A], { pesos: { base: 1, malo: 0, bueno: 1 }, topeCaja: 60000 }).opciones.find((o) => o.id === 'b')!.sobreTope.length, 0, 'en un escenario con peso cero no cuenta')
  assert.match(elige([A, B], { pesos }).porque, /No fijaste tope de caja: se recomienda solo por equilibrio, con la pérdida de caja a la vista/)
})

test('RF-54 y RF-55: sin pesos no ordena; recomienda solo la que domina en las dos pérdidas, o dice que no hay recomendación', () => {
  const e = elige([C, B])
  assert.equal(e.pesos, null)
  assert.equal(e.recomendada, 'b', 'b es igual o mejor que c en todo')
  assert.ok(e.opciones.every((o) => o.esperadaEquilibrio === null), 'sin pesos no hay pérdida esperada')
  const sin = elige([A, B, C])
  assert.equal(sin.recomendada, null, 'a gana en el base y b en el malo: nadie domina')
  assert.match(sin.porque, /Sin pesos no hay recomendación/)
  // con el tope, «sin pesos» todo escenario cuenta
  assert.equal(elige([C, B], { topeCaja: 70000 }).recomendada, null, 'b pasa el tope en el malo y c también')
})

test('empates: gana el mejor peor escenario; y a igualdad, el orden de entrada', () => {
  const P = op('p', [0.2, 0.2, 0.2], [0, 0, 0]), Q = op('q', [0, 0.4, 0.2], [0, 0, 0])
  // con pesos iguales las dos esperan 0.2; p tiene mejor peor escenario
  assert.equal(elige([Q, P], { pesos: { base: 1, malo: 1, bueno: 1 } }).recomendada, 'p')
  const P2 = op('p2', [0.2, 0.2, 0.2], [0, 0, 0])
  assert.equal(elige([P2, P], { pesos: { base: 1, malo: 1, bueno: 1 } }).recomendada, 'p2')
})

test('RF-56: dos o tres opciones a la vista, sin repetidas y siempre con la recomendada', () => {
  const repetida = { ...op('b2', [0.1, 0.2, 0.1], [50000, 80000, 20000]), ajustes: B.ajustes }
  const e = elige([A, B, repetida, C, op('d', [0.5, 0.5, 0.5], [0, 0, 0])], { pesos: { base: 1, malo: 1, bueno: 1 } })
  assert.ok(e.opciones.length >= 2 && e.opciones.length <= 3)
  assert.ok(!e.opciones.some((o) => o.id === 'b2'), 'mismos ajustes: la misma opción')
  assert.ok(e.opciones.some((o) => o.id === e.recomendada))
  for (const o of e.opciones) { assert.ok(o.mejor.perdidaEquilibrio <= o.peor.perdidaEquilibrio); assert.ok(o.mejor && o.peor) }
})

test('RF-65 y RF-66: una opción que deja a un eslabón bajo su piso nunca sale recomendada; su propia cita le quita la marca', () => {
  const pesos = { base: 1, malo: 1, bueno: 1 }
  const marcas = { b: [bajoPiso('AT1', 'malo')] }
  const e = elige([A, B], { pesos }, marcas)
  assert.equal(e.recomendada, 'a', 'b sería la mejor, pero aprieta a AT1 en el malo')
  assert.match(e.opciones.find((o) => o.id === 'b')!.porQueNo.join(), /AT1 bajo su piso en malo/)
  // contraprueba: sin la marca, b gana
  assert.equal(elige([A, B], { pesos }).recomendada, 'b')
  // la marca en un escenario con peso cero no cuenta
  assert.equal(elige([A, B], { pesos: { base: 1, malo: 0, bueno: 1 } }, marcas).opciones.find((o) => o.id === 'b')!.marcas.length, 0)
  // el eslabón acepta con su cita: la marca se levanta
  const acepta = aceptaMarca('b', 'AT1', { cita: 'Acepto ese margen aunque las ventas bajen.', autor: 'AT1', fecha: '2026-11-24' })
  assert.equal(elige([A, B], { pesos }, marcas, [acepta]).recomendada, 'b')
  // otra persona aceptando por otro eslabón no levanta nada
  assert.equal(elige([A, B], { pesos }, marcas, [aceptaMarca('b', 'A1', { cita: 'yo acepto', autor: 'A1', fecha: '2026-11-24' })]).recomendada, 'a')
})

test('RF-67 en la elección: un piso desconocido bloquea la opción en cualquier escenario', () => {
  const e = elige([A, B], { pesos: { base: 1, malo: 1, bueno: 1 } }, { a: [bajoPiso('A1', null)], b: [bajoPiso('A1', null)] })
  assert.equal(e.recomendada, null)
  assert.match(e.porque, /Ninguna opción se puede recomendar/)
})

test('RF-57 y RF-58: el sistema no elige; la elección se registra con la cita textual de quien decide', () => {
  const e = elige([A, B], { pesos: { base: 1, malo: 1, bueno: 1 } })
  assert.ok(!('elegida' in e), 'elige() recomienda; nunca deja una opción elegida')
  const firma = { cita: 'Me quedo con la que aguanta si las ventas bajan.', autor: 'quien decide', fecha: '2026-11-24' }
  const r = registraEleccion(e, 'a', firma)
  assert.equal(r.tipo, 'eleccion'); assert.equal(r.opcion, 'a'); assert.equal(r.cita, firma.cita)
  assert.match(r.huella, /^[0-9a-f]{16}$/)
  assert.equal(registraEleccion(e, 'a', firma).huella, r.huella, 'misma elección, misma huella')
  assert.notEqual(registraEleccion(e, 'a', { ...firma, cita: 'otra cita' }).huella, r.huella)
  assert.throws(() => registraEleccion(e, 'a', { ...firma, cita: '   ' }), /sin cita textual no hay registro/)
  assert.throws(() => registraEleccion(e, 'zz', firma), /no es una de las opciones presentadas/)
})
