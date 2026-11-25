/**
 * Los invariantes del motor (lazo L3) como función: los corre la suite de invariantes sobre cada escenario de cada caso,
 * y la de escenarios sobre los choques. Un escenario con choques tiene que cuadrar igual que uno sin ellos.
 */
import assert from 'node:assert/strict'
import { consolida, consolidado, type Caso, type FilaFinanzas, type Simulacion } from '../dist/index.js'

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

/** Balance, caja = suma de movimientos, FCO directo = indirecto, identidad de cobro, intercompañía que suma cero. */
export function invariantes(c: Caso, nombre: string, sim: Simulacion): void {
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
