/**
 * La metadata de los workspaces en la D1 de cada tenant (RF-48, RF-106 a RF-116), probada SIN cuenta de Cloudflare y
 * sin Miniflare: D1 es SQLite, así que la migración y la carga corren sobre `node:sqlite`, y las rutas del Worker se
 * llaman con una D1 de prueba encima de esa misma base. Lo que persiguen, como `workspaces.ts`: dos clientes de la
 * MISMA agencia no se ven, el workspace sale del token, y uno sin asignar responde igual que uno que no existe. Y lo
 * propio del borde: una base de otro tenant, o con la carga a medias, no responde.
 */
import './_entorno.ts'
import assert from 'node:assert/strict'
import { webcrypto } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { test } from 'node:test'
import { binding, DIR_BORDE } from '../dist/borde/index.js'
import { DIR_MIGRACIONES_D1, huellaProyeccion, migracionesD1, type ProyeccionWorkspaces, sentenciasProyeccion, sqlProyeccion, unaLineaPorSentencia } from '../dist/borde/workspaces.js'
// El Worker es JavaScript del borde: se prueba el mismo archivo que se despliega.
import { atiendeWorkspaces } from '../borde/workspaces.mjs'
import borde from '../borde/worker.mjs'

const DIFICIL = "L'Oréal; -- «cancelación»\nsegunda línea"

const proyeccion = (o: Partial<ProyeccionWorkspaces> = {}): ProyeccionWorkspaces => ({
  tenant: 't-golfo',
  generadaEn: '2026-12-15T00:00:00.000Z',
  workspaces: [
    { id: 'w-panaderia', nombre: DIFICIL, estado: 'activo', cerradoEn: null, retencionDias: 90 },
    { id: 'w-ferreteria', nombre: 'Ferretería (sintética)', estado: 'cerrado', cerradoEn: '2026-12-10T12:00:00.000Z', retencionDias: 30 },
  ],
  personas: [{ workspace: 'w-panaderia', usuario: 'u@t-golfo', asignadoPor: 'admin@t-golfo', asignadoEn: '2026-12-01T10:00:00.000Z' }],
  contextos: [{ workspace: 'w-panaderia', pregunta: ['direccion'], leenTableros: ['direccion', 'analista'], decisionesRecurrentes: 2, quiereDiagnostico: true, datosSalenDelPerimetro: false, pideAgenteSinPersona: false, entrevistadoEn: '2026-12-01T09:00:00.000Z' }],
  indice: [
    { workspace: 'w-panaderia', aplicacion: 'oraculo', version: '2.0.0', alcance: 'solo dirección' },
    { workspace: 'w-ferreteria', aplicacion: 'estudio', version: '0.1.0', alcance: 'dirección y analistas' },
  ],
  modulos: [
    { workspace: 'w-panaderia', aplicacion: 'oraculo', modulo: 'preguntar', encendido: true, aprobadoPor: null, aprobadoEn: null },
    { workspace: 'w-panaderia', aplicacion: 'oraculo', modulo: 'sincroniza_fuera', encendido: true, aprobadoPor: 'admin@t-golfo', aprobadoEn: '2026-12-02T08:00:00.000Z' },
  ],
  ...o,
})

/** Una base nueva con las migraciones de D1 aplicadas, como `wrangler d1 migrations apply`. */
function baseMigrada(): DatabaseSync {
  const db = new DatabaseSync(':memory:')
  for (const m of migracionesD1()) db.exec(m.sql)
  return db
}

/** Lo que el Worker usa de D1 (`prepare`, `bind`, `first`, `all`), encima de SQLite. */
function d1(db: DatabaseSync) {
  const st = (sql: string, args: unknown[] = []) => ({
    bind: (...a: unknown[]) => st(sql, a),
    first: async () => db.prepare(sql).get(...(args as never[])) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...(args as never[])) }),
  })
  return { prepare: (sql: string) => st(sql) }
}

const cargada = (p = proyeccion()) => { const db = baseMigrada(); db.exec(sqlProyeccion(p)); return db }
const claims = (o: Record<string, unknown> = {}) => ({ tenant: 't-golfo', sub: 'u@t-golfo', workspace: 'w-panaderia', ...o })
async function pide(db: DatabaseSync, ruta: string, c = claims(), init: RequestInit = {}) {
  const r = (await atiendeWorkspaces(new Request(`https://borde${ruta}`, init), c, d1(db))) as Response | null
  return r && { estado: r.status, cuerpo: (await r.json()) as Record<string, unknown> }
}

