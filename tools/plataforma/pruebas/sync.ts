/**
 * Reglas del sync que no necesitan dbt: expand/contract (L5 en migraciones), el juicio del SLO (L6), la aprobación
 * atada al informe, el diff semántico transitivo y que el reporte saliente nunca lleve una cifra del tenant (C4).
 */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { DatabaseSync } from 'node:sqlite'
import { creaLlaves, firmaJwt, aJwk } from '../dist/control/tokens.js'
import { conteoDirecto } from '../dist/semantica/doradas.js'
import { diffSemantico } from '../dist/semantica/diff.js'
import { motivoSaliente, reporteDe, verificaAprobacion } from '../dist/sync/agente.js'
import { aplicaMigraciones, planMigraciones } from '../dist/sync/migraciones.js'
import { cifrasDorada } from '../dist/sync/informe-md.js'
import { juzga } from '../dist/sync/slo.js'

const m = (id: string, fase: 'expand' | 'contract', objeto: string, sha = 'a'.repeat(64)) => ({ id, fase, objeto, sha256: sha, archivo: `${id}.sql` })
const rel = (version: string, migraciones: ReturnType<typeof m>[]) => ({ version, migraciones }) as never
const sql = (a: string) => (a.includes('expand') ? `create table if not exists t_${a.slice(4, 8)} (x int);` : 'select 1;')

test('expand y contract del mismo objeto en un release: rechazado', () => {
  const db = join(mkdtempSync(join(tmpdir(), 't25-mig-')), 'e.sqlite')
  new DatabaseSync(db).close()
  const p = planMigraciones(db, rel('2.0.0', [m('010_expand_x', 'expand', 'x'), m('011_contract_x', 'contract', 'x')]))
  assert.match(p.rechazo ?? '', /mismo release/)
})

test('contract sin el expand en un release anterior: rechazado; con él: pasa', () => {
  const db = join(mkdtempSync(join(tmpdir(), 't25-mig-')), 'e.sqlite')
  new DatabaseSync(db).close()
  assert.match(planMigraciones(db, rel('2.0.0', [m('011_contract_x', 'contract', 'x')])).rechazo ?? '', /no se aplicó en un release anterior/)
  const r1 = rel('1.0.0', [m('010_expand_x', 'expand', 'x')])
  aplicaMigraciones(db, r1, planMigraciones(db, r1), sql)
  const p2 = planMigraciones(db, rel('2.0.0', [m('010_expand_x', 'expand', 'x'), m('011_contract_x', 'contract', 'x')]))
  assert.equal(p2.rechazo, null)
  assert.deepEqual([p2.saltadas, p2.aplicar.map((x) => x.id)], [['010_expand_x'], ['011_contract_x']])
})

test('instalación desde cero: un contract sin objeto se salta; en una actualización, se rechaza', () => {
  const db = join(mkdtempSync(join(tmpdir(), 't25-mig-')), 'e.sqlite')
  new DatabaseSync(db).close()
  const r = rel('1.5.0', [m('002_expand_y', 'expand', 'y'), m('003_contract_x', 'contract', 'x')])
  const p = planMigraciones(db, r, { inicial: true })
  assert.deepEqual([p.rechazo, p.aplicar.map((x) => x.id)], [null, ['002_expand_y']])
  assert.match(p.saltadas.join(), /instalación inicial/)
  assert.match(planMigraciones(db, r, { inicial: false }).rechazo ?? '', /no se aplicó en un release anterior/)
  // Regresión (hallazgo 2026-11-21, t-centro 1.5.0 → 1.6.0): el saltado inicial se anota y el release siguiente no lo reclama.
  aplicaMigraciones(db, r, p, sql)
  const siguiente = planMigraciones(db, rel('1.6.0', [m('002_expand_y', 'expand', 'y'), m('003_contract_x', 'contract', 'x')]), { inicial: false })
  assert.deepEqual([siguiente.rechazo, siguiente.aplicar.length], [null, 0])
})

test('una migración aplicada no se reescribe', () => {
  const db = join(mkdtempSync(join(tmpdir(), 't25-mig-')), 'e.sqlite')
  new DatabaseSync(db).close()
  const r1 = rel('1.0.0', [m('010_expand_x', 'expand', 'x')])
  aplicaMigraciones(db, r1, planMigraciones(db, r1), sql)
  assert.match(planMigraciones(db, rel('1.1.0', [m('010_expand_x', 'expand', 'x', 'b'.repeat(64))])).rechazo ?? '', /otro contenido/)
})

