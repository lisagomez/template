/**
 * Los workspaces de una agencia (RF-106 a RF-116). Lo que estas pruebas persiguen es UNA cosa: dos clientes de la
 * MISMA agencia no se ven. El aislamiento entre tenants ya estaba probado y no sirve aquí — comparten `tenant_id`.
 *
 * Lo demás que fijan: el workspace sale del token y un argumento no lo cambia, un workspace sin asignar responde igual
 * que uno que no existe, y los tenants directos (sin workspace) siguen funcionando como antes.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { comoRol } from '../dist/base/tipos.js'
import { altaUsuario } from '../dist/control/plano.js'
import { altaWorkspace, asignaPersona, cierra, quitaPersona, workspacesDelToken } from '../dist/control/workspaces.js'
import { indiceDelToken, ponEnIndice, ponModulo, siembraAplicaciones } from '../dist/control/indice.js'
import { verificaJwt } from '../dist/control/tokens.js'
import { AUD, controlSembrado, EMISOR } from './_control.ts'

const { base, llaves, token } = await controlSembrado()
const claims = (t: string, extra: Record<string, unknown> = {}, roles = ['analista']) => {
  const v = verificaJwt(token(t, roles, extra), { llave: (k) => (k === llaves.kid ? llaves.publica : null), emisor: EMISOR, audiencia: AUD })
  assert.ok(v.ok, 'token inválido')
  return { ...v.claims }
}

await siembraAplicaciones(
  base,
  [{ id: 'oraculo', nombre: 'Oráculo Empresarial' }, { id: 'estudio', nombre: 'Estudio de dashboards' }],
  [
    { aplicacion: 'oraculo', id: 'preguntar', nombre: 'Preguntar a la empresa' },
    { aplicacion: 'oraculo', id: 'sincroniza_fuera', nombre: 'Sincronizar fuera', sacaDatos: true },
    { aplicacion: 'estudio', id: 'tableros', nombre: 'Tableros' },
  ],
)

// t-golfo hace de AGENCIA con dos clientes; t-centro es un tenant directo, como hasta ahora.
await altaWorkspace(base, { id: 'w-panaderia', tenant: 't-golfo', nombre: 'Panadería (sintética)', retencionDias: 90 })
await altaWorkspace(base, { id: 'w-ferreteria', tenant: 't-golfo', nombre: 'Ferretería (sintética)', retencionDias: 30 })
await altaUsuario(base, { id: 'u@t-golfo', tenant: 't-golfo', nombre: 'Persona de la agencia', roles: ['analista'] })
await altaUsuario(base, { id: 'u@t-centro', tenant: 't-centro', nombre: 'Persona de otra agencia', roles: ['analista'] })
await asignaPersona(base, { workspace: 'w-panaderia', usuario: 'u@t-golfo', por: 'admin@t-golfo' })

// Cada workspace recibe cosas distintas, y el tenant directo lo suyo (RF-111).
await ponEnIndice(base, { tenant: 't-golfo', workspace: 'w-panaderia', aplicacion: 'oraculo', version: '2.0.0', alcance: 'solo dirección' })
await ponModulo(base, { tenant: 't-golfo', workspace: 'w-panaderia', aplicacion: 'oraculo', modulo: 'preguntar', encendido: true })
await ponEnIndice(base, { tenant: 't-golfo', workspace: 'w-ferreteria', aplicacion: 'estudio', version: '0.1.0', alcance: 'dirección y analistas' })
await ponEnIndice(base, { tenant: 't-centro', aplicacion: 'estudio', version: '0.1.0', alcance: 'solo dirección' })

test('RF-111: cada workspace lleva su propio índice', async () => {
  const pan = await indiceDelToken(base, claims('t-golfo', { workspace: 'w-panaderia' }))
  assert.deepEqual(pan.map((e) => e.aplicacion), ['oraculo'])
  assert.equal(pan[0]?.workspace, 'w-panaderia')
})

test('RF-110: un workspace NO ve el de otro cliente de la MISMA agencia', async () => {
  // La persona está asignada a w-panaderia; pide w-ferreteria, de su propia agencia.
  const otro = await indiceDelToken(base, claims('t-golfo', { workspace: 'w-ferreteria' }))
  assert.deepEqual(otro, [], 'el índice del otro cliente no llega')

  const filas = await comoRol(base, 't25_superficie', claims('t-golfo', { workspace: 'w-panaderia' }), (s) =>
    s.consulta("select * from t25.indice where workspace_id = 'w-ferreteria'"),
  )
  assert.equal(filas.length, 0, 'ni preguntando por él directamente')
})

test('RF-109: el workspace sale del token; pedirlo por argumento no lo cambia', async () => {
  // Mismo token (w-panaderia), consulta que pide OTRO workspace en el cuerpo: la política manda.
  const filas = await comoRol(base, 't25_superficie', claims('t-golfo', { workspace: 'w-panaderia' }), (s) =>
    s.consulta('select workspace_id from t25.indice'),
  )
  assert.deepEqual([...new Set(filas.map((f) => f['workspace_id']))], ['w-panaderia'])
})

test('RF-114: la lista es la de los ASIGNADOS — es el selector, no el workspace del token', async () => {
  // A la persona le asignaron w-panaderia y no w-ferreteria. La lista no depende de en cuál esté parada: que sepa que
  // existe el suyo no es fuga. Lo que RF-116 protege es PEDIR uno, y eso se prueba abajo.
  const desdeElSuyo = await workspacesDelToken(base, claims('t-golfo', { workspace: 'w-panaderia' }))
  const desdeOtro = await workspacesDelToken(base, claims('t-golfo', { workspace: 'w-ferreteria' }))
  assert.deepEqual(desdeElSuyo.map((w) => w.id), ['w-panaderia'])
  assert.deepEqual(desdeOtro.map((w) => w.id), ['w-panaderia'], 'nunca aparece el no asignado')
})

test('RF-116: pedir un workspace sin asignar responde igual que pedir uno que no existe', async () => {
  const pide = (id: string) =>
    comoRol(base, 't25_superficie', claims('t-golfo', { workspace: id }), (s) =>
      s.consulta('select id from t25.workspaces where id = $1', [id]),
    )
  const sinAsignar = await pide('w-ferreteria')
  const inexistente = await pide('w-no-existe')
  assert.deepEqual(sinAsignar, [], 'cero filas: no se confirma que exista')
  assert.deepEqual(sinAsignar, inexistente, 'misma respuesta: distinguirlas ya diría que existe')
})

test('RF-113: a un workspace no entra una persona de otra agencia', async () => {
  await assert.rejects(
    () => asignaPersona(base, { workspace: 'w-panaderia', usuario: 'u@t-centro', por: 'admin@t-golfo' }),
    /RF-113/,
  )
})

test('RF-110 estructural: una fila del índice no se cuelga de un workspace de otra agencia', async () => {
  await assert.rejects(
    () => ponEnIndice(base, { tenant: 't-centro', workspace: 'w-panaderia', aplicacion: 'estudio', version: '0.1.0', alcance: 'x' }),
    /RF-110/,
  )
})

test('un workspace que no existe no se puede nombrar en el índice', async () => {
  await assert.rejects(
    () => ponEnIndice(base, { tenant: 't-golfo', workspace: 'w-fantasma', aplicacion: 'estudio', version: '0.1.0', alcance: 'x' }),
    /no existe/,
  )
})

test('RF-65 sigue en pie dentro de un workspace: lo que saca datos no se enciende sin aprobación', async () => {
  await assert.rejects(
    () => ponModulo(base, { tenant: 't-golfo', workspace: 'w-panaderia', aplicacion: 'oraculo', modulo: 'sincroniza_fuera', encendido: true }),
    /RF-65/,
  )
})

test('los tenants directos siguen igual: sin workspace en el token, su propio índice', async () => {
  const centro = await indiceDelToken(base, claims('t-centro'))
  assert.deepEqual(centro.map((e) => e.aplicacion), ['estudio'])
  assert.equal(centro[0]?.workspace, '', 'el centinela: el tenant mismo, sin workspace')
})

test('un tenant directo no ve los workspaces de una agencia, ni al revés', async () => {
  const conWorkspaceAjeno = await indiceDelToken(base, claims('t-centro', { workspace: 'w-panaderia' }))
  assert.deepEqual(conWorkspaceAjeno, [], 'el workspace es de t-golfo: t-centro no lo alcanza')
  const agenciaSinWorkspace = await indiceDelToken(base, claims('t-golfo'))
  assert.deepEqual(agenciaSinWorkspace, [], 'la agencia sin workspace en el token no ve el de sus clientes')
})

test('RF-115: asignar y quitar quedan en la bitácora con quién lo hizo', async () => {
  await asignaPersona(base, { workspace: 'w-ferreteria', usuario: 'u@t-golfo', por: 'admin@t-golfo' })
  await quitaPersona(base, { workspace: 'w-ferreteria', usuario: 'u@t-golfo', por: 'admin@t-golfo' })
  const filas = await base.consulta<{ actor: string; accion: string; detalle: Record<string, unknown> }>(
    `select actor, accion, detalle from t25.bitacora where tenant_id = 't-golfo' and accion like 'workspace:persona:%' order by n`,
  )
  assert.deepEqual(filas.map((f) => f.accion), ['workspace:persona:asignada', 'workspace:persona:asignada', 'workspace:persona:quitada'])
  assert.equal(filas.at(-1)?.actor, 'admin@t-golfo')
  assert.equal(filas.at(-1)?.detalle['workspace'], 'w-ferreteria')
})

test('cerrar deja constancia y el estado, y NADA más (RF-124 no está cableado)', async () => {
  await cierra(base, { workspace: 'w-ferreteria', por: 'admin@t-golfo' })
  const w = await base.consulta<{ estado: string; cerrado_en: string | null }>("select estado, cerrado_en from t25.workspaces where id = 'w-ferreteria'")
  assert.equal(w[0]?.estado, 'cerrado')
  assert.notEqual(w[0]?.cerrado_en, null)
  // El índice del workspace cerrado SIGUE ahí: cerrar no borra ni apaga, y eso es lo declarado.
  const quedan = await base.consulta("select 1 from t25.indice where workspace_id = 'w-ferreteria'")
  assert.equal(quedan.length, 1, 'cerrar no apaga análisis: RF-124 a RF-128 son otra fase')
})

test('el alta por contexto llega al índice del workspace: derivación → índice → lo que ve el token', async () => {
  const { derivaIndice } = await import('../dist/alta/contexto.js')
  const { APLICACIONES_LAB, MODULOS_LAB } = await import('../dist/laboratorio/indice-lab.js')
  // El catálogo COMPLETO: la derivación razona sobre él, así que la base tiene que tenerlo entero o la FK revienta.
  await siembraAplicaciones(base, APLICACIONES_LAB, MODULOS_LAB)
  await altaWorkspace(base, { id: 'w-taller', tenant: 't-golfo', nombre: 'Taller (sintético)', retencionDias: 60 })
  await asignaPersona(base, { workspace: 'w-taller', usuario: 'u@t-golfo', por: 'admin@t-golfo' })

  const d = derivaIndice(
    {
      workspace: 'w-taller', nombre: 'Taller (sintético)', agencia: 't-golfo', giro: 'taller mecánico',
      pregunta: ['direccion'], leenTableros: ['direccion', 'analista'], decisionesRecurrentes: ['refacciones de la semana'],
      quiereDiagnostico: false, datosSalenDelPerimetro: true, pideAgenteSinPersona: false,
    },
    { aplicaciones: APLICACIONES_LAB, modulos: MODULOS_LAB },
  )

  // Aplicar la derivación es ESTO: una fila por aplicación y un módulo por encendido. Nada más decide aquí.
  for (const a of d.aplicaciones) {
    await ponEnIndice(base, { tenant: d.agencia, workspace: d.workspace, aplicacion: a.aplicacion, version: '2.0.0', alcance: a.alcance })
    for (const m of a.encendidos) {
      await ponModulo(base, { tenant: d.agencia, workspace: d.workspace, aplicacion: a.aplicacion, modulo: m, encendido: true })
    }
  }

  // Orden ALFABÉTICO, no el del catálogo: `indiceDelToken` lee con `order by aplicacion_id`. La derivación usa el
  // orden del catálogo para ser reproducible; quien lee el índice ordena como siempre ha ordenado. No se tocan.
  const visto = await indiceDelToken(base, claims('t-golfo', { workspace: 'w-taller' }))
  assert.deepEqual(visto.map((e) => `${e.aplicacion}:${e.alcance}`), ['estudio:dirección y analistas', 'oraculo:solo dirección'])

  // `sincroniza_fuera` lo pedía el contexto y NO se aplicó: salió como propuesta, y la base lo negaría igual (RF-65).
  const modulos = await base.consulta<{ modulo_id: string }>("select modulo_id from t25.indice_modulos where workspace_id = 'w-taller' and encendido order by modulo_id")
  assert.deepEqual(modulos.map((m) => m.modulo_id), ['metricas', 'preguntar', 'tableros'])
  assert.ok(d.modulos.some((m) => m.modulo === 'sincroniza_fuera' && m.exigeAprobacion && !m.encendido))
})

test('la migración se aplica dos veces sin perder la integridad referencial', async () => {
  // El bug que esto guarda: la FK de `indice_modulos` a `indice` se borraba en cada pasada y solo se reponía dentro
  // del bloque de la clave primaria. En la segunda pasada la primaria ya estaba bien, el bloque se saltaba y la tabla
  // quedaba SIN la FK, en silencio. Un `create ... if not exists` no lo habría cazado: la tabla sí existía.
  const { basePglite, migra } = await import('../dist/base/pglite.js')
  const otra = await basePglite()
  const fk = () =>
    otra.consulta<{ conname: string }>(
      `select conname from pg_constraint where conrelid = 't25.indice_modulos'::regclass
        and contype = 'f' and confrelid = 't25.indice'::regclass`,
    )
  await migra(otra)
  assert.equal((await fk()).length, 1, 'tras la primera pasada')
  await migra(otra)
  assert.equal((await fk()).length, 1, 'tras la segunda: aquí es donde se perdía')
})
