/**
 * TAR-27 y TAR-30: la cadena de valor (spec 017, RF-59 a RF-67) sobre el taller. Sus eslabones fuera de la mesa son el
 * estudio de interiorismo que origina los proyectos residenciales (A1, su palanca es la comisión de origen) y el despacho
 * contable (AT1, su fee). Lo que ganarían en otra parte se siembra aquí: el caso del laboratorio no lo trae.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { entradaDe, lecturaPartes, ord, simula, validaCaso, validaCatalogoRangos, type Caso, type CatalogoRangos } from '../dist/index.js'
import { alternativaDe, eslabonesDe, marcasDe, pisoYTecho, tablaEscenarios, vpAlternativa } from '../dist/estrategia/index.js'
import { DIR_CASOS, caso, rangosDelLaboratorio } from './_casos.ts'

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
/**
 * El catálogo del laboratorio con referencias de mercado de prueba en el giro cocinas: por defecto, 375 por hora para el
 * aliado transversal (con sus 24 horas, 9 mil al mes). La firma se pone aquí: la prueba no depende de la del laboratorio.
 */
const conReferencia = (firmado: boolean, referencias: Record<string, unknown> = { aliado_transversal: { porHora: 375, fuente: 'tabulador de prueba', fecha: '2026-11-24' } }): CatalogoRangos => {
  const x = structuredClone(rangos) as unknown as Record<string, unknown> & { giros: Record<string, Record<string, unknown>>; firma: unknown }
  x.giros.cocinas!.referencias = referencias
  x.firma = firmado ? { nombre: 'prueba', fecha: '2026-11-24' } : null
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

test('la palanca propia sigue la prioridad, y la que no está en ella va al final (no al principio)', () => {
  const palanca = (id: string) => Object.fromEntries(eslabonesDe(caso(id), rangos).map((e) => [e.id, e.palanca?.id ?? null]))
  // el sueldo de director lo paga la unidad del propio franquiciatario: su palanca es la regalía que paga a la red
  assert.deepEqual(palanca('red-dental'), { F1: 'regalia-u-zapopan', F2: 'regalia-u-centro', F3: 'regalia-u-norte', 'E-ZAP': 'hon-E-ZAP', 'E-CEN': 'hon-E-CEN', 'E-NOR': 'hon-E-NOR', AT1: 'fee-AT1' })
  // un aliado vertical cobra su rev share, no el factor de JV; un transversal, su fee, no su tope mensual
  assert.deepEqual(palanca('ceiba'), { P05: 'rs-V1', P06: 'rs-V2', P07: 'rs-V3', P08: 'fee-P08', P09: 'fee-P09', P10: 'fee-P10' })
})

test('RF-62 y RF-63: en lo que paga el eslabón (la regalía de su unidad), el piso de su margen es el valor MÁS ALTO que acepta', () => {
  const red = (mensual: number) => {
    const x = JSON.parse(readFileSync(join(DIR_CASOS, 'red-dental.json'), 'utf8')) as { partes: Record<string, unknown>[] }
    x.partes.find((p) => p.id === 'F1')!.alternativa = { mensual, fuente: 'dato de prueba' }
    const r = validaCaso(x)
    if (!r.ok) throw new Error(r.problemas.join('; '))
    return r.caso
  }
  const piso = (mensual: number) => { const c = red(mensual); const e = eslabonesDe(c, rangos).find((x) => x.id === 'F1')!; return { e, r: pisoYTecho(c, {}, e, Object.keys(c.escenarios)) } }
  const { e, r } = piso(10000)
  assert.equal(e.palanca?.tipo, 'regalia-unidad')
  assert.equal(r.viable, true)
  // con una alternativa baja, aun con la regalía más alta del rango gana más que en otra parte
  assert.deepEqual(r.piso, { valor: e.palanca!.max, escenario: 'base' })
  assert.ok(r.techo && r.techo.valor < e.palanca!.max, 'el techo de su margen es la regalía más baja que aguanta la deuda')
  assert.match(r.texto, /puede ir de .* \(techo de su margen, .*\) a 10 % \(piso de su margen, base\); hoy es 6\.0 %/)
  const nv = piso(500000).r
  assert.equal(nv.viable, false); assert.equal(nv.piso, null); assert.match(nv.texto, /ni con el mínimo de su rango gana/)
})

test('RF-60 y RF-61 (TAR-30): manda la entrevista con su fuente; si no, la referencia del catálogo FIRMADO, dicha como referencia', () => {
  const c = taller({ A1: alt(10000), AT1: { alternativa: undefined } })
  const p = (id: string) => c.partes.find((x) => x.id === id)!
  assert.deepEqual(alternativaDe(c, p('A1'), conReferencia(true)), { mensual: 10000, capital: 0, origen: 'entrevista', fuente: 'dato del caso ficticio (prueba)' })
  const ref = alternativaDe(c, p('AT1'), conReferencia(true))!
  assert.equal(ref.origen, 'catalogo'); assert.equal(ref.mensual, 9000); assert.equal(ref.capital, 0)
  assert.match(ref.fuente, new RegExp(`referencia de mercado del catálogo ${rangos.version.replace(/\./g, '\\.')} \\(375 por hora × 24 horas al mes\\): tabulador de prueba`))
  assert.equal(alternativaDe(c, p('AT1'), conReferencia(false)), null, 'una referencia sin la firma del laboratorio no se presenta como mercado')
  assert.equal(alternativaDe(c, p('AT1'), rangos), null, 'el catálogo del laboratorio no trae referencias de cocinas')
  assert.ok(validaCatalogoRangos(JSON.parse(readFileSync(join(DIR_CASOS, '..', 'rangos.json'), 'utf8'))).ok, 'el catálogo del laboratorio vale con el esquema')
})

test('TAR-30: la referencia va por hora de aporte, así que escala con las horas del eslabón', () => {
  const cat = conReferencia(true)
  const at1 = (horasMes: number) => { const c = taller({ AT1: { alternativa: undefined, horasMes } }); return alternativaDe(c, c.partes.find((x) => x.id === 'AT1')!, cat)! }
  assert.equal(at1(24).mensual, 9000); assert.equal(at1(48).mensual, 18000, 'el doble de horas, el doble de lo que ganaría')
  assert.equal(at1(0).mensual, 0)
})

test('TAR-30: el capital que el eslabón todavía no pone rinde la tasa sin riesgo y vuelve al final de su ventana', () => {
  const cat = conReferencia(true, { aliado_vertical: { porHora: 500, tasaCapital: 0.06, fuente: 'tasa de prueba', fecha: '2026-11-24' } })
  // entra el mes siguiente al corte (2026-09): su dinero todavía no está en el taller
  const c = taller({ A1: { alternativa: undefined, efectivo: 120000, desde: '2026-10' } })
  const a1 = c.partes.find((x) => x.id === 'A1')!
  const alt = alternativaDe(c, a1, cat)!
  assert.equal(alt.mensual, 500 * 16 + 120000 * 0.06 / 12); assert.equal(alt.capital, 120000)
  assert.match(alt.fuente, /500 por hora × 16 horas al mes, más 6 % anual sobre 120,000 de capital, que vuelve al final/)
  // a mano: del mes siguiente al corte (2026-10) al fin (2031-12) son 63 meses; el capital vuelve en el último
  const m = Math.pow(1 + c.politica.wacc, 1 / 12) - 1
  let esperado = 120000 / Math.pow(1 + m, 62)
  for (let i = 0; i < 63; i++) esperado += alt.mensual / Math.pow(1 + m, i)
  assert.ok(Math.abs(vpAlternativa(c, a1, alt) - esperado) < 1e-6, `${vpAlternativa(c, a1, alt)} contra ${esperado}`)
  // si se va antes, el capital vuelve el mes anterior a su salida
  const sale = taller({ A1: { alternativa: undefined, efectivo: 120000, desde: '2026-10', hasta: '2027-10' } })
  let corto = 120000 / Math.pow(1 + m, 11)
  for (let i = 0; i < 12; i++) corto += alt.mensual / Math.pow(1 + m, i)
  assert.ok(Math.abs(vpAlternativa(sale, sale.partes.find((x) => x.id === 'A1')!, alt) - corto) < 1e-6)
  // sin capital no hay nada que devolver, aunque la referencia traiga la tasa
  const sinCapital = alternativaDe(c, { ...a1, efectivo: 0 }, cat)!
  assert.equal(sinCapital.capital, 0); assert.equal(sinCapital.mensual, 8000); assert.doesNotMatch(sinCapital.fuente, /capital/)
  // quien ya metió su dinero (está desde antes del corte) no puede llevárselo a CETES: su capital no cuenta, y se dice
  const yaInvirtio = taller({ A1: { alternativa: undefined, efectivo: 120000 } })
  const ya = alternativaDe(yaInvirtio, yaInvirtio.partes.find((x) => x.id === 'A1')!, cat)!
  assert.equal(ya.capital, 0); assert.equal(ya.mensual, 8000); assert.match(ya.fuente, /su capital \(120,000\) ya está invertido y no cuenta/)
})

test('TAR-30: el catálogo firmado del laboratorio trae las referencias dentales, y el contable de la red sigue sin ella', () => {
  assert.ok(rangos.firma, 'la versión con las referencias la firma el laboratorio')
  const ref = rangos.giros.dental!.referencias
  assert.equal(ref.especialista?.porHora, 169.9); assert.equal(ref.franquiciatario?.porHora, 123.56); assert.equal(ref.franquiciatario?.tasaCapital, 0.062)
  const r = validaCaso(JSON.parse(readFileSync(join(DIR_CASOS, 'red-dental.json'), 'utf8')))
  if (!r.ok) throw new Error(r.problemas.join('; '))
  const es = Object.fromEntries(eslabonesDe(r.caso, rangos).map((e) => [e.id, e.alternativa]))
  assert.equal(es['E-ZAP']?.mensual, 169.9 * 640); assert.equal(es['E-NOR']?.mensual, 169.9 * 400)
  // Zapopan y Centro ya operan: su capital ya está invertido. Norte abre en 2027-05: el suyo todavía puede ir a CETES
  assert.equal(es.F1?.mensual, 123.56 * 180); assert.equal(es.F1?.capital, 0); assert.equal(es.F2?.capital, 0)
  assert.equal(es.F3?.mensual, 123.56 * 180 + 3200000 * 0.062 / 12); assert.equal(es.F3?.capital, 3200000)
  assert.equal(es.AT1, null, 'los aliados transversales no tienen referencia: su piso lo trae la entrevista')
})

test('una parte sin mes de entrada propio entra cuando abre su libro: antes no cuentan su tiempo ni su alternativa', () => {
  // Norte abre en 2027-05 y ni su dueño (F3) ni sus especialistas (E-NOR) traen mes propio. El motor ya no les pagaba
  // nada antes de la apertura, pero su tiempo y lo que ganarían en otra parte contaban desde el corte (2026-11-25).
  const crudo: Crudo = JSON.parse(readFileSync(join(DIR_CASOS, 'red-dental.json'), 'utf8'))
  const con = (f: (p: Record<string, unknown>) => Record<string, unknown>): Caso => {
    const r = validaCaso({ ...crudo, partes: crudo.partes.map(f) })
    if (!r.ok) throw new Error(r.problemas.join('; '))
    return r.caso
  }
  const implicito = con((p) => p), explicito = con((p) => (p.libro === 'u-norte' ? { ...p, desde: '2027-05' } : p))
  const antesDeAbrir = con((p) => (p.id === 'F3' ? { ...p, desde: '2027-01' } : p))
  const parte = (c: Caso, id: string) => c.partes.find((p) => p.id === id)!
  assert.equal(entradaDe(implicito, parte(implicito, 'F3')), '2027-05'); assert.equal(entradaDe(implicito, parte(implicito, 'E-NOR')), '2027-05')
  assert.equal(entradaDe(implicito, parte(implicito, 'F1')), undefined, 'Zapopan ya opera: participa desde antes del corte')
  assert.equal(entradaDe(antesDeAbrir, parte(antesDeAbrir, 'F3')), '2027-01', 'un mes propio anterior a la apertura vale: es quien trabaja en abrirla')
  // sin mes propio da lo mismo que con el de la apertura, en la lectura de todas las partes y en la alternativa
  const lee = (c: Caso) => lecturaPartes(simula(c)).partes.map((p) => [p.id, p.vpAporta, p.equilibrio, p.banda])
  assert.deepEqual(lee(implicito), lee(explicito))
  const f3 = parte(implicito, 'F3'), tasaMes = Math.pow(1 + implicito.politica.wacc, 1 / 12) - 1, t0 = ord(implicito.corte) + 1
  let tiempo = 0
  for (let i = ord('2027-05'); i <= ord(implicito.fin); i++) tiempo += f3.tarifa * (f3.horasMes / 180) / Math.pow(1 + tasaMes, i - t0)
  const vpAporta = lecturaPartes(simula(implicito)).partes.find((p) => p.id === 'F3')!.vpAporta
  assert.ok(Math.abs(vpAporta - (f3.efectivo + f3.ip + f3.red + tiempo)) < 0.01, `su tiempo cuenta desde la apertura: ${vpAporta}`)
  const alternativa = (c: Caso) => vpAlternativa(c, parte(c, 'F3'), eslabonesDe(c, rangos).find((e) => e.id === 'F3')!.alternativa!)
  assert.equal(alternativa(implicito), alternativa(explicito))
  assert.ok(alternativa(antesDeAbrir) > alternativa(implicito), 'con su mes propio, cuenta los meses antes de la apertura')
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
