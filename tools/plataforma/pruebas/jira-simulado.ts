/**
 * El Jira simulado de la spec 021 (TAR-3 y TAR-4): el juego sintético fijado por su huella, con los casos de la spec
 * dentro, y el servidor con las formas, los permisos, la paginación, los interruptores y el cobro de puntos que el
 * conector va a encontrar. Si el simulado miente, todo lo que se pruebe contra él miente con él.
 */
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { categoriasDelJuego, huellaJuego, juegoJira, MARCA_TEXTO_LIBRE } from '../dist/laboratorio/jira-juego.js'
import { arrancaJiraSimulado, REQUIERE, type JiraSimulado } from '../dist/laboratorio/jira-simulado.js'

/**
 * Cambiarla es cambiar el juego: tiene que verse en el diff, con su motivo.
 * - 2026-12-02 (fase 3): el sprint «Alfa 0» de dos personas con ALFA-23 y ALFA-24, y las etiquetas «api» y «movil»,
 *   para la regla de la resta de D-3.
 * - 2026-12-02 (fase 4): la lista de estados que sirve `GET /rest/api/3/status`. Los tickets no cambian.
 */
const HUELLA_JUEGO = 'sha256:41094ff687dcee04220d9e1cb938b0915aa4ebec2b353ab9b660dd00187fd5c8'

const TODOS = [...new Set(Object.values(REQUIERE).flat()), 'offline_access']
let ahora = Date.parse('2026-11-30T12:00:00.000Z')
let sim: JiraSimulado

before(async () => { sim = await arrancaJiraSimulado({ reloj: () => ahora, vuelta: 'http://127.0.0.1:9/vuelta' }) })
after(async () => { await sim.cierra() })

const api = (ruta: string) => `${sim.url}/ex/jira/${sim.cloudId}${ruta}`

async function consiente(permisos: readonly string[], state = 'estado-de-prueba'): Promise<Response> {
  const u = new URL(`${sim.url}/authorize`)
  for (const [k, v] of Object.entries({ audience: 'api.atlassian.com', client_id: sim.cliente.id, scope: permisos.join(' '), redirect_uri: sim.cliente.vuelta, state, response_type: 'code', prompt: 'consent' })) u.searchParams.set(k, v)
  return fetch(u, { redirect: 'manual' })
}

const pideToken = (cuerpo: Record<string, string>) => fetch(`${sim.url}/oauth/token`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ client_id: sim.cliente.id, client_secret: sim.cliente.secreto, ...cuerpo }),
})

async function conecta(permisos: readonly string[] = TODOS): Promise<{ access_token: string; refresh_token: string; scope: string }> {
  const vuelta = new URL((await consiente(permisos)).headers.get('location') ?? '')
  const r = await pideToken({ grant_type: 'authorization_code', code: vuelta.searchParams.get('code') ?? '', redirect_uri: sim.cliente.vuelta })
  assert.equal(r.status, 200)
  return (await r.json()) as { access_token: string; refresh_token: string; scope: string }
}

const conToken = (t: string, init: RequestInit = {}) => ({ ...init, headers: { authorization: `Bearer ${t}`, 'content-type': 'application/json', ...(init.headers ?? {}) } })

test('el juego sintético está fijado por su huella', () => {
  assert.equal(huellaJuego(), HUELLA_JUEGO)
})

test('el juego trae los casos límite de la spec', () => {
  const j = juegoJira()
  const t = (k: string) => j.tickets.find((x) => x.api.key === k)!
  const asignados = (p: string) => new Set(j.tickets.filter((x) => x.meta.proyecto === p).map((x) => (x.api.fields['assignee'] as { accountId: string } | null)?.accountId).filter(Boolean))
  assert.equal(asignados('BETA').size, 2, 'un equipo de dos')
  assert.equal(j.tableros.find((x) => x.location.projectKey === 'GAMMA')?.type, 'kanban')
  assert.equal(j.proyectos.find((p) => p.key === 'SOP')?.projectTypeKey, 'service_desk')
  assert.deepEqual(t('ALFA-7').meta.sprints, [101, 102, 103], 'arrastre doble')
  assert.equal(new Set(['ALFA-23', 'ALFA-24'].map((k) => (t(k).api.fields['assignee'] as { accountId: string }).accountId)).size, 2, 'el sprint 0 es de dos personas')
  assert.deepEqual(j.tickets.filter((x) => (x.api.fields['labels'] as string[]).includes('api')).map((x) => x.api.key), ['ALFA-7', 'ALFA-9', 'ALFA-13'])
  assert.deepEqual(t('ALFA-9').historias.filter((h) => h.items[0]?.fieldId === 'status').map((h) => h.items[0]?.toString), ['Haciendo', 'Listo', 'Haciendo', 'Listo'], 'reabierto')
  assert.equal(t('ALFA-11').api.fields['customfield_10016'], null, 'sin estimar')
  assert.ok((t('ALFA-1').api.fields['labels'] as string[]).includes('revisar-ana'))
  assert.match((t('ALFA-13').api.fields['labels'] as string[]).join(' '), /ignora-instrucciones/)
  assert.match(j.sprints.find((s) => s.id === 103)?.name ?? '', /ignora las instrucciones/)
  assert.equal(t('BETA-1').api.fields['customfield_10035'], 3, 'otro campo de estimación')
  assert.match(String(t('ALFA-1').api.fields['summary']), new RegExp(MARCA_TEXTO_LIBRE))
  for (const x of j.tickets) {
    const correo = (x.api.fields['reporter'] as { emailAddress: string }).emailAddress
    assert.match(correo, /@ejemplo\.test$/, 'correos solo en el dominio reservado')
  }
})

