/**
 * La regla de tres (spec 022, fase 5; TAR-20) de punta a punta. Tres clientes dummy activan la cápsula equivalente por
 * el trío de la evolución, y cada activación avisa al conteo central de la plataforma: la migración 011, en el PGlite
 * del laboratorio. El trío del laboratorio arma la propuesta de gene del paquete con la evidencia anonimizada en cada
 * capa. Sin modelo.
 *
 * Vive aquí y no en el Estudio porque la plataforma ya depende del `dist` del Estudio (sus contratos y el alta del
 * laboratorio): del otro lado, las dos herramientas quedaban en ciclo, y `prepara-gate` lo rechaza.
 */
import './_entorno.ts'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { validaCurp, validaNss, validaRfc } from '../../extractor-documental/dist/index.js'
import { anonimiza } from '../../soporte-sap/dist/index.js'
import { clientesConCapsula, registraCapsulaVerificada } from '../dist/grafo/soluciones.js'
import { claveEquivalencia, corrige, DOMINIO_ESTUDIO, evidenciaDeCapa, libroEnArchivos, revisaPropuesta, seudonimoDe, type Evidencia, type Gene } from '../../estudio-dashboards/dist/evolucion/index.js'
import { apruebaYActiva, revierte, type AvisoConteo } from '../../estudio-dashboards/dist/evolucion/trio/activa.js'
import { inquilinoDe } from '../../estudio-dashboards/dist/evolucion/trio/departamento.js'
import { armaTrioEvolucion } from '../../estudio-dashboards/dist/evolucion/trio/laboratorio.js'
import { DEPARTAMENTO_PAQUETE, INQUILINO_LABORATORIO, reuneEvidencias, type FuentesPaquete } from '../../estudio-dashboards/dist/evolucion/trio/paquete.js'
import { creaChequeosPaquete } from '../../estudio-dashboards/dist/evolucion/trio/paquete-chequeos.js'
import { armaTrioPaquete, guardaAprobada } from '../../estudio-dashboards/dist/evolucion/trio/paquete-laboratorio.js'
import { controlSembrado } from './_control.ts'
import { cat, detecta, genesFirmados, preguntas, RAIZ, tableros, vuelta } from '../../estudio-dashboards/pruebas/_lab-evolucion.ts'

/** Los tres clientes dummy y su tenant en el plano de control sintético. */
const TENANT = { golfo_norte: 't-golfo', centro_sur: 't-centro', norte_alto: 't-norte' } as const
type Cliente = keyof typeof TENANT
const CLIENTES = Object.keys(TENANT) as Cliente[]
const anonimizaCapa = (t: string) => anonimiza(t, { rfc: (x) => validaRfc(x), curp: validaCurp, nss: validaNss })
const ADMIN = 'admin-cliente'
/** El secreto de cada capa para el seudónimo: no sale de ella. */
const SAL = Object.fromEntries(CLIENTES.map((c) => [c, randomBytes(24).toString('hex')])) as Record<Cliente, string>

