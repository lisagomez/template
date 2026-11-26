/**
 * Enmienda de escenarios de la spec 017 (TAR-23 a TAR-29). Primero la tabla del 2026-11-23 como golden: con la
 * propuesta de la estrategia de hoy (la búsqueda en el base), cuántas partes quedan dentro de la banda en cada
 * escenario. Se fijó ANTES de tocar el motor: los choques no pueden mover un escenario que no los trae.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { lecturaPartes, simula, validaCaso, type Ajustes, type Caso, type Simulacion } from '../dist/index.js'
import { busca, estrategiaEnEscenarios, peorEscenario, tablaEscenarios } from '../dist/estrategia/index.js'
import { caso, DIR_CASOS, rangosDelLaboratorio } from './_casos.ts'
import { invariantes } from './_invariantes.ts'

const rangos = rangosDelLaboratorio()

/** Partes dentro de la banda con unos ajustes, en un escenario. */
export function enBanda(c: Caso, ajustes: Ajustes | undefined, escenario: string): number {
  const L = lecturaPartes(simula(c, { escenario, ajustes }))
  const { min, max } = c.politica.banda
  return L.partes.filter((p) => p.equilibrio >= min && p.equilibrio <= max).length
}

/**
 * Dos cambios desde el 2026-11-23, los dos el 2026-11-25. La tabla sale de la búsqueda con el catálogo del laboratorio:
 * se mueve con el motor y con cada versión firmada del catálogo, y cada cambio queda dicho aquí.
 * - La red dental era 3/6/2. Una parte sin mes de entrada propio entra ahora cuando abre su libro (`entradaDe`), y el
 *   dueño y los especialistas de Norte dejan de contar seis meses de tiempo antes de que la unidad abra. La búsqueda
 *   propone otro sueldo para la directora de Centro (72 mil, no 81 mil) y el multiplicador de IP en 1 (no en 2.25), y la
 *   red queda en 2/7/2: los especialistas de Norte, arriba de la banda en el base y dentro en el conservador.
 * - El catálogo 0.3.0 fija los rangos de mercado con fuente (TAR-11). En el taller, la comisión de origen va de 2 % a
 *   10 %: la de hoy queda en 10 % y no en 12.5 %, y el base pasa de 5 a 4. En la red dental, el contable va de 3 a 7 mil
 *   por empresa (la búsqueda ya no lo sube a 23 mil, que no es un paso de su rejilla) y el arranque de la unidad tiene
 *   piso de 4 %: la red pasa de 2/7/2 a 1/5/1. Ceiba no cambia.
 */
const TABLA_2026_11_23: Record<string, Record<string, number>> = {
  ceiba: { base: 10, conservador: 9, agresivo: 9 },
  'taller-cocinas': { base: 4, conservador: 3, agresivo: 3 },
  'red-dental': { base: 1, conservador: 5, agresivo: 1 },
}

test('TAR-23: la tabla del 2026-11-23 (partes en banda por escenario con la propuesta de hoy) se reproduce', () => {
  for (const [id, esperado] of Object.entries(TABLA_2026_11_23)) {
    const c = caso(id)
    const aj = busca(c, rangos).final.ajustes
    for (const [esc, n] of Object.entries(esperado)) assert.equal(enBanda(c, aj, esc), n, `${id} · ${esc}`)
  }
})

// ── TAR-24: choques y tramos por mes ────────────────────────────────────────────────────────────────────────────

