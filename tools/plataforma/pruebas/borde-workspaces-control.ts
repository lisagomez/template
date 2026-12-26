/**
 * De Postgres a la D1 del tenant: `leeProyeccion` lee la metadata de los workspaces del plano de control (PGlite, con
 * las migraciones 009 y 010) y el volcado la deja en una D1 (SQLite) que el Worker responde igual que Postgres. Lo que
 * persigue: a la D1 de una agencia no entra NADA de otra, ni las filas del tenant sin workspace (`''`).
 */
import './_entorno.ts'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { altaUsuario } from '../dist/control/plano.js'
import { altaWorkspace, asignaPersona, cierra } from '../dist/control/workspaces.js'
import { ponEnIndice, ponModulo, siembraAplicaciones } from '../dist/control/indice.js'
import { guardaContexto } from '../dist/alta/guardado.js'
import { huellaProyeccion, leeProyeccion, migracionesD1, sqlProyeccion } from '../dist/borde/workspaces.js'
import { controlSembrado } from './_control.ts'

const { base } = await controlSembrado()

await siembraAplicaciones(
  base,
  [{ id: 'oraculo', nombre: 'Oráculo Empresarial' }, { id: 'estudio', nombre: 'Estudio de dashboards' }],
  [
    { aplicacion: 'oraculo', id: 'preguntar', nombre: 'Preguntar a la empresa' },
    { aplicacion: 'estudio', id: 'tableros', nombre: 'Tableros' },
  ],
)
// t-golfo hace de agencia con dos clientes; t-centro, de otra agencia con uno; t-golfo tiene además su índice directo.
await altaWorkspace(base, { id: 'w-panaderia', tenant: 't-golfo', nombre: 'Panadería (sintética)', retencionDias: 90 })
await altaWorkspace(base, { id: 'w-ferreteria', tenant: 't-golfo', nombre: 'Ferretería (sintética)', retencionDias: 30 })
await altaWorkspace(base, { id: 'w-taller', tenant: 't-centro', nombre: 'Taller (sintético)', retencionDias: 60 })
await altaUsuario(base, { id: 'u@t-golfo', tenant: 't-golfo', nombre: 'Persona de la agencia', roles: ['analista'] })
await altaUsuario(base, { id: 'u@t-centro', tenant: 't-centro', nombre: 'Persona de otra agencia', roles: ['analista'] })
await asignaPersona(base, { workspace: 'w-panaderia', usuario: 'u@t-golfo', por: 'admin@t-golfo' })
await asignaPersona(base, { workspace: 'w-taller', usuario: 'u@t-centro', por: 'admin@t-centro' })
await cierra(base, { workspace: 'w-ferreteria', por: 'admin@t-golfo' })
await guardaContexto(base, {
  workspace: 'w-panaderia', nombre: 'Panadería (sintética)', agencia: 't-golfo', giro: 'texto que no viaja',
  pregunta: ['direccion'], leenTableros: ['direccion', 'analista'], decisionesRecurrentes: ['una decisión en palabras del cliente'],
  quiereDiagnostico: true, datosSalenDelPerimetro: false, pideAgenteSinPersona: false,
}, 'CONTEXTO-CLIENTE-w-panaderia.md')
await ponEnIndice(base, { tenant: 't-golfo', workspace: 'w-panaderia', aplicacion: 'oraculo', version: '2.0.0', alcance: 'solo dirección' })
await ponModulo(base, { tenant: 't-golfo', workspace: 'w-panaderia', aplicacion: 'oraculo', modulo: 'preguntar', encendido: true })
await ponEnIndice(base, { tenant: 't-golfo', aplicacion: 'estudio', version: '0.1.0', alcance: 'el tenant directo' })
await ponEnIndice(base, { tenant: 't-centro', workspace: 'w-taller', aplicacion: 'estudio', version: '0.1.0', alcance: 'solo dirección' })

test('la proyección de una agencia lleva solo lo suyo, y nada del tenant sin workspace', async () => {
  const p = await leeProyeccion(base, 't-golfo')
  assert.deepEqual(p.workspaces.map((w) => [w.id, w.estado, w.cerradoEn !== null]), [['w-ferreteria', 'cerrado', true], ['w-panaderia', 'activo', false]])
  assert.deepEqual(p.personas.map((x) => [x.workspace, x.usuario, x.asignadoPor]), [['w-panaderia', 'u@t-golfo', 'admin@t-golfo']])
  assert.deepEqual(p.indice.map((i) => [i.workspace, i.aplicacion]), [['w-panaderia', 'oraculo']], 'ni el índice directo de t-golfo ni el de t-centro')
  assert.deepEqual(p.modulos.map((m) => [m.workspace, m.modulo, m.encendido]), [['w-panaderia', 'preguntar', true]])
  const texto = JSON.stringify(p)
  assert.ok(!texto.includes('w-taller') && !texto.includes('t-centro'), 'nada de la otra agencia')
})

test('el contexto viaja estructurado: cuántas decisiones, no cuáles, y sin el giro ni el documento', async () => {
  const p = await leeProyeccion(base, 't-golfo')
  assert.deepEqual(p.contextos.map((c) => [c.workspace, c.pregunta, c.leenTableros, c.decisionesRecurrentes, c.quiereDiagnostico]), [['w-panaderia', ['direccion'], ['direccion', 'analista'], 1, true]])
  const texto = JSON.stringify(p)
  for (const fuera of ['texto que no viaja', 'una decisión en palabras del cliente', 'CONTEXTO-CLIENTE']) assert.ok(!texto.includes(fuera), `no viaja: ${fuera}`)
})

test('la D1 cargada con la proyección queda como Postgres y con su huella', async () => {
  const p = await leeProyeccion(base, 't-golfo')
  const d1 = new DatabaseSync(':memory:')
  for (const m of migracionesD1()) d1.exec(m.sql)
  d1.exec(sqlProyeccion(p))
  const fila = d1.prepare('select tenant_id, huella, workspaces, personas, contextos, indice, modulos from proyeccion').get() as Record<string, unknown>
  assert.deepEqual({ ...fila }, { tenant_id: 't-golfo', huella: huellaProyeccion(p), workspaces: 2, personas: 1, contextos: 1, indice: 1, modulos: 1 })
  // Leer dos veces lo mismo da la misma huella: la hora de la carga no entra.
  assert.equal(huellaProyeccion(await leeProyeccion(base, 't-golfo')), huellaProyeccion(p))
})