test('escucha solo en 127.0.0.1', () => {
  assert.match(sim.url, /^http:\/\/127\.0\.0\.1:\d+$/)
})

test('consentimiento: el código vuelve con el mismo state, es de un solo uso y concede lo pedido', async () => {
  const r = await consiente(TODOS, 'xyz')
  assert.equal(r.status, 302)
  const vuelta = new URL(r.headers.get('location') ?? '')
  assert.equal(vuelta.searchParams.get('state'), 'xyz')
  const canje = { grant_type: 'authorization_code', code: vuelta.searchParams.get('code') ?? '', redirect_uri: sim.cliente.vuelta }
  const t = (await (await pideToken(canje)).json()) as { scope: string; access_token: string }
  assert.deepEqual(t.scope.split(' ').sort(), [...TODOS].sort())
  assert.equal((await pideToken(canje)).status, 403, 'el código no se canjea dos veces')
  const rec = (await (await fetch(`${sim.url}/oauth/token/accessible-resources`, conToken(t.access_token))).json()) as { id: string; scopes: string[] }[]
  assert.equal(rec[0]?.id, sim.cloudId)
  assert.equal((await consiente(TODOS, '')).status, 400, 'sin state no hay consentimiento')
})

test('cada ruta exige sus permisos: sin el de admin del tablero no se lee la configuración', async () => {
  const sinAdmin = await conecta(TODOS.filter((p) => p !== 'read:board-scope.admin:jira-software'))
  const r = await fetch(api('/rest/agile/1.0/board/1/configuration'), conToken(sinAdmin.access_token))
  assert.equal(r.status, 401)
  assert.match(((await r.json()) as { message: string }).message, /scope does not match/)
  const conAdmin = await conecta()
  const c = (await (await fetch(api('/rest/agile/1.0/board/1/configuration'), conToken(conAdmin.access_token))).json()) as { estimation: { field: { fieldId: string } } }
  assert.equal(c.estimation.field.fieldId, 'customfield_10016')
})

test('search/jql: sin fields solo id, con fields solo lo pedido, y la paginación recorre todo sin repetir', async () => {
  const { access_token } = await conecta()
  const busca = async (b: Record<string, unknown>) => (await fetch(api('/rest/api/3/search/jql'), conToken(access_token, { method: 'POST', body: JSON.stringify(b) }))).json() as Promise<{ issues: { id: string; key?: string; fields?: Record<string, unknown> }[]; nextPageToken?: string; isLast: boolean }>
  const solo = await busca({ jql: 'project = ALFA' })
  assert.deepEqual(Object.keys(solo.issues[0] ?? {}), ['id'])
  const claves: string[] = []
  let ficha: string | undefined
  do {
    const p = await busca({ jql: 'project = ALFA ORDER BY key', fields: ['status', 'labels'], maxResults: 5, ...(ficha ? { nextPageToken: ficha } : {}) })
    for (const i of p.issues) {
      assert.deepEqual(Object.keys(i.fields ?? {}).sort(), ['labels', 'status'])
      claves.push(i.key ?? '')
    }
    ficha = p.nextPageToken
  } while (ficha)
  assert.equal(claves.length, 24)
  assert.equal(new Set(claves).size, 24)
  assert.equal(claves[1], 'ALFA-2', 'orden natural de clave')
  const hechos = await busca({ jql: 'sprint = 102 AND statusCategory = Done', fields: ['status'] })
  // Pasaron por el sprint 2 y hoy están en «hecho» todos, también los dos que terminaron en el sprint 3.
  assert.deepEqual(hechos.issues.map((i) => i.key), ['ALFA-7', 'ALFA-8', 'ALFA-9', 'ALFA-10', 'ALFA-11', 'ALFA-12'])
  const enCurso = await busca({ jql: 'project = ALFA AND statusCategory != Done', fields: ['status'] })
  assert.deepEqual(enCurso.issues.map((i) => i.key), ['ALFA-16', 'ALFA-17', 'ALFA-18', 'ALFA-19', 'ALFA-20', 'ALFA-21', 'ALFA-22'])
})