const crudo = (id: string): Record<string, unknown> & { escenarios: Record<string, unknown> } => JSON.parse(readFileSync(join(DIR_CASOS, `${id}.json`), 'utf8'))
const PAREJO = { crec: 1, churn: 1, precio: 1, conv: 1 }
/** El taller con escenarios extra (los del caso se conservan); devuelve el resultado de validarlo. */
const tallerCon = (extra: Record<string, unknown>) => { const x = crudo('taller-cocinas'); x.escenarios = { ...x.escenarios, ...extra }; return validaCaso(x) }
const valido = (r: ReturnType<typeof validaCaso>): Caso => { if (!r.ok) throw new Error(r.problemas.join('; ')); return r.caso }
const MES = '2027-05' // ocho meses después del corte del taller (2026-09)
/** El taller con un escenario más, parejo, que trae estos choques (el tope es de seis escenarios y el taller trae tres). */
const conChoques = (esc: string, choques: unknown[]) => valido(tallerCon({ [esc]: { ...PAREJO, choques } }))
const ch = (tipo: string, resto: Record<string, unknown>) => ({ id: tipo, tipo, mes: MES, motivo: `prueba: ${tipo}`, ...resto })
const TODOS = [
  ch('sale-aliado', { parte: 'A1' }), ch('pide-margen', { parte: 'AT1', pct: 0.25 }), ch('paga-tarde', { pagador: 'constructoras', meses: 2 }),
  ch('pierde-cliente', { segmento: 'CON', pct: 0.5 }), ch('sube-cac', { pct: 1 }),
]

test('TAR-24: un choque fuera de la proyección, mal referido o repetido no corre, y dice qué falta', () => {
  const r = tallerCon({
    malo: { ...PAREJO, choques: [
      { ...ch('sube-cac', { pct: 0.1 }), mes: '2026-09' },
      ch('sale-aliado', { parte: 'AT1' }), { ...ch('pide-margen', { parte: 'C1', pct: 0.1 }), id: 'margen-socio' },
      { ...ch('paga-tarde', { pagador: 'nadie', meses: 1 }) }, ch('pierde-cliente', { segmento: 'XX', pct: 0.2 }),
      { ...ch('sube-cac', { pct: 0.2 }), mes: '2027-06' },
    ] },
  })
  assert.equal(r.ok, false)
  const p = r.ok ? '' : r.problemas.join('\n')
  for (const esperado of ['cae fuera de la proyección', 'el motor modela la salida de un aliado vertical', 'pide margen un aliado o un especialista', '«nadie» no existe', '«XX» no existe', 'id repetido']) assert.match(p, new RegExp(esperado), p)
  assert.equal(tallerCon(Object.fromEntries(['a', 'b', 'c', 'd'].map((k) => [k, PAREJO]))).ok, false, 'siete escenarios pasan del tope')
})

const filasAntes = (sim: Simulacion) => sim.finanzas.filter((f) => f.mes < MES)

test('TAR-24: cada tipo de choque, y todos juntos, cuadran con los invariantes del motor y no tocan los meses anteriores', () => {
  const base = simula(caso('taller-cocinas'), { escenario: 'base' })
  for (const [esc, choques] of [...TODOS.map((x) => [x.tipo, [x]] as const), ['todos', TODOS] as const]) {
    const c = conChoques(esc, [...choques])
    const sim = simula(c, { escenario: esc })
    invariantes(c, `taller/${esc}`, sim)
    assert.deepEqual(filasAntes(sim), filasAntes(base), `${esc}: un choque de ${MES} movió un mes anterior`)
    assert.notDeepEqual(sim.finanzas, base.finanzas, `${esc}: el choque no movió nada`)
  }
})