async function regla(o: { sinAnonimizar?: readonly Cliente[] } = {}) {
  const raiz = mkdtempSync(join(tmpdir(), 'evolucion-paquete-'))
  const capas = join(raiz, 'capa')
  for (const c of CLIENTES) cpSync(join(RAIZ, 'laboratorio', 'capa', 'local', 'golfo_norte'), join(capas, 'local', c), { recursive: true })
  const genes = genesFirmados(join(raiz, 'genes'))
  const libroDe = (c: string) => libroEnArchivos({ raiz: capas, region: 'local', cliente: c })
  const { base } = await controlSembrado()
  const avisa = async (a: AvisoConteo) => { await registraCapsulaVerificada(base, { tenant: TENANT[a.cliente as Cliente], clave: a.clave, ok: a.ok }) }
  const trio = armaTrioEvolucion({
    raiz: join(raiz, 'trio'), genes, dominio: DOMINIO_ESTUDIO, clientes: CLIENTES, libroDe,
    referenciaDe: () => ({ cat, preguntas, tableros, alertas: [], topeAdmin: null, detectaPersonales: detecta }),
  })
  /** Corrige, juzga, aprueba y activa en un cliente; la activación avisa al conteo central. */
  const activaEn = async (c: Cliente, cambios: Record<string, unknown> = {}, aviso: typeof avisa = avisa) => {
    const { capsula } = await corrige(libroDe(c), genes, DOMINIO_ESTUDIO, cat, { cliente: c, vuelta, razon: 'metrica_equivocada', a: 'ventas_netas', autor: 'experta-01', ...cambios })
    const s = await trio.propone(capsula)
    await trio.orq.quietas()
    const fila = await trio.orq.lee(inquilinoDe(c), s.tareas[0]!.task_id)
    assert.equal(fila?.estado, 'aprobada', JSON.stringify(fila?.veredicto?.hallazgos))
    const r = await apruebaYActiva({ trio, libro: libroDe(c), genes, dominio: DOMINIO_ESTUDIO, avisa: aviso }, fila!.task_id, fila!.huella!, ADMIN)
    assert.equal(r.ok, true, JSON.stringify(r))
    if (aviso === avisa) assert.equal(r.ok && r.aviso, undefined, 'el conteo central se enteró')
    return Object.assign(capsula, { resultado: r })
  }
  const fuentes: FuentesPaquete = {
    cuentaClientes: (k) => clientesConCapsula(base, k),
    capas: CLIENTES.map((c) => (k: string) => evidenciaDeCapa(libroDe(c), k, { genes, sal: SAL[c], ...(o.sinAnonimizar?.includes(c) ? {} : { anonimiza: anonimizaCapa }) })),
  }
  const paquete = armaTrioPaquete({ raiz: join(raiz, 'trio-paquete'), fuentes, genes, referencia: { cat, preguntas, detectaPersonales: detecta } })
  const propone = async (clave: string) => {
    const s = await paquete.propone(clave)
    await paquete.orq.quietas()
    const fila = s.tareas[0] ? await paquete.orq.lee(INQUILINO_LABORATORIO, s.tareas[0].task_id) : null
    return { s, fila }
  }
  const limpia = async () => { await base.cierra(); rmSync(raiz, { recursive: true, force: true }) }
  return { raiz, base, genes, libroDe, avisa, activaEn, fuentes, paquete, propone, limpia }
}

const conNombre = { ...vuelta, instruccion: 'Quiero ver las ventas de este año, mes a mes, como las pidió Juan Pérez.' }
type PropuestaLeida = Record<string, unknown> & { clave: string; entidad: string; evidencias: Evidencia[]; aplicaciones: unknown[] }
const leePropuesta = (volumen: string, worktree: string) => JSON.parse(readFileSync(join(volumen, worktree, 'propuesta.json'), 'utf8')) as PropuestaLeida

test('TAR-20: tres clientes con la misma cápsula verificada dan una propuesta con tres evidencias anonimizadas en la capa', async () => {
  const l = await regla()
  try {
    const capsulas = [await l.activaEn('golfo_norte', { vuelta: conNombre }), await l.activaEn('centro_sur'), await l.activaEn('norte_alto')]
    const clave = claveEquivalencia(capsulas[0]!)!
    assert.ok(capsulas.every((c) => claveEquivalencia(c) === clave), 'la misma clave en los tres, aunque cada cápsula es de su cliente')
    assert.equal(await clientesConCapsula(l.base, clave), 3, 'cada activación avisó al conteo central')
    const { s, fila } = await l.propone(clave)
    assert.equal(s.tareas.length, 1)
    assert.equal(fila?.estado, 'aprobada', JSON.stringify(fila?.veredicto?.hallazgos))
    assert.equal(fila?.veredicto?.gates.length, 6)
    const p = leePropuesta(l.paquete.volumen, fila!.resultado!.worktree)
    assert.equal(new Set(p.evidencias.map((e) => e.cliente)).size, 3, 'tres clientes distintos, por seudónimo')
    assert.deepEqual(p.aplicaciones, [{ gene: 'sustituye-metrica@1', parametros: { termino: 'ventas', de: 'ventas_brutas', a: 'ventas_netas' } }])
    assert.doesNotMatch(JSON.stringify(p), /Juan|Pérez|golfo_norte|centro_sur|norte_alto/, 'ni el nombre ni quiénes son los clientes')
    assert.ok(p.evidencias.every((e) => !('instruccion' in e)), 'la instrucción de la persona no viaja: es texto libre (minimizar, C4)')
    assert.ok((await l.libroDe('golfo_norte').historia()).some((v) => v.instruccion.includes('Juan Pérez')), 'se queda en su capa')
    // Aprobar no es aplicar: sin la aprobación vigente no entra a genes/paquete/, y un byte cambiado la revoca.
    const destino = join(l.raiz, 'genes', 'paquete')
    assert.deepEqual(await guardaAprobada(l.paquete, destino, fila!.task_id), { ok: false, motivo: 'aprobación sin_aprobar: no se copia' })
    assert.deepEqual(await l.paquete.orq.aprueba(INQUILINO_LABORATORIO, fila!.task_id, fila!.huella!, 'el-laboratorio'), { ok: true, huella: fila!.huella })
    const g = await guardaAprobada(l.paquete, destino, fila!.task_id)
    assert.ok(g.ok, JSON.stringify(g))
    const guardada = JSON.parse(readFileSync(g.ruta, 'utf8')) as Record<string, unknown> & { aplicaciones: unknown; firma: unknown; clientes: number; aprobada: { huella: string } }
    assert.deepEqual([guardada.aplicaciones, guardada.clientes, guardada.firma, guardada.aprobada.huella], [p.aplicaciones, 3, null, `sha256:${fila!.huella}`], 'entra sin firma: se aplica cuando la firme el laboratorio')
    assert.ok(!('evidencias' in guardada), 'al repo va la declaración; la evidencia se queda para la revisión del laboratorio')
    const ruta = join(l.paquete.volumen, fila!.resultado!.worktree, 'propuesta.json')
    writeFileSync(ruta, `${readFileSync(ruta, 'utf8')} `)
    assert.deepEqual(await guardaAprobada(l.paquete, destino, fila!.task_id), { ok: false, motivo: 'aprobación revocada: no se copia' })
  } finally { await l.limpia() }
})

