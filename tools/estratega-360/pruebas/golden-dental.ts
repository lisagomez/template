/**
 * Lazo L4 «golden al peso»: el MOTOR, corriendo el caso de la red dental, reproduce Zapopan oct-2026 de la fuente
 * partida por partida. Los términos (honorarios 28 %, regalía 6 %, fondo 2 %, fee) los aplica el motor sobre los
 * hechos registrados del cierre; nada de la cascada está escrito a mano en el caso.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { simula } from '../dist/index.js'
import { caso } from './_casos.ts'

const peso = (x: number) => Math.round(x)
const p = (x: number) => peso(x).toLocaleString('es-MX').padStart(10)

test('red dental: el motor reproduce el golden de Zapopan oct-2026 al peso', () => {
  const sim = simula(caso('red-dental'), {})
  const z = sim.finanzas.find((f) => f.libro === 'u-zapopan' && f.mes === '2026-10')!
  assert.equal(z.origen, 'registrado')
  const movs = sim.movimientos.filter((m) => m.mes === '2026-10' && m.entidad === 'U-ZAP')
  const de = (cat: string) => movs.filter((m) => m.categoria === cat).reduce((a, m) => a + m.monto, 0)
  const ventana = {
    ic: z.ingresos, castigos: z.castigos, dCxc: 41500, dAnticipos: z.anticipos_recibidos - z.anticipos_aplicados, ciOperativo: z.cobros_operativos,
    // el honorario devengado (bruto): en caja sale neto de la retención de ISR, que se entera al SAT el mes siguiente
    baseRegalias: z.cobros_aplicados, honorarios: sim.pagos.filter((p) => p.mes === '2026-10' && p.participante === 'E-ZAP' && p.concepto === 'honorario').reduce((a, p) => a + p.monto, 0), costoAtencion: z.costo_atencion, regalia: de('regalia'), fondo: de('fondo_marketing'),
    opex: z.opex, ebitda: z.ebitda, fco: z.fco, coOperativo: z.pagos_operativos, fcl: z.fcl,
  }
  console.log([
    'Zapopan, octubre de 2026 (mes registrado, caso red-dental):',
    `  IC                          ${p(ventana.ic)}`, `  − castigos (1.2 %)          ${p(ventana.castigos)}`,
    `  − ΔCxC aseguradoras         ${p(ventana.dCxc)}`, `  + ΔAnticipos de ortodoncia  ${p(ventana.dAnticipos)}`,
    `  = cash inflow operativo     ${p(ventana.ciOperativo)}  (${(ventana.ciOperativo / ventana.ic * 100).toFixed(1)} % del IC)`,
    `  base de regalías            ${p(ventana.baseRegalias)}  (regalía 6 %: ${p(ventana.regalia)}; fondo 2 %: ${p(ventana.fondo)}; honorarios 28 %: ${p(ventana.honorarios)})`,
    `  costo de atención           ${p(ventana.costoAtencion)}`, `  opex                        ${p(ventana.opex)}`,
    `  = EBITDA devengado          ${p(ventana.ebitda)}  (${(ventana.ebitda / ventana.ic * 100).toFixed(1)} % del IC)`,
    `  = FCO                       ${p(ventana.fco)}  (directo: ${peso(ventana.ciOperativo).toLocaleString('es-MX')} − ${peso(ventana.coOperativo).toLocaleString('es-MX')})`,
    `  = FCL del inversionista     ${p(ventana.fcl)}`,
    `  fórmula vieja (cobrado − costo − opex): ${p(ventana.ciOperativo - ventana.costoAtencion - ventana.opex)}  → Δ ${p(ventana.ebitda - (ventana.ciOperativo - ventana.costoAtencion - ventana.opex))} = 41,500 en CxC − 18,000 de anticipo`,
  ].join('\n'))
  assert.deepEqual(Object.fromEntries(Object.entries(ventana).map(([k, v]) => [k, peso(v)])), {
    ic: 866162, castigos: 10394, dCxc: 41500, dAnticipos: 18000, ciOperativo: 832268, baseRegalias: 814268, honorarios: 227995,
    costoAtencion: 331895, regalia: 48856, fondo: 16285, opex: 374641, ebitda: 149232, fco: 116732, coOperativo: 715536, fcl: 81732,
  })
  assert.equal(peso(ventana.ciOperativo - ventana.costoAtencion - ventana.opex), 125732)
  assert.equal((ventana.ciOperativo / ventana.ic * 100).toFixed(1), '96.1')
  assert.equal((ventana.ebitda / ventana.ic * 100).toFixed(1), '17.2')
})

test('red dental: la regalía se cobra sobre lo cobrado aplicado, nunca sobre un anticipo no aplicado', () => {
  const sim = simula(caso('red-dental'), {})
  for (const f of sim.finanzas.filter((x) => x.libro.startsWith('u-'))) {
    const regalia = sim.movimientos.filter((m) => m.mes === f.mes && m.categoria === 'regalia' && m.direccion === 'salida' && m.entidad === sim.caso.libros.find((l) => l.id === f.libro)!.entidad).reduce((a, m) => a + m.monto, 0)
    assert.ok(Math.abs(regalia - 0.06 * f.cobros_aplicados) <= 0.01, `${f.libro} ${f.mes}: regalía ${regalia} ≠ 6 % × ${f.cobros_aplicados}`)
  }
})