test('TAR-24: lo que hace cada choque, medido el mes en que entra', () => {
  const base = simula(caso('taller-cocinas'), { escenario: 'base' })
  const corre = (tipo: string) => simula(conChoques(tipo, TODOS.filter((x) => x.tipo === tipo)), { escenario: tipo })
  const de = (s: Simulacion, linea: string) => s.lineas.find((f) => f.mes === MES && f.linea_id === linea)!
  // el aliado se va: los clientes que originaba (35 % de cocinas residenciales) no llegan y deja de cobrar
  const sa = corre('sale-aliado')
  assert.ok(Math.abs(de(sa, 'cocinas-res').nuevos / de(base, 'cocinas-res').nuevos - 0.65) < 0.001)
  const pagosA1 = (s: Simulacion, despues: boolean) => s.pagos.filter((x) => x.participante === 'A1' && (x.mes >= MES) === despues).reduce((a, x) => a + x.monto, 0)
  assert.equal(pagosA1(sa, true), 0); assert.ok(pagosA1(sa, false) > 0 && pagosA1(base, true) > 0)
  const A1 = (s: Simulacion) => lecturaPartes(s).partes.find((x) => x.id === 'A1')!
  assert.ok(A1(sa).vpAporta < A1(base).vpAporta, 'el tiempo del aliado deja de contar al irse')
  // el contador pide 25 % más
  const fee = (s: Simulacion) => s.pagos.find((x) => x.participante === 'AT1' && x.mes === MES && x.concepto === 'fee')!.monto
  assert.ok(Math.abs(fee(corre('pide-margen')) / fee(base) - 1.25) < 1e-3)
  // las constructoras pagan dos meses más tarde lo que se factura desde el choque; lo que ya se debía, igual
  const primerCobro = (s: Simulacion, servicio: string) => s.movimientos.filter((m) => /^cobro_/.test(m.categoria) && m.contraparte === 'constructoras' && m.mesServicio === servicio).map((m) => m.mes).sort()[0]
  const pt = corre('paga-tarde')
  assert.equal(primerCobro(base, MES), '2027-06'); assert.equal(primerCobro(pt, MES), '2027-08')
  assert.equal(primerCobro(pt, '2027-04'), primerCobro(base, '2027-04'))
  // se va el cliente más grande de constructoras: el segmento pierde la mitad de sus clientes
  const r = de(corre('pierde-cliente'), 'cocinas-con').activos / de(base, 'cocinas-con').activos
  assert.ok(r > 0.4 && r < 0.6, `activos ${r.toFixed(3)} del base`)
  // adquirir cuesta el doble (la fila va redondeada al centavo)
  assert.ok(Math.abs(de(corre('sube-cac'), 'cocinas-res').adquisicion / de(base, 'cocinas-res').adquisicion - 2) < 1e-3)
})

test('TAR-24: un escenario sin choques corre exactamente igual que antes', () => {
  const c = valido(tallerCon({ igual: { ...PAREJO, choques: [] } }))
  assert.deepEqual(simula(c, { escenario: 'igual' }).finanzas, simula(c, { escenario: 'base' }).finanzas)
})

// ── TAR-25: evaluación en todos los escenarios y las dos pérdidas ─────────────────────────────────────────────────

const cpuHilo = (): number => { const u = process.threadCpuUsage?.(); return u ? (u.user + u.system) / 1e6 : performance.now() / 1000 }

