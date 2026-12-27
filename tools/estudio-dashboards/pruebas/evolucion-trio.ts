/**
 * La evolución en el trío (spec 022, fase 2; TAR-8, TAR-9 y TAR-10): una corrección en golfo_norte deja la cápsula
 * candidata, abre la solicitud y el Supervisor la juzga con `reglas/evolucion.json`. Todo en un proceso y sin modelo.
 *
 * Casi todas firman una COPIA del gene en un temporal, con un firmante de prueba, para no depender de la firma del repo.
 * Una prueba aparte usa el gene del repo tal cual, que el laboratorio firmó el 2026-12-27 (TAR-5), y otra le quita la
 * firma a una copia para comprobar que entonces el Supervisor rechaza.
 */
import assert from 'node:assert/strict'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { validaCurp, validaNss, validaRfc } from '../../extractor-documental/dist/index.js'
import { anonimiza } from '../../soporte-sap/dist/index.js'
import { construyeCatalogo, type Pregunta } from '../dist/index.js'
import { cargaGenes, corrige, DOMINIO_ESTUDIO, huellaGene, libroEnArchivos, type Capsula, type Gene, type Topes } from '../dist/evolucion/index.js'
import { creaChequeos, detectorDePersonales } from '../dist/evolucion/trio/chequeos.js'
import { inquilinoDe } from '../dist/evolucion/trio/departamento.js'
import { armaTrioEvolucion } from '../dist/evolucion/trio/laboratorio.js'
import { BANCO_PERSONALES } from './_banco-personales.ts'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const crudoCat = JSON.parse(readFileSync(join(RAIZ, 'evaluacion', 'catalogo-golfo-norte.json'), 'utf8'))
const cat = construyeCatalogo(crudoCat, crudoCat.dominios)
const preguntas = (JSON.parse(readFileSync(join(RAIZ, 'evaluacion', 'set-referencia-v3.json'), 'utf8')) as { preguntas: Pregunta[] }).preguntas
const tableros = ['growth', 'ejecutivo', 'vacio'].map((id) => ({ id, tablero: JSON.parse(readFileSync(join(RAIZ, 'laboratorio', 'tableros', `${id}.json`), 'utf8')) as unknown }))
const detecta = detectorDePersonales((t) => anonimiza(t, { rfc: (x) => validaRfc(x), curp: validaCurp, nss: validaNss }))
const CLIENTE = 'golfo_norte'
const INQUILINO = inquilinoDe(CLIENTE)

/** Una copia de `genes/` con el gene firmado por un firmante de prueba (no es la firma del laboratorio). */
function genesFirmados(dir: string): Map<string, Gene> {
  cpSync(join(RAIZ, 'genes'), dir, { recursive: true })
  for (const g of cargaGenes(dir, DOMINIO_ESTUDIO).values()) {
    writeFileSync(join(dir, `${g.id}.v${g.version}.json`), JSON.stringify({ ...g, firma: { por: 'firmante-de-prueba', fecha: '2026-12-27', huella: huellaGene(g) } }, null, 2))
  }
  return cargaGenes(dir, DOMINIO_ESTUDIO)
}

interface Lab { raiz: string; trio: ReturnType<typeof armaTrioEvolucion>; libro: ReturnType<typeof libroEnArchivos>; genes: Map<string, Gene> }

function laboratorio(o: { topeAdmin?: Partial<Topes>; sinDetector?: boolean; genesDelRepo?: boolean } = {}): Lab {
  const raiz = mkdtempSync(join(tmpdir(), 'evolucion-trio-'))
  cpSync(join(RAIZ, 'laboratorio', 'capa'), join(raiz, 'capa'), { recursive: true })
  const genes = o.genesDelRepo ? cargaGenes(join(RAIZ, 'genes'), DOMINIO_ESTUDIO) : genesFirmados(join(raiz, 'genes'))
  const libroDe = (cliente: string) => libroEnArchivos({ raiz: join(raiz, 'capa'), region: 'local', cliente })
  const trio = armaTrioEvolucion({
    raiz: join(raiz, 'trio'), genes, dominio: DOMINIO_ESTUDIO, clientes: [CLIENTE], libroDe,
    referenciaDe: () => ({ cat, preguntas, tableros, alertas: [], topeAdmin: o.topeAdmin ?? null, ...(o.sinDetector ? {} : { detectaPersonales: detecta }) }),
  })
  return { raiz, trio, libro: libroDe(CLIENTE), genes }
}