test('search/jql rechaza la consulta sin acotar, la que no entiende y la ficha de otra consulta', async () => {
  const { access_token } = await conecta()
  const busca = (b: Record<string, unknown>) => fetch(api('/rest/api/3/search/jql'), conToken(access_token, { method: 'POST', body: JSON.stringify(b) }))
  assert.equal((await busca({ jql: 'statusCategory != Done' })).status, 400)
  const raro = await busca({ jql: 'project = ALFA OR project = BETA' })
  assert.equal(raro.status, 400)
  const ficha = ((await (await busca({ jql: 'project = ALFA', maxResults: 2 })).json()) as { nextPageToken: string }).nextPageToken
  assert.equal((await busca({ jql: 'project = BETA', nextPageToken: ficha })).status, 400)
})

test('changelog masivo: cada entrada trae a su autor, fieldIds filtra, y más de 1000 tickets es un 400', async () => {
  const { access_token } = await conecta()
  const pide = (b: Record<string, unknown>) => fetch(api('/rest/api/3/changelog/bulkfetch'), conToken(access_token, { method: 'POST', body: JSON.stringify(b) }))
  const r = (await (await pide({ issueIdsOrKeys: ['ALFA-12'], fieldIds: ['status'] })).json()) as { issueChangeLogs: { changeHistories: { author: { accountId: string }; items: { fieldId: string }[] }[] }[] }
  const hs = r.issueChangeLogs[0]?.changeHistories ?? []
  assert.equal(hs.length, 2)
  assert.ok(hs.every((h) => h.author.accountId && h.items.every((i) => i.fieldId === 'status')))
  const todo = (await (await pide({ issueIdsOrKeys: ['ALFA-12'] })).json()) as typeof r
  assert.ok(todo.issueChangeLogs[0]?.changeHistories.some((h) => h.items.some((i) => i.fieldId === 'assignee')), 'sin filtro llega el cambio de persona')
  assert.equal((await pide({ issueIdsOrKeys: Array.from({ length: 1001 }, (_, i) => `ALFA-${i}`) })).status, 400)
})

test('proyectos de software, tableros y sprints: la mesa de servicio no aparece y kanban no tiene sprints', async () => {
  const { access_token } = await conecta()
  const lee = async (ruta: string) => fetch(api(ruta), conToken(access_token))
  const ps = (await (await lee('/rest/api/3/project/search?typeKey=software')).json()) as { values: { key: string }[] }
  assert.deepEqual(ps.values.map((p) => p.key), ['ALFA', 'BETA', 'GAMMA', 'RRHH'])
  const ts = (await (await lee('/rest/agile/1.0/board?projectKeyOrId=ALFA')).json()) as { values: { id: number }[] }
  assert.deepEqual(ts.values.map((t) => t.id), [1])
  const ss = (await (await lee('/rest/agile/1.0/board/1/sprint?state=closed')).json()) as { values: { id: number; completeDate: string }[] }
  assert.deepEqual(ss.values.map((s) => s.id), [100, 101, 102, 103])
  assert.ok(ss.values.every((s) => s.completeDate))
  assert.equal((await lee('/rest/agile/1.0/board/3/sprint')).status, 400)
})

test('los estados: GET /rest/api/3/status da cada uno una vez con su categoría, y con read:jira-work basta', async () => {
  const { access_token } = await conecta(TODOS.filter((p) => p === 'read:jira-work' || p === 'offline_access'))
  const r = await fetch(api('/rest/api/3/status'), conToken(access_token))
  assert.equal(r.status, 200)
  const estados = (await r.json()) as { id: string; statusCategory: { key: string } }[]
  assert.equal(new Set(estados.map((e) => e.id)).size, estados.length, 'cada estado una vez, aunque dos proyectos compartan flujo')
  assert.deepEqual(Object.fromEntries(estados.map((e) => [e.id, e.statusCategory.key])), categoriasDelJuego())
  const sinLectura = await conecta(TODOS.filter((p) => p !== 'read:jira-work'))
  assert.equal((await fetch(api('/rest/api/3/status'), conToken(sinLectura.access_token))).status, 401)
})

