/**
 * La evolución, fase 2 (spec 022; TAR-6, TAR-7 y lo que usa TAR-9): el libro de la capa, la estrategia y los topes, y
 * lo que el Supervisor calcula de su lado (aplicar, radio, benchmark del paquete y sombra del cliente). Sin modelo: la
 * historia es la de golfo_norte que ya está en `laboratorio/capa`, y el catálogo, el congelado de la evaluación.
 */
import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { construyeCatalogo, type Pregunta } from '../dist/index.js'
import {
  admiteCategoria, aplicaCapsula, benchmarkPaquete, cargaGenes, conteosDe, DOMINIO_ESTUDIO, estrategiaDe, excede,
  libroEnArchivos, LibroInvalido, precondicionesFallidas, radioDe, sombraCliente, topeEfectivo, type Capsula, type EventoNuevo,
  type Vuelta,
} from '../dist/evolucion/index.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const CAPAS = join(RAIZ, 'laboratorio', 'capa')
const gene = cargaGenes(join(RAIZ, 'genes'), DOMINIO_ESTUDIO).get('sustituye-metrica@1')!
const crudoCat = JSON.parse(readFileSync(join(RAIZ, 'evaluacion', 'catalogo-golfo-norte.json'), 'utf8'))
const cat = construyeCatalogo(crudoCat, crudoCat.dominios)
const set = (JSON.parse(readFileSync(join(RAIZ, 'evaluacion', 'set-referencia-v3.json'), 'utf8')) as { preguntas: Pregunta[] }).preguntas
const tableros = ['growth', 'ejecutivo', 'vacio'].map((id) => ({ id, tablero: JSON.parse(readFileSync(join(RAIZ, 'laboratorio', 'tableros', `${id}.json`), 'utf8')) as unknown }))

const temporal = () => mkdtempSync(join(tmpdir(), 'evolucion-'))
const archivosBajo = (dir: string): string[] => readdirSync(dir).flatMap((a) => (statSync(join(dir, a)).isDirectory() ? archivosBajo(join(dir, a)) : [join(dir, a)]))

/** La capa de golfo_norte del laboratorio, copiada: las pruebas escriben en la copia, nunca en la de git. */
function copiaCapa() {
  const raiz = temporal()
  cpSync(CAPAS, raiz, { recursive: true })
  return { raiz, libro: libroEnArchivos({ raiz, region: 'local', cliente: 'golfo_norte' }) }
}

const capsula = (vuelta: string, cambios: Partial<Capsula> = {}): Capsula => ({
  id: 'cap-golfo-0001', cliente: 'golfo_norte', gene: 'sustituye-metrica@1', razon: 'metrica_equivocada', entidad: 'ventas_brutas→ventas_netas',
  parametros: { termino: 'ventas', de: 'ventas_brutas', a: 'ventas_netas' },
  evidencia: { vuelta, antes: { metricas: ['ventas_brutas'] }, despues: { metricas: ['ventas_netas'] } },
  autor: 'experta-01', vigente_desde: '2026-12-27T10:00:00-06:00', registrado: '2026-12-27T10:05:00-06:00', activable: true,
  ...cambios,
})
const alReves = (vuelta: string) => capsula(vuelta, {
  entidad: 'ventas_netas→ventas_brutas', parametros: { termino: 'ventas', de: 'ventas_netas', a: 'ventas_brutas' },
  evidencia: { vuelta, antes: { metricas: ['ventas_netas'] }, despues: { metricas: ['ventas_brutas'] } },
})

const evento = (cambios: Partial<EventoNuevo> = {}): EventoNuevo => ({
  tipo: 'propuesta', capsula: 'cap-golfo-0001', actor: 'experta-01', vigente_desde: '2026-12-27T10:00:00-06:00',
  registrado: '2026-12-27T10:05:00-06:00', datos: {}, ...cambios,
})

/** La vuelta que la persona corrige: el agente entendió ventas brutas donde ella dijo «ventas». */
async function conVueltaCorregida(libro: ReturnType<typeof libroEnArchivos>): Promise<Vuelta> {
  return libro.agregaVuelta({
    instruccion: 'Quiero ver las ventas de Golfo de este año, mes a mes.',
    contexto: { tablero: 'vacio', seleccion: null },
    salida: { tipo: 'crear', responde: true, entendi: { metricas: ['ventas_brutas'], dimensiones: ['metric_time__month'], filtros: [], periodo: { desde: '2026-01', hasta: '2026-09' }, comparar: null }, titulo: 'Ventas brutas de Golfo' },
    prompt: 'nucleo:prueba', fecha: '2026-12-27T10:00:00-06:00', aplicada: false,
  })
}

test('la historia de golfo_norte del laboratorio: 30 vueltas de desarrollo, encadenadas y aplicadas (TAR-6)', async () => {
  const libro = libroEnArchivos({ raiz: CAPAS, region: 'local', cliente: 'golfo_norte' })
  const h = await libro.historia()
  assert.equal(h.length, 30)
  const desarrollo = new Set(set.filter((q) => q.particion === 'desarrollo').map((q) => q.id))
  assert.ok(h.every((v) => desarrollo.has(String(v.contexto['pregunta']))), 'ninguna vuelta de la retenida: está a ciegas')
  assert.equal(h.filter((v) => v.aplicada).length, 30)
  assert.deepEqual(await libro.verifica(), { ok: true, cabezas: { eventos: null, historia: { n: 30, hash: h[29]!.hash } } })
})

