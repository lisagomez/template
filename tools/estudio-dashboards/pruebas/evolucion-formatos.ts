/**
 * Los formatos de la evolución (spec 022, fase 1; TAR-3 a TAR-5): el gene del paquete carga; cada siembra se rechaza
 * por SU motivo y su control pasa; la clave de equivalencia depende solo de gene, razón y entidad.
 */
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  cargaGenes, claveEquivalencia, DOMINIO_ESTUDIO, esquemaEstrategia, esquemaEvento, firmado, GenesInvalidos, huellaGene,
  revisaCapsula, revisaGene, type Gene,
} from '../dist/evolucion/index.js'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIR_GENES = join(RAIZ, 'genes')
const ID = 'sustituye-metrica@1'
const VUELTA = `sha256:${'a'.repeat(64)}`
const genes = cargaGenes(DIR_GENES, DOMINIO_ESTUDIO)
const gene = genes.get(ID)!

type Crudo = Record<string, unknown> & { pasos: Record<string, string>[]; senales: { razon: string[] } }
const crudoGene = (): Crudo => JSON.parse(readFileSync(join(DIR_GENES, 'sustituye-metrica.v1.json'), 'utf8')) as Crudo
const conFirma = (g: Gene): Gene => ({ ...g, firma: { por: 'laboratorio', fecha: '2026-12-26', huella: huellaGene(g) } })

const capsula = (cambios: Record<string, unknown> = {}) => ({
  id: 'cap-golfo-0001', cliente: 'golfo_norte', gene: ID, razon: 'metrica_equivocada', entidad: 'ventas_brutas→ventas_netas',
  parametros: { termino: 'ventas', de: 'ventas_brutas', a: 'ventas_netas' },
  evidencia: { vuelta: VUELTA, antes: { metricas: ['ventas_brutas'] }, despues: { metricas: ['ventas_netas'] } },
  autor: 'experta-01', vigente_desde: '2026-12-26T10:00:00-06:00', registrado: '2026-12-26T10:05:00-06:00', activable: true,
  ...cambios,
})

const errores = (r: { ok: boolean; errores?: readonly { ruta: string; mensaje: string }[] }) =>
  (r.ok ? '' : (r.errores ?? []).map((e) => `${e.ruta}: ${e.mensaje}`).join(' · '))

test('`./evolucion` se resuelve por el nombre del paquete, como lo importa un consumidor', async () => {
  const m = await import('@tu-scope/estudio-dashboards/evolucion')
  assert.equal(m.cargaGenes, cargaGenes, 'el export apunta al mismo módulo que prueba esta suite')
  assert.equal(m.revisaCapsula, revisaCapsula)
})

test('el gene del paquete carga, y si trae firma, la firma vale', () => {
  assert.ok(gene, `${ID} cargado`)
  for (const g of genes.values()) if (g.firma) assert.ok(firmado(g), `${g.id}: firma vigente`)
  assert.equal(revisaGene(crudoGene(), DOMINIO_ESTUDIO).ok, true, 'control: el archivo tal cual pasa')
})