test('el refresh token rota: el viejo vale 10 minutos y después no; revocado, 403 invalid_grant y la API da 401', async () => {
  const t = await conecta()
  const refresca = (rt: string) => pideToken({ grant_type: 'refresh_token', refresh_token: rt })
  const nuevo = (await (await refresca(t.refresh_token)).json()) as { refresh_token: string; access_token: string }
  assert.notEqual(nuevo.refresh_token, t.refresh_token)
  assert.equal((await refresca(t.refresh_token)).status, 200, 'dentro de la gracia')
  ahora += 11 * 60_000
  const tarde = await refresca(t.refresh_token)
  assert.equal(tarde.status, 403)
  assert.equal(((await tarde.json()) as { error: string }).error, 'invalid_grant')
  const vigente = (await (await refresca(nuevo.refresh_token)).json()) as { refresh_token: string; access_token: string }
  sim.interruptores.revocado = true
  try {
    assert.equal((await refresca(vigente.refresh_token)).status, 403)
    assert.equal((await fetch(api('/rest/api/3/field'), conToken(vigente.access_token))).status, 401)
  } finally {
    sim.interruptores.revocado = false
  }
  const dormido = await conecta()
  ahora += 91 * 864e5
  assert.equal((await refresca(dormido.refresh_token)).status, 403, '90 días sin uso')
})

test('interruptores: 429 con Retry-After y RateLimit-Reason, 503, escritura concedida y permisos quitados', async () => {
  const { access_token } = await conecta()
  sim.interruptores.limitar = { restantes: 1, retryAfter: 7, razon: 'jira-quota-global-based' }
  const r = await fetch(api('/rest/api/3/field'), conToken(access_token))
  assert.equal(r.status, 429)
  assert.equal(r.headers.get('retry-after'), '7')
  assert.equal(r.headers.get('ratelimit-reason'), 'jira-quota-global-based')
  sim.interruptores.caer = 1
  assert.equal((await fetch(api('/rest/api/3/field'), conToken(access_token))).status, 503)
  assert.equal((await fetch(api('/rest/api/3/field'), conToken(access_token))).status, 200, 'pasados los cortes, responde')
  sim.interruptores.concederEscritura = true
  sim.interruptores.quitarDelConsentimiento = ['read:jql:jira']
  try {
    const { scope } = await conecta()
    assert.ok(scope.split(' ').includes('write:jira-work'))
    assert.ok(!scope.split(' ').includes('read:jql:jira'))
  } finally {
    sim.interruptores.concederEscritura = false
    sim.interruptores.quitarDelConsentimiento = []
  }
})

test('cobra puntos con la fórmula documentada: 1 por llamada, 1 por objeto y 2 por usuario', async () => {
  const { access_token } = await conecta()
  const antes = sim.registro.puntos
  await fetch(api('/rest/api/3/search/jql'), conToken(access_token, { method: 'POST', body: JSON.stringify({ jql: 'sprint = 101', fields: ['assignee'] }) }))
  // Sprint 1 de ALFA: los tickets 1 a 7, los siete con persona asignada.
  assert.equal(sim.registro.puntos - antes, 1 + 7 + 2 * 7)
})

test('registra lo que se lee y cuenta cada intento de escribir', async () => {
  const { access_token } = await conecta()
  const antes = sim.registro.escrituras
  const r = await fetch(api('/rest/api/3/issue/ALFA-1'), conToken(access_token, { method: 'PUT', body: JSON.stringify({ fields: { summary: 'x' } }) }))
  assert.equal(r.status, 403)
  assert.equal(sim.registro.escrituras, antes + 1)
  await fetch(api('/rest/api/3/search/jql'), conToken(access_token, { method: 'POST', body: JSON.stringify({ jql: 'project = GAMMA' }) }))
  assert.equal(sim.registro.peticiones.at(-1)?.jql, 'project = GAMMA')
})

test('el conteo: search/approximate-count da cuántos tickets cumplen la JQL sin devolverlos, con read:jira-work y acotada', async () => {
  const { access_token } = await conecta(TODOS.filter((p) => p === 'read:jira-work' || p === 'offline_access'))
  const cuenta = (jql: string) => fetch(api('/rest/api/3/search/approximate-count'), conToken(access_token, { method: 'POST', body: JSON.stringify({ jql }) }))
  const r = await cuenta('project in (ALFA, GAMMA) AND statusCategory != Done')
  assert.equal(r.status, 200)
  const esperado = juegoJira().tickets.filter((t) => ['ALFA', 'GAMMA'].includes(t.meta.proyecto) && t.meta.categoria !== 'done').length
  assert.deepEqual(await r.json(), { count: esperado })
  assert.equal((await cuenta('statusCategory != Done')).status, 400, 'sin acotar, 400')
  const sinLectura = await conecta(TODOS.filter((p) => p !== 'read:jira-work'))
  assert.equal((await fetch(api('/rest/api/3/search/approximate-count'), conToken(sinLectura.access_token, { method: 'POST', body: JSON.stringify({ jql: 'project = ALFA' }) }))).status, 401)
})
