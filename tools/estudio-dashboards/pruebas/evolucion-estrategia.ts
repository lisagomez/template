/**
 * La evolución, fase 4 (spec 022; TAR-16 a TAR-18): la estrategia del cliente, la recurrencia que va a una persona y la
 * corrección que ningún gene cubre. Todo en proceso y sin modelo.
 */
import assert from 'node:assert/strict'
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { planEsquema } from '../dist/index.js'
import { activas, ARCHIVO_ESTRATEGIA, capaVigente, corrige, dirCapa, DOMINIO_ESTUDIO, estrategiaDe, estrategiaDeclarada, versionCapa, type Gene } from '../dist/evolucion/index.js'
import { apruebaYActiva } from '../dist/evolucion/trio/activa.js'
import { departamentoEvolucion } from '../dist/evolucion/trio/departamento.js'
import { cat, CLIENTE, corrigeVentas, INQUILINO, juzga, laboratorio, vuelta, type Lab } from './_lab-evolucion.ts'

const ADMIN = 'admin-golfo'
const MEJORA = (g: Gene): Gene => ({ ...g, categoria: 'mejora' })
const limpia = (l: Lab) => rmSync(l.raiz, { recursive: true, force: true })
const tipos = async (l: Lab) => (await l.libro.eventos()).map((e) => e.tipo)
const capaDe = (l: Lab) => ({ raiz: join(l.raiz, 'capa'), region: 'local', cliente: CLIENTE })
const otraVuelta = (hora: string) => ({ ...vuelta, fecha: `2026-12-27T${hora}:00-06:00` })

/** Corrige «ventas», la juzga y la activa: la cápsula que atiende `metrica_equivocada` sobre brutas→netas. */
async function activada(l: Lab) {
  const { capsula } = await corrigeVentas(l)
  const { taskId, fila } = await juzga(l, capsula)
  const r = await apruebaYActiva({ trio: l.trio, libro: l.libro, genes: l.genes, dominio: DOMINIO_ESTUDIO }, taskId!, fila!.huella!, ADMIN)
  assert.equal(r.ok, true, JSON.stringify(r))
  return capsula
}

test('TAR-16: en harden, una cápsula que no es de reparación no crea tarea; una de reparación, sí (RF-9)', async () => {
  const mejora = laboratorio({ cambiaGene: MEJORA, estrategia: 'harden' })
  try {
    const s = await mejora.trio.propone((await corrigeVentas(mejora)).capsula)
    assert.equal(s.fase, 'rechazada')
    assert.deepEqual(s.tareas, [])
    assert.equal(s.rechazo, 'RF-9: golfo_norte está en harden y sustituye-metrica@1 es de mejora, no de reparación')
    assert.deepEqual(await tipos(mejora), ['propuesta', 'rechazo'], 'queda registrada, y no cambia nada')
  } finally { limpia(mejora) }
  const reparacion = laboratorio({ estrategia: 'harden' })
  try {
    const { s, fila } = await juzga(reparacion, (await corrigeVentas(reparacion)).capsula)
    assert.equal(s.tareas.length, 1, 'control: en harden, la de reparación sigue')
    assert.equal(fila?.estado, 'aprobada')
  } finally { limpia(reparacion) }
})

test('TAR-16: sin estrategia declarada es balanced (RF-10); una que no es de las dos se rechaza y no se anota (RF-20)', async () => {
  assert.deepEqual([estrategiaDe(undefined), estrategiaDe(null)], ['balanced', 'balanced'])
  const sin = laboratorio({ cambiaGene: MEJORA })
  try {
    const { s } = await juzga(sin, (await corrigeVentas(sin)).capsula)
    assert.equal(s.tareas.length, 1, 'balanced: la de mejora crea su tarea')
  } finally { limpia(sin) }
  const otra = laboratorio({ estrategia: 'innovate' })
  try {
    const s = await otra.trio.propone((await corrigeVentas(otra)).capsula)
    assert.equal(s.fase, 'rechazada')
    assert.equal(s.rechazo, 'RF-20: estrategia «innovate»: solo hay balanced y harden. No se anota nada hasta que golfo_norte declare una de las dos')
    assert.deepEqual(await tipos(otra), [], 'no se adivina: nada entra al libro')
  } finally { limpia(otra) }
})

