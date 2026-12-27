/**
 * La evolución, fase 3 (spec 022; TAR-12 a TAR-15): aprobar y activar, que la cápsula se note en el agente, revertir,
 * y el gene del paquete contra la cápsula del cliente. Sin modelo real: el agente corre con un modelo DOBLE que
 * siempre entiende «ventas» como ventas brutas, que es justo el error que la persona corrigió.
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { consultor, interpreta, planEsquema, type ContextoAgente, type ModeloEstudio } from '../dist/index.js'
import { activas, capaEstudio, capaVigente, cargaGenes, corrige, DOMINIO_ESTUDIO, libroEnArchivos, type GenePaquete } from '../dist/evolucion/index.js'
import { activa, apruebaYActiva, RE_HUELLA_TRIO, RE_TAREA_TRIO, revierte, type OpcionesActivacion } from '../dist/evolucion/trio/activa.js'
import { doble, tablero } from './_doble.ts'
import { RUTA_REGLAS } from '../dist/evolucion/trio/laboratorio.js'
import { cat, CLIENTE, corrigeVentas, gate, INQUILINO, juzga, laboratorio, vuelta, type Lab } from './_lab-evolucion.ts'

const ADMIN = 'admin-golfo'
const SIN_SEUDONIMO = 'quien aprueba o revierte firma con un seudónimo, nunca con su nombre'
const opciones = (l: Lab, extra: Partial<OpcionesActivacion> = {}): OpcionesActivacion => ({ trio: l.trio, libro: l.libro, genes: l.genes, dominio: DOMINIO_ESTUDIO, ...extra })
const limpia = (l: Lab) => rmSync(l.raiz, { recursive: true, force: true })

/** Corrige la vuelta de «ventas» (u otra), la juzga y devuelve la tarea que el Supervisor aprobó. */
async function aprobadaPorElSupervisor(l: Lab, cambios: Record<string, unknown> = {}) {
  const { capsula } = await corrigeVentas(l, cambios)
  const { fila, taskId } = await juzga(l, capsula)
  assert.equal(fila?.estado, 'aprobada', JSON.stringify(fila?.veredicto?.hallazgos))
  return { capsula, taskId: taskId!, huella: fila!.huella! }
}

/** El modelo doble: entiende «ventas» como ventas brutas, siempre, y cuenta cuántas veces lo llaman. */
function modeloBrutas(): ModeloEstudio & { pedidos: number } {
  const texto = JSON.stringify({ ...vuelta.salida, componentes: [], operaciones: [], resumen: 'Armo la gráfica de Ventas brutas por mes.' })
  const m = { id: 'doble/brutas', pedidos: 0, async completa() { m.pedidos++; return { texto, uso: { entrada: 1000, salida: 100, cacheados: 0 }, costoUsd: 0, truncada: false, ms: 1 } } }
  return m
}
function pregunta(ajustaPlan?: ContextoAgente['ajustaPlan'], instruccion = vuelta.instruccion) {
  const modelo = modeloBrutas()
  return interpreta({ consultor: consultor(doble(), cat), modelo, corte: '2026-09', ...(ajustaPlan ? { ajustaPlan } : {}) }, tablero('vacio'), 0, instruccion).then((v) => ({ ...v, pedidos: modelo.pedidos }))
}
const planCon = (metricas: string[]) => planEsquema.parse({ ...vuelta.salida, entendi: { ...vuelta.salida.entendi, metricas } })

test('TAR-12: con la aprobación vigente la cápsula entra como la versión 1 de la capa; sin aprobación, no', async () => {
  const l = laboratorio()
  try {
    const { capsula, taskId, huella } = await aprobadaPorElSupervisor(l)
    // Lo que la app valida al aprobar es lo que el trío da de verdad (en el lienzo, el 2026-12-27, la app exigía el
    // prefijo `sha256:` y el trío no lo pone: el navegador lo cazó; ahora la app usa estas dos).
    assert.match(taskId, RE_TAREA_TRIO)
    assert.match(huella, RE_HUELLA_TRIO)
    assert.deepEqual(await activa(opciones(l), taskId), { ok: false, motivo: 'sin aprobación: una persona la aprueba antes, sobre su huella' })
    assert.deepEqual((await l.libro.eventos()).map((e) => e.tipo), ['propuesta'])
    const r = await apruebaYActiva(opciones(l), taskId, huella, ADMIN)
    assert.equal(r.ok && r.version, 1, JSON.stringify(r))
    const eventos = await l.libro.eventos()
    assert.deepEqual(eventos.map((e) => e.tipo), ['propuesta', 'aprobacion', 'activacion'])
    assert.deepEqual(eventos[2]!.datos, { version: 1, tarea: taskId, huella, aprobada_por: ADMIN })
    assert.equal(eventos[2]!.actor, ADMIN, 'quien aprobó sale de la traza del trío')
    assert.deepEqual(activas(eventos).map((c) => c.id), [capsula.id])
    assert.deepEqual(await apruebaYActiva(opciones(l), taskId, huella, ADMIN), { ok: false, motivo: `${capsula.id} ya está activa` })
    assert.equal((await l.libro.eventos()).length, 3)
    assert.equal((await l.libro.verifica()).ok, true)
  } finally { limpia(l) }
})

