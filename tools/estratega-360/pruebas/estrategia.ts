/**
 * Lazo L7 «el LLM no da cifras» y la estrategia por caso: el estratega determina, para tres casos distintos, tres
 * estrategias distintas; sin cerebro de lenguaje la estrategia es la misma (un cerebro solo reescribe razones, y si
 * inventa una cifra se descarta). Lazo L9: cada término con clave resuelve a una regla de `tools/conocimiento`.
 * RNF-7: cada estrategia se determina en menos de 10 s; se mide al calcularla, sin corridas de más.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import conocimiento, { version as versionConocimiento } from '../../conocimiento/dist/index.js'
import { determina, lecturaFinal, redacta, reglasDeConocimiento, type Estrategia, type Redactor } from '../dist/estrategia/index.js'
import { caso, rangosDelLaboratorio } from './_casos.ts'

const reglas = reglasDeConocimiento(conocimiento)
const rangos = rangosDelLaboratorio()
const IDS = ['ceiba', 'red-dental', 'taller-cocinas']
const E: Record<string, Estrategia> = {}
// RNF-7 se mide en CPU del hilo que determina: es el trabajo de la búsqueda, y no crece porque las otras suites
// compartan la máquina (con cuatro núcleos, Ceiba tardaba 4.4 s sola y 7.7 s de reloj junto a ellas). Si el Node
// que corre las pruebas no da el CPU del hilo, se mide el reloj.
const cpuHilo = (): number => { const u = process.threadCpuUsage?.(); return u ? (u.user + u.system) / 1e6 : performance.now() / 1000 }
const SEGUNDOS: Record<string, { cpu: number; reloj: number }> = {}
for (const id of IDS) {
  const c = caso(id)
  const cpu0 = cpuHilo(), t0 = performance.now()
  E[id] = determina(c, reglas, rangos)
  SEGUNDOS[id] = { cpu: cpuHilo() - cpu0, reloj: (performance.now() - t0) / 1000 }
}
/** El tope de RNF-7 (spec 017). Medido el 2026-11-20 en Node 26: Ceiba 4.0 s (8.0 s antes de acelerar), red dental 4.0 s, taller 0.3 s. */
const TOPE_S = 10
const pct = (x: number) => `${(x * 100).toFixed(0)} %`
const m = (x: number) => `${(x / 1e6).toFixed(2)} M`

test('el estratega determina una estrategia distinta para cada caso', () => {
  const out: string[] = []
  for (const id of IDS) {
    const e = E[id]!
    const L = lecturaFinal(caso(id), e)
    out.push(`\n▶ ${e.nombre}`)
    out.push(`  modalidades: ${e.modalidades.map((x) => `${x.modalidad} ${pct(x.participacion)}`).join(' · ')}`)
    out.push(`  relojes: DSO ${e.relojes.dsoPonderado.toFixed(0)} d · DIO ${e.relojes.dio.toFixed(0)} d · DPO ${e.relojes.dpo} d · CCC ${e.relojes.ccc.toFixed(0)} d · anticipos ${pct(e.relojes.anticiposSobreIc)} del IC · conversión a caja ${pct(e.relojes.conversionACaja)}`)
    out.push(`  pagadores: ${e.relojes.pagadores.map((p) => `${p.nombre} (DSO ${p.dsoDias.toFixed(0)} d, castigo ${(p.castigoPct * 100).toFixed(1)} %, ${pct(p.participacion)})`).join('; ')}`)
    out.push(`  estructura: ${e.estructura.libros.map((l) => `${l.nombre}${l.principal ? ' (principal)' : ''}`).join(', ')} · flujos intercompañía: ${e.estructura.flujos.length} · alertas: ${e.estructura.alertas.map((a) => a.id).join(', ') || 'ninguna'}`)
    out.push(`  términos: ${e.terminos.inicial.enBanda}/${e.terminos.inicial.partes} en banda → ${e.terminos.final.enBanda}/${e.terminos.final.partes} · puente ${m(e.plan.inicial.puenteMaximo)} → ${m(e.plan.propuesta.puenteMaximo)}`)
    e.propuesta.palancas.forEach((p, i) => out.push(`   ${i + 1}. ${p.palanca}: ${p.de} → ${p.a}. ${p.porque}`))
    out.push(`  equilibrio final: ${L.partes.map((p) => `${p.id} ${p.equilibrio.toFixed(2)}`).join(' · ')}`)
    for (const l of e.limites) out.push(`  límite: ${l.nombre} (${l.banda} ${l.equilibrio.toFixed(2)}): ${l.porque}`)
    const n = e.nichos.slice().sort((a, b) => b.ingresos - a.ingresos)[0]!
    out.push(`  NOVA (nicho mayor): ${n.nombre}: CAC cargado ${n.cacCargado.toLocaleString('es-MX')}, LTV/CAC ${n.ltvCac?.toFixed(1) ?? '—'}, ofertas ${n.ofertas.join(', ')}`)
  }
  console.log(out.join('\n'))
  const firma = (e: Estrategia) => e.propuesta.palancas.map((p) => `${p.id}:${p.a}`).sort().join('|')
  assert.notEqual(firma(E.ceiba!), firma(E['red-dental']!)); assert.notEqual(firma(E.ceiba!), firma(E['taller-cocinas']!)); assert.notEqual(firma(E['red-dental']!), firma(E['taller-cocinas']!))
  const mods = (e: Estrategia) => e.modalidades.map((x) => x.modalidad).sort().join(',')
  assert.equal(new Set(IDS.map((id) => mods(E[id]!))).size, 3)
  for (const id of IDS) assert.ok(E[id]!.terminos.final.enBanda >= E[id]!.terminos.inicial.enBanda, `${id}: la propuesta saca a alguien de banda`)
  assert.equal(E.ceiba!.terminos.final.enBanda, 10)
  // el taller quedaba con sus 5 partes en banda; desde el catálogo 0.3.0 (2026-11-25) la comisión de origen tiene techo
  // de 10 % y la propuesta deja 4 (ver TAR-23 en pruebas/escenarios.ts)
  assert.ok(E['taller-cocinas']!.terminos.final.enBanda === 4)
})