test('siembras del gene: cada una cae por su motivo (RF-1)', () => {
  const siembras: [string, (g: Crudo) => void, RegExp][] = [
    ['código en un argumento', (g) => { g.pasos[0]!.de = 'ventas; drop table x' }, /pasos\.0\.de: literal/],
    ['SQL escrito con palabras', (g) => { g.pasos[0]!.cuando_termino = 'select a from b' }, /pasos\.0\.cuando_termino: literal/],
    ['operación desconocida', (g) => { g.pasos[0]!.op = 'ejecuta_shell' }, /operación desconocida: ejecuta_shell/],
    ['argumento que la operación no admite', (g) => { g.pasos[0]!.comando = 'x' }, /no admite el argumento comando/],
    ['un campo para código', (g) => { g.codigo = 'x' }, /codigo/],
    ['parámetro sin declarar', (g) => { g.pasos[0]!.de = '$otro' }, /parámetro sin declarar: \$otro/],
    ['razón como texto libre', (g) => { g.senales.razon = ['se equivocó de métrica'] }, /senales\.razon\.0/],
    ['razón fuera del dominio', (g) => { g.senales.razon = ['metrica_rara'] }, /razón desconocida/],
    ['validación que el código no conoce', (g) => { g.validaciones = ['confia_en_el_ejecutor'] }, /validación desconocida/],
  ]
  for (const [nombre, siembra, motivo] of siembras) {
    const g = crudoGene()
    siembra(g)
    const r = revisaGene(g, DOMINIO_ESTUDIO)
    assert.equal(r.ok, false, `${nombre}: debió rechazarse`)
    assert.match(errores(r), motivo, `${nombre}: rechazado por otro motivo`)
  }
})

test('un gene firmado que cambia después pierde la firma y no carga', () => {
  const firmadoBien = conFirma({ ...gene, firma: null })
  assert.equal(revisaGene(firmadoBien, DOMINIO_ESTUDIO).ok, true, 'control: firmado sin cambios pasa')
  assert.ok(firmado(firmadoBien))
  const cambiado = { ...firmadoBien, descripcion: `${firmadoBien.descripcion} ` }
  assert.match(errores(revisaGene(cambiado, DOMINIO_ESTUDIO)), /la firma ya no vale/)
  assert.equal(firmado(cambiado), false)
})