/** La vuelta que la persona corrige: el agente entendió ventas brutas donde ella dijo «ventas». */
const vuelta = {
  instruccion: 'Quiero ver las ventas de Golfo de este año, mes a mes.',
  contexto: { tablero: 'vacio', seleccion: null },
  salida: { tipo: 'crear', responde: true, entendi: { metricas: ['ventas_brutas'], dimensiones: ['metric_time__month'], filtros: [], periodo: { desde: '2026-01', hasta: '2026-09' }, comparar: null }, titulo: 'Ventas brutas de Golfo' },
  prompt: 'nucleo:prueba', fecha: '2026-12-27T10:00:00-06:00',
}

/** Corrige, propone y espera al Supervisor. */
async function juzga(l: Lab, c: Capsula) {
  const s = await l.trio.propone(c)
  await l.trio.orq.quietas()
  const taskId = s.tareas[0]?.task_id
  const fila = taskId ? await l.trio.orq.lee(INQUILINO, taskId) : null
  return { s, fila, taskId }
}
const corrigeVentas = (l: Lab, cambios: Record<string, unknown> = {}) =>
  corrige(l.libro, l.genes, DOMINIO_ESTUDIO, cat, { cliente: CLIENTE, vuelta, razon: 'metrica_equivocada', a: 'ventas_netas', autor: 'experta-01', ...cambios })
const gate = (fila: Awaited<ReturnType<typeof juzga>>['fila'], regla: string) => fila?.veredicto?.gates.find((g) => g.regla === regla)

test('una corrección de ventas_brutas a ventas_netas deja la cápsula candidata y abre la solicitud (TAR-8)', async () => {
  const l = laboratorio()
  try {
    const { capsula, vuelta: v } = await corrigeVentas(l)
    assert.equal(capsula.gene, 'sustituye-metrica@1')
    assert.deepEqual(capsula.parametros, { termino: 'ventas', de: 'ventas_brutas', a: 'ventas_netas' }, 'el término sale de la instrucción')
    assert.equal(capsula.entidad, 'ventas_brutas→ventas_netas')
    assert.equal(capsula.evidencia.vuelta, v.huella)
    assert.equal(v.aplicada, false, 'la vuelta corregida entra a la historia como no aplicada')
    const { s } = await juzga(l, capsula)
    assert.equal(s.fase, 'en_revision')
    assert.equal(s.tareas.length, 1)
    const eventos = await l.libro.eventos()
    assert.deepEqual(eventos.map((e) => e.tipo), ['propuesta'])
    assert.equal((eventos[0]!.datos['capsula'] as Capsula).id, capsula.id)
    assert.equal((await l.libro.verifica()).ok, true)
  } finally { rmSync(l.raiz, { recursive: true, force: true }) }
})

test('el Supervisor aprueba la buena, con el radio en la evidencia, y espera a la persona (TAR-9, RF-4)', async () => {
  const l = laboratorio()
  try {
    const { fila } = await juzga(l, (await corrigeVentas(l)).capsula)
    assert.equal(fila?.estado, 'aprobada', JSON.stringify(fila?.veredicto?.hallazgos))
    assert.equal(fila?.veredicto?.gates.length, 9)
    assert.match(gate(fila, 'radio_impacto')?.evidencia ?? '', /^radio: métricas 1 \(ventas_brutas\), tableros 0, procesos 0, vueltas 1; tope 1\/5\/3\/30$/)
    assert.match(gate(fila, 'sombra_cliente')?.evidencia ?? '', /30 vueltas aplicadas sin cambio/)
    assert.equal((await l.trio.orq.vigencia(INQUILINO, fila!.task_id)), 'sin_aprobar', 'aprobar es de una persona; la fase 3 activa')
  } finally { rmSync(l.raiz, { recursive: true, force: true }) }
})

