/**
 * Spec 021, fase 4 (TAR-8 a TAR-11): conectar el Jira del cliente, contra el Jira simulado y solo en loopback.
 *   TAR-8  · la fuente por tenant y su secreto cifrado: ninguna superficie llega a la tabla del secreto, y el trabajo de
 *            plataforma solo toca la fila del tenant de sus claims (RF-4).
 *   TAR-9  · el consentimiento: `state` de un solo uso atado a quien lo empezó, y lo concedido, exactamente lo pedido
 *            (RF-2, RF-3). Ningún proyecto entra al conectar (RF-6).
 *   TAR-10 · el cifrado, con la llave fuera de la base (D-7): sin ella, o con otra, el sobre no abre.
 *   TAR-11 · solo loopback (D-8) y solo lectura (RF-26), antes de abrir conexión.
 */
import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { chmodSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import { comoRol, type Base, type RolBase } from '../dist/base/tipos.js'
import { cifra, descifra, huellaLlave, SobreNoAbre } from '../dist/fuentes/jira/cifrado.js'
import { configJira, FueraDeLoopback, NoEsLectura, pide, type ConfigJira, type Fetch } from '../dist/fuentes/jira/cliente.js'
import { completaConsentimiento, iniciaConsentimiento, leeRefresco, PERMISOS_JIRA, revisaPermisos, type DepsConexion, type Quien } from '../dist/fuentes/jira/conexion.js'
import { arrancaJiraSimulado, type JiraSimulado } from '../dist/laboratorio/jira-simulado.js'
import { LLAVE_SECRETOS_JIRA, llaveSecretosJira } from '../dist/laboratorio/llaves.js'
import { controlSembrado } from './_control.ts'

const GOLFO: Quien = { tenant: 't-golfo', sub: 'datos@t-golfo', roles: ['admin_datos'] }
const CENTRO: Quien = { tenant: 't-centro', sub: 'datos@t-centro', roles: ['admin_datos'] }

let base: Base
let sim: JiraSimulado
const ahora = Date.parse('2026-12-02T12:00:00.000Z')
const llave = randomBytes(32)
/** Cada petición que sale hacia el simulado, y cada refresh token que Atlassian entregó al canjear. */
const salidas: string[] = []
const refrescos: string[] = []
/** La bitácora es append-only: cada prueba mira solo lo que se escribió después de este número. */
let bitacoraDesde = 0

const espia: Fetch = async (u, init) => {
  salidas.push(`${init.method ?? 'GET'} ${u.pathname}`)
  const r = await fetch(u, init)
  if (u.pathname.endsWith('/oauth/token') && r.status === 200) {
    const j = (await r.clone().json()) as { refresh_token?: string }
    if (j.refresh_token) refrescos.push(j.refresh_token)
  }
  return r
}
const config = (): ConfigJira => ({ auth: sim.url, api: sim.url, cliente: sim.cliente })
const deps = (o: Partial<DepsConexion> = {}): DepsConexion => ({ base, config: config(), llave, fetch: espia, reloj: () => ahora, ...o })

before(async () => {
  ;({ base } = await controlSembrado())
  sim = await arrancaJiraSimulado({ vuelta: 'http://127.0.0.1:9/jira/vuelta' })
})
after(async () => {
  await sim.cierra()
  await base.cierra()
})
beforeEach(async () => {
  await base.ejecuta('delete from t25.fuentes_jira; delete from t25.jira_consentimientos;')
  Object.assign(sim.interruptores, { concederEscritura: false, quitarDelConsentimiento: [] })
  salidas.length = 0
  bitacoraDesde = Number((await base.consulta<{ n: string | null }>('select max(n) n from t25.bitacora'))[0]?.n ?? 0)
})

/** Lo que haría el navegador del admin: ir al consentimiento y volver con `code` y `state`. */
async function consiente(url: string): Promise<{ code: string; state: string }> {
  const r = await fetch(url, { redirect: 'manual' })
  const v = new URL(r.headers.get('location') ?? '')
  return { code: v.searchParams.get('code') ?? '', state: v.searchParams.get('state') ?? '' }
}
async function empieza(q: Quien): Promise<string> {
  const i = await iniciaConsentimiento(deps(), q)
  assert.ok(i.ok, i.ok ? '' : i.mensaje)
  return i.url
}
async function conecta(q: Quien): Promise<void> {
  const r = await completaConsentimiento(deps(), q, await consiente(await empieza(q)))
  assert.ok(r.ok, r.ok ? '' : `${r.motivo}: ${r.detalle.join(', ')}`)
}
const filas = async (sql: string) => base.consulta<Record<string, unknown>>(sql)
const como = (rol: RolBase, q: Partial<Quien> & { tenant: string }, sql: string) => comoRol(base, rol, { sub: 'alguien', roles: [], ...q }, (s) => s.consulta<Record<string, unknown>>(sql))
const bitacora = (tenant: string) => base.consulta<{ accion: string; detalle: { motivo?: string } }>("select accion, detalle from t25.bitacora where tenant_id = $1 and accion like 'jira:%' and n > $2 order by n", [tenant, bitacoraDesde])

// --- TAR-8 · la fuente por tenant y su secreto -----------------------------------------------------------------------

test('TAR-8: ninguna superficie llega a la tabla del secreto: leerla, cambiarla o borrarla da «permission denied»', async () => {
  await conecta(GOLFO)
  for (const rol of ['t25_superficie', 't25_sync'] as const) {
    for (const roles of [['admin_datos'], ['admin_org'], ['soporte_t25', 'auditor']]) {
      for (const sql of ['select * from t25_priv.jira_secretos', "update t25_priv.jira_secretos set sobre = 'x'", 'delete from t25_priv.jira_secretos']) {
        await assert.rejects(como(rol, { tenant: 't-golfo', roles }, sql), /permission denied/, `${rol} ${roles.join('+')}: ${sql}`)
      }
    }
    const [p] = await filas(`select has_table_privilege('${rol}', 't25_priv.jira_secretos', 'select,insert,update,delete,truncate,references,trigger') concede`)
    assert.equal(p?.['concede'], false, `${rol} no tiene ningún privilegio sobre el secreto`)
  }
  assert.equal((await filas('select * from t25_priv.jira_secretos')).length, 1, 'el secreto sigue ahí, intacto')
})

test('TAR-8 · RF-4: el trabajo de plataforma solo ve y toca la credencial del tenant de sus claims', async () => {
  await conecta(GOLFO)
  await conecta(CENTRO)
  const [golfo, centro] = refrescos.slice(-2)
  const vistos = await como('t25_fuentes', { tenant: 't-centro' }, 'select tenant_id from t25_priv.jira_secretos')
  assert.deepEqual(vistos.map((f) => f['tenant_id']), ['t-centro'])
  const antes = await filas("select sobre from t25_priv.jira_secretos where tenant_id = 't-golfo'")
  assert.equal((await como('t25_fuentes', { tenant: 't-centro' }, "update t25_priv.jira_secretos set sobre = 'x' where tenant_id = 't-golfo' returning 1")).length, 0)
  assert.equal((await como('t25_fuentes', { tenant: 't-centro' }, "delete from t25_priv.jira_secretos where tenant_id = 't-golfo' returning 1")).length, 0)
  assert.deepEqual(await filas("select sobre from t25_priv.jira_secretos where tenant_id = 't-golfo'"), antes)
  await assert.rejects(como('t25_fuentes', { tenant: 't-centro' }, "insert into t25.fuentes_jira (tenant_id, cloud_id, permisos, conectada_por) values ('t-norte', 'x', '{}', 'x')"), /row-level security/)
  assert.equal(await leeRefresco({ base, llave }, 't-golfo'), golfo)
  assert.equal(await leeRefresco({ base, llave }, 't-centro'), centro)
  assert.notEqual(golfo, centro)
})

test('TAR-8 · RF-6: por superficie, la fuente se ve solo en su tenant y con datos:leer, y llega sin ningún proyecto', async () => {
  await conecta(GOLFO)
  await conecta(CENTRO)
  const propia = await como('t25_superficie', { tenant: 't-golfo', roles: ['direccion'] }, 'select tenant_id, proyectos, permisos from t25.fuentes_jira')
  assert.deepEqual(propia, [{ tenant_id: 't-golfo', proyectos: [], permisos: [...PERMISOS_JIRA] }])
  assert.equal((await como('t25_superficie', { tenant: 't-golfo', roles: ['auditor'] }, 'select * from t25.fuentes_jira')).length, 0, 'sin datos:leer, nada')
  assert.equal((await como('t25_superficie', { tenant: 't-norte', roles: ['admin_datos'] }, 'select * from t25.fuentes_jira')).length, 0, 'un tenant sin Jira no ve el de otros')
  assert.ok(!salidas.some((s) => s.includes('/ex/jira/')), 'conectar no lee nada de Jira, ni la lista de proyectos')
  assert.equal(sim.registro.escrituras, 0)
})

// --- TAR-9 · el consentimiento ---------------------------------------------------------------------------------------

test('TAR-9: el consentimiento pide solo lectura, guarda solo el sha256 del state y lo gasta al volver', async () => {
  const url = new URL(await empieza(GOLFO))
  const q = url.searchParams
  assert.equal(`${url.protocol}//${url.host}${url.pathname}`, `${sim.url}/authorize`)
  assert.deepEqual(q.get('scope')?.split(' '), [...PERMISOS_JIRA])
  assert.ok(PERMISOS_JIRA.every((p) => p.startsWith('read:') || p === 'offline_access'), 'todo lo pedido es de lectura')
  assert.equal(q.get('client_id'), sim.cliente.id)
  assert.equal(q.get('redirect_uri'), sim.cliente.vuelta)
  assert.equal(q.get('response_type'), 'code')
  const state = q.get('state') ?? ''
  assert.ok(state.length >= 43, 'al menos 256 bits')
  const guardados = await filas('select state_sha256 from t25.jira_consentimientos')
  assert.deepEqual(guardados.map((f) => f['state_sha256']), [createHash('sha256').update(state).digest('hex')])
  const vuelta = await consiente(url.toString())
  assert.equal(vuelta.state, state)
  assert.deepEqual(await completaConsentimiento(deps(), GOLFO, vuelta), { ok: true, permisos: PERMISOS_JIRA })
  assert.equal((await filas('select * from t25.jira_consentimientos')).length, 0, 'gastado')
  const otraVez = await completaConsentimiento(deps(), GOLFO, vuelta)
  assert.equal(otraVez.ok ? '' : otraVez.motivo, 'state-desconocido')
  assert.deepEqual((await bitacora('t-golfo')).map((b) => [b.accion, b.detalle.motivo]), [['jira:conectado', undefined], ['jira:conexion_rechazada', 'state-desconocido']])
})

test('TAR-9 · sabotaje: una vuelta con un state ajeno no conecta, no canjea el código y no gasta el state de su dueño', async () => {
  const vuelta = await consiente(await empieza(CENTRO))
  for (const intruso of [GOLFO, { ...CENTRO, sub: 'otro@t-centro' }]) {
    const r = await completaConsentimiento(deps(), intruso, vuelta)
    assert.equal(r.ok ? '' : r.motivo, 'state-desconocido', `${intruso.tenant} · ${intruso.sub}`)
  }
  assert.ok(!salidas.some((s) => s.endsWith('/oauth/token')), 'ningún código canjeado')
  assert.equal((await filas('select * from t25.fuentes_jira')).length, 0)
  assert.equal((await completaConsentimiento(deps(), CENTRO, vuelta)).ok, true, 'su dueño todavía puede usarlo')
  assert.deepEqual((await filas('select tenant_id from t25.fuentes_jira')).map((f) => f['tenant_id']), ['t-centro'])
})

test('TAR-9: un state caducado no conecta ni canjea', async () => {
  const vuelta = await consiente(await empieza(GOLFO))
  const r = await completaConsentimiento(deps({ reloj: () => ahora + 11 * 60_000 }), GOLFO, vuelta)
  assert.equal(r.ok ? '' : r.motivo, 'state-caducado')
  assert.ok(!salidas.some((s) => s.endsWith('/oauth/token')))
  assert.equal((await filas('select * from t25.fuentes_jira')).length, 0)
})

test('TAR-9 · sabotaje RF-3: un consentimiento con permiso de escritura no conecta, dice qué sobra y no guarda nada', async () => {
  sim.interruptores.concederEscritura = true
  const r = await completaConsentimiento(deps(), GOLFO, await consiente(await empieza(GOLFO)))
  assert.ok(!r.ok)
  assert.equal(r.motivo, 'permisos-de-mas')
  assert.deepEqual(r.detalle, ['write:jira-work'])
  assert.match(r.mensaje, /solo acepta lectura/)
  assert.equal((await filas('select * from t25.fuentes_jira')).length, 0)
  assert.equal((await filas('select * from t25_priv.jira_secretos')).length, 0)
  assert.equal(await leeRefresco({ base, llave }, 't-golfo'), null)
  assert.ok(!salidas.some((s) => s.endsWith('/accessible-resources')), 'con permisos de más ni siquiera se usa el token')
  assert.deepEqual((await bitacora('t-golfo')).map((b) => b.detalle.motivo), ['permisos-de-mas'])
})

test('TAR-9: un consentimiento al que le falta un permiso no conecta y dice cuál falta', async () => {
  sim.interruptores.quitarDelConsentimiento = ['offline_access']
  const r = await completaConsentimiento(deps(), GOLFO, await consiente(await empieza(GOLFO)))
  assert.ok(!r.ok)
  assert.deepEqual([r.motivo, r.detalle], ['permisos-de-menos', ['offline_access']])
  assert.equal((await filas('select * from t25.fuentes_jira')).length, 0)
})

test('TAR-9: sin datos:ingestar no se empieza; con Jira ya conectado tampoco', async () => {
  for (const roles of [['analista'], ['agente'], ['direccion'], ['admin_org']]) {
    const i = await iniciaConsentimiento(deps(), { ...GOLFO, roles })
    assert.equal(i.ok ? '' : i.motivo, 'sin-permiso', roles.join())
  }
  await conecta(GOLFO)
  const i = await iniciaConsentimiento(deps(), GOLFO)
  assert.equal(i.ok ? '' : i.motivo, 'ya-conectado')
})

test('revisaPermisos: en la lista de un sitio Atlassian puede no repetir offline_access, pero nada puede sobrar', () => {
  assert.equal(revisaPermisos(PERMISOS_JIRA.filter((p) => p !== 'offline_access'), { exigeTodos: false }), null)
  assert.deepEqual(revisaPermisos([...PERMISOS_JIRA, 'manage:jira-configuration', 'write:jira-work'], { exigeTodos: false })?.detalle, ['manage:jira-configuration', 'write:jira-work'])
})

// --- TAR-10 · el cifrado, con la llave fuera de la base --------------------------------------------------------------

test('TAR-10 · sabotaje: el sobre abre solo con su llave y su tenant; con otra llave, otro tenant o un byte cambiado, no', () => {
  const token = `refresco-de-prueba-${randomBytes(8).toString('hex')}`
  const sobre = cifra(llave, 't-golfo', token)
  assert.notEqual(cifra(llave, 't-golfo', token), sobre, 'IV nuevo en cada cifrado')
  assert.ok(!sobre.includes(token))
  assert.equal(descifra(llave, 't-golfo', sobre), token)
  const otra = randomBytes(32)
  assert.throws(() => descifra(otra, 't-golfo', sobre), SobreNoAbre)
  const partes = sobre.split('.')
  const forjado = [partes[0], huellaLlave(otra), ...partes.slice(2)].join('.')
  assert.throws(() => descifra(otra, 't-golfo', forjado), /no es de este tenant, o se alteró/, 'aunque la huella diga que sí, la etiqueta del GCM no cuadra')
  assert.throws(() => descifra(llave, 't-centro', sobre), /no es de este tenant, o se alteró/)
  const cifrado = Buffer.from(partes[4] ?? '', 'base64url')
  cifrado[0] = (cifrado[0] ?? 0) ^ 1
  assert.throws(() => descifra(llave, 't-golfo', [...partes.slice(0, 4), cifrado.toString('base64url')].join('.')), SobreNoAbre)
  assert.throws(() => cifra(randomBytes(16), 't-golfo', token), /32 bytes/)
})

test('TAR-10: en la base no queda el refresh token en claro; solo la llave buena lo saca, y un sobre movido de tenant no abre', async () => {
  await conecta(GOLFO)
  const token = refrescos.at(-1) ?? ''
  assert.ok(token.length > 20)
  const tablas = await filas("select table_schema || '.' || table_name t from information_schema.tables where table_schema in ('t25', 't25_priv') and table_type = 'BASE TABLE'")
  for (const { t } of tablas) {
    const texto = JSON.stringify(await filas(`select * from ${String(t)}`))
    assert.ok(!texto.includes(token), `el token en claro en ${String(t)}`)
  }
  assert.equal(await leeRefresco({ base, llave }, 't-golfo'), token)
  await assert.rejects(leeRefresco({ base, llave: randomBytes(32) }, 't-golfo'), SobreNoAbre)
  await conecta(CENTRO)
  await base.ejecuta("update t25_priv.jira_secretos set sobre = (select sobre from t25_priv.jira_secretos where tenant_id = 't-golfo') where tenant_id = 't-centro'")
  await assert.rejects(leeRefresco({ base, llave }, 't-centro'), /no es de este tenant, o se alteró/)
})

test('TAR-10: la llave del laboratorio vive fuera del repo, con permisos 0600, y con permisos abiertos no se usa', () => {
  const repo = resolve(import.meta.dirname, '..', '..', '..')
  assert.ok(relative(repo, LLAVE_SECRETOS_JIRA).startsWith('..'), 'fuera del repo')
  const dir = mkdtempSync(join(tmpdir(), 't25-llave-jira-'))
  try {
    const ruta = join(dir, 'llaves', 'secretos-jira.key')
    const k = llaveSecretosJira(ruta)
    assert.equal(k.length, 32)
    assert.equal(statSync(ruta).mode & 0o777, 0o600)
    assert.ok(llaveSecretosJira(ruta).equals(k), 'la misma en cada lectura')
    chmodSync(ruta, 0o644)
    assert.throws(() => llaveSecretosJira(ruta), /0600/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

// --- TAR-11 · solo loopback y solo lectura ---------------------------------------------------------------------------

const FUERA = ['https://auth.atlassian.com', 'https://api.atlassian.com', 'http://localhost:7401', 'https://127.0.0.1:7401', 'http://127.0.0.1.nip.io', 'http://127.0.0.1@sitio.invalid', 'http://[::1]:7401', 'http://10.0.0.7', 'no es una url']

test('TAR-11 · sabotaje: un host de Atlassian real se rechaza al configurar, en las tres direcciones', () => {
  for (const x of FUERA) {
    const cliente = { id: 'c', secreto: 's', vuelta: 'http://127.0.0.1:9/jira/vuelta' }
    assert.throws(() => configJira({ auth: x, api: 'http://127.0.0.1:1', cliente }), FueraDeLoopback, `auth ${x}`)
    assert.throws(() => configJira({ auth: 'http://127.0.0.1:1', api: x, cliente }), FueraDeLoopback, `api ${x}`)
    assert.throws(() => configJira({ auth: 'http://127.0.0.1:1', api: 'http://127.0.0.1:1', cliente: { ...cliente, vuelta: x } }), FueraDeLoopback, `vuelta ${x}`)
  }
  assert.throws(() => configJira({ auth: 'https://auth.atlassian.com/x?client_secret=NO-REPETIR', api: 'http://127.0.0.1:1', cliente: { id: 'c', secreto: 's', vuelta: 'http://127.0.0.1:9/v' } }), (e: Error) => !e.message.includes('NO-REPETIR'), 'el error no repite la URL entera')
})

test('TAR-11 · sabotaje: cada petición vuelve a mirar el host y el método, y lo que no es loopback ni lectura no sale', async () => {
  let llamadas = 0
  const cuenta: Fetch = async () => {
    llamadas += 1
    return new Response('{}')
  }
  for (const x of FUERA) await assert.rejects(pide(cuenta, 'GET', `${x}/ex/jira/c/rest/api/3/project/search`), FueraDeLoopback, x)
  const escrituras = [['POST', '/rest/api/3/issue'], ['PUT', '/rest/api/3/issue/ALFA-1'], ['DELETE', '/rest/api/3/issue/ALFA-1'], ['PATCH', '/rest/api/3/issue/ALFA-1'], ['POST', '/rest/api/3/issue/ALFA-1/comment'], ['POST', '/rest/api/3/issue/ALFA-1/transitions'], ['POST', '/rest/agile/1.0/sprint'], ['PUT', '/rest/api/3/search/jql']] as const
  for (const [m, ruta] of escrituras) await assert.rejects(pide(cuenta, m, `${sim.url}/ex/jira/c${ruta}`), NoEsLectura, `${m} ${ruta}`)
  assert.equal(llamadas, 0, 'nada salió')
  for (const ruta of ['/oauth/token', '/ex/jira/c/rest/api/3/search/jql', '/ex/jira/c/rest/api/3/search/approximate-count', '/ex/jira/c/rest/api/3/changelog/bulkfetch']) await pide(cuenta, 'POST', `${sim.url}${ruta}`, { json: {} })
  await pide(cuenta, 'GET', `${sim.url}/ex/jira/c/rest/api/3/status`)
  assert.equal(llamadas, 5, 'las cinco lecturas sí salen')
})

test('TAR-11: una redirección no se sigue, ni siquiera hacia otro puerto de loopback', async () => {
  let visitas = 0
  const destino = createServer((_q, r) => { visitas += 1; r.end('{}') })
  const origen = createServer((_q, r) => { r.writeHead(302, { location: `http://127.0.0.1:${(destino.address() as AddressInfo).port}/fuera` }); r.end() })
  const escucha = (s: Server) => new Promise<void>((ok) => s.listen(0, '127.0.0.1', () => ok()))
  await escucha(destino)
  await escucha(origen)
  try {
    await assert.rejects(pide(fetch, 'GET', `http://127.0.0.1:${(origen.address() as AddressInfo).port}/ex/jira/c/rest/api/3/status`))
    assert.equal(visitas, 0)
  } finally {
    await Promise.all([origen, destino].map((s) => new Promise<void>((ok) => s.close(() => ok()))))
  }
})
