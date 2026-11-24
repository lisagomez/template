/**
 * TAR-27 y TAR-30: la cadena de valor (spec 017, RF-59 a RF-67) sobre el taller. Sus eslabones fuera de la mesa son el
 * estudio de interiorismo que origina los proyectos residenciales (A1, su palanca es la comisión de origen) y el despacho
 * contable (AT1, su fee). Lo que ganarían en otra parte se siembra aquí: el caso del laboratorio no lo trae.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { validaCaso, validaCatalogoRangos, type Caso, type CatalogoRangos } from '../dist/index.js'
import { alternativaDe, eslabonesDe, marcasDe, pisoYTecho, tablaEscenarios } from '../dist/estrategia/index.js'
import { DIR_CASOS, rangosDelLaboratorio } from './_casos.ts'

const rangos = rangosDelLaboratorio()
type Crudo = Record<string, unknown> & { partes: Record<string, unknown>[]; escenarios: Record<string, unknown> }
/** El taller con cambios a sus partes (por id) y escenarios extra. */
function taller(partes: Record<string, Record<string, unknown>> = {}, escenarios: Record<string, unknown> = {}): Caso {
  const x: Crudo = JSON.parse(readFileSync(join(DIR_CASOS, 'taller-cocinas.json'), 'utf8'))
  x.partes = x.partes.map((p) => ({ ...p, ...(partes[p.id as string] ?? {}) }))
  x.escenarios = { ...x.escenarios, ...escenarios }
  const r = validaCaso(x)
  if (!r.ok) throw new Error(r.problemas.join('; '))
  return r.caso
}
const alt = (mensual: number) => ({ alternativa: { mensual, fuente: 'dato del caso ficticio (prueba)' } })
const inicial = (c: Caso) => tablaEscenarios(c, [{ id: 'inicial', nombre: 'Sin palancas', ajustes: {} }])
/** El catálogo del laboratorio con una referencia de mercado para el aliado transversal del giro cocinas. */
const conReferencia = (firmado: boolean): CatalogoRangos => {
  const x = structuredClone(rangos) as unknown as Record<string, unknown> & { giros: Record<string, Record<string, unknown>>; firma: unknown }
  x.giros.cocinas!.referencias = { aliado_transversal: { mensual: 9000, fuente: 'tabulador de prueba', fecha: '2026-11-24' } }
  if (!firmado) x.firma = null
  const r = validaCatalogoRangos(x)
  if (!r.ok) throw new Error(r.problemas.join('; '))
  return r.catalogo
}

test('RF-59: los eslabones son las partes fuera de la mesa; el caso puede declarar quién está en ella', () => {
  assert.deepEqual(eslabonesDe(taller(), rangos).map((e) => e.id), ['A1', 'AT1'], 'los socios están en la mesa')
  assert.deepEqual(eslabonesDe(taller({ A1: { enLaMesa: true }, C3: { enLaMesa: false } }), rangos).map((e) => e.id), ['C3', 'AT1'])
  const [a1, at1] = eslabonesDe(taller(), rangos)
  assert.equal(a1!.palanca?.id, 'com-origen'); assert.equal(at1!.palanca?.id, 'fee-AT1')
})

test('RF-60 y RF-61 (TAR-30): manda la entrevista con su fuente; si no, la referencia del catálogo FIRMADO, dicha como referencia', () => {
  const c = taller({ A1: alt(10000), AT1: { alternativa: undefined } })
  const p = (id: string) => c.partes.find((x) => x.id === id)!
  assert.deepEqual(alternativaDe(c, p('A1'), conReferencia(true)), { mensual: 10000, origen: 'entrevista', fuente: 'dato del caso ficticio (prueba)' })
  const ref = alternativaDe(c, p('AT1'), conReferencia(true))!
  assert.equal(ref.origen, 'catalogo'); assert.equal(ref.mensual, 9000); assert.match(ref.fuente, /referencia de mercado del catálogo 0\.1\.1/)
  assert.equal(alternativaDe(c, p('AT1'), conReferencia(false)), null, 'una referencia sin la firma del laboratorio no se presenta como mercado')
  assert.equal(alternativaDe(c, p('AT1'), rangos), null, 'el catálogo firmado de hoy no trae referencias')
  assert.ok(validaCatalogoRangos(JSON.parse(readFileSync(join(DIR_CASOS, '..', 'rangos.json'), 'utf8'))).ok, 'el catálogo firmado sigue valiendo con el esquema nuevo')
})