test('la que cambia una respuesta esperada del set sale rechazada y el libro lo asienta (TAR-9, RF-6, RF-7)', async () => {
  const l = laboratorio()
  try {
    const vueltaNetas = { ...vuelta, salida: { ...vuelta.salida, entendi: { ...vuelta.salida.entendi, metricas: ['ventas_netas'] } } }
    const { capsula } = await corrige(l.libro, l.genes, DOMINIO_ESTUDIO, cat, { cliente: CLIENTE, vuelta: vueltaNetas, razon: 'metrica_equivocada', a: 'ventas_brutas', autor: 'experta-01' })
    const { fila, taskId } = await juzga(l, capsula)
    assert.equal(fila?.veredicto?.veredicto, 'rechazado')
    assert.equal(gate(fila, 'benchmark_paquete')?.estado, 'fallo')
    assert.match(gate(fila, 'benchmark_paquete')?.evidencia ?? '', /^cambia 12 respuestas esperadas del set: n016 /)
    assert.equal(fila?.intentos, 1, 'un solo intento: el motor es determinista')
    assert.equal(await l.trio.asienta(capsula, taskId!), 'rechazo')
    assert.deepEqual((await l.libro.eventos()).map((e) => e.tipo), ['propuesta', 'rechazo'])
    assert.equal(await l.trio.asienta(capsula, taskId!), 'rechazo', 'asentar dos veces no duplica')
    assert.equal((await l.libro.eventos()).length, 2)
  } finally { rmSync(l.raiz, { recursive: true, force: true }) }
})

test('la sombra protege lo que el cliente ya aplicó aunque el paquete no lo vea (TAR-9, RF-6)', async () => {
  const l = laboratorio()
  try {
    // La persona pidió «ventas por canal», el agente entendió brutas y ella lo aplicó así: en su capa, ahí son brutas.
    await l.libro.agregaVuelta({ ...vuelta, instruccion: 'Las ventas por canal de este año.', salida: { ...vuelta.salida, titulo: 'Ventas brutas por canal' }, aplicada: true })
    const { fila } = await juzga(l, (await corrigeVentas(l)).capsula)
    assert.equal(gate(fila, 'benchmark_paquete')?.estado, 'paso', 'el set del paquete no la ve')
    assert.equal(gate(fila, 'sombra_cliente')?.estado, 'fallo')
    assert.match(gate(fila, 'sombra_cliente')?.evidencia ?? '', /cambia 1 vueltas aplicadas/)
    assert.equal(fila?.veredicto?.veredicto, 'rechazado')
  } finally { rmSync(l.raiz, { recursive: true, force: true }) }
})

test('sobre el tope escala al laboratorio sin otro intento; un tope del admin mayor se rechaza (TAR-9, RF-5, RF-21, RF-22)', async () => {
  const bajo = laboratorio({ topeAdmin: { vueltas: 0 } })
  try {
    const { capsula } = await corrigeVentas(bajo)
    const { fila, taskId } = await juzga(bajo, capsula)
    assert.equal(fila?.estado, 'escalada')
    assert.equal(fila?.intentos, 1)
    assert.match(fila?.motivo ?? '', /RF-5, va al laboratorio: vueltas 1 > 0/)
    assert.equal(await bajo.trio.asienta(capsula, taskId!), 'escalada')
  } finally { rmSync(bajo.raiz, { recursive: true, force: true }) }
  const alto = laboratorio({ topeAdmin: { tableros: 50 } })
  try {
    const { fila } = await juzga(alto, (await corrigeVentas(alto)).capsula)
    assert.equal(fila?.estado, 'aprobada')
    assert.match(gate(fila, 'radio_impacto')?.evidencia ?? '', /tope 1\/5\/3\/30 \(el tope del admin sube tableros sobre el del paquete: se rechaza y queda el del paquete\)/)
  } finally { rmSync(alto.raiz, { recursive: true, force: true }) }
})

test('una corrección que no cambiaría su propia vuelta no sale: la persona nombró la métrica (TAR-8)', async () => {
  const l = laboratorio()
  try {
    const nombrada = { ...vuelta, instruccion: 'Muéstrame las ventas brutas por región en 2026' }
    await assert.rejects(corrige(l.libro, l.genes, DOMINIO_ESTUDIO, cat, { cliente: CLIENTE, vuelta: nombrada, razon: 'metrica_equivocada', a: 'ventas_netas', autor: 'experta-01' }), /no cambiaría la vuelta que corriges: la persona nombró ventas_brutas/)
    assert.equal((await l.libro.historia()).length, 30, 'y no deja una vuelta suelta en la historia')
  } finally { rmSync(l.raiz, { recursive: true, force: true }) }
})

