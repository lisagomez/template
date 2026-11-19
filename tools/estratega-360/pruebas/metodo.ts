/**
 * Lazo L2 «identidades de cuentas»: los puentes del método son identidades, no estimaciones. Se prueban con el
 * ejemplo de la fuente (Zapopan, octubre de 2026) y con casos sembrados al azar: si una identidad no cierra en
 * un caso cualquiera, la fórmula está mal escrita.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  cashOnCash, cicloConversion, cobranzaEsperada, cobrosAplicados, cobrosOperativos, consolida, deltaCapitalTrabajo,
  ebitdaDevengado, estadoDelMes, flujoOperativo, pagosOperativos, porActividad, type InsumosMes, type Movimiento,
} from '../dist/index.js'

const peso = (x: number) => Math.round(x)

// Fuente: docs/goals/estratega-360-fuentes/cash-inflow-outflow-formula.md §9 (supuestos ilustrativos de la fuente).
// La fuente presenta cada partida en pesos enteros y suma las partidas ya redondeadas; aquí igual.
const zapopan = (redondea: (x: number) => number): InsumosMes => {
  const IC = 866162
  const castigos = redondea(IC * 0.012)
  const base = IC - castigos - 41500
  return {
    ic: IC, castigos, dCxc: 41500, dAnticipos: 18000,
    // honorarios 28 % de lo cobrado aplicado + laboratorio + insumos
    costoAtencion: redondea(base * 0.28) + 60600 + 43300,
    // renta, nómina, mkt local, regalía 6 %, fondo 2 %, fee tecnológico, otros
    opex: 85000 + 150000 + 30000 + redondea(base * 0.06) + redondea(base * 0.02) + 9500 + 35000,
    dCxp: 12000, dInventario: 6000, dPrepagos: 0, impuestosPagados: 15000, capexMantenimiento: 15000, servicioDeuda: 20000,
  }
}
const ZAPOPAN = zapopan(peso)

test('golden de la fuente: Zapopan oct-2026 al peso', () => {
  const e = estadoDelMes(ZAPOPAN)
  const fila = {
    ic: peso(e.ic), castigos: peso(e.castigos), ciOperativo: peso(e.ciOperativo), baseRegalias: peso(e.cobrosAplicados),
    costoAtencion: peso(e.costoAtencion), opex: peso(e.opex), ebitda: peso(e.ebitdaDevengado), fco: peso(e.fco),
    coOperativo: peso(e.coOperativo), fcoDirecto: peso(e.fcoDirecto), fcl: peso(e.fcl), ebitdaViejo: peso(e.ebitdaCajaMezclada),
  }
  assert.deepEqual(fila, {
    ic: 866162, castigos: 10394, ciOperativo: 832268, baseRegalias: 814268, costoAtencion: 331895, opex: 374641,
    ebitda: 149232, fco: 116732, coOperativo: 715536, fcoDirecto: 116732, fcl: 81732, ebitdaViejo: 125732,
  })
  assert.equal((e.ciOperativo / e.ic * 100).toFixed(1), '96.1')
  assert.equal((e.margenEbitdaSobreIc * 100).toFixed(1), '17.2')
  // el delta de la fórmula vieja: un anticipo contado como ingreso y lo que sigue en CxC
  assert.equal(peso(e.ebitdaDevengado - e.ebitdaCajaMezclada), 41500 - 18000)
})

test('sin redondear partidas: solo cambia el redondeo de la media unidad, no el método', () => {
  const e = estadoDelMes(zapopan((x) => x))
  assert.equal(e.coOperativo.toFixed(2), '715536.50') // la fuente: 715,536 (suma de partidas en pesos)
  assert.equal(peso(e.fco), 116732)
  assert.equal(peso(e.fcl), 81732)
  assert.equal(peso(e.ebitdaDevengado), 149232)
})

function aleatorio(semilla: number) {
  let a = semilla >>> 0
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

test('las identidades cierran en 500 casos sembrados', () => {
  const r = aleatorio(17)
  const v = (m: number) => (r() - 0.3) * m
  for (let i = 0; i < 500; i++) {
    const x: InsumosMes = {
      ic: r() * 2e6, castigos: r() * 3e4, dCxc: v(1e5), dAnticipos: v(5e4), costoAtencion: r() * 6e5, opex: r() * 5e5,
      dCxp: v(4e4), dInventario: v(2e4), dPrepagos: v(1e4), impuestosPagados: r() * 3e4, capexMantenimiento: r() * 4e4, servicioDeuda: r() * 4e4,
    }
    // FCO indirecto = FCO directo (CI operativo − CO operativo)
    assert.ok(Math.abs(flujoOperativo(x) - (cobrosOperativos(x) - pagosOperativos(x))) < 1e-6)
    // cobros = cobros aplicados + ΔAnticipos
    assert.ok(Math.abs(cobrosOperativos(x) - cobrosAplicados(x) - x.dAnticipos) < 1e-6)
    // EBITDA − FCO = ΔCT + impuestos
    assert.ok(Math.abs(ebitdaDevengado(x) - flujoOperativo(x) - deltaCapitalTrabajo(x) - x.impuestosPagados) < 1e-6)
  }
})

test('cobranza por curva: lo cobrado de una cohorte converge a IC × (1 − denegación)', () => {
  const curva = [0.1, 0.5, 0.3, 0.1]
  const ic = [100000, 0, 0, 0, 0, 0]
  const cobrado = ic.map((_, t) => cobranzaEsperada(ic, curva, 0.03, t)).reduce((a, b) => a + b, 0)
  assert.ok(Math.abs(cobrado - 97000) < 1e-6)
  assert.equal(cicloConversion(45, 30, 20), 55)
  assert.equal(cashOnCash([1, 2], 10), null)
  assert.ok(Math.abs((cashOnCash(Array(12).fill(10000), 1e6) ?? 0) - 0.12) < 1e-12)
})

const mov = (p: Partial<Movimiento>): Movimiento => ({
  mes: '2026-10', mesServicio: null, entidad: 'U1', direccion: 'salida', actividad: 'operacion', actividadNif: 'operacion',
  categoria: 'otro', contraparte: 'x', contraparteTipo: 'proveedor', esIntercompania: false, esAnticipoNoAplicado: false,
  restringido: false, monto: 0, ...p,
})

test('consolidación: la regalía es outflow de la unidad, inflow de la holding y desaparece en la red', () => {
  const xs = [
    mov({ entidad: 'U1', direccion: 'entrada', categoria: 'cobro_paciente', contraparteTipo: 'paciente', monto: 800000 }),
    mov({ entidad: 'U1', categoria: 'regalia', contraparte: 'HQ', contraparteTipo: 'intercompania', esIntercompania: true, monto: 48000 }),
    mov({ entidad: 'HQ', direccion: 'entrada', categoria: 'regalia', contraparte: 'U1', contraparteTipo: 'intercompania', esIntercompania: true, monto: 48000 }),
    mov({ entidad: 'HQ', categoria: 'gasto_fondo_medios', contraparteTipo: 'medios', monto: 15000 }),
    mov({ entidad: 'U1', categoria: 'renta', actividadNif: 'financiamiento', monto: 85000 }),
  ]
  const c = consolida(xs)
  assert.equal(c.intercompania.inflow, c.intercompania.outflow)
  assert.equal(c.red.inflow, 800000)
  assert.equal(c.red.outflow, 15000 + 85000)
  assert.equal(c.sinEliminar.neto, c.red.neto)
  assert.equal(porActividad(xs, 'gerencial').financiamiento.outflow, 0)
  assert.equal(porActividad(xs, 'nif').financiamiento.outflow, 85000)
})