test('un archivo malo o un gene duplicado tumban la carga entera', () => {
  const dir = mkdtempSync(join(tmpdir(), 'genes-'))
  try {
    writeFileSync(join(dir, 'a.json'), JSON.stringify(crudoGene()))
    assert.equal(cargaGenes(dir, DOMINIO_ESTUDIO).size, 1, 'control: uno bueno carga')
    writeFileSync(join(dir, 'b.json'), JSON.stringify(crudoGene()))
    assert.throws(() => cargaGenes(dir, DOMINIO_ESTUDIO), (e: unknown) => e instanceof GenesInvalidos && /duplicado/.test(e.message))
    writeFileSync(join(dir, 'b.json'), '{ no es json')
    assert.throws(() => cargaGenes(dir, DOMINIO_ESTUDIO), (e: unknown) => e instanceof GenesInvalidos && /no es JSON/.test(e.message))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('siembras de la cápsula: cada una cae por su motivo (RF-2, RF-14, RF-23)', () => {
  assert.equal(revisaCapsula(capsula(), genes, DOMINIO_ESTUDIO).ok, true, 'control: la cápsula buena pasa')
  const siembras: [string, Record<string, unknown>, RegExp][] = [
    ['código de razón como texto libre', { razon: 'me dio otra métrica' }, /^razon:/],
    ['código de razón fuera de la lista', { razon: 'metrica_rara' }, /fuera de la lista del dominio estudio/],
    ['sin gene y activable', { gene: null, entidad: null, parametros: {}, activable: true }, /sin gene que la cubra no es activable/],
    ['un parámetro de más', { parametros: { termino: 'ventas', de: 'ventas_brutas', a: 'ventas_netas', extra: 'x' } }, /pide a, de, termino/],
    ['término con código', { parametros: { termino: 'ventas; drop', de: 'ventas_brutas', a: 'ventas_netas' } }, /parametros\.termino/],
    ['término de más de tres palabras', { parametros: { termino: 'ventas de la tienda grande', de: 'ventas_brutas', a: 'ventas_netas' } }, /parametros\.termino/],
    ['entidad que el gene no arma', { entidad: 'ventas_netas→ventas_brutas' }, /no es la que arma el gene/],
    ['gene desconocido', { gene: 'otro-gene@1' }, /gene desconocido/],
    ['un nombre como autor', { autor: 'María López' }, /seudónimo/],
    ['evidencia con código', { evidencia: { vuelta: VUELTA, antes: { metricas: ['x) or (1=1'] }, despues: { metricas: ['ventas_netas'] } } }, /evidencia\.antes/],
  ]
  for (const [nombre, cambios, motivo] of siembras) {
    const r = revisaCapsula(capsula(cambios), genes, DOMINIO_ESTUDIO)
    assert.equal(r.ok, false, `${nombre}: debió rechazarse`)
    assert.match(errores(r), motivo, `${nombre}: rechazado por otro motivo`)
  }
  const sinGene = revisaCapsula(capsula({ gene: null, entidad: null, parametros: {}, activable: false, razon: 'filtro_equivocado' }), genes, DOMINIO_ESTUDIO)
  assert.equal(sinGene.ok, true, 'control: sin gene y no activable se registra (RF-23)')
})

test('para activar, el gene tiene que llevar la firma vigente del laboratorio', () => {
  const sinFirma = new Map([[ID, { ...gene, firma: null }]])
  const conLaFirma = new Map([[ID, conFirma({ ...gene, firma: null })]])
  assert.match(errores(revisaCapsula(capsula(), sinFirma, DOMINIO_ESTUDIO, { exigeFirma: true })), /firma vigente del laboratorio/)
  assert.equal(revisaCapsula(capsula(), conLaFirma, DOMINIO_ESTUDIO, { exigeFirma: true }).ok, true, 'control: con firma pasa')
  assert.equal(revisaCapsula(capsula({ activable: false }), sinFirma, DOMINIO_ESTUDIO, { exigeFirma: true }).ok, true, 'registrar no pide firma')
})

test('solo dos estrategias (RF-20)', () => {
  for (const e of ['balanced', 'harden']) assert.equal(esquemaEstrategia.safeParse(e).success, true, e)
  for (const e of ['innovate', 'repair-only', '']) assert.equal(esquemaEstrategia.safeParse(e).success, false, e)
})

test('la clave de equivalencia depende de gene, razón y entidad, y de nada más (RF-19)', () => {
  const base = capsula()
  const otroCliente = capsula({ cliente: 'centro_sur', id: 'cap-centro-0001', autor: 'experto-07' })
  const otroTermino = capsula({ parametros: { termino: 'venta', de: 'ventas_brutas', a: 'ventas_netas' } })
  const k = claveEquivalencia(base)
  assert.match(k ?? '', /^sha256:[0-9a-f]{64}$/)
  assert.equal(claveEquivalencia(otroCliente), k, 'mismo gene, razón y entidad en otro cliente: misma clave')
  assert.equal(claveEquivalencia(otroTermino), k, 'el término del cliente no entra en la clave')
  assert.notEqual(claveEquivalencia({ ...base, entidad: 'ventas_brutas→ventas_clientes' }), k)
  assert.notEqual(claveEquivalencia({ ...base, razon: 'tipo_equivocado' }), k)
  assert.notEqual(claveEquivalencia({ ...base, gene: 'sustituye-metrica@2' }), k)
  assert.equal(claveEquivalencia({ ...base, gene: null, entidad: null }), null, 'sin gene no cuenta para la regla de tres')
})

test('el evento: un tipo que no está en la lista no existe (RF-3)', () => {
  const evento = {
    n: 1, tipo: 'propuesta', capsula: 'cap-golfo-0001', cliente: 'golfo_norte', actor: 'experta-01',
    vigente_desde: '2026-12-26T10:00:00-06:00', registrado: '2026-12-26T10:05:00-06:00', datos: {}, anterior: VUELTA, hash: VUELTA,
  }
  assert.equal(esquemaEvento.safeParse(evento).success, true, 'control')
  assert.equal(esquemaEvento.safeParse({ ...evento, tipo: 'borrado' }).success, false)
  assert.equal(esquemaEvento.safeParse({ ...evento, n: 0 }).success, false)
})