test('TAR-16: la estrategia la declara el cliente en su capa (estrategia.json), como la lee la app', async () => {
  const l = laboratorio({ cambiaGene: MEJORA, estrategiaDeCapa: true })
  try {
    const o = capaDe(l)
    const archivo = join(dirCapa(o), ARCHIVO_ESTRATEGIA)
    assert.equal(estrategiaDeclarada(o), null, 'sin archivo no declaró nada: es balanced')
    for (const malo of ['{ estrategia: harden', JSON.stringify({ modo: 'harden' })]) {
      writeFileSync(archivo, malo)
      assert.throws(() => estrategiaDe(estrategiaDeclarada(o)), /solo hay balanced y harden/, `ilegible no es balanced: ${malo}`)
    }
    writeFileSync(archivo, JSON.stringify({ estrategia: 'harden', por: ADMIN, desde: '2026-12-27' }))
    const s = await l.trio.propone((await corrigeVentas(l)).capsula)
    assert.match(s.rechazo ?? '', /^RF-9: golfo_norte está en harden/, 'el trío lee la de la capa')
  } finally { limpia(l) }
})

test('TAR-17: el mismo código sobre la misma entidad tras activar va a una persona y no crea otra cápsula (RF-11)', async () => {
  const l = laboratorio()
  try {
    const primera = await activada(l)
    const antes = await l.libro.eventos()
    const { capsula } = await corrigeVentas(l, { vuelta: otraVuelta('12:00') })
    const s = await l.trio.propone(capsula)
    assert.equal(s.fase, 'recurrencia')
    assert.equal(s.pregunta, `RF-11: el código metrica_equivocada vuelve sobre ventas_brutas→ventas_netas después de activar ${primera.id}. No se propone otra cápsula igual: ¿qué está pasando?`)
    assert.deepEqual(s.tareas, [])
    const despues = await l.libro.eventos()
    assert.deepEqual(despues.slice(0, antes.length), antes)
    assert.deepEqual(despues.slice(antes.length).map((e) => [e.tipo, e.capsula]), [['escalada', primera.id]], 'una escalada, sobre la cápsula que no bastó')
    assert.equal(despues.at(-1)!.datos['candidata'], capsula.id, 'la candidata queda citada')
    assert.ok(!despues.some((e) => e.capsula === capsula.id), 'y no entra al libro como cápsula')
    assert.deepEqual([versionCapa(despues), activas(despues).map((c) => c.id)], [1, [primera.id]], 'la capa sigue igual')
    const otraVez = await l.trio.propone(capsula)
    assert.match(otraVez.rechazo ?? '', /ya se propuso/, 'la misma corrección no escala dos veces')
    assert.equal((await l.libro.eventos()).length, despues.length)
  } finally { limpia(l) }
})

test('TAR-17: las recurrencias cuentan para el tope del día: una avalancha no llena el libro de escaladas', async () => {
  const l = laboratorio()
  try {
    await activada(l)
    const d = departamentoEvolucion({ libroDe: () => l.libro, genes: l.genes, dominio: DOMINIO_ESTUDIO, topeDiario: 2 })
    const pide = async (hora: string) => d.avanza({ id: `s-${hora}`, inquilino: INQUILINO } as Parameters<typeof d.avanza>[0], { capsula: (await corrigeVentas(l, { vuelta: otraVuelta(hora) })).capsula })
    assert.equal((await pide('12:00')).tipo, 'pregunta', 'la propuesta de hoy y esta escalada: 2 de 2')
    const tercera = await pide('13:00')
    assert.deepEqual(tercera, { tipo: 'rechazo', motivo: 'tope de 2 candidatas por día para golfo_norte: no se anota' })
    assert.equal((await l.libro.eventos()).filter((e) => e.tipo === 'escalada').length, 1)
  } finally { limpia(l) }
})

test('TAR-18: una corrección filtro_equivocado queda registrada como no activable y la capa no cambia (RF-23)', async () => {
  const l = laboratorio()
  try {
    await activada(l)
    const plan = planEsquema.parse(vuelta.salida)
    const antes = await capaVigente(l.libro, { genes: l.genes, cat })
    const { capsula } = await corrige(l.libro, l.genes, DOMINIO_ESTUDIO, cat, { cliente: CLIENTE, vuelta: otraVuelta('13:00'), razon: 'filtro_equivocado', autor: 'experta-01' })
    assert.deepEqual([capsula.gene, capsula.activable], [null, false])
    const s = await l.trio.propone(capsula)
    assert.equal(s.fase, 'rechazada')
    assert.match(s.rechazo ?? '', /^RF-23: ningún gene del paquete cubre esta corrección/)
    assert.deepEqual(s.tareas, [])
    assert.deepEqual((await tipos(l)).slice(-2), ['propuesta', 'rechazo'], 'queda registrada')
    const despues = await capaVigente(l.libro, { genes: l.genes, cat })
    assert.deepEqual([despues.version, despues.cliente.map((c) => c.id)], [antes.version, antes.cliente.map((c) => c.id)])
    assert.deepEqual(despues.ajusta(plan, vuelta.instruccion), antes.ajusta(plan, vuelta.instruccion), 'el plan sale igual que antes')
  } finally { limpia(l) }
})
