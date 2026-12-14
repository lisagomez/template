/**
 * El índice de aplicaciones por tenant (RF-60 a RF-65): lo que recibe cada cliente no se mezcla con el de otro, un
 * cambio en una aplicación no toca a las demás, y un módulo que actúa sin persona o que saca datos NO se enciende sin
 * la aprobación del admin del tenant — lo niega la base, no quien llama.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { comoRol } from '../dist/base/tipos.js'
import { encendidoDe, indiceDelToken, modulosDelToken, ponEnIndice, ponModulo, siembraAplicaciones } from '../dist/control/indice.js'
import { verificaJwt } from '../dist/control/tokens.js'
import { AUD, controlSembrado, EMISOR } from './_control.ts'

const { base, llaves, token } = await controlSembrado()
const claims = (t: string, roles = ['admin_org']) => {
  const v = verificaJwt(token(t, roles), { llave: (k) => (k === llaves.kid ? llaves.publica : null), emisor: EMISOR, audiencia: AUD })
  assert.ok(v.ok, 'token inválido')
  return { ...v.claims }
}

await siembraAplicaciones(
  base,
  [{ id: 'oraculo', nombre: 'Oráculo Empresarial' }, { id: 'estudio', nombre: 'Estudio de dashboards' }],
  [
    { aplicacion: 'oraculo', id: 'preguntar', nombre: 'Preguntar a la empresa' },
    { aplicacion: 'oraculo', id: 'sincroniza_fuera', nombre: 'Sincronizar fuera del perímetro', sacaDatos: true },
    { aplicacion: 'estudio', id: 'tableros', nombre: 'Tableros' },
    { aplicacion: 'estudio', id: 'agente_tablero', nombre: 'Agente de tableros', sinPersona: true },
  ],
)
// t-golfo recibe las dos aplicaciones; t-centro solo el Estudio: ahí está la diferencia entre clientes (RF-64).
await ponEnIndice(base, { tenant: 't-golfo', aplicacion: 'oraculo', version: '2.0.0', alcance: 'toda la empresa' })
await ponEnIndice(base, { tenant: 't-golfo', aplicacion: 'estudio', version: '0.1.0', alcance: 'dirección y analistas' })
await ponEnIndice(base, { tenant: 't-centro', aplicacion: 'estudio', version: '0.1.0', alcance: 'solo dirección' })
await ponModulo(base, { tenant: 't-golfo', aplicacion: 'oraculo', modulo: 'preguntar', encendido: true })
await ponModulo(base, { tenant: 't-centro', aplicacion: 'estudio', modulo: 'tableros', encendido: true })

test('RF-60: el índice dice qué aplicaciones recibe el tenant, con su versión y su alcance', async () => {
  const i = await indiceDelToken(base, claims('t-golfo'))
  assert.deepEqual(i.map((e) => e.aplicacion), ['estudio', 'oraculo'])
  assert.equal(i.find((e) => e.aplicacion === 'oraculo')?.version, '2.0.0')
  assert.equal(i.find((e) => e.aplicacion === 'estudio')?.alcance, 'dirección y analistas')
})

test('RF-62: el índice de otro tenant no llega — cero registros ajenos, aunque la fila exista', async () => {
  const deCentro = await indiceDelToken(base, claims('t-centro'))
  assert.deepEqual(deCentro.map((e) => e.aplicacion), ['estudio'])
  assert.equal(deCentro.find((e) => e.aplicacion === 'oraculo'), undefined, 'vio una aplicación de otro tenant')
  assert.ok(deCentro.every((e) => e.tenant === 't-centro'))
  // Y el alcance que ve es el SUYO, no el de t-golfo para la misma aplicación.
  assert.equal(deCentro[0]?.alcance, 'solo dirección')
})

test('RF-62: pedir el índice de otro tenant POR SU ID tampoco lo trae', async () => {
  const vistos = await comoRol(base, 't25_superficie', claims('t-centro'), (s) =>
    s.consulta<{ tenant_id: string }>("select tenant_id from t25.indice where tenant_id = 't-golfo'"))
  assert.deepEqual(vistos, [], 'la RLS dejó pasar el índice ajeno pedido por id')
})

test('RF-63: cambiar un módulo de una aplicación no toca a las otras ni a los otros tenants', async () => {
  const antesCentro = await modulosDelToken(base, claims('t-centro'))
  await ponModulo(base, { tenant: 't-golfo', aplicacion: 'estudio', modulo: 'tableros', encendido: true })
  const despuesCentro = await modulosDelToken(base, claims('t-centro'))
  assert.deepEqual(despuesCentro, antesCentro, 'cambiar t-golfo movió los módulos de t-centro')
  const golfo = await modulosDelToken(base, claims('t-golfo'))
  assert.equal(golfo.find((m) => m.aplicacion === 'oraculo' && m.modulo === 'preguntar')?.encendido, true, 'tocó otra aplicación')
})

test('RF-65: un módulo que SACA DATOS no se enciende sin la aprobación del admin — lo niega la base', async () => {
  await assert.rejects(
    () => ponModulo(base, { tenant: 't-golfo', aplicacion: 'oraculo', modulo: 'sincroniza_fuera', encendido: true }),
    /RF-65/,
  )
  const m = await modulosDelToken(base, claims('t-golfo'))
  assert.equal(m.find((x) => x.modulo === 'sincroniza_fuera'), undefined, 'quedó encendido pese al rechazo')
})

test('RF-65: un módulo que actúa SIN PERSONA tampoco, y con la aprobación sí', async () => {
  await assert.rejects(
    () => ponModulo(base, { tenant: 't-golfo', aplicacion: 'estudio', modulo: 'agente_tablero', encendido: true }),
    /RF-65/,
  )
  await ponModulo(base, { tenant: 't-golfo', aplicacion: 'estudio', modulo: 'agente_tablero', encendido: true, aprobadoPor: 'admin@t-golfo' })
  const m = await modulosDelToken(base, claims('t-golfo'))
  assert.equal(m.find((x) => x.modulo === 'agente_tablero')?.aprobadoPor, 'admin@t-golfo')
})

test('RF-65: apagar nunca pide aprobación, y al apagar no queda una aprobación colgando', async () => {
  await ponModulo(base, { tenant: 't-golfo', aplicacion: 'estudio', modulo: 'agente_tablero', encendido: false })
  const m = await modulosDelToken(base, claims('t-golfo'))
  const x = m.find((y) => y.modulo === 'agente_tablero')
  assert.equal(x?.encendido, false)
  assert.equal(x?.aprobadoPor, null, 'la aprobación sobrevivió al apagado')
})

test('RF-67: el cobro se calcula solo con lo encendido — lo apagado no aparece', async () => {
  const enc = await encendidoDe(base, 't-golfo')
  assert.ok(enc.some((e) => e.modulo === 'preguntar'))
  assert.ok(!enc.some((e) => e.modulo === 'agente_tablero'), 'un módulo apagado entró al cobro')
  assert.ok(!enc.some((e) => e.modulo === 'sincroniza_fuera'), 'un módulo nunca encendido entró al cobro')
})

test('el defecto es APAGADO: un módulo del catálogo que nadie declaró no está encendido', async () => {
  const enc = await encendidoDe(base, 't-centro')
  assert.deepEqual(enc.map((e) => e.modulo), ['tableros'])
})
