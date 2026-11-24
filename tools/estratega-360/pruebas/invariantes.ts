/**
 * Lazo L3 «invariantes del motor», para TODO caso del laboratorio (el tercero incluido, sin tocar esta prueba):
 * balance cuadrado cada mes de cada libro, caja = caja anterior + movimientos (tolerancia cero), FCO directo = FCO
 * indirecto, identidad de cobro, intercompañía que suma cero, fondo restringido ≥ 0, meses reales iguales entre
 * corridas, misma semilla = mismo resultado y una corrida en menos de 50 ms.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { simula, type Simulacion } from '../dist/index.js'
import { caso, casos, corridas } from './_casos.ts'
import { invariantes } from './_invariantes.ts'

for (const id of casos()) {
  test(`${id}: invariantes en cada corrida`, () => {
    const c = caso(id)
    for (const { nombre, sim } of corridas(c)) {
      invariantes(c, nombre, sim)
    }
  })

  test(`${id}: los meses reales no cambian con los términos ni con el escenario`, () => {
    const c = caso(id)
    // palancas de todo tipo, intercompañía incluida: ninguna puede mover un mes real
    const aj = {
      ...(c.propuestaReferencia?.ajustes ?? {}), politica: { payout: 0.1, comisionOrigenAliado: 0.05, cargaSocios: 1.3, dpo: 5 },
      intercompania: Object.fromEntries(c.intercompania.map((i) => [i.id, { pct: Math.min(1, i.pct * 1.5), monto: i.monto * 1.5 }])),
      partes: Object.fromEntries(c.partes.map((p) => [p.id, { honorarioPct: Math.min(1, p.honorarioPct * 1.2), fee: p.fee * 1.3 }])),
    }
    const a = simula(c, {}), b = simula(c, { escenario: Object.keys(c.escenarios).at(-1)!, ajustes: aj })
    const reales = (s: Simulacion) => s.finanzas.filter((f) => f.tipo === 'real').map((f) => [f.mes, f.libro, f.ingresos, f.ebitda, f.cxc].join('|'))
    assert.deepEqual(reales(a), reales(b))
  })

  test(`${id}: misma semilla, mismo resultado; menos de 50 ms por corrida`, () => {
    const c = caso(id)
    assert.deepEqual(simula(c, {}).finanzas, simula(c, {}).finanzas)
    // la corrida más rápida de 15: lo que cuesta el motor sin el ruido del planificador (el validate corre todas las
    // suites a la vez en pocos núcleos y una mediana ahí mide la máquina, no el motor; medido: 57 ms de mediana bajo carga)
    const ms: number[] = []
    for (let i = 0; i < 15; i++) { const t = performance.now(); simula(c, {}); ms.push(performance.now() - t) }
    ms.sort((x, y) => x - y)
    assert.ok(ms[0]! < 50, `la corrida más rápida tardó ${ms[0]!.toFixed(1)} ms (mediana ${ms[7]!.toFixed(1)} ms)`)
  })
}