test('el SLO se quema por memoria sobre el presupuesto de la celda y por tasa de error', () => {
  const slo = { errorMax: 0.01, p95Ms: null, memoriaMb: 1536 }
  assert.equal(juzga({ solicitudes: 24, errores: 0, tasaError: 0, p95Ms: 20, memoriaMb: 500, procesos: 5 }, slo, 1536).quemado, false)
  assert.match(juzga({ solicitudes: 24, errores: 0, tasaError: 0, p95Ms: 20, memoriaMb: 2246, procesos: 25 }, slo, 1536).motivos.join(), /memoria 2246 MB/)
  assert.match(juzga({ solicitudes: 24, errores: 2, tasaError: 2 / 24, p95Ms: 20, memoriaMb: 500, procesos: 5 }, slo, 1536).motivos.join(), /tasa de error/)
  assert.equal(juzga({ solicitudes: 24, errores: 0, tasaError: 0, p95Ms: 20, memoriaMb: 1200, procesos: 5 }, slo, 1024).quemado, true)
})

test('la aprobación vale solo para ese tenant, ese release, ese informe y quien tenga release:aprobar', () => {
  const dir = mkdtempSync(join(tmpdir(), 't25-aprob-'))
  const l = creaLlaves('idp-prueba')
  writeFileSync(join(dir, 'config.json'), JSON.stringify({ tenant: 't-a', celda: 'c', idp: { emisor: 'http://idp', jwk: aJwk(l) } }))
  mkdirSync(join(dir, 'sync', 'aprobaciones'), { recursive: true })
  const informe = { sha256: 'f'.repeat(64) } as never
  const pon = (extra: Record<string, unknown>, roles = ['admin_org']) => writeFileSync(join(dir, 'sync', 'aprobaciones', '1.1.0.jwt'), firmaJwt(l, { iss: 'http://idp', sub: 'a@t-a', aud: 'sync-x', tenant: 't-a', celda: 'c', roles, tipo: 'persona', exp: Math.floor(Date.now() / 1000) + 60, ...({ aud: 't25-sync:t-a', release: '1.1.0', informe: 'f'.repeat(64), ...extra } as object) } as never))
  pon({})
  assert.equal(verificaAprobacion(dir, '1.1.0', informe).ok, true)
  pon({ informe: 'e'.repeat(64) })
  assert.match(String((verificaAprobacion(dir, '1.1.0', informe) as { motivo: string }).motivo), /otro informe/)
  pon({ tenant: 't-b' })
  assert.match(String((verificaAprobacion(dir, '1.1.0', informe) as { motivo: string }).motivo), /otro tenant/)
  pon({}, ['direccion'])
  assert.match(String((verificaAprobacion(dir, '1.1.0', informe) as { motivo: string }).motivo), /release:aprobar/)
  pon({ aud: 't25-sync:t-b' })
  assert.match(String((verificaAprobacion(dir, '1.1.0', informe) as { motivo: string }).motivo), /audiencia/)
})

test('diff semántico: cambiar una medida cambia las métricas que dependen de ella, aunque su YAML no cambie', () => {
  const base = (expr: string) => ({ semantic_models: [{ name: 'v', measures: [{ name: 'venta_neta', agg: 'sum', expr }] }], metrics: [{ name: 'ventas_netas', type: 'simple', type_params: { measure: { name: 'venta_neta' } } }, { name: 'ticket', type: 'ratio', type_params: { numerator: { name: 'ventas_netas' }, denominator: { name: 'pedidos' } } }, { name: 'pedidos', type: 'simple', type_params: { measure: { name: 'p' } } }] })
  const d = diffSemantico(base('venta_neta'), base('venta_bruta'), { ejecutivo: { metricas: ['ticket'] }, otro: { metricas: ['pedidos'] } })
  assert.deepEqual(d.cambiadas, ['ticket', 'ventas_netas'])
  assert.deepEqual(d.tablerosTocados, { ejecutivo: ['ticket'] })
})