test('TAR-12, RF-17: un byte cambiado después de aprobar no entra, y lo dice', async () => {
  const l = laboratorio()
  try {
    const { taskId, huella } = await aprobadaPorElSupervisor(l)
    assert.deepEqual(await apruebaYActiva(opciones(l), taskId, `sha256:${'1'.repeat(64)}`, ADMIN), { ok: false, motivo: 'la huella no es la que juzgó el Supervisor' })
    assert.deepEqual(await l.trio.orq.aprueba(INQUILINO, taskId, huella, ADMIN), { ok: true, huella })
    const fila = await l.trio.orq.lee(INQUILINO, taskId)
    const ruta = join(l.trio.volumen, fila!.resultado!.worktree, 'capsula.json')
    writeFileSync(ruta, `${readFileSync(ruta, 'utf8')} `)
    assert.equal(await l.trio.orq.vigencia(INQUILINO, taskId), 'revocada')
    const motivo = 'RF-17: la cápsula cambió después de aprobarla y no se activa. Hay que revisarla de nuevo'
    assert.deepEqual(await activa(opciones(l), taskId), { ok: false, motivo })
    assert.deepEqual(await apruebaYActiva(opciones(l), taskId, huella, ADMIN), { ok: false, motivo }, 'volver a aprobar no la salta')
    assert.deepEqual((await l.libro.eventos()).map((e) => e.tipo), ['propuesta'], 'la capa sigue igual')
  } finally { limpia(l) }
})

test('el activador no le cree a quien llama: un nombre no aprueba, ni otra cápsula que la que vio; el libro y el cliente, los suyos', async () => {
  const conNombre = laboratorio()
  try {
    const { taskId, huella } = await aprobadaPorElSupervisor(conNombre)
    assert.deepEqual(await apruebaYActiva(opciones(conNombre), taskId, huella, 'Juan Pérez'), { ok: false, motivo: SIN_SEUDONIMO })
    assert.equal(await conNombre.trio.orq.vigencia(INQUILINO, taskId), 'sin_aprobar', 'ni siquiera llega al trío')
    await conNombre.trio.orq.aprueba(INQUILINO, taskId, huella, 'Juan Pérez')
    assert.deepEqual(await activa(opciones(conNombre), taskId), { ok: false, motivo: SIN_SEUDONIMO }, 'aprobada por fuera con un nombre: la traza lo delata')
  } finally { limpia(conNombre) }
  const l = laboratorio()
  try {
    const { capsula, taskId, huella } = await aprobadaPorElSupervisor(l)
    assert.deepEqual(await apruebaYActiva(opciones(l), taskId, huella, ADMIN, 'cap-otra-0000'), { ok: false, motivo: `la tarea ${taskId} es de la cápsula ${capsula.id}, no de cap-otra-0000` })
    assert.equal(await l.trio.orq.vigencia(INQUILINO, taskId), 'sin_aprobar', 'la que no vio, no se aprueba')
    await l.trio.orq.aprueba(INQUILINO, taskId, huella, ADMIN)
    const otro = libroEnArchivos({ raiz: join(l.raiz, 'otra-capa'), region: 'local', cliente: CLIENTE })
    await otro.agregaEvento({ tipo: 'propuesta', capsula: capsula.id, actor: capsula.autor, vigente_desde: capsula.vigente_desde, registrado: capsula.registrado, datos: { capsula: { ...capsula, autor: 'otra-persona' } } })
    assert.deepEqual(await activa(opciones(l, { libro: otro }), taskId), { ok: false, motivo: `${capsula.id} no es la cápsula que se propuso en el libro` })
    const guion = libroEnArchivos({ raiz: join(l.raiz, 'capa'), region: 'local', cliente: 'golfo-norte' })
    assert.deepEqual(await activa(opciones(l, { libro: guion }), taskId), { ok: false, motivo: 'la cápsula es de golfo_norte, no de golfo-norte' }, 'el inquilino del trío es el mismo; el cliente no')
    assert.equal((await activa(opciones(l), taskId)).ok, true, 'control: con su libro, entra')
  } finally { limpia(l) }
})