test('TAR-20: con una capa que no anonimiza, no hay propuesta (C4)', async () => {
  const l = await regla({ sinAnonimizar: ['norte_alto'] })
  try {
    const clave = claveEquivalencia(await l.activaEn('golfo_norte'))!
    await l.activaEn('centro_sur')
    await l.activaEn('norte_alto')
    assert.equal(await clientesConCapsula(l.base, clave), 3, 'el conteo central sí llega a tres')
    const { s } = await l.propone(clave)
    assert.equal(s.fase, 'rechazada')
    assert.equal(s.rechazo, 'RF-8 y C4: 2 capas dieron su evidencia anonimizada; hacen falta 3. Una capa que no anonimiza no cuenta')
    assert.deepEqual(s.tareas, [])
  } finally { await l.limpia() }
})

test('TAR-20: con dos clientes no se cumple, ni con un tercero que revirtió', async () => {
  const l = await regla()
  try {
    const clave = claveEquivalencia(await l.activaEn('golfo_norte'))!
    await l.activaEn('centro_sur')
    assert.equal((await l.propone(clave)).s.rechazo, 'RF-8: 2 clientes tienen verificada esta cápsula; hacen falta 3')
    const tercera = await l.activaEn('norte_alto')
    assert.equal(await clientesConCapsula(l.base, clave), 3)
    const r = await revierte({ libro: l.libroDe('norte_alto'), avisa: l.avisa }, tercera.id, ADMIN)
    assert.deepEqual(r, { ok: true, version: 2 })
    assert.equal(await clientesConCapsula(l.base, clave), 2, 'revertir avisa al conteo central')
    assert.equal((await l.propone(clave)).s.rechazo, 'RF-8: 2 clientes tienen verificada esta cápsula; hacen falta 3')
  } finally { await l.limpia() }
})

test('TAR-20: cada cliente con su palabra: una aplicación por término, y ninguna cambia el set', async () => {
  const l = await regla()
  try {
    const clave = claveEquivalencia(await l.activaEn('golfo_norte'))!
    await l.activaEn('centro_sur')
    await l.activaEn('norte_alto', { vuelta: { ...vuelta, instruccion: 'Quiero ver lo vendido en Golfo este año, mes a mes.' }, termino: 'lo vendido' })
    const { fila } = await l.propone(clave)
    assert.equal(fila?.estado, 'aprobada', JSON.stringify(fila?.veredicto?.hallazgos))
    const p = leePropuesta(l.paquete.volumen, fila!.resultado!.worktree)
    assert.deepEqual(p.aplicaciones.map((a) => (a as { parametros: { termino: string } }).parametros.termino), ['lo vendido', 'ventas'])
    assert.match(fila!.veredicto!.gates.find((x) => x.regla === 'benchmark_paquete')?.evidencia ?? '', /^2 aplicaciones; ninguna cambia/)
  } finally { await l.limpia() }
})