test('RF-65 y RF-67: marca bajo el piso por escenario; sin lo que ganaría en otra parte, el piso es desconocido en todos', () => {
  // A1 recibe (VP) 913 mil en el base y 655 mil en el conservador; 20 mil al mes en otra parte son ~817 mil
  const holgado = marcasDe(taller({ A1: alt(10000), AT1: alt(8000) }), inicial(taller({ A1: alt(10000), AT1: alt(8000) })), rangos)
  assert.deepEqual(holgado, {}, 'con alternativas bajas, nadie queda bajo su piso')
  const c = taller({ A1: alt(20000), AT1: alt(8000) })
  const m = marcasDe(c, inicial(c), rangos).inicial!
  assert.deepEqual(m.map((x) => `${x.eslabon}:${x.escenario}:${x.motivo}`), ['A1:conservador:bajo-piso'])
  assert.match(m[0]!.texto, /Estudio Nogal Interiorismo queda debajo de su piso en conservador/)
  const sinDato = { A1: alt(10000), AT1: { alternativa: undefined } }
  const sin = marcasDe(taller(sinDato), inicial(taller(sinDato)), rangos).inicial!
  assert.deepEqual(sin.map((x) => `${x.eslabon}:${x.escenario}:${x.motivo}`), ['AT1:null:piso-desconocido'])
})

test('si el eslabón se va en un escenario, ahí su piso no aplica: su salida ES el choque', () => {
  const sale = { pierde: { crec: 1, churn: 1, precio: 1, conv: 1, choques: [{ id: 'nogal', tipo: 'sale-aliado', mes: '2027-05', parte: 'A1', motivo: 'prueba' }] } }
  const c = taller({ A1: alt(10000), AT1: alt(8000) }, sale)
  assert.ok(!(marcasDe(c, inicial(c), rangos).inicial ?? []).some((x) => x.escenario === 'pierde'))
})

test('RF-62 a RF-64: piso y techo sobre la palanca propia, en el peor escenario; y cuándo la cadena no es viable', () => {
  const esc = ['base', 'conservador', 'agresivo']
  const c = taller({ A1: alt(20000), AT1: alt(8000) })
  const [a1, at1] = eslabonesDe(c, rangos)
  const pa = pisoYTecho(c, {}, a1!, esc)
  assert.ok(typeof pa.piso === 'object' && pa.piso !== null && pa.piso.valor > 0.08, 'con 8 % no alcanza en el conservador: el piso sube')
  assert.equal(pa.piso.escenario, 'conservador')
  assert.ok(pa.techo && pa.viable === (pa.piso.valor <= pa.techo.valor))
  const pt = pisoYTecho(c, {}, at1!, esc)
  assert.ok(typeof pt.piso === 'object' && pt.piso !== null && pt.piso.valor < 12000 && pt.viable === true, pt.texto)
  console.log(`  ${pa.texto}\n  ${pt.texto}`)
  // ni con el máximo de su rango (19 200 al mes) gana lo que ganaría en otra parte: no es viable
  const caro = taller({ AT1: alt(40000) })
  const nv = pisoYTecho(caro, {}, eslabonesDe(caro, rangos).find((e) => e.id === 'AT1')!, esc)
  assert.equal(nv.piso, null); assert.equal(nv.viable, false); assert.match(nv.texto, /no es viable como está diseñada/)
  // sin el dato, desconocido
  const sinDato = taller({ AT1: { alternativa: undefined } })
  assert.equal(pisoYTecho(sinDato, {}, eslabonesDe(sinDato, rangos).find((e) => e.id === 'AT1')!, esc).piso, 'desconocido')
})