test('TAR-13: con la cápsula activa, la misma instrucción sale con ventas_netas a la primera; sin el gancho, como hoy', async () => {
  const l = laboratorio()
  try {
    const sinGancho = await pregunta()
    assert.deepEqual(sinGancho.plan?.entendi.metricas, ['ventas_brutas'])
    assert.deepEqual(sinGancho.ajustes, [])
    const vacia = await pregunta((await capaVigente(l.libro, { genes: l.genes, cat })).ajusta)
    assert.deepEqual([vacia.plan, vacia.texto, vacia.ajustes], [sinGancho.plan, sinGancho.texto, []], 'con la capa vacía, lo mismo que sin gancho')
    const { capsula, taskId, huella } = await aprobadaPorElSupervisor(l)
    await apruebaYActiva(opciones(l), taskId, huella, ADMIN)
    const capa = await capaVigente(l.libro, { genes: l.genes, cat })
    assert.equal(capa.version, 1)
    const v = await pregunta(capa.ajusta)
    assert.equal(v.error, null)
    assert.equal(v.pedidos, 1, 'a la primera: una sola llamada al modelo y ninguna corrección')
    assert.deepEqual(v.plan?.entendi.metricas, ['ventas_netas'])
    assert.deepEqual(v.ajustes, [`cápsula ${capsula.id}: ventas_brutas → ventas_netas`])
    assert.equal(v.plan?.titulo, 'Ventas netas de Golfo')
    assert.match(v.entendi, /métrica: ventas_netas/)
    assert.match(v.texto, /Ventas netas/)
    assert.doesNotMatch(v.texto, /brutas/i, 'lo que lee la persona dice lo mismo que el plan')
    const nombrada = await pregunta(capa.ajusta, 'Quiero ver las ventas brutas de Golfo de este año, mes a mes.')
    assert.deepEqual([nombrada.plan?.entendi.metricas, nombrada.ajustes], [['ventas_brutas'], []], 'quien nombra las brutas, las tiene')
  } finally { limpia(l) }
})