test('el libro: editar o borrar una fila rompe la cadena; la última solo se nota contra el ancla (TAR-7)', async () => {
  const { raiz, libro } = copiaCapa()
  try {
    for (const tipo of ['propuesta', 'aprobacion', 'activacion'] as const) await libro.agregaEvento(evento({ tipo }))
    const sano = await libro.verifica()
    assert.equal(sano.ok, true)
    const ancla = sano.ok ? sano.cabezas.eventos! : null
    const ruta = join(raiz, 'local', 'golfo_norte', 'evolucion', 'eventos.jsonl')
    const original = readFileSync(ruta, 'utf8')
    const lineas = original.trimEnd().split('\n')
    const casos: [string, string, RegExp][] = [
      ['editar el actor', original.replace('"actor":"experta-01"', '"actor":"otra-persona"'), /la editaron/],
      ['borrar la de en medio', `${[lineas[0], lineas[2]].join('\n')}\n`, /falta o sobra una fila/],
      ['reordenar', `${[lineas[1], lineas[0], lineas[2]].join('\n')}\n`, /falta o sobra una fila/],
    ]
    for (const [que, texto, motivo] of casos) {
      writeFileSync(ruta, texto)
      const v = await libro.verifica()
      assert.ok(!v.ok && motivo.test(v.motivo), `${que}: ${JSON.stringify(v)}`)
      await assert.rejects(libro.agregaEvento(evento()), LibroInvalido, `${que}: con la cadena rota no se agrega nada`)
    }
    writeFileSync(ruta, `${lineas.slice(0, 2).join('\n')}\n`)
    assert.equal((await libro.verifica()).ok, true, 'sin ancla, quitar la última pasa: es tamper-evident, no tamper-proof')
    const conAncla = await libro.verifica({ eventos: ancla! })
    assert.ok(!conAncla.ok && /ancla/.test(conAncla.motivo), 'con el ancla, sí se nota')
    writeFileSync(ruta, original)
    assert.equal((await libro.verifica({ eventos: ancla! })).ok, true, 'control: restaurado, verifica con el ancla')
  } finally { rmSync(raiz, { recursive: true, force: true }) }
})

test('el libro escribe solo en la capa de su cliente y su región (RF-13)', async () => {
  const raiz = temporal()
  try {
    const libro = libroEnArchivos({ raiz, region: 'mx-centro', cliente: 'golfo_norte' })
    await libro.agregaEvento(evento())
    await libro.agregaVuelta({ instruccion: 'x', contexto: {}, salida: {}, prompt: 'p', fecha: '2026-12-27T10:00:00-06:00', aplicada: true })
    const fuera = archivosBajo(raiz).map((a) => relative(raiz, a)).filter((a) => !a.startsWith(join('mx-centro', 'golfo_norte', 'evolucion')))
    assert.deepEqual(fuera, [])
    await assert.rejects(libro.agregaEvento(evento({ datos: { capsula: { cliente: 'otro_cliente' } } })), /otro cliente/)
    for (const malo of [{ cliente: '../otro' }, { cliente: 'golfo_norte', region: '../..' }, { cliente: 'Golfo' }]) {
      assert.throws(() => libroEnArchivos({ raiz, region: 'mx-centro', ...malo }), LibroInvalido, JSON.stringify(malo))
    }
  } finally { rmSync(raiz, { recursive: true, force: true }) }
})

test('estrategia y topes (RF-9, RF-10, RF-20 a RF-22)', () => {
  assert.equal(estrategiaDe(undefined), 'balanced')
  assert.equal(estrategiaDe(null), 'balanced')
  assert.equal(estrategiaDe('harden'), 'harden')
  assert.throws(() => estrategiaDe('innovate'), /solo hay balanced y harden/)
  assert.equal(admiteCategoria('harden', 'mejora'), false)
  assert.equal(admiteCategoria('harden', 'reparacion'), true)
  assert.equal(admiteCategoria('balanced', 'mejora'), true)
  const paquete = gene.limites
  assert.deepEqual(topeEfectivo(paquete, { tableros: 2 }), { tope: { ...paquete, tableros: 2 }, rechazado: null })
  const mayor = topeEfectivo(paquete, { tableros: 2, vueltas: 999 })
  assert.deepEqual(mayor.tope, paquete, 'RF-22: un campo mayor tumba el tope entero del admin')
  assert.match(mayor.rechazado ?? '', /sube vueltas/)
  assert.match(topeEfectivo(paquete, { tableros: -1 }).rechazado ?? '', /enteros/)
  assert.deepEqual(excede({ metricas: 1, tableros: 6, procesos: 0, vueltas: 3 }, paquete), ['tableros 6 > 5'])
})

