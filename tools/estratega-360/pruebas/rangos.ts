/**
 * TAR-11: los rangos de las palancas salen de un catálogo que firma el laboratorio, por giro (mercado) y para todos
 * (política); un caso los estrecha con motivo y nunca los ensancha; lo que el catálogo no fija es un supuesto del motor
 * y la estrategia lo dice. Se prueba por el camino de los consumidores: el catálogo de `laboratorio/rangos.json` y
 * `determina`/`busca`, como la página y las semillas.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { RANGOS_MOTOR, validaCaso, validaCatalogoRangos, type Caso, type CatalogoRangos, type CatalogoRangosEntrada } from '../dist/index.js'
import { busca, determina, palancasDe } from '../dist/estrategia/index.js'
import { DIR_CASOS, caso, casos, rangosDelLaboratorio } from './_casos.ts'

const crudo = (id: string): Record<string, unknown> => JSON.parse(readFileSync(join(DIR_CASOS, `${id}.json`), 'utf8'))
const conCambios = (id: string, cambia: (x: Record<string, unknown>) => void): Caso => {
  const x = crudo(id)
  cambia(x)
  const r = validaCaso(x)
  if (!r.ok) throw new Error(r.problemas.join('; '))
  return r.caso
}
const catalogo = (x: Partial<CatalogoRangosEntrada>): CatalogoRangos => {
  const r = validaCatalogoRangos({ catalogo: 1, version: '9.9.9', descripcion: 'de prueba', firma: null, politica: {}, giros: {}, ...x })
  if (!r.ok) throw new Error(r.problemas.join('; '))
  return r.catalogo
}
const fuente = { fuente: 'estudio de prueba', fecha: '2026-11-20' }

test('el catálogo del laboratorio es válido, cada caso declara un giro suyo, y si fija un rango va firmado', () => {
  const cat = rangosDelLaboratorio()
  for (const id of casos()) {
    const c = caso(id)
    assert.ok(c.giro, `${id} no declara giro`)
    assert.ok(cat.giros[c.giro], `${id}: el giro «${c.giro}» no está en el catálogo`)
  }
  const fijados = Object.keys(cat.politica).length + Object.values(cat.giros).reduce((a, g) => a + Object.keys(g.rangos).length, 0)
  if (fijados > 0) assert.ok(cat.firma, `el catálogo ${cat.version} fija ${fijados} rangos y no está firmado: los firma el laboratorio`)
})

test('lo que el catálogo no fija usa el supuesto del motor, y la estrategia lo dice', () => {
  const cat = rangosDelLaboratorio()
  for (const id of casos()) {
    const c = caso(id)
    for (const p of palancasDe(c, cat)) {
      const fijado = c.giro && cat.giros[c.giro]?.rangos[p.tipo] ? 'giro' : cat.politica[p.tipo] ? 'politica' : 'motor'
      if (c.rangos?.[p.tipo]) continue
      assert.equal(p.rango.origen, fijado, `${id} ${p.id}`)
      if (fijado !== 'motor') continue
      const m = RANGOS_MOTOR[p.tipo]
      const v = (x: number) => (m.escala === 'relativa' ? Math.round(p.actual * x) : x)
      assert.deepEqual([p.min, p.max, p.rango.fuente, p.rango.firmado], [v(m.min), v(m.max), null, false], `${id} ${p.id}`)
    }
  }
})

test('el giro manda sobre la política, la política sobre el motor, y la búsqueda no sale del rango', () => {
  const c = caso('red-dental')
  const cat = catalogo({
    politica: { 'honorario-especialista': { min: 0.2, max: 0.38, escala: 'absoluta', ...fuente }, 'regalia-red': { min: 0.04, max: 0.09, escala: 'absoluta', ...fuente } },
    giros: { dental: { nombre: 'Dental', rangos: { 'regalia-red': { min: 0.05, max: 0.08, escala: 'absoluta', ...fuente } } } },
  })
  const ps = palancasDe(c, cat)
  const red = ps.find((p) => p.id === 'regalia-red')!
  assert.deepEqual([red.min, red.max, red.rango.origen, red.rango.version, red.rango.firmado], [0.05, 0.08, 'giro', '9.9.9', false])
  for (const p of ps.filter((x) => x.tipo === 'honorario-especialista')) assert.deepEqual([p.min, p.max, p.rango.origen], [0.2, 0.38, 'politica'])
  assert.ok(ps.filter((p) => p.tipo === 'regalia-unidad').every((p) => p.rango.origen === 'motor'))
  const r = busca(c, cat)
  assert.ok(r.pasos.length > 0)
  for (const paso of r.pasos) assert.ok(paso.a >= paso.palanca.min - 1e-12 && paso.a <= paso.palanca.max + 1e-12, `${paso.palanca.id} = ${paso.a} fuera de ${paso.palanca.min} a ${paso.palanca.max}`)
  const firmado = catalogo({ ...cat, firma: { nombre: 'laboratorio de prueba', fecha: '2026-11-20' } })
  assert.equal(palancasDe(c, firmado).find((p) => p.id === 'regalia-red')!.rango.firmado, true)
})

test('el caso estrecha con su motivo; si pide un rango más ancho no se aplica y se avisa', () => {
  const c = conCambios('red-dental', (x) => {
    x.rangos = { 'regalia-red': { min: 0.05, max: 0.07, motivo: 'contrato de franquicia vigente' }, 'honorario-especialista': { min: 0.1, max: 0.5, motivo: 'más ancho' } }
  })
  const ps = palancasDe(c, rangosDelLaboratorio())
  const red = ps.find((p) => p.id === 'regalia-red')!
  assert.deepEqual([red.min, red.max, red.rango.origen, red.rango.fuente, red.rango.aviso], [0.05, 0.07, 'caso', 'contrato de franquicia vigente', null])
  for (const p of ps.filter((x) => x.tipo === 'honorario-especialista')) {
    assert.deepEqual([p.min, p.max, p.rango.origen], [0.28, 0.45, 'giro'])
    assert.match(p.rango.aviso ?? '', /más ancho que 0\.28 a 0\.45 \(giro\); no se aplica/)
  }
})

type ParteCruda = Record<string, unknown>
const conDespacho = (cambia: (at1: ParteCruda) => void) => conCambios('taller-cocinas', (x) => cambia((x.partes as ParteCruda[]).find((p) => p.id === 'AT1')!))

test('un rango relativo va por veces el valor vigente del caso, redondeado en pesos', () => {
  const c = conDespacho((at1) => { delete at1.servicio; delete at1.empresas })
  const cat = catalogo({ politica: { 'fee-mensual': { min: 0.8, max: 1.25, escala: 'relativa', ...fuente } } })
  const fee = palancasDe(c, cat).find((p) => p.tipo === 'fee-mensual')!
  assert.deepEqual([fee.min, fee.max, fee.rango.origen], [Math.round(fee.actual * 0.8), Math.round(fee.actual * 1.25), 'politica'])
})

test('TAR-11: el fee va por el servicio que presta el transversal, y el contable por cada empresa que lleva', () => {
  const cat = catalogo({ giros: { cocinas: { nombre: 'Cocinas', rangos: { 'fee-contable': { min: 3000, max: 7000, escala: 'por-empresa', ...fuente } } } } })
  const fee = (c: Caso) => palancasDe(c, cat).find((p) => p.id === 'fee-AT1')!
  const una = fee(caso('taller-cocinas'))
  assert.deepEqual([una.tipo, una.min, una.max, una.rango.origen, una.rango.aviso], ['fee-contable', 3000, 7000, 'giro', null])
  const tres = fee(conDespacho((at1) => { at1.empresas = 3 }))
  assert.deepEqual([tres.min, tres.max], [9000, 21000], 'con tres empresas, el rango por empresa por tres')
  // sin decir cuántas lleva, el rango por empresa no se aplica: vale el supuesto del motor, y se avisa
  const sinCuenta = fee(conDespacho((at1) => { delete at1.empresas }))
  assert.deepEqual([sinCuenta.tipo, sinCuenta.min, sinCuenta.max, sinCuenta.rango.origen], ['fee-contable', 6000, 19200, 'motor'])
  assert.match(sinCuenta.rango.aviso ?? '', /lo fija por empresa y la parte no dice cuántas lleva/)
  // sin servicio, el fee mensual genérico, que el rango contable no toca
  const generico = fee(conDespacho((at1) => { delete at1.servicio; delete at1.empresas }))
  assert.deepEqual([generico.tipo, generico.rango.origen], ['fee-mensual', 'motor'])
  assert.deepEqual(palancasDe(caso('ceiba'), null).filter((p) => p.id.startsWith('fee-')).map((p) => `${p.id}:${p.tipo}`), ['fee-P08:fee-marketing', 'fee-P09:fee-contable', 'fee-P10:fee-ti'])
  // el servicio es de un transversal, y las empresas que lleva solo van con el contable
  const malo = (cambia: (x: Record<string, unknown>) => void) => { const x = crudo('taller-cocinas'); cambia(x); const r = validaCaso(x); return r.ok ? [] : r.problemas }
  const partes = (x: Record<string, unknown>) => x.partes as ParteCruda[]
  assert.deepEqual(malo((x) => { partes(x).find((p) => p.id === 'A1')!.servicio = 'contable' }), ['parte A1: el servicio solo va en un aliado transversal'])
  assert.deepEqual(malo((x) => { partes(x).find((p) => p.id === 'AT1')!.servicio = 'ti' }), ['parte AT1: las empresas que lleva solo van con el servicio contable'])
})

test('TAR-11: la 0.3.0 del laboratorio fija los rangos que tienen fuente, y cada caso los resuelve por su giro', () => {
  const cat = rangosDelLaboratorio()
  assert.ok(cat.firma, 'la versión con los rangos de mercado la firma el laboratorio')
  const de = (id: string) => Object.fromEntries(palancasDe(caso(id), cat).map((p) => [p.id, [p.min, p.max, p.rango.origen]]))
  const red = de('red-dental')
  assert.deepEqual(red['regalia-red'], [0.043, 0.1, 'giro']); assert.deepEqual(red['regalia-u-norte'], [0.04, 0.1, 'giro'])
  assert.deepEqual(red['hon-E-ZAP'], [0.28, 0.45, 'giro'])
  assert.deepEqual(red['fee-AT1'], [12000, 28000, 'giro'], 'el contable de la red lleva cuatro empresas, de 3 a 7 mil cada una')
  assert.deepEqual(red['ph-AT1'], [0, 0.01, 'politica'])
  assert.equal(red['sueldo-F1']![2], 'motor', 'el sueldo de director no tiene fuente: sigue con el supuesto del motor')
  const ceiba = de('ceiba')
  assert.deepEqual(ceiba['fee-P08'], [8000, 25000, 'giro']); assert.deepEqual(ceiba['fee-P09'], [9000, 21000, 'giro'])
  assert.equal(ceiba['fee-P10']![2], 'motor', 'la fuente del fee de TI no dice si es al mes: sigue con el supuesto del motor')
  assert.deepEqual(ceiba['rs-V1'], [0, 0.2, 'giro']); assert.deepEqual(ceiba['com-origen'], [0, 0.15, 'giro'])
  const taller = de('taller-cocinas')
  assert.deepEqual(taller['fee-AT1'], [8000, 15000, 'giro'], 'en cocinas, el de mediana empresa'); assert.deepEqual(taller['com-origen'], [0.02, 0.1, 'giro'])
})

test('sin giro, o con un giro que el catálogo no tiene, la estrategia lo avisa', () => {
  const cat = rangosDelLaboratorio()
  const sinGiro = conCambios('taller-cocinas', (x) => { delete x.giro })
  const otroGiro = conCambios('taller-cocinas', (x) => { x.giro = 'aeroespacial' })
  assert.match(determina(sinGiro, null, cat).rangos.avisos[0] ?? '', /no declara giro/)
  assert.match(determina(otroGiro, null, cat).rangos.avisos[0] ?? '', /«aeroespacial» no está en el catálogo/)
})

test('un catálogo mal formado no pasa', () => {
  const base = { catalogo: 1, version: '1.0.0', descripcion: 'x', firma: null, politica: {}, giros: {} }
  const malos: [string, unknown][] = [
    ['mínimo sobre el máximo', { ...base, politica: { 'regalia-red': { min: 0.2, max: 0.1, ...fuente } } }],
    ['palanca que no existe', { ...base, politica: { 'regalia-luna': { min: 0, max: 0.1, ...fuente } } }],
    ['sin fuente', { ...base, politica: { 'regalia-red': { min: 0, max: 0.1, fecha: '2026-11-20' } } }],
    ['versión suelta', { ...base, version: 'v1' }],
    ['giro con mayúsculas', { ...base, giros: { Dental: { nombre: 'x', rangos: {} } } }],
    ['firma sin fecha', { ...base, firma: { nombre: 'x' } }],
  ]
  for (const [nombre, x] of malos) assert.equal(validaCatalogoRangos(x).ok, false, nombre)
})