test('las migraciones de D1 aplican en una base nueva y se pueden repetir sin error', () => {
  const nombres = migracionesD1().map((m) => m.nombre)
  assert.deepEqual(nombres, [...nombres].sort(), 'en el orden de wrangler')
  assert.ok(nombres.every((n) => /^\d{4}_[a-z0-9_-]+\.sql$/.test(n)), `nombres que wrangler acepta: ${nombres.join(', ')}`)
  const db = baseMigrada()
  for (const m of migracionesD1()) db.exec(m.sql)
  const tablas = (db.prepare("select name from sqlite_master where type = 'table' order by name").all() as { name: string }[]).map((t) => t.name)
  for (const t of ['proyeccion', 'workspace_contexto', 'workspace_indice', 'workspace_indice_modulos', 'workspace_personas', 'workspaces']) assert.ok(tablas.includes(t), `falta ${t}`)
})

test('el volcado reproduce las filas (comillas, acentos, saltos de línea) y escribe `proyeccion` al final', () => {
  const p = proyeccion()
  const db = cargada(p)
  assert.equal((db.prepare("select nombre from workspaces where id = 'w-panaderia'").get() as { nombre: string }).nombre, DIFICIL)
  const fila = db.prepare('select * from proyeccion').get() as Record<string, unknown>
  assert.deepEqual({ ...fila }, { unica: 1, tenant_id: 't-golfo', generada_en: p.generadaEn, huella: huellaProyeccion(p), workspaces: 2, personas: 1, contextos: 1, indice: 2, modulos: 2 })
  const s = sentenciasProyeccion(p)
  assert.equal(s[0], 'DELETE FROM proyeccion;', 'se borra primero')
  assert.match(s.at(-1)!, /^INSERT INTO proyeccion /, 'y se escribe al último')
  // Cargar dos veces deja lo mismo: la proyección se reconstruye, no se acumula.
  db.exec(sqlProyeccion(p))
  assert.equal((db.prepare('select count(*) n from workspaces').get() as { n: number }).n, 2)
})

test('la huella cambia con el contenido y no con la hora de la carga', () => {
  const a = proyeccion()
  assert.equal(huellaProyeccion(a), huellaProyeccion(proyeccion({ generadaEn: '2027-01-01T00:00:00.000Z' })))
  assert.notEqual(huellaProyeccion(a), huellaProyeccion(proyeccion({ personas: [] })))
})

test('la base niega lo que Postgres niega: roles fuera de lista, cierre sin fecha, aprobación a medias', () => {
  const db = cargada()
  assert.throws(() => db.exec(`INSERT INTO workspace_contexto (workspace_id, pregunta, entrevistado_en) VALUES ('w-ferreteria', '["gerente"]', 'x')`), /roles_validos/)
  assert.throws(() => db.exec(`UPDATE workspace_contexto SET leen_tableros = '["gerente"]'`), /roles_validos/)
  assert.throws(() => db.exec(`INSERT INTO workspaces (id, nombre, estado, retencion_dias) VALUES ('w-x', 'x', 'cerrado', 1)`), /CHECK/)
  assert.throws(() => db.exec(`UPDATE workspace_indice_modulos SET aprobado_en = NULL WHERE aprobado_por IS NOT NULL`), /CHECK/)
  assert.throws(() => db.exec(`INSERT INTO workspace_personas VALUES ('w-no-existe', 'u', 'a', 'x')`), /FOREIGN KEY/)
})

test('RF-121: ninguna tabla de la D1 lleva un campo de dinero ni el texto de la entrevista', () => {
  const db = baseMigrada()
  const tablas = (db.prepare("select name from sqlite_master where type = 'table'").all() as { name: string }[]).map((t) => t.name)
  const columnas = tablas.flatMap((t) => (db.prepare(`pragma table_info(${t})`).all() as { name: string }[]).map((c) => `${t}.${c.name}`))
  const prohibidas = columnas.filter((c) => /precio|monto|importe|cobr|tarifa|costo|pago|documento|giro|decisiones_texto/.test(c))
  assert.deepEqual(prohibidas, [])
  // Contraprueba: el patrón sí ve una columna así cuando existe.
  assert.ok(/precio|monto/.test('workspaces.precio_mensual'))
})