test('el reporte saliente nunca lleva una cifra del tenant', () => {
  const informe = {
    sha256: 'a'.repeat(64), migraciones: { rechazo: null }, capa: { dbt: { ok: true }, mf: { ok: true } }, contrato: {},
    doradas: [{ id: 'ventas_2026', veredicto: 'distinta', esperado: 8960068.0497, obtenido: 9244129.99, texto: '' }],
    regresion: { ok: false, casos: [{ id: 'estudio.consulta.dorada_ventas_2026', ok: false, detalle: 'la herramienta no devuelve la dorada ventas_2026 (8960068.0497)' }], fallas: ['… (8960068.0497)'] },
  } as never
  const r = { estado: 'preflight_rechazado' as const, version: '1.2.0', instalada: '1.1.0', motivo: 'consulta dorada ventas_2026: esperado 8960068.0497, obtenido 9244129.99 · regresión: … (8960068.0497)', informe }
  const rep = JSON.stringify(reporteDe('t-x', r))
  assert.doesNotMatch(rep, /8960068|9244129/)
  assert.match(motivoSaliente(r) ?? '', /doradas_distintas:ventas_2026/)
})

test('una dorada distinta nunca se pinta con dos cifras iguales (el redondeo escondía 10.454084 contra 10.454098)', () => {
  const [e, o] = cifrasDorada(10.454083664368726, 10.454098125463508, false)
  assert.notEqual(e, o)
  assert.deepEqual(cifrasDorada(10.454083664368726, 10.454098125463508, true), ['10.4541', '10.4541'])
  assert.deepEqual(cifrasDorada(7859810.779299811, 8017261.59, false), ['7,859,810.78', '8,017,261.59'])
})

test('una dorada de 1000 o más conserva el separador de miles al subir la precisión (N21)', () => {
  // Con dos decimales las dos se pintan «1,234,567.89»: la precisión sube hasta separarlas, sin perder las comas.
  assert.deepEqual(cifrasDorada(1234567.891, 1234567.8912, false), ['1,234,567.8910', '1,234,567.8912'])
  // La precisión sube solo hasta que se separan: con 9 dígitos ya son distintas.
  assert.deepEqual(cifrasDorada(-4520.000013, -4520.000019, false), ['-4,520.00001', '-4,520.00002'])
  // Justo alrededor de 1000: el formato sale de la cifra redondeada y es el mismo para las dos (revisor fresco).
  assert.deepEqual(cifrasDorada(999.99999, 1000.00001, false), ['999.99999', '1,000.0000'])
  assert.deepEqual(cifrasDorada(999.99999, 999.99999, true), ['1,000', '1,000'])
  // Debajo de 1000 no hay separador que conservar: sigue igual que antes.
  assert.deepEqual(cifrasDorada(10.454083664368726, 10.454098125463508, false), ['10.454084', '10.454098'])
})

/** El error que lanzó `fn`: `assert.throws` NO lo devuelve, y leerlo de su `undefined` da otro TypeError. */
function capturaError(fn: () => unknown): Error {
  try { fn() } catch (e) { assert.ok(e instanceof Error, `lanzó algo que no es Error: ${String(e)}`); return e }
  throw new assert.AssertionError({ message: 'no lanzó nada' })
}

// El binario que no existe: `spawnSync` vuelve sin `status` ni `stderr`, y la rama del error leía `r.stderr.slice`.
// Antes del arreglo esto era un TypeError que escondía la causa; `alta` murió así en una máquina fría (2026-12-13).
test('un conteo directo con el Python del lock sin crear dice QUÉ binario falta, no un TypeError', () => {
  const falta = join(mkdtempSync(join(tmpdir(), 't25-sin-python-')), 'bin', 'python')
  const e = capturaError(() => conteoDirecto(falta, '/no/importa.py', '/no/importa'))
  assert.doesNotMatch(e.constructor.name, /TypeError/)
  assert.match(e.message, /directo\.py falló/)
  assert.match(e.message, /no arrancó/)
  assert.match(e.message, new RegExp(falta.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  assert.match(e.message, /ENOENT/)
})

// Contraprueba: cuando el proceso SÍ arranca y sale en rojo, el mensaje sigue trayendo su stderr (el arreglo no tapó
// la rama normal con un «no arrancó» para todo).
test('un conteo directo que arranca y sale en rojo trae el stderr del proceso', () => {
  const e = capturaError(() => conteoDirecto(process.execPath, '/no/importa.py', '/no/importa'))
  assert.match(e.message, /directo\.py falló/)
  assert.doesNotMatch(e.message, /no arrancó/)
  assert.match(e.message, /salió [1-9]/)
  assert.match(e.message, /bad option|Error/i)
})
