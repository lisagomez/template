/**
 * Lazo L5 «paridad con el 28/10»: el motor de marca blanca corre Ceiba (ahora datos) contra el motor 0.1.0 del
 * paquete, en las seis corridas. Mismas bandas, mismos eventos, mismos pagos; las filas difieren solo por llevar la
 * caja en centavos enteros (≤ 1 peso), y el equilibrio por punto flotante (< 1e-6).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { indicadores, lecturaPartes, simula } from '../dist/index.js'
import { caso } from './_casos.ts'

const AQUI = dirname(fileURLToPath(import.meta.url))
type Fila = Record<string, number | string>
interface MotorViejo {
  simula(S: unknown, o: unknown): { finanzas: Fila[]; eventos: { mes: string; tipo: string; ref: string }[]; pagos: unknown[]; terminal: { arr: number } }
  lecturaParticipantes(s: unknown): { participantes: { equilibrio: number; banda: string }[] }
  indicadores(s: unknown): { maxDeuda: number; equilibrioMes: string | null }
}
const g: { SUPUESTOS?: { propuesta: unknown }; Motor?: MotorViejo } = {}
for (const f of ['supuestos.js', 'motor.js']) runInNewContext(readFileSync(join(AQUI, 'paquete-2026-10-28', f), 'utf8'), { globalThis: g, Math, JSON, Object, Number, String, Array, Infinity })
const V = g.Motor!, S = g.SUPUESTOS!
const c = caso('ceiba')
const fmt = (x: number) => `${(x / 1e6).toFixed(2)} M`

test('Ceiba: el motor de marca blanca reproduce el del 28/10 en las seis corridas', () => {
  const tabla: string[] = []
  for (const [t, ajV, ajN] of [['inicial', {}, undefined], ['propuesta', S.propuesta, c.propuestaReferencia!.ajustes]] as const) {
    for (const esc of ['base', 'conservador', 'agresivo']) {
      const a = V.simula(S, { escenario: esc, ajustes: ajV }), b = simula(c, { escenario: esc, ajustes: ajN })
      assert.equal(b.finanzas.length, a.finanzas.length)
      let peor = 0
      a.finanzas.forEach((fa, i) => { for (const [k, v] of Object.entries(fa)) if (typeof v === 'number') peor = Math.max(peor, Math.abs(v - Number((b.finanzas[i] as unknown as Fila)[k]))) })
      assert.ok(peor <= 1, `${t}/${esc}: una fila difiere en ${peor}`)
      const La = V.lecturaParticipantes(a).participantes, Lb = lecturaPartes(b).partes
      La.forEach((p, i) => { assert.ok(Math.abs(p.equilibrio - Lb[i]!.equilibrio) < 1e-6); assert.equal(p.banda, Lb[i]!.banda) })
      // los arreglos del motor viejo nacen en otro contexto de vm: se comparan por su forma serializada
      assert.equal(JSON.stringify(a.eventos.map((e) => `${e.mes} ${e.tipo} ${e.ref}`)), JSON.stringify(b.eventos.map((e) => `${e.mes} ${e.tipo} ${e.ref}`)))
      assert.equal(a.pagos.length, b.pagos.length)
      const Ia = V.indicadores(a), Ib = indicadores(b)
      assert.equal(Ib.equilibrioMes, Ia.equilibrioMes)
      assert.ok(Math.abs(Ib.maxDeuda - Ia.maxDeuda) <= 1)
      assert.equal(b.terminal.arr, a.terminal.arr)
      const banda = Lb.filter((p) => p.banda === 'equilibrado').length
      tabla.push(`${`${t}/${esc}`.padEnd(22)} banda ${banda}/${Lb.length}  puente ${fmt(Ib.maxDeuda)} (28/10: ${fmt(Ia.maxDeuda)})  equilibrio ${Ib.equilibrioMes}  ARR dic-31 ${(b.terminal.arr / 1e6).toFixed(1)} M  fila peor Δ ${peor.toFixed(2)}`)
    }
  }
  console.log(['Ceiba: motor de marca blanca contra el motor 0.1.0 del 28/10', ...tabla].join('\n'))
})