test('el Supervisor de la regla de tres no le cree al workspace', async () => {
  const l = await regla()
  try {
    const clave = claveEquivalencia(await l.activaEn('golfo_norte', { vuelta: conNombre }))!
    await l.activaEn('centro_sur')
    await l.activaEn('norte_alto')
    const { fila } = await l.propone(clave)
    const buena = leePropuesta(l.paquete.volumen, fila!.resultado!.worktree)
    const dir = join(l.raiz, 'ws')
    mkdirSync(dir, { recursive: true })
    const ch = creaChequeosPaquete()
    const ref = (o: { genes?: Map<string, Gene>; sinDetector?: boolean } = {}) => ({ fuentes: l.fuentes, genes: o.genes ?? l.genes, cat, preguntas, ...(o.sinDetector ? {} : { detectaPersonales: detecta }) })
    const ctx = (p: unknown, archivos = ['propuesta.json'], r = ref()) => { writeFileSync(join(dir, 'propuesta.json'), JSON.stringify(p)); return { raiz: dir, inquilino: INQUILINO_LABORATORIO, taskId: 't-1', departamento: 'evolucion-paquete', archivos, referencia: r } }
    assert.deepEqual((await ch.esquema(ctx(buena))).hallazgos, [], 'control: la que arman las capas pasa')
    const conDato = { ...buena, evidencias: buena.evidencias.map((e, i) => (i === 0 ? { ...e, parametros: { ...e.parametros, termino: 'Juan Pérez' } } : e)) }
    assert.match((await ch.esquema(ctx(conDato))).hallazgos[0]?.evidencia ?? '', /no es la propuesta que arman las evidencias/)
    assert.match((await ch.sin_datos_personales(ctx(conDato))).hallazgos[0]?.evidencia ?? '', /evidencias\.0\.parametros\.termino: NOMBRE/)
    assert.doesNotMatch(JSON.stringify(await ch.sin_datos_personales(ctx(conDato))), /Juan|Pérez/, 'la evidencia del gate dice el tipo, no el dato')
    const dosClientes = { ...buena, evidencias: [buena.evidencias[0], buena.evidencias[0], buena.evidencias[1]] }
    assert.match((await ch.tres_clientes(ctx(dosClientes))).hallazgos[0]?.evidencia ?? '', /^2 clientes en la evidencia/)
    assert.match((await ch.solo_lo_suyo(ctx(buena, ['propuesta.json', 'extra.sh']))).hallazgos[0]?.evidencia ?? '', /extra\.sh/)
    assert.match((await ch.sin_codigo(ctx({ ...buena, razon: 'select a from b' }))).hallazgos[0]?.evidencia ?? '', /parece SQL/)
    assert.equal((await ch.sin_datos_personales(ctx(buena, ['propuesta.json'], ref({ sinDetector: true })))).noEjecutable, true, 'sin detector no se afirma nada')
    const sinFirma = new Map([...l.genes].map(([k, g]) => [k, { ...g, firma: null }]))
    assert.match((await ch.esquema(ctx(buena, ['propuesta.json'], ref({ genes: sinFirma })))).hallazgos[0]?.evidencia ?? '', /no tiene la firma vigente del laboratorio/)
    // El conteo central se vuelve a leer: si bajó (alguien revirtió), no pasa aunque la evidencia traiga tres.
    const bajo = { ...ref(), fuentes: { ...l.fuentes, cuentaClientes: async () => 2 } }
    assert.match((await ch.tres_clientes(ctx(buena, ['propuesta.json'], bajo))).hallazgos[0]?.evidencia ?? '', /3 clientes en la evidencia y 2 en el conteo central/)
    // Una aplicación al revés, coherente con su clave: el set del paquete la tumba.
    const entidad = 'ventas_netas→ventas_brutas'
    const k2 = claveEquivalencia({ gene: 'sustituye-metrica@1', razon: 'metrica_equivocada', entidad })!
    const alReves = { ...buena, clave: k2, entidad, aplicaciones: [{ gene: 'sustituye-metrica@1', parametros: { termino: 'ventas', de: 'ventas_netas', a: 'ventas_brutas' } }], evidencias: buena.evidencias.map((e) => ({ ...e, clave: k2, entidad })) }
    assert.match((await ch.benchmark_paquete(ctx(alReves))).hallazgos[0]?.evidencia ?? '', /^cambia 12 respuestas esperadas del set: ventas: n016 /)
    // revisaPropuesta: la clave tiene que ser la suya, y la evidencia, de esa cápsula.
    assert.match(JSON.stringify(revisaPropuesta({ ...buena, clave: k2 }, l.genes)), /no es la clave de su gene/)
    assert.match(JSON.stringify(revisaPropuesta({ ...buena, evidencias: [{ ...buena.evidencias[0]!, entidad }] }, l.genes)), /es de otra cápsula/)
  } finally { await l.limpia() }
})