test('TAR-13: si el plan ajustado no valida, queda el del modelo y la vuelta lo dice, sin otra llamada', async () => {
  const roto: ContextoAgente['ajustaPlan'] = (plan) => ({ plan: { ...plan, entendi: { ...plan.entendi, metricas: ['no_existe'] } }, notas: ['ajuste de prueba'] })
  const v = await pregunta(roto)
  assert.equal(v.error, null)
  assert.equal(v.pedidos, 1)
  assert.deepEqual(v.plan?.entendi.metricas, ['ventas_brutas'])
  assert.match(v.ajustes[0] ?? '', /^sin ajuste: con la capa, el plan no validó \(«no_existe» no existe en el catálogo/)
})

test('TAR-14: revertir escribe la versión 2, la instrucción vuelve a salir como antes y no se borra nada', async () => {
  const l = laboratorio()
  try {
    const antesDeActivar = await pregunta()
    const { capsula, taskId, huella } = await aprobadaPorElSupervisor(l)
    await apruebaYActiva(opciones(l), taskId, huella, ADMIN)
    const antes = await l.libro.eventos()
    assert.deepEqual(await revierte({ libro: l.libro }, capsula.id, ADMIN), { ok: true, version: 2 })
    const despues = await l.libro.eventos()
    assert.deepEqual(despues.slice(0, antes.length), antes, 'ningún evento anterior cambió ni se borró')
    assert.deepEqual(despues.map((e) => e.tipo), ['propuesta', 'aprobacion', 'activacion', 'reversion'])
    assert.deepEqual(despues.at(-1)!.datos, { version: 2 })
    assert.equal((await l.libro.verifica()).ok, true)
    const capa = await capaVigente(l.libro, { genes: l.genes, cat })
    assert.deepEqual([capa.version, capa.cliente], [2, []])
    const v = await pregunta(capa.ajusta)
    assert.deepEqual([v.plan, v.texto, v.ajustes], [antesDeActivar.plan, antesDeActivar.texto, []], 'la conducta de antes')
    assert.deepEqual(capaEstudio(despues.slice(0, 3), { genes: l.genes, cat }).cliente.map((c) => c.id), [capsula.id], 'la versión 1 sigue en el libro')
    assert.deepEqual(await revierte({ libro: l.libro }, capsula.id, ADMIN), { ok: false, motivo: `${capsula.id} no está activa: no hay nada que revertir` })
    assert.deepEqual(await revierte({ libro: l.libro }, capsula.id, 'Juan Pérez'), { ok: false, motivo: SIN_SEUDONIMO })
    assert.deepEqual(await activa(opciones(l), taskId), { ok: false, motivo: `${capsula.id} se revirtió: para volver hay que proponerla otra vez` })
    assert.equal((await l.libro.eventos()).length, 4)
  } finally { limpia(l) }
})

test('TAR-15: un gene del paquete que contradice la cápsula vigente: gana la del cliente y el conflicto queda en el libro, una vez', async () => {
  const l = laboratorio()
  try {
    const contrario: GenePaquete = { gene: 'sustituye-metrica@1', parametros: { termino: 'ventas', de: 'ventas_netas', a: 'ventas_brutas' } }
    const sola = await capaVigente(l.libro, { genes: l.genes, cat, paquete: [contrario] })
    const delPaquete = sola.ajusta(planCon(['ventas_netas']), vuelta.instruccion)
    assert.deepEqual([delPaquete.plan.entendi.metricas, delPaquete.notas], [['ventas_brutas'], ['gene del paquete sustituye-metrica@1: ventas_netas → ventas_brutas']], 'control: sin cápsula del cliente, el gene del paquete se aplica')
    const { capsula, taskId, huella } = await aprobadaPorElSupervisor(l)
    await apruebaYActiva(opciones(l), taskId, huella, ADMIN)
    const capa = await capaVigente(l.libro, { genes: l.genes, cat, paquete: [contrario] })
    assert.deepEqual(capa.paquete, [])
    assert.deepEqual(capa.conflictos, [{ capsula: capsula.id, gene: 'sustituye-metrica@1', entidadCliente: 'ventas_brutas→ventas_netas', entidadPaquete: 'ventas_netas→ventas_brutas' }])
    assert.deepEqual(capa.ajusta(planCon(['ventas_netas']), vuelta.instruccion).plan.entendi.metricas, ['ventas_netas'], 'el del paquete no se le aplica')
    assert.deepEqual((await pregunta(capa.ajusta)).plan?.entendi.metricas, ['ventas_netas'], 'y la del cliente sí')
    const conflictos = (await l.libro.eventos()).filter((e) => e.tipo === 'conflicto')
    assert.equal(conflictos.length, 1)
    assert.equal(conflictos[0]!.capsula, capsula.id)
    assert.deepEqual([conflictos[0]!.datos['gene'], conflictos[0]!.datos['gana']], ['sustituye-metrica@1', capsula.id])
    await capaVigente(l.libro, { genes: l.genes, cat, paquete: [contrario] })
    assert.equal((await l.libro.eventos()).filter((e) => e.tipo === 'conflicto').length, 1, 'leer la capa otra vez no lo duplica')
    assert.equal((await l.libro.verifica()).ok, true)
  } finally { limpia(l) }
})

test('solo se aplica lo firmado: con el gene sin firma, la cápsula activa no toca el plan y la nota lo dice', async () => {
  const l = laboratorio()
  try {
    const { capsula, taskId, huella } = await aprobadaPorElSupervisor(l)
    await apruebaYActiva(opciones(l), taskId, huella, ADMIN)
    const dir = join(l.raiz, 'genes')
    const ruta = join(dir, 'sustituye-metrica.v1.json')
    writeFileSync(ruta, JSON.stringify({ ...JSON.parse(readFileSync(ruta, 'utf8')), firma: null }))
    const capa = capaEstudio(await l.libro.eventos(), { genes: cargaGenes(dir, DOMINIO_ESTUDIO), cat })
    const r = capa.ajusta(planCon(['ventas_brutas']), vuelta.instruccion)
    assert.deepEqual(r.plan.entendi.metricas, ['ventas_brutas'])
    assert.deepEqual(r.notas, [`cápsula ${capsula.id}: su gene sustituye-metrica@1 no está firmado en el paquete; no se aplica`])
  } finally { limpia(l) }
})

test('la activación vuelve a mirar: en harden no entra una de mejora (RF-9), ni una que contradice otra activa', async () => {
  const mejora = laboratorio({ cambiaGene: (g) => ({ ...g, categoria: 'mejora' }) })
  try {
    const { taskId, huella } = await aprobadaPorElSupervisor(mejora)
    const r = await apruebaYActiva(opciones(mejora, { estrategia: 'harden' }), taskId, huella, ADMIN)
    assert.deepEqual(r, { ok: false, motivo: 'RF-9: golfo_norte está en harden y sustituye-metrica@1 es de mejora, no de reparación' })
    assert.equal((await activa(opciones(mejora, { estrategia: 'balanced' }), taskId)).ok, true, 'control: en balanced entra')
  } finally { limpia(mejora) }
  const l = laboratorio()
  try {
    const netas = await aprobadaPorElSupervisor(l)
    const otraVuelta = { ...vuelta, fecha: '2026-12-27T11:00:00-06:00' }
    const clientes = await aprobadaPorElSupervisor(l, { vuelta: otraVuelta, a: 'ventas_clientes' })
    assert.equal((await apruebaYActiva(opciones(l), netas.taskId, netas.huella, ADMIN)).ok, true)
    assert.deepEqual(await apruebaYActiva(opciones(l), clientes.taskId, clientes.huella, ADMIN), { ok: false, motivo: `contradice la cápsula activa ${netas.capsula.id} (ventas_brutas→ventas_netas): decide una persona` })
    assert.deepEqual(activas(await l.libro.eventos()).map((c) => c.id), [netas.capsula.id])
  } finally { limpia(l) }
})

test('corregir otra vez lo mismo después de activar no da otra cápsula: va a una persona (RF-11)', async () => {
  const l = laboratorio()
  try {
    const { taskId, huella } = await aprobadaPorElSupervisor(l)
    await apruebaYActiva(opciones(l), taskId, huella, ADMIN)
    const { capsula } = await corrige(l.libro, l.genes, DOMINIO_ESTUDIO, cat, { cliente: CLIENTE, vuelta: { ...vuelta, fecha: '2026-12-27T12:00:00-06:00' }, razon: 'metrica_equivocada', a: 'ventas_netas', autor: 'experta-01' })
    const s = await l.trio.propone(capsula)
    assert.equal(s.fase, 'recurrencia')
    assert.match(s.pregunta ?? '', /^RF-11: el código metrica_equivocada vuelve sobre ventas_brutas→ventas_netas/)
    assert.deepEqual(s.tareas, [])
  } finally { limpia(l) }
})

test('el Supervisor ve las dos formas de contradecirse y escala a una persona (sin_conflicto, reglas v2)', async () => {
  const l = laboratorio()
  try {
    const netas = await aprobadaPorElSupervisor(l)
    await apruebaYActiva(opciones(l), netas.taskId, netas.huella, ADMIN)
    const huellaReglas = createHash('sha256').update(readFileSync(RUTA_REGLAS, 'utf8'), 'utf8').digest('hex')
    // Desde la misma métrica hacia otra: sin cápsula activa, el Supervisor la aprueba (la prueba de harden y conflicto).
    const { capsula: clientes } = await corrigeVentas(l, { vuelta: { ...vuelta, fecha: '2026-12-27T11:00:00-06:00' }, a: 'ventas_clientes' })
    const mismo = (await juzga(l, clientes)).fila
    assert.equal(mismo?.estado, 'escalada')
    assert.equal(gate(mismo, 'sin_conflicto')?.evidencia, `contradice la cápsula activa ${netas.capsula.id} (ventas_brutas→ventas_netas) desde la misma métrica hacia otra: decide una persona`)
    assert.equal(mismo?.veredicto?.reglas_huella, huellaReglas, 'la huella de las reglas que juzgaron viaja en el veredicto')
    // En sentido contrario, con un término que el set no tiene: solo sin_conflicto la detiene.
    const vendido = { ...vuelta, instruccion: 'Quiero ver lo vendido en Golfo este año, mes a mes.', fecha: '2026-12-27T12:00:00-06:00', salida: { ...vuelta.salida, entendi: { ...vuelta.salida.entendi, metricas: ['ventas_netas'] }, titulo: 'Ventas netas de Golfo' } }
    const { capsula: contraria } = await corrige(l.libro, l.genes, DOMINIO_ESTUDIO, cat, { cliente: CLIENTE, vuelta: vendido, razon: 'metrica_equivocada', a: 'ventas_brutas', termino: 'lo vendido', autor: 'experta-01' })
    const opuesta = (await juzga(l, contraria)).fila
    assert.equal(opuesta?.estado, 'escalada')
    assert.equal(gate(opuesta, 'sin_conflicto')?.evidencia, `contradice la cápsula activa ${netas.capsula.id} (ventas_brutas→ventas_netas) en sentido contrario: decide una persona`)
    assert.deepEqual(opuesta?.veredicto?.gates.filter((g) => g.estado !== 'paso').map((g) => g.regla), ['sin_conflicto'])
  } finally { limpia(l) }
})