test('unaLineaPorSentencia deja cada sentencia en una línea, con los disparadores enteros', () => {
  const lineas = unaLineaPorSentencia(migracionesD1()[0]!.sql).split('\n')
  assert.ok(lineas.every((l) => l.endsWith(';') && !l.includes('--')))
  const disparadores = lineas.filter((l) => /^create trigger/i.test(l))
  assert.equal(disparadores.length, 2)
  assert.ok(disparadores.every((l) => /begin .*; end;$/i.test(l)))
  // Aplicadas una por línea, como hace el `exec` de D1, dejan la misma base.
  const db = new DatabaseSync(':memory:')
  for (const l of lineas) db.exec(l)
  db.exec(sqlProyeccion(proyeccion()))
  assert.throws(() => db.exec(`UPDATE workspace_contexto SET pregunta = '["gerente"]'`), /roles_validos/)
})

test('RF-114: /workspaces lista solo los asignados a la persona del token', async () => {
  const db = cargada()
  const r = await pide(db, '/workspaces')
  assert.equal(r?.estado, 200)
  assert.deepEqual((r?.cuerpo['workspaces'] as { id: string }[]).map((w) => w.id), ['w-panaderia'])
  const otra = await pide(db, '/workspaces', claims({ sub: 'otra@t-golfo' }))
  assert.deepEqual(otra?.cuerpo['workspaces'], [], 'sin asignaciones, lista vacía')
})

test('/workspace da la metadata, el contexto y el índice del workspace del token', async () => {
  const r = await pide(cargada(), '/workspace')
  assert.equal(r?.estado, 200)
  const c = r!.cuerpo
  assert.deepEqual(c['workspace'], { id: 'w-panaderia', nombre: DIFICIL, estado: 'activo', cerradoEn: null, retencionDias: 90 })
  assert.deepEqual(c['contexto'], { pregunta: ['direccion'], leenTableros: ['direccion', 'analista'], decisionesRecurrentes: 2, quiereDiagnostico: true, datosSalenDelPerimetro: false, pideAgenteSinPersona: false, entrevistadoEn: '2026-12-01T09:00:00.000Z' })
  const indice = c['indice'] as { aplicacion: string; modulos: { modulo: string; encendido: boolean; aprobadoPor: string | null }[] }[]
  assert.deepEqual(indice.map((i) => i.aplicacion), ['oraculo'], 'solo lo de su workspace (RF-111)')
  assert.deepEqual(indice[0]!.modulos.map((m) => [m.modulo, m.encendido, m.aprobadoPor]), [['preguntar', true, null], ['sincroniza_fuera', true, 'admin@t-golfo']])
})

test('RF-110 y RF-116: el workspace de otro cliente de la MISMA agencia responde igual que uno que no existe', async () => {
  const db = cargada()
  const ajeno = await pide(db, '/workspace', claims({ workspace: 'w-ferreteria' }))
  const inexistente = await pide(db, '/workspace', claims({ workspace: 'w-no-existe' }))
  const sinWorkspace = await pide(db, '/workspace', claims({ workspace: undefined }))
  assert.equal(ajeno?.estado, 404)
  assert.deepEqual(ajeno, inexistente, 'mismo estado y mismo cuerpo: distinguirlos diría que existe')
  assert.deepEqual(sinWorkspace, inexistente)
})

test('RF-109: un workspace en la URL o en el cuerpo no cambia el del token', async () => {
  const db = cargada()
  const porUrl = await pide(db, '/workspace?workspace=w-ferreteria')
  assert.equal((porUrl?.cuerpo['workspace'] as { id: string }).id, 'w-panaderia')
  // Un GET con cuerpo no se puede armar con fetch; el mismo intento por POST no es una ruta de lectura.
  const porCuerpo = await pide(db, '/workspace', claims(), { method: 'POST', body: JSON.stringify({ workspace: 'w-ferreteria' }) })
  assert.equal(porCuerpo, null, 'POST no es ruta de workspaces: sigue al resto del Worker')
})