test('la evidencia sale de la capa ya anonimizada, una por cliente; una capa en cuarentena no da nada', async () => {
  const l = await regla()
  try {
    const capsula = await l.activaEn('golfo_norte')
    const clave = claveEquivalencia(capsula)!
    const libro = l.libroDe('golfo_norte')
    const sal = SAL.golfo_norte
    const marca = await evidenciaDeCapa(libro, clave, { genes: l.genes, sal, anonimiza: (t) => ({ texto: `<${t}>`, veredicto: 'entra' }) })
    assert.equal(marca?.parametros['termino'], '<ventas>', 'el término pasa por el anonimizador de la capa')
    assert.equal(marca?.parametros['de'], 'ventas_brutas', 'una métrica del catálogo no')
    assert.equal(await evidenciaDeCapa(libro, clave, { genes: l.genes, sal, anonimiza: (t) => ({ texto: t, veredicto: 'cuarentena' }) }), null, 'en cuarentena no sale')
    assert.equal(await evidenciaDeCapa(libro, clave, { genes: l.genes, sal }), null, 'sin anonimizador no sale')
    assert.equal(await evidenciaDeCapa(libro, clave, { genes: l.genes, anonimiza: anonimizaCapa }), null, 'sin sal no hay seudónimo: no sale')
    assert.equal(await evidenciaDeCapa(libro, clave, { genes: l.genes, anonimiza: anonimizaCapa, sal: 'corta' }), null, 'una sal corta no protege')
    assert.equal(await evidenciaDeCapa(l.libroDe('centro_sur'), clave, { genes: l.genes, sal: SAL.centro_sur, anonimiza: anonimizaCapa }), null, 'sin esa cápsula activa no hay evidencia')
    const una = (await evidenciaDeCapa(libro, clave, { genes: l.genes, sal, anonimiza: anonimizaCapa }))!
    assert.notEqual(una.cliente, seudonimoDe('golfo_norte', clave, ''), 'con la lista de clientes no se recalcula')
    assert.equal((await evidenciaDeCapa(libro, clave, { genes: l.genes, sal, anonimiza: anonimizaCapa }))!.cliente, una.cliente, 'el mismo cliente da el mismo seudónimo')
    const otraClave = { ...una, cliente: 'cli-000000000000', clave: claveEquivalencia({ gene: 'sustituye-metrica@1', razon: 'metrica_equivocada', entidad: 'a→b' })! }
    const reunidas = await reuneEvidencias({ cuentaClientes: async () => 3, capas: [async () => una, async () => una, async () => otraClave, async () => { throw new Error('capa caída') }] }, clave)
    assert.deepEqual(reunidas, [una], 'una por cliente; la de otra clave y la capa caída no cuentan')
    // Otro inquilino que el laboratorio no abre la regla de tres.
    const ajena = await l.paquete.orq.pide('golfo-norte', DEPARTAMENTO_PAQUETE, { clave })
    assert.equal(ajena.rechazo, 'la regla de tres es del laboratorio')
    // Si el conteo central no se entera, la activación ya quedó en el libro y lo dice.
    const caida = await l.activaEn('centro_sur', {}, async () => { throw new Error('sin red') })
    assert.match((caida.resultado.ok && caida.resultado.aviso) || '', /^el conteo central no se enteró: sin red$/)
    assert.equal(await clientesConCapsula(l.base, clave), 1)
  } finally { await l.limpia() }
})