test('TAR-25: cada opción en cada escenario, con su pérdida de equilibrio y de caja por separado y su peor escenario', () => {
  const c = caso('taller-cocinas')
  // la propuesta de hoy con el catálogo 0.2.0, fija: esta prueba mide la tabla de escenarios, no la búsqueda, que se
  // mueve con cada versión del catálogo (con la 0.3.0 la comisión queda en 10 % y el base en 4 de 5, ver TAR-23)
  const propuesta: Ajustes = { partes: { AT1: { fee: 8000 } }, politica: { comisionOrigenAliado: 0.125 }, multiplicadores: { efectivo: 1 } }
  const t = tablaEscenarios(c, [{ id: 'inicial', nombre: 'Sin palancas', ajustes: {} }, { id: 'hoy', nombre: 'La de hoy', ajustes: propuesta }])
  const hoy = t.find((o) => o.id === 'hoy')!
  assert.deepEqual(hoy.porEscenario.map((x) => x.escenario), Object.keys(c.escenarios), 'RF-44: todos los escenarios, no solo el base')
  assert.deepEqual(hoy.porEscenario.slice(0, 3).map((x) => x.enBanda), [5, 3, 3], 'la tabla del 2026-11-23 con el catálogo 0.2.0')
  const base = hoy.porEscenario[0]!
  assert.equal(base.perdidaEquilibrio, 0, 'todos en banda: sin pérdida de equilibrio')
  for (const x of hoy.porEscenario.slice(1, 3)) assert.ok(x.perdidaEquilibrio > 0)
  // la pérdida de caja es contra la mejor opción del mismo escenario: alguna tiene cero y ninguna es negativa
  for (let i = 0; i < hoy.porEscenario.length; i++) {
    const ps = t.map((o) => o.porEscenario[i]!.perdidaCaja)
    assert.ok(ps.every((p) => p >= 0) && ps.some((p) => p === 0))
  }
  // RF-48: dos números, nunca uno solo que los mezcle
  assert.deepEqual(Object.keys(base).filter((k) => /perdida/i.test(k)).sort(), ['perdidaCaja', 'perdidaEquilibrio'])
  // RF-49: el peor escenario es el de más pérdida de equilibrio, y entre los que cuentan
  const peor = peorEscenario(hoy)
  assert.equal(peor.perdidaEquilibrio, Math.max(...hoy.porEscenario.map((x) => x.perdidaEquilibrio)))
  assert.equal(peorEscenario(hoy, ['base']).escenario, 'base')
  console.log(`  taller, la de hoy: ${hoy.porEscenario.map((x) => `${x.escenario} ${x.enBanda}/${x.partes} (eq ${x.perdidaEquilibrio.toFixed(3)}, caja −${Math.round(x.perdidaCaja).toLocaleString('es-MX')})`).join(' · ')}; peor: ${peor.escenario}`)
})

test('RNF-8: probar cuatro opciones en todos los escenarios de Ceiba tarda menos de 10 s', () => {
  const c = caso('ceiba')
  const propuesta = busca(c, rangos).final.ajustes
  const opciones = [{}, propuesta, { ...propuesta, multiplicadores: { efectivo: 2 } }, { politica: { comisionOrigenAliado: 0.1 } }].map((ajustes, i) => ({ id: `o${i}`, nombre: `opción ${i}`, ajustes }))
  const cpu0 = cpuHilo()
  const t = tablaEscenarios(c, opciones)
  const s = cpuHilo() - cpu0
  console.log(`  Ceiba: ${opciones.length} opciones × ${Object.keys(c.escenarios).length} escenarios en ${s.toFixed(2)} s de CPU del hilo`)
  assert.equal(t.length, 4)
  assert.ok(s < 10, `${s.toFixed(2)} s`)
})

// ── TAR-28: la búsqueda en todos los escenarios ─────────────────────────────────────────────────────────────────

test('TAR-28: con un solo escenario la búsqueda es la de siempre; en varios no sale de los rangos', () => {
  const c = caso('taller-cocinas')
  const hoy = busca(c, rangos)
  assert.equal(hoy.cortada, false); assert.ok(hoy.corridas > 0)
  const esc = ['base', 'conservador', 'agresivo']
  assert.throws(() => busca(c, rangos, 8, { escenarios: Object.keys(c.escenarios), pesos: { base: 0.5, conservador: 0.3, agresivo: 0.2 } }), /faltan los pesos de: sin-estudio/)
  for (const pesos of [null, { base: 0.5, conservador: 0.3, agresivo: 0.2 }]) {
    const r = busca(c, rangos, 8, { escenarios: esc, pesos })
    for (const p of r.pasos) assert.ok(p.a >= p.palanca.min - 1e-9 && p.a <= p.palanca.max + 1e-9, `RF-68: ${p.palanca.id} = ${p.a} fuera de [${p.palanca.min}, ${p.palanca.max}]`)
    assert.ok(r.final.score <= r.inicial.score, 'la búsqueda no empeora su objetivo')
  }
})