test('sin gene que la cubra, la corrección queda registrada como no activable y no llega al Supervisor (RF-23)', async () => {
  const l = laboratorio()
  try {
    const { capsula } = await corrige(l.libro, l.genes, DOMINIO_ESTUDIO, cat, { cliente: CLIENTE, vuelta, razon: 'filtro_equivocado', autor: 'experta-01' })
    assert.equal(capsula.gene, null)
    assert.equal(capsula.activable, false)
    const s = await l.trio.propone(capsula)
    assert.equal(s.fase, 'rechazada')
    assert.match(s.rechazo ?? '', /RF-23/)
    assert.deepEqual(s.tareas, [])
    assert.deepEqual((await l.libro.eventos()).map((e) => e.tipo), ['propuesta', 'rechazo'])
    assert.match(String((await l.libro.eventos())[1]!.datos['motivo']), /no cambia nada/)
  } finally { rmSync(l.raiz, { recursive: true, force: true }) }
})

test('con el gene del repo tal cual: firmado por el laboratorio, la buena pasa; sin firma, se rechaza (TAR-5)', async () => {
  const l = laboratorio({ genesDelRepo: true })
  try {
    const gene = l.genes.get('sustituye-metrica@1')!
    assert.ok(gene.firma, 'el laboratorio firmó el gene el 2026-12-27')
    const { fila } = await juzga(l, (await corrigeVentas(l)).capsula)
    assert.equal(fila?.estado, 'aprobada', JSON.stringify(fila?.veredicto?.hallazgos))
    assert.match(gate(fila, 'esquema')?.evidencia ?? '', /sustituye-metrica@1 está firmado/)
  } finally { rmSync(l.raiz, { recursive: true, force: true }) }
  const sinFirma = laboratorio()
  try {
    const dir = join(sinFirma.raiz, 'genes-sin-firma')
    cpSync(join(RAIZ, 'genes'), dir, { recursive: true })
    const crudo = JSON.parse(readFileSync(join(dir, 'sustituye-metrica.v1.json'), 'utf8')) as Record<string, unknown>
    writeFileSync(join(dir, 'sustituye-metrica.v1.json'), JSON.stringify({ ...crudo, firma: null }))
    const genes = cargaGenes(dir, DOMINIO_ESTUDIO)
    const { capsula } = await corrige(sinFirma.libro, genes, DOMINIO_ESTUDIO, cat, { cliente: CLIENTE, vuelta, razon: 'metrica_equivocada', a: 'ventas_netas', autor: 'experta-01' })
    const sinFirmaTrio = armaTrioEvolucion({
      raiz: join(sinFirma.raiz, 'trio-sin-firma'), genes, dominio: DOMINIO_ESTUDIO, clientes: [CLIENTE], libroDe: () => sinFirma.libro,
      referenciaDe: () => ({ cat, preguntas, tableros, alertas: [], topeAdmin: null, detectaPersonales: detecta }),
    })
    const s = await sinFirmaTrio.propone(capsula)
    await sinFirmaTrio.orq.quietas()
    const fila = await sinFirmaTrio.orq.lee(INQUILINO, s.tareas[0]!.task_id)
    assert.equal(fila?.veredicto?.veredicto, 'rechazado')
    assert.match(gate(fila, 'esquema')?.evidencia ?? '', /no tiene la firma vigente del laboratorio/)
  } finally { rmSync(sinFirma.raiz, { recursive: true, force: true }) }
})

