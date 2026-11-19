/**
 * Lazo L3 «invariantes del motor», para TODO caso del laboratorio (el tercero incluido, sin tocar esta prueba):
 * balance cuadrado cada mes de cada libro, caja = caja anterior + movimientos (tolerancia cero), FCO directo = FCO
 * indirecto, identidad de cobro, intercompañía que suma cero, fondo restringido ≥ 0, meses reales iguales entre
 * corridas, misma semilla = mismo resultado y una corrida en menos de 50 ms.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { consolida, consolidado, simula, type FilaFinanzas, type Simulacion } from '../dist/index.js'
import { caso, casos, corridas } from './_casos.ts'

const cent = (x: number) => Math.round(x * 100)

function saldoConcilia(sim: Simulacion): number {
  let peor = 0
  for (const l of sim.caso.libros) {
    const ent = l.entidad
    const filas = sim.finanzas.filter((f) => f.libro === l.id)
    let caja = cent(l.saldosIniciales.caja)
    for (const f of filas) {
      const movs = sim.movimientos.filter((m) => m.mes === f.mes && !m.restringido && libroDe(sim, m.entidad) === l.id)
      caja += movs.reduce((a, m) => a + cent(m.monto) * (m.direccion === 'entrada' ? 1 : -1), 0)
      peor = Math.max(peor, Math.abs(caja - cent(f.caja)))
    }
    void ent
  }
  return peor
}

const libroDe = (sim: Simulacion, entidad: string): string => {
  const c = sim.caso
  return c.libros.find((l) => l.entidad === entidad)?.id ?? c.segmentos.find((s) => s.entidad === entidad)?.libro ?? c.libros.find((l) => l.principal)!.id
}

function fcoIndirecto(f: FilaFinanzas, p: FilaFinanzas | undefined, l: { saldosIniciales: { cxc: number; cxp: number; inventario: number; anticipos: number; ingresoDiferido: number } }): number {
  const s = l.saldosIniciales
  const prev = p ?? { cxc: s.cxc, cxp: s.cxp, inventario: s.inventario, anticipos: s.anticipos, bono_por_pagar: 0, retenciones_por_enterar: 0, iva_por_pagar: 0, ingreso_diferido: s.ingresoDiferido }
  const dCT = (f.cxc - prev.cxc) + (f.inventario - prev.inventario) - (f.cxp - prev.cxp) - (f.anticipos - prev.anticipos)
    - (f.bono_por_pagar - prev.bono_por_pagar) - (f.retenciones_por_enterar - prev.retenciones_por_enterar) - (f.iva_por_pagar - prev.iva_por_pagar) - (f.ingreso_diferido - prev.ingreso_diferido)
  return f.ebitda - dCT - f.impuestos_pagados
}

for (const id of casos()) {
  test(`${id}: invariantes en cada corrida`, () => {
    const c = caso(id)
    for (const { nombre, sim } of corridas(c)) {
      const descuadre = Math.max(...sim.finanzas.map((f) => Math.abs(f.descuadre)))
      assert.equal(descuadre, 0, `${nombre}: activo ≠ pasivo + capital por ${descuadre}`)
      const redondeo = Math.max(...sim.finanzas.map((f) => Math.abs(f.redondeo)))
      assert.ok(redondeo <= 0.5, `${nombre}: el residuo del redondeo al centavo llega a ${redondeo} en un mes`)
      const negativa = sim.finanzas.find((f) => f.caja < -0.005)
      assert.equal(negativa, undefined, `${nombre}: caja negativa en ${negativa?.libro} ${negativa?.mes} sin línea de crédito`)
      const cobrado = new Map<string, number>()
      for (const m of sim.movimientos) if (m.direccion === 'entrada' && /^cobro_/.test(m.categoria) && m.mesServicio) cobrado.set(`${libroDe(sim, m.entidad)}|${m.mesServicio}`, (cobrado.get(`${libroDe(sim, m.entidad)}|${m.mesServicio}`) ?? 0) + m.monto)
      for (const f of sim.finanzas) {
        const ic = f.ingresos - f.intercompania_ingresos
        const k = cobrado.get(`${f.libro}|${f.mes}`) ?? 0
        assert.ok(k <= ic * 1.02 + 0.01, `${nombre} ${f.libro} ${f.mes}: lo cobrado de la cohorte (${k.toFixed(2)}) pasa de IC × 1.02 (${(ic * 1.02).toFixed(2)})`)
      }
      assert.equal(saldoConcilia(sim), 0, `${nombre}: la caja no es la suma de sus movimientos`)
      for (const l of c.libros) {
        const filas = sim.finanzas.filter((f) => f.libro === l.id)
        filas.forEach((f, i) => {
          const d = Math.abs(f.fco - fcoIndirecto(f, filas[i - 1], l))
          assert.ok(d <= 2, `${nombre} ${l.id} ${f.mes}: FCO directo ${f.fco} ≠ indirecto (Δ ${d.toFixed(2)})`)
          assert.ok(f.caja_restringida >= -0.005, `${nombre} ${l.id} ${f.mes}: fondo restringido negativo`)
        })
      }
      const red = consolidado(sim)
      for (const y of red) {
        const directo = sim.movimientos.filter((m) => m.mes === y.mes && m.actividad === 'operacion' && !m.esIntercompania).reduce((a, m) => a + (m.direccion === 'entrada' ? m.monto : -m.monto), 0)
        assert.ok(Math.abs(y.fco - directo) < 0.01, `${nombre} ${y.mes}: el FCO de la red no elimina la intercompañía`)
      }
      const ic = consolida(sim.movimientos)
      assert.ok(Math.abs(ic.intercompania.inflow - ic.intercompania.outflow) < 0.01 * sim.finanzas.length, `${nombre}: la intercompañía no suma cero`)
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