test(`RNF-7: cada estrategia se determina en menos de ${TOPE_S} s`, () => {
  console.log(IDS.map((id) => `${id}: ${SEGUNDOS[id]!.cpu.toFixed(2)} s de CPU (${SEGUNDOS[id]!.reloj.toFixed(2)} s de reloj)`).join(' · '))
  for (const id of IDS) assert.ok(SEGUNDOS[id]!.cpu < TOPE_S, `${id}: la estrategia gastó ${SEGUNDOS[id]!.cpu.toFixed(1)} s de CPU contra el tope de ${TOPE_S} s`)
})

test('sin cerebro de lenguaje la estrategia es la misma; un cerebro que inventa una cifra se descarta', async () => {
  const sinLlm = determina(caso('taller-cocinas'), reglas, rangos)
  const amable: Redactor = { id: 'doble-amable', redacta: async (p) => `En pocas palabras: ${p.plantilla}` }
  const mentiroso: Redactor = { id: 'doble-mentiroso', redacta: async (p) => `${p.plantilla} Además sube la utilidad un 37 %.` }
  const a = await redacta(sinLlm, amable), b = await redacta(sinLlm, mentiroso)
  for (const e of [a.estrategia, b.estrategia]) {
    assert.deepEqual(e.propuesta.ajustes, sinLlm.propuesta.ajustes)
    assert.deepEqual(e.propuesta.palancas.map((p) => [p.id, p.de, p.a, p.efecto]), sinLlm.propuesta.palancas.map((p) => [p.id, p.de, p.a, p.efecto]))
    assert.deepEqual(e.plan, sinLlm.plan)
  }
  assert.equal(a.rechazadas.length, 0)
  assert.ok(a.estrategia.propuesta.palancas.every((p) => p.porque.startsWith('En pocas palabras')))
  assert.equal(b.rechazadas.length, sinLlm.propuesta.palancas.length)
  assert.deepEqual(b.estrategia.propuesta.palancas.map((p) => p.porque), sinLlm.propuesta.palancas.map((p) => p.porque))
  assert.deepEqual(determina(caso('taller-cocinas'), reglas, rangos).propuesta, sinLlm.propuesta)
})

test('cumplimiento: cada término con clave resuelve a una regla de tools/conocimiento; lo demás queda por sembrar', () => {
  assert.ok(reglas, 'el conocimiento no tiene la forma esperada')
  for (const id of IDS) {
    const k = E[id]!.cumplimiento
    // la versión que trae el template, no un literal: el conocimiento avanza por versiones firmadas
    assert.equal(k.version, versionConocimiento)
    for (const t of k.terminos) {
      if (t.clave) assert.equal(t.estado, 'con_regla', `${id}: ${t.clave} no existe en conocimiento ${k.version}`)
      else { assert.equal(t.estado, 'por_sembrar'); assert.ok(t.citaPorSembrar) }
    }
  }
  const taller = E['taller-cocinas']!.cumplimiento.terminos
  assert.match(taller.find((t) => t.id === 'tope-sas')!.hallazgo ?? '', /arriba del tope de la SAS \(7,678,849\.94\)/)
  assert.match(taller.find((t) => t.id === 'dividendos-reserva')!.hallazgo ?? '', /exceptuada de la reserva legal/)
  console.log(IDS.map((id) => `${id}: ${E[id]!.cumplimiento.terminos.filter((t) => t.estado === 'con_regla').length} con regla citada, ${E[id]!.cumplimiento.terminos.filter((t) => t.estado === 'por_sembrar').length} por sembrar`).join('\n'))
})