test('aplicar: «ventas» cambia brutas por netas, salvo cuando la persona nombró las brutas', () => {
  const c = capsula(`sha256:${'a'.repeat(64)}`)
  const plan = { entendi: { metricas: ['ventas_brutas', 'pedidos'], dimensiones: [], filtros: [], periodo: null, comparar: null }, operaciones: [{ op: 'agregar', componente: { metrica: 'ventas_brutas' } }], titulo: 'Ventas brutas por región' }
  const r = aplicaCapsula(plan, 'Las VENTAS por región, porfa', c, gene, cat)
  assert.ok(r.dispara)
  assert.deepEqual(r.plan.entendi.metricas, ['ventas_netas', 'pedidos'])
  assert.deepEqual(r.plan.operaciones, [{ op: 'agregar', componente: { metrica: 'ventas_netas' } }])
  assert.equal(r.plan.titulo, 'Ventas netas por región')
  const n071 = set.find((q) => q.id === 'n071')!
  const nombro = aplicaCapsula({ ...plan, entendi: { ...plan.entendi, metricas: ['ventas_brutas', 'ventas_netas'] } }, n071.instruccion, c, gene, cat)
  assert.deepEqual(nombro, { dispara: false, motivo: 'la persona nombró ventas_brutas' })
  assert.equal(aplicaCapsula(plan, 'el ticket promedio', c, gene, cat).dispara, false, '«ventas» como palabra entera')
  assert.deepEqual(precondicionesFallidas(c, gene, cat), [])
  const sinUnidad = capsula('x', { parametros: { termino: 'ventas', de: 'ventas_brutas', a: 'pedidos' } })
  assert.match(precondicionesFallidas(sinUnidad, gene, cat).join(), /misma_unidad/)
  assert.match(precondicionesFallidas(capsula('x', { parametros: { termino: 'ventas', de: 'ventas_brutas', a: 'ventas_inventadas' } }), gene, cat).join(), /metricas_existen/)
})

test('benchmark del paquete: la cápsula buena no cambia ninguna respuesta esperada; la del revés sí (RF-6)', () => {
  const bueno = benchmarkPaquete(capsula(`sha256:${'a'.repeat(64)}`), gene, set, cat)
  assert.equal(bueno.estado, 'pasa', JSON.stringify(bueno.cambia))
  assert.ok(bueno.revisadas >= 80, `revisa las que responden con métrica (${bueno.revisadas})`)
  const malo = benchmarkPaquete(alReves(`sha256:${'a'.repeat(64)}`), gene, set, cat)
  assert.equal(malo.estado, 'falla')
  assert.ok(malo.cambia.some((c) => c.id === 'n043'), '«quiero ver ventas» espera netas')
})

test('sombra del cliente: pasa con la buena, falla con la del revés y espera sin historia (RF-6, RF-7)', async () => {
  const { raiz, libro } = copiaCapa()
  try {
    const corregida = await conVueltaCorregida(libro)
    const historia = await libro.historia()
    assert.deepEqual(sombraCliente(capsula(corregida.huella), gene, historia, cat), { estado: 'pasa', revisadas: 30 })
    const reves = sombraCliente(alReves(corregida.huella), gene, historia, cat)
    assert.equal(reves.estado, 'falla')
    assert.ok(reves.estado === 'falla' && reves.cambia.length > 0 && reves.corregida !== null)
    assert.deepEqual(sombraCliente(capsula(corregida.huella), gene, historia.slice(10), cat), { estado: 'pasa', revisadas: 20 }, 'en el mínimo, pasa')
    assert.deepEqual(sombraCliente(capsula(corregida.huella), gene, historia.slice(11), cat), { estado: 'espera_historia', motivo: '19 vueltas aplicadas sin corregir; hacen falta 20' })
    assert.equal(sombraCliente(capsula(`sha256:${'b'.repeat(64)}`), gene, historia, cat).estado, 'espera_historia', 'sin la vuelta corregida, espera')
  } finally { rmSync(raiz, { recursive: true, force: true }) }
})

test('radio: la buena mueve 1 métrica, ningún tablero del laboratorio y solo la vuelta corregida (RF-4)', async () => {
  const { raiz, libro } = copiaCapa()
  try {
    const corregida = await conVueltaCorregida(libro)
    const historia = await libro.historia()
    const r = radioDe(capsula(corregida.huella), gene, { historia, tableros, alertas: [{ id: 'alerta-1', metrica: 'ventas_netas' }], cat })
    assert.deepEqual(r, { metricas: ['ventas_brutas'], tableros: [], procesos: [], vueltas: [corregida.huella] })
    const reves = conteosDe(radioDe(alReves(corregida.huella), gene, { historia, tableros, alertas: [{ id: 'alerta-1', metrica: 'ventas_netas' }], cat }))
    assert.equal(reves.metricas, 1)
    assert.ok(reves.tableros >= 2, `growth y ejecutivo usan ventas_netas (${reves.tableros})`)
    assert.equal(reves.procesos, 1)
    assert.ok(reves.vueltas >= 1)
  } finally { rmSync(raiz, { recursive: true, force: true }) }
})