test('datos personales en el término: rechazo, y la evidencia nombra el tipo, no el dato (TAR-10)', async () => {
  const l = laboratorio()
  try {
    const conNombre = { ...vuelta, instruccion: 'Quiero ver lo de Juan Pérez de este año, mes a mes.' }
    const { capsula } = await corrige(l.libro, l.genes, DOMINIO_ESTUDIO, cat, { cliente: CLIENTE, vuelta: conNombre, razon: 'metrica_equivocada', a: 'ventas_netas', termino: 'Juan Pérez', autor: 'experta-01' })
    const { fila } = await juzga(l, capsula)
    assert.equal(gate(fila, 'sin_datos_personales')?.estado, 'fallo')
    assert.match(gate(fila, 'sin_datos_personales')?.evidencia ?? '', /parametros\.termino: NOMBRE/)
    assert.doesNotMatch(JSON.stringify(fila?.veredicto), /Juan|Pérez/)
  } finally { rmSync(l.raiz, { recursive: true, force: true }) }
  const sin = laboratorio({ sinDetector: true })
  try {
    const { fila } = await juzga(sin, (await corrigeVentas(sin)).capsula)
    assert.equal(gate(fila, 'sin_datos_personales')?.estado, 'no_ejecutable', 'sin detector no se afirma nada')
    assert.equal(fila?.veredicto?.veredicto, 'rechazado')
  } finally { rmSync(sin.raiz, { recursive: true, force: true }) }
})

/**
 * El banco contra los detectores de `anonimiza` (Soporte SAP), corrido por primera vez el 2026-12-27. Lo que no hace
 * como dice la etiqueta va declarado aquí; si cambia, esta prueba lo dice y el banco no se toca para que cuadre.
 */
const FALSOS_POSITIVOS = ['Monterrey Centro', 'Lácteos y Frescos']
/** Agregadas DESPUÉS de la primera corrida, de la limitación que declara `anonimiza.ts`: un nombre en minúsculas, sin
 * contexto y fuera de su lista de nombres comunes pasa. */
const PASAN_SIN_DETECTARSE = [{ texto: 'ventas de xochiquetzal', nota: 'nombre poco común, en minúsculas y sin contexto' }]

test('el banco de datos personales: lo que caza, lo que no y lo que caza de más (TAR-10)', () => {
  const malos = BANCO_PERSONALES.filter((e) => (detecta(e.texto).length > 0) !== e.personal).map((e) => e.texto)
  assert.deepEqual(malos, FALSOS_POSITIVOS, 'solo los falsos positivos declarados; ningún personal se escapa del banco')
  assert.ok(BANCO_PERSONALES.filter((e) => e.personal).length >= 15)
  for (const e of PASAN_SIN_DETECTARSE) assert.deepEqual(detecta(e.texto), [], `declarado: ${e.nota}`)
})

test('el Supervisor no le cree al workspace: otra cápsula que la del libro, o un archivo de más, no pasan', async () => {
  const l = laboratorio()
  try {
    const { capsula } = await corrigeVentas(l)
    await l.libro.agregaEvento({ tipo: 'propuesta', capsula: capsula.id, actor: capsula.autor, vigente_desde: capsula.vigente_desde, registrado: capsula.registrado, datos: { capsula } })
    const dir = join(l.raiz, 'ws')
    const ctx = (archivos: string[]) => ({ raiz: dir, inquilino: INQUILINO, taskId: 't-1', departamento: 'evolucion', archivos, referencia: { libro: l.libro, genes: l.genes, dominio: DOMINIO_ESTUDIO, cat, preguntas, tableros, alertas: [], detectaPersonales: detecta } })
    const ch = creaChequeos()
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'capsula.json'), JSON.stringify(capsula))
    assert.deepEqual((await ch.esquema(ctx(['capsula.json']))).hallazgos, [], 'control: la del libro pasa')
    writeFileSync(join(dir, 'capsula.json'), JSON.stringify({ ...capsula, autor: 'otra-persona' }))
    assert.match((await ch.esquema(ctx(['capsula.json']))).hallazgos[0]?.evidencia ?? '', /no es la que quedó en el libro/)
    assert.match((await ch.solo_lo_suyo(ctx(['capsula.json', 'extra.sh']))).hallazgos[0]?.evidencia ?? '', /extra\.sh/)
    writeFileSync(join(dir, 'capsula.json'), JSON.stringify({ ...capsula, parametros: { ...capsula.parametros, termino: 'select a from b' } }))
    assert.match((await ch.sin_codigo(ctx(['capsula.json']))).hallazgos[0]?.evidencia ?? '', /parece SQL/, 'segundo cerrojo: aunque el esquema ya lo rechaza')
  } finally { rmSync(l.raiz, { recursive: true, force: true }) }
})