test('RNF-10 y RF-69: un corte por presupuesto cae en el mismo lugar dos veces, y la estrategia lo dice', () => {
  const c = caso('taller-cocinas')
  const esc = Object.keys(c.escenarios)
  const a = busca(c, rangos, 8, { escenarios: esc, pesos: null, presupuesto: 60 }), b = busca(c, rangos, 8, { escenarios: esc, pesos: null, presupuesto: 60 })
  assert.equal(a.cortada, true); assert.ok(a.corridas <= 60)
  assert.deepEqual(a.final.ajustes, b.final.ajustes); assert.equal(a.corridas, b.corridas)
  const completa = busca(c, rangos, 8, { escenarios: esc, pesos: null })
  assert.equal(completa.cortada, false); assert.deepEqual(busca(c, rangos, 8, { escenarios: esc, pesos: null }).final.ajustes, completa.final.ajustes)
  const e = estrategiaEnEscenarios(c, rangos, {}, { presupuesto: 60 })
  assert.equal(e.busqueda.cortada, true)
  assert.match(e.avisos.join(' '), /se cortó al llegar a 60 corridas del motor: entrega la mejor opción que encontró y no terminó/)
})

test('RNF-9 y RF-67 con Ceiba: la estrategia en todos los escenarios cabe en 60 s; sin lo que ganan sus aliados en otra parte, no recomienda', () => {
  const c = caso('ceiba')
  const cpu0 = cpuHilo()
  const e = estrategiaEnEscenarios(c, rangos, { pesos: { base: 0.5, conservador: 0.3, agresivo: 0.2 } })
  const s = cpuHilo() - cpu0
  console.log(`  Ceiba: ${e.busqueda.corridas} corridas de búsqueda, ${s.toFixed(1)} s de CPU del hilo en total; ${e.eleccion.opciones.length} opciones a la vista`)
  assert.ok(s < 60, `${s.toFixed(1)} s`)
  assert.equal(e.busqueda.cortada, false)
  assert.ok(e.eleccion.opciones.length >= 2 && e.eleccion.opciones.length <= 3)
  assert.equal(e.eleccion.recomendada, null, 'seis aliados sin alternativa declarada: su piso es desconocido')
  assert.match(e.eleccion.porque, /Ninguna opción se puede recomendar/)
  assert.ok(e.cadena.every((x) => x.piso === 'desconocido'))
})

// ── TAR-29: la falla plantada del taller ────────────────────────────────────────────────────────────────────────

test('TAR-29: la falla plantada del taller cambia la recomendación y la estrategia dice por qué; sin el choque, vuelve a la de hoy', () => {
  const pesos = { base: 0.4, conservador: 0.2, agresivo: 0.2, 'sin-estudio': 0.2 }
  const c = caso('taller-cocinas')
  assert.equal(c.escenarios['sin-estudio']!.choques[0]!.mes, '2027-05', 'ocho meses después del corte')
  const e = estrategiaEnEscenarios(c, rangos, { pesos })
  const rec = e.tabla.find((x) => x.id === e.eleccion.recomendada), hoy = e.tabla.find((x) => x.id === 'hoy')!
  assert.ok(rec && rec.id !== 'hoy' && JSON.stringify(rec.ajustes) !== JSON.stringify(hoy.ajustes), `recomendó ${e.eleccion.recomendada}`)
  assert.match(e.frenteAHoy ?? '', /En sin-estudio \(Falla plantada del laboratorio/)
  console.log(`  ${e.eleccion.porque}\n  ${e.frenteAHoy}`)
  // contraprueba: el mismo taller con el escenario sin choques (igual al base)
  const sinChoque = valido(tallerCon({ 'sin-estudio': { ...PAREJO, choques: [] } }))
  const e2 = estrategiaEnEscenarios(sinChoque, rangos, { pesos })
  assert.equal(e2.eleccion.recomendada, 'hoy'); assert.equal(e2.frenteAHoy, null)
})