test('una D1 de otro tenant, sin cargar o con la carga a medias responde 503 y ningún dato', async () => {
  const ajena = await pide(cargada(proyeccion({ tenant: 't-centro' })), '/workspaces')
  assert.equal(ajena?.estado, 503)
  assert.equal(ajena?.cuerpo['workspaces'], undefined)
  const vacia = await pide(new DatabaseSync(':memory:'), '/workspace')
  assert.equal(vacia?.estado, 503, 'sin migraciones')
  const aMedias = cargada()
  aMedias.exec('DELETE FROM proyeccion;')
  assert.equal((await pide(aMedias, '/workspace'))?.estado, 503, 'filas sin la fila final de la carga')
})

test('el Worker entero: token ES256 verificado, D1 del tenant del token y 401 sin token', async () => {
  const par = (await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair
  const jwk = { ...(await webcrypto.subtle.exportKey('jwk', par.publicKey)), kid: 'k1' }
  const b64 = (x: Uint8Array) => Buffer.from(x).toString('base64url')
  const b64t = (x: string) => Buffer.from(x, 'utf8').toString('base64url')
  const firma = async (c: Record<string, unknown>) => {
    const h = b64t(JSON.stringify({ alg: 'ES256', kid: 'k1' })), p = b64t(JSON.stringify(c))
    const f = new Uint8Array(await webcrypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, par.privateKey, new TextEncoder().encode(`${h}.${p}`)))
    return `${h}.${p}.${b64(f)}`
  }
  const coord = { idFromName: (n: string) => n, get: () => ({ fetch: async () => new Response('{"peticiones":1}') }) }
  const env = { JWKS: JSON.stringify({ keys: [jwk] }), EMISOR: 'urn:prueba', AUD: 'urn:borde', COORD: coord, DB_T_GOLFO: d1(cargada()), DB_T_CENTRO: d1(cargada(proyeccion({ tenant: 't-centro', personas: [] }))) }
  const llama = async (ruta: string, c?: Record<string, unknown>) => {
    const headers = c ? { authorization: `Bearer ${await firma({ iss: 'urn:prueba', aud: 'urn:borde', exp: Math.floor(Date.now() / 1000) + 60, ...c })}` } : undefined
    const r = (await (borde as { fetch(r: Request, e: unknown): Promise<Response> }).fetch(new Request(`https://borde${ruta}`, { headers }), env))
    return { estado: r.status, cuerpo: (await r.json()) as Record<string, unknown> }
  }
  assert.equal((await llama('/workspaces')).estado, 401)
  const propio = await llama('/workspace', { tenant: 't-golfo', sub: 'u@t-golfo', workspace: 'w-panaderia' })
  assert.equal(propio.estado, 200)
  assert.equal((propio.cuerpo['workspace'] as { id: string }).id, 'w-panaderia')
  // La misma persona, con un token de t-centro: entra a la D1 de t-centro, donde no tiene nada asignado.
  const otroTenant = await llama('/workspaces', { tenant: 't-centro', sub: 'u@t-golfo', workspace: 'w-panaderia' })
  assert.deepEqual(otroTenant.cuerpo['workspaces'], [])
  assert.equal((await llama('/no-existe', { tenant: 't-golfo', sub: 'u@t-golfo' })).estado, 404, 'las demás rutas siguen igual')
})

test('el wrangler.toml de ejemplo: un binding por tenant con el prefijo del laboratorio, ids de ejemplo y telemetría apagada', () => {
  const dir = join(DIR_BORDE, 'cloudflare')
  const toml = readFileSync(join(dir, 'wrangler.toml'), 'utf8')
  const bases = [...toml.matchAll(/\[\[d1_databases\]\]\s+binding = "([^"]+)"\s+database_name = "([^"]+)"\s+database_id = "([^"]+)"\s+migrations_dir = "([^"]+)"/g)]
  assert.equal(bases.length, 3)
  for (const [, b, nombre, id, migraciones] of bases) {
    assert.match(nombre!, /^t25-medida-/, 'la guarda de la cuenta y el borrado por prefijo lo reconocen (RF-57, RF-58)')
    assert.equal(b, binding(nombre!.replace(/^t25-medida-/, '')), 'el binding que busca el Worker')
    assert.match(id!, /^00000000-0000-0000-0000-0000000000\d\d$/, 'ningún id real en el repo (RF-59)')
    assert.equal(resolve(dir, migraciones!), DIR_MIGRACIONES_D1)
  }
  assert.match(toml, /\[observability\]\s+enabled = false/)
  assert.match(toml, /^logpush = false$/m)
  assert.match(toml, /^main = "\.\.\/worker\.mjs"$/m)
})
