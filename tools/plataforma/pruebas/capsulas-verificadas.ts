/**
 * La regla de tres de la spec 022 en el plano de control (TAR-19, RF-8, RF-18): la migración 011 y su función de solo
 * conteos, en el PGlite del laboratorio con los cinco tenants sintéticos.
 */
import './_entorno.ts'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { comoRol } from '../dist/base/tipos.js'
import { clientesConCapsula, registraCapsulaVerificada, verificaCadenaGrafo } from '../dist/grafo/soluciones.js'
import { controlSembrado } from './_control.ts'

const clave = (s: string) => `sha256:${createHash('sha256').update(s).digest('hex')}`
const VENTAS = clave('sustituye-metrica@1|metrica_equivocada|ventas_brutas→ventas_netas')
const OTRA = clave('sustituye-metrica@1|metrica_equivocada|ventas_netas→ventas_brutas')
const ayer = () => new Date(Date.now() - 86_400_000).toISOString()
const manana = () => new Date(Date.now() + 86_400_000).toISOString()

test('TAR-19: la función cuenta clientes distintos con la última marca en ok, y solo da el número', async () => {
  const { base } = await controlSembrado()
  try {
    assert.equal(await clientesConCapsula(base, VENTAS), 0)
    for (const tenant of ['t-golfo', 't-centro', 't-norte']) await registraCapsulaVerificada(base, { tenant, clave: VENTAS, ok: true })
    await registraCapsulaVerificada(base, { tenant: 't-golfo', clave: VENTAS, ok: true })
    assert.equal(await clientesConCapsula(base, VENTAS), 3, 'tres clientes, aunque uno avisó dos veces')
    assert.equal(await clientesConCapsula(base, OTRA), 0, 'otra clave no suma')
    await registraCapsulaVerificada(base, { tenant: 't-centro', clave: VENTAS, ok: false })
    assert.equal(await clientesConCapsula(base, VENTAS), 2, 'la que revirtió deja de contar: vale su última marca')
    await registraCapsulaVerificada(base, { tenant: 't-centro', clave: VENTAS, ok: true })
    assert.equal(await clientesConCapsula(base, VENTAS), 3)
    // Como superficie de un tenant: la función da una fila con una columna, y el grafo solo enseña lo suyo.
    const { filas, propias } = await comoRol(base, 't25_superficie', { tenant: 't-golfo' }, async (s) => ({
      filas: await s.consulta<Record<string, unknown>>('select * from t25_priv.clientes_con_capsula($1)', [VENTAS]),
      propias: await s.consulta<{ tenant_id: string }>("select tenant_id from t25.grafo where tipo = 'capsula_verificada'"),
    }))
    assert.deepEqual(filas.map((f) => Object.values(f).map(Number)), [[3]], 'un número y nada más')
    assert.deepEqual([...new Set(propias.map((p) => p.tenant_id))], ['t-golfo'], 'no ve qué otros clientes la tienen')
    assert.equal((await verificaCadenaGrafo(base)).ok, true, 'las marcas entran a la cadena del grafo')
  } finally { await base.cierra() }
})

test('TAR-19: un cliente de baja no cuenta, y una evidencia caducada tampoco', async () => {
  const { base } = await controlSembrado()
  try {
    for (const tenant of ['t-golfo', 't-centro', 't-norte', 't-occidente']) await registraCapsulaVerificada(base, { tenant, clave: VENTAS, ok: true })
    assert.equal(await clientesConCapsula(base, VENTAS), 4)
    await base.consulta("update t25.tenants set baja = now() - interval '1 minute' where id = 't-occidente'")
    assert.equal(await clientesConCapsula(base, VENTAS), 3, 'desde la baja, no cuenta')
    await base.consulta("update t25.tenants set baja = now() + interval '1 day' where id = 't-occidente'")
    assert.equal(await clientesConCapsula(base, VENTAS), 4, 'una baja programada cuenta hasta su fecha')
    await registraCapsulaVerificada(base, { tenant: 't-norte', clave: VENTAS, ok: true, caduca: ayer() })
    assert.equal(await clientesConCapsula(base, VENTAS), 3, 'su evidencia caducó: no cuenta')
    await registraCapsulaVerificada(base, { tenant: 't-centro', clave: VENTAS, ok: true, caduca: manana() })
    assert.equal(await clientesConCapsula(base, VENTAS), 3, 'una que caduca mañana todavía cuenta')
    await base.consulta("update t25.tenants set baja = now() where id = 't-sureste'")
    await assert.rejects(registraCapsulaVerificada(base, { tenant: 't-sureste', clave: VENTAS, ok: true }), /tenant de baja/)
    await assert.rejects(registraCapsulaVerificada(base, { tenant: 't-golfo', clave: 'ventas brutas por netas', ok: true }), /clave inválida/, 'la clave no lleva texto')
    await assert.rejects(registraCapsulaVerificada(base, { tenant: 't-nadie', clave: VENTAS, ok: true }), /tenant inexistente/)
  } finally { await base.cierra() }
})
