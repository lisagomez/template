/**
 * El contexto estructurado de cada cliente en la base (migración 010): para qué sirve guardarlo —volver a derivar
 * cuando el catálogo crece— y, sobre todo, qué NO se guarda. El texto libre y el giro viven en el documento firmado,
 * y el dinero no vive en ninguna parte (RF-121).
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { comoRol } from '../dist/base/tipos.js'
import { altaUsuario } from '../dist/control/plano.js'
import { altaWorkspace, asignaPersona } from '../dist/control/workspaces.js'
import { ponEnIndice, ponModulo, siembraAplicaciones } from '../dist/control/indice.js'
import { verificaJwt } from '../dist/control/tokens.js'
import { aContexto, contextosDeLaAgencia, guardaContexto, reDeriva } from '../dist/alta/guardado.js'
import { derivaIndice, type ContextoCliente } from '../dist/alta/contexto.js'
import { APLICACIONES_LAB, MODULOS_LAB } from '../dist/laboratorio/indice-lab.js'
import { AUD, controlSembrado, EMISOR } from './_control.ts'

const { base, llaves, token } = await controlSembrado()
const claims = (t: string, extra: Record<string, unknown> = {}) => {
  const v = verificaJwt(token(t, ['analista'], extra), { llave: (k) => (k === llaves.kid ? llaves.publica : null), emisor: EMISOR, audiencia: AUD })
  assert.ok(v.ok, 'token inválido')
  return { ...v.claims }
}
const CATALOGO = { aplicaciones: APLICACIONES_LAB, modulos: MODULOS_LAB }

await siembraAplicaciones(base, APLICACIONES_LAB, MODULOS_LAB)
await altaWorkspace(base, { id: 'w-pan', tenant: 't-golfo', nombre: 'Panadería (sintética)', retencionDias: 90 })
await altaWorkspace(base, { id: 'w-fer', tenant: 't-golfo', nombre: 'Ferretería (sintética)', retencionDias: 30 })
await altaUsuario(base, { id: 'u@t-golfo', tenant: 't-golfo', nombre: 'Persona', roles: ['analista'] })
await asignaPersona(base, { workspace: 'w-pan', usuario: 'u@t-golfo', por: 'admin@t-golfo' })

const CTX: ContextoCliente = {
  workspace: 'w-pan', nombre: 'Panadería (sintética)', agencia: 't-golfo',
  giro: 'panadería con tres sucursales',
  pregunta: ['direccion'], leenTableros: ['direccion', 'analista'],
  decisionesRecurrentes: ['surtido semanal', 'mermas por sucursal'],
  quiereDiagnostico: false, datosSalenDelPerimetro: false, pideAgenteSinPersona: false,
}
await guardaContexto(base, CTX, 'CONTEXTO-CLIENTE-w-pan.md')

test('se guarda lo que DECIDE, y el texto libre no', async () => {
  const [g] = await contextosDeLaAgencia(base, 't-golfo')
  assert.deepEqual(g?.pregunta, ['direccion'])
  assert.deepEqual(g?.leenTableros, ['direccion', 'analista'])
  assert.equal(g?.decisionesRecurrentes, 2, 'el CONTEO, no las frases')
  assert.equal(g?.documento, 'CONTEXTO-CLIENTE-w-pan.md', 'el puntero al documento donde sí está el texto')
})

test('RF-121 y el texto fuera: la tabla tiene EXACTAMENTE estas columnas', async () => {
  const cols = await base.consulta<{ column_name: string }>(
    `select column_name from information_schema.columns
      where table_schema = 't25' and table_name = 'workspace_contexto' order by column_name`,
  )
  // Esta prueba es el control, no el comentario de la migración. Si alguien añade una columna de dinero (RF-121) o el
  // texto del cliente sin la AISIA firmada, falla aquí y hay que venir a discutirlo.
  assert.deepEqual(cols.map((c) => c.column_name), [
    'datos_salen_del_perimetro', 'decisiones_recurrentes', 'documento', 'entrevistado_en',
    'leen_tableros', 'pide_agente_sin_persona', 'pregunta', 'quiere_diagnostico', 'tenant_id', 'workspace_id',
  ])
})

test('el set derivado desde la base es el MISMO que el de la entrevista', async () => {
  const [g] = await contextosDeLaAgencia(base, 't-golfo')
  assert.ok(g)
  const deLaEntrevista = derivaIndice(CTX, CATALOGO)
  const deLaBase = derivaIndice(aContexto(g, 'Panadería (sintética)'), CATALOGO)
  assert.deepEqual(deLaBase.aplicaciones, deLaEntrevista.aplicaciones, 'las reglas no leen el texto: mismo set')
})

test('pero la EXPLICACIÓN desde la base es más pobre, y se nota', async () => {
  const [g] = await contextosDeLaAgencia(base, 't-golfo')
  assert.ok(g)
  const entrevista = derivaIndice(CTX, CATALOGO).modulos.find((m) => m.modulo === 'tableros')
  const base_ = derivaIndice(aContexto(g), CATALOGO).modulos.find((m) => m.modulo === 'tableros')
  assert.match(entrevista?.porque ?? '', /surtido semanal/, 'la entrevista nombra la decisión')
  assert.doesNotMatch(base_?.porque ?? '', /surtido semanal/, 'la base no la tiene y no la inventa')
  assert.match(base_?.porque ?? '', /decisión recurrente 1/, 'dice cuántas, con un marcador que se ve opaco')
})

test('la pregunta que esto viene a contestar: estrenamos un módulo, ¿a quién le toca?', async () => {
  // El workspace tiene encendido lo que le tocaba con el catálogo viejo…
  await ponEnIndice(base, { tenant: 't-golfo', workspace: 'w-pan', aplicacion: 'estudio', version: '0.1.0', alcance: 'dirección y analistas' })
  await ponModulo(base, { tenant: 't-golfo', workspace: 'w-pan', aplicacion: 'estudio', modulo: 'tableros', encendido: true })
  await ponEnIndice(base, { tenant: 't-golfo', workspace: 'w-pan', aplicacion: 'oraculo', version: '2.0.0', alcance: 'solo dirección' })
  await ponModulo(base, { tenant: 't-golfo', workspace: 'w-pan', aplicacion: 'oraculo', modulo: 'preguntar', encendido: true })

  // …y `metricas` le tocaba también (dos roles leen tableros) pero nadie lo encendió. Re-derivar lo saca.
  const d = await reDeriva(base, 't-golfo', CATALOGO)
  const entra = d.filter((x) => x.estado === 'entraria')
  assert.deepEqual(entra.map((x) => `${x.aplicacion}/${x.modulo}`), ['estudio/metricas'])
  assert.match(entra[0]?.porque ?? '', /más de un rol/)
})

test('re-derivar no escribe nada: es una respuesta, no un cambio', async () => {
  const antes = await base.consulta("select * from t25.indice_modulos where workspace_id = 'w-pan' and encendido")
  await reDeriva(base, 't-golfo', CATALOGO)
  const despues = await base.consulta("select * from t25.indice_modulos where workspace_id = 'w-pan' and encendido")
  assert.equal(despues.length, antes.length, 'aplicarlo sigue siendo una decisión con firma')
})

test('un workspace sin contexto guardado no sale en la re-derivación', async () => {
  const d = await reDeriva(base, 't-golfo', CATALOGO)
  assert.ok(!d.some((x) => x.workspace === 'w-fer'), 'w-fer no tiene contexto: no se adivina el suyo')
})

test('RF-110: el contexto de un cliente no lo ve otro de la misma agencia', async () => {
  const filas = await comoRol(base, 't25_superficie', claims('t-golfo', { workspace: 'w-fer' }), (s) =>
    s.consulta('select * from t25.workspace_contexto'),
  )
  assert.deepEqual(filas, [], 'ni el suyo (no asignado) ni el del otro')
  const propias = await comoRol(base, 't25_superficie', claims('t-golfo', { workspace: 'w-pan' }), (s) =>
    s.consulta<{ workspace_id: string }>('select workspace_id from t25.workspace_contexto'),
  )
  assert.deepEqual(propias.map((f) => f.workspace_id), ['w-pan'], 'solo el del workspace del token, y asignado')
})

test('RF-110 estructural: el contexto no se cuelga de un workspace de otra agencia', async () => {
  await assert.rejects(
    () => guardaContexto(base, { ...CTX, workspace: 'w-pan', agencia: 't-centro' }),
    /RF-110/,
  )
})

test('un rol inventado no entra a la base', async () => {
  await assert.rejects(
    () => base.consulta(
      `insert into t25.workspace_contexto (workspace_id, tenant_id, pregunta) values ('w-fer', 't-golfo', array['becario'])`,
    ),
    /roles_validos/,
  )
})

test('guardar el contexto deja constancia, y el detalle NO lleva el texto del cliente', async () => {
  await guardaContexto(base, { ...CTX, decisionesRecurrentes: ['surtido semanal', 'mermas', 'turnos'] }, 'doc.md')
  const filas = await base.consulta<{ accion: string; detalle: Record<string, unknown> }>(
    `select accion, detalle from t25.bitacora where tenant_id = 't-golfo' and accion = 'workspace:contexto:guardado' order by n`,
  )
  const ultima = filas.at(-1)
  assert.ok(ultima, 'reentrevistar también se anota, no solo el alta')
  assert.equal(ultima.detalle['decisionesRecurrentes'], 3, 'la FORMA del contexto')
  assert.doesNotMatch(JSON.stringify(ultima.detalle), /surtido semanal|mermas|turnos/, 'el texto del cliente no entra ni en la bitácora')
})
