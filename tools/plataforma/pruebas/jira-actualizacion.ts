/**
 * Spec 021, fase 5 (TAR-12 a TAR-14): actualizar, elegir proyectos y desconectar, contra el Jira simulado y su reloj.
 *   TAR-12 · la actualización diaria y a mano: sin solaparse, con el intervalo mínimo, a la hora de cada tenant, dentro
 *            de su presupuesto, esperando lo que diga Atlassian, conservando ante un fallo temporal y marcando lo de más
 *            de 48 h. El token rotado se guarda antes de usarse, y la revocación desconecta con constancia.
 *   TAR-13 · los proyectos: ninguno entra sin elegirlo, uno visible que nadie elige no se lee, quitar uno borra lo suyo,
 *            y solo se ofrecen los de Jira Software.
 *   TAR-14 · desconectar borra en el acto, deja constancia con conteos y gana a una actualización en curso.
 */
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import { migra } from '../dist/base/pglite.js'
import { comoRol, type Base, type Sesion } from '../dist/base/tipos.js'
import { almacenEnCarpeta, type AlmacenJira } from '../dist/fuentes/jira/almacen.js'
import { actualizaDiarias, actualizaJira, estadoJira, type DepsActualiza } from '../dist/fuentes/jira/actualiza.js'
import type { Fetch } from '../dist/fuentes/jira/cliente.js'
import { completaConsentimiento, horaDe, iniciaConsentimiento, leeRefresco, renuevaAcceso, type Quien } from '../dist/fuentes/jira/conexion.js'
import { desconecta } from '../dist/fuentes/jira/desconecta.js'
import { calculaMetricas, type MetricasJira } from '../dist/fuentes/jira/metricas.js'
import { eligeProyectos, proyectosDisponibles } from '../dist/fuentes/jira/proyectos.js'
import { CAMPO_SPRINT, categoriasDelJuego, juegoJira, MARCA_TEXTO_LIBRE, type JuegoJira, type TicketJuego } from '../dist/laboratorio/jira-juego.js'
import { juegoEscalado, TAMANOS } from '../dist/laboratorio/jira-juego-escalado.js'
import { arrancaJiraSimulado, type JiraSimulado } from '../dist/laboratorio/jira-simulado.js'
import { controlSembrado } from './_control.ts'

const GOLFO: Quien = { tenant: 't-golfo', sub: 'datos@t-golfo', roles: ['admin_datos'] }
const CENTRO: Quien = { tenant: 't-centro', sub: 'datos@t-centro', roles: ['admin_datos'] }
const INICIO = Date.parse('2026-11-30T12:00:00.000Z')
const MIN = 60_000

/** El juego es mutable aquí a propósito: RF-35 borra un ticket «en Jira» entre dos actualizaciones. */
const juego = juegoJira()
let base: Base
let sim: JiraSimulado
let dir: string
let almacen: AlmacenJira
let ahora = INICIO
const llave = randomBytes(32)
const esperas: number[] = []
/** Cada token que Atlassian entregó: ninguno puede aparecer en el estado, la bitácora ni los agregados. */
const tokens: string[] = []
let peticionesDesde = 0
let bitacoraDesde = 0

const espia: Fetch = async (u, init) => {
  const r = await fetch(u, init)
  if (u.pathname.endsWith('/oauth/token') && r.status === 200) {
    const j = (await r.clone().json()) as { refresh_token?: string; access_token?: string }
    for (const t of [j.refresh_token, j.access_token]) if (t) tokens.push(t)
  }
  return r
}
const deps = (o: Partial<DepsActualiza> = {}): DepsActualiza => ({
  base, config: { auth: sim.url, api: sim.url, cliente: sim.cliente }, llave, fetch: espia, reloj: () => ahora, almacen,
  espera: async (ms) => { esperas.push(ms); ahora += ms },
  ...o,
})
const aMano = (q: Quien) => ({ manual: true, actor: q.sub })
const carpeta = (t: string) => join(dir, 'tenants', t)
/** Tras borrar, la carpeta de Jira del tenant conserva solo `vacio.json`, que no lleva datos y la capa semántica necesita. */
const soloVacio = (t: string): boolean => {
  const d = join(carpeta(t), 'fuente', 'jira')
  return existsSync(d) && JSON.stringify(readdirSync(d)) === '["vacio.json"]' && readFileSync(join(d, 'vacio.json'), 'utf8').trim() === '{}'
}

before(async () => {
  ;({ base } = await controlSembrado())
  sim = await arrancaJiraSimulado({ juego, reloj: () => ahora, vuelta: 'http://127.0.0.1:9/jira/vuelta' })
  dir = mkdtempSync(join(tmpdir(), 't25-jira-actualiza-'))
  almacen = almacenEnCarpeta(carpeta)
})
after(async () => {
  await sim.cierra()
  await base.cierra()
  rmSync(dir, { recursive: true, force: true })
})
beforeEach(async () => {
  await base.ejecuta('delete from t25.fuentes_jira; delete from t25.jira_consentimientos;')
  Object.assign(sim.interruptores, { concederEscritura: false, escrituraAlRefrescar: false, quitarDelConsentimiento: [], revocado: false, caer: 0, limitar: { restantes: 0, retryAfter: 1, razon: 'jira-quota-global-based' } })
  rmSync(join(dir, 'tenants'), { recursive: true, force: true })
  ahora = INICIO
  esperas.length = 0
  peticionesDesde = sim.registro.peticiones.length
  bitacoraDesde = Number((await base.consulta<{ n: string | null }>('select max(n) n from t25.bitacora'))[0]?.n ?? 0)
})

async function conecta(q: Quien): Promise<void> {
  const i = await iniciaConsentimiento(deps(), q)
  assert.ok(i.ok)
  const v = new URL((await fetch(i.url, { redirect: 'manual' })).headers.get('location') ?? '')
  const r = await completaConsentimiento(deps(), q, { code: v.searchParams.get('code') ?? '', state: v.searchParams.get('state') ?? '' })
  assert.ok(r.ok, r.ok ? '' : r.motivo)
}
async function elige(q: Quien, claves: string[]): Promise<void> {
  const r = await eligeProyectos(deps(), q, claves)
  assert.ok(r.ok, r.ok ? '' : `${r.motivo} ${r.detalle.join(', ')}`)
}
async function guardadas(t = 't-golfo'): Promise<MetricasJira> {
  const m = await almacen.lee(t)
  assert.ok(m, 'hay agregados guardados')
  return m
}
const busquedas = () => sim.registro.peticiones.slice(peticionesDesde).filter((p) => p.jql !== undefined).map((p) => p.jql ?? '')
const filas = (sql: string) => base.consulta<Record<string, unknown>>(sql)
const bitacora = (t = 't-golfo') => base.consulta<{ accion: string; detalle: Record<string, unknown> }>("select accion, detalle from t25.bitacora where tenant_id = $1 and accion like 'jira:%' and n > $2 order by n", [t, bitacoraDesde])

/**
 * Un fetch que se para en la primera petición que cumpla `cuando`, hasta que la prueba lo suelte. `llego(enCurso)` falla,
 * en vez de esperar para siempre, si la actualización termina sin pasar por la pausa.
 */
function conPausa(cuando: (u: URL) => boolean): { f: Fetch; llego: (enCurso: Promise<unknown>) => Promise<void>; suelta: () => void } {
  let suelta = () => {}
  let avisa = () => {}
  const pausa = new Promise<void>((ok) => { suelta = ok })
  const llego = new Promise<void>((ok) => { avisa = ok })
  let parado = false
  const f: Fetch = async (u, init) => {
    if (!parado && cuando(u)) {
      parado = true
      avisa()
      await pausa
    }
    return espia(u, init)
  }
  const espera = (enCurso: Promise<unknown>) => Promise.race([llego, enCurso.then((r) => { throw new Error(`la actualización terminó sin llegar a la pausa: ${JSON.stringify(r)}`) })])
  return { f, llego: espera, suelta: () => suelta() }
}

/** Las identidades del juego: nombres, correos e ids de cuenta de asignados, informantes y autores del changelog. */
function identidades(): string[] {
  const s = new Set<string>()
  const agrega = (u: unknown) => {
    const x = u as { accountId?: string; displayName?: string; emailAddress?: string } | null
    for (const v of [x?.accountId, x?.displayName, x?.emailAddress]) if (v) s.add(v)
  }
  for (const t of juego.tickets) {
    for (const k of ['assignee', 'reporter', 'creator']) agrega(t.api.fields[k])
    for (const h of t.historias) agrega(h.author)
  }
  return [...s]
}

// --- TAR-12 · la actualización -----------------------------------------------------------------------------------

test('TAR-12: la actualización lee de Jira y guarda solo los agregados, los mismos que da el núcleo sobre el juego', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA', 'BETA', 'GAMMA'])
  const antes = sim.registro.puntos
  const r = await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
  assert.equal(r.estado, 'actualizada')
  const elegidos = ['ALFA', 'BETA', 'GAMMA']
  const directa = calculaMetricas({
    ahora: new Date(ahora).toISOString(), zona: 'America/Mexico_City',
    proyectos: juego.proyectos.filter((p) => elegidos.includes(p.key)), tableros: juego.tableros, sprints: juego.sprints,
    campoPuntos: Object.fromEntries(juego.tableros.map((t) => [t.id, (juego.configuraciones[t.id]?.['estimation'] as { field?: { fieldId: string } }).field?.fieldId ?? null])),
    campoSprint: CAMPO_SPRINT, categorias: categoriasDelJuego(),
    tickets: juego.tickets.filter((t) => elegidos.includes(t.meta.proyecto)).map((t) => t.api),
    historias: Object.fromEntries(juego.tickets.map((t) => [t.api.id, t.historias])),
  })
  assert.deepEqual(await guardadas(), directa)
  assert.ok(directa.sprints.some((s) => s.visible) && directa.ciclo.some((c) => c.visible), 'la comparación tiene algo visible que comparar')
  assert.equal(r.estado === 'actualizada' ? r.puntos : -1, sim.registro.puntos - antes, 'los puntos que cuenta el conector son los que cobra Atlassian')
  const texto = readFileSync(join(carpeta('t-golfo'), 'fuente', 'jira', 'metricas.json'), 'utf8')
  for (const x of [...identidades(), MARCA_TEXTO_LIBRE, ...tokens]) assert.ok(!texto.includes(x), `«${x.slice(0, 12)}…» en los agregados`)
  assert.equal(sim.registro.escrituras, 0)
})

test('TAR-12 · D-11: no se solapan; a mano hay que esperar 10 minutos desde el último intento, la diaria no', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  const p = conPausa((u) => u.pathname.endsWith('/search/jql'))
  const primera = actualizaJira(deps({ fetch: p.f }), 't-golfo', aMano(GOLFO))
  await p.llego(primera)
  assert.equal((await actualizaJira(deps(), 't-golfo', { manual: false, actor: 'plataforma:jira-diaria' })).estado, 'en-curso')
  assert.equal((await estadoJira(deps(), GOLFO)).enCurso, true)
  p.suelta()
  assert.equal((await primera).estado, 'actualizada')
  ahora += 5 * MIN
  assert.equal((await actualizaJira(deps(), 't-golfo', aMano(GOLFO))).estado, 'intervalo')
  assert.equal((await actualizaJira(deps(), 't-golfo', { manual: false, actor: 'plataforma:jira-diaria' })).estado, 'actualizada')
  ahora += 10 * MIN + 1
  assert.equal((await actualizaJira(deps(), 't-golfo', aMano(GOLFO))).estado, 'actualizada')
  await base.consulta("update t25.fuentes_jira set en_curso = gen_random_uuid(), en_curso_desde = $1 where tenant_id = 't-golfo'", [new Date(ahora - 2 * 60 * MIN).toISOString()])
  ahora += 11 * MIN
  assert.equal((await actualizaJira(deps(), 't-golfo', aMano(GOLFO))).estado, 'actualizada', 'un cerrojo de hace dos horas es de un proceso muerto')
})

test('TAR-12 · RF-28: la diaria corre una vez al día a la hora fija de cada tenant; ninguna superficie puede preguntar a quién le toca', async () => {
  await conecta(GOLFO)
  await conecta(CENTRO)
  const toca = (t: string, en: number) => {
    const hoy = Date.UTC(new Date(en).getUTCFullYear(), new Date(en).getUTCMonth(), new Date(en).getUTCDate()) + horaDe(t) * 60 * MIN
    return INICIO < (hoy <= en ? hoy : hoy - 864e5)
  }
  const manana = Date.parse('2026-12-01T00:00:00.000Z') + horaDe('t-golfo') * 60 * MIN + 5 * MIN
  ahora = manana
  const esperados = ['t-centro', 't-golfo'].filter((t) => toca(t, manana))
  assert.ok(esperados.includes('t-golfo'))
  const corridas = await actualizaDiarias(deps())
  assert.deepEqual(corridas.map((c) => [c.tenant, c.resultado.estado]), esperados.map((t) => [t, 'actualizada']))
  assert.deepEqual(await actualizaDiarias(deps()), [], 'la misma hora, otra vez: ya no le toca a nadie')
  ahora += 864e5
  assert.ok((await actualizaDiarias(deps())).some((c) => c.tenant === 't-golfo'), 'al día siguiente, otra vez')
  await assert.rejects(comoRol(base, 't25_superficie', { tenant: 't-golfo', sub: 'x', roles: ['admin_org', 'admin_datos'] }, (s) => s.consulta('select t25_priv.jira_tocan(now())')), /permission denied/)
  const horas = await filas('select tenant_id, hora from t25.fuentes_jira order by tenant_id')
  assert.deepEqual(horas.map((f) => [f['tenant_id'], f['hora']]), [['t-centro', horaDe('t-centro')], ['t-golfo', horaDe('t-golfo')]])
  const todas = new Set(['t-golfo', 't-centro', 't-norte', 't-occidente', 't-sureste'].map(horaDe))
  assert.ok(todas.size >= 3 && [...todas].every((h) => Number.isInteger(h) && h >= 0 && h <= 23), 'las horas se reparten: no caen todos los tenants en la misma')
})

test('TAR-12 · RF-34, D-13: un 429 se espera lo que diga Retry-After; el de cuota global frena también a los demás', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  const freno = { hasta: 0 }
  sim.interruptores.limitar = { restantes: 2, retryAfter: 7, razon: 'jira-quota-global-based' }
  assert.equal((await actualizaJira(deps({ freno }), 't-golfo', aMano(GOLFO))).estado, 'actualizada')
  assert.deepEqual(esperas, [7000, 7000])
  assert.ok(freno.hasta > 0 && freno.hasta <= ahora, 'el freno quedó puesto, y ya pasó')
  const frenoAntes = freno.hasta
  esperas.length = 0
  sim.interruptores.limitar = { restantes: 1, retryAfter: 3, razon: 'jira-burst-based' }
  ahora += 11 * MIN
  assert.equal((await actualizaJira(deps({ freno }), 't-golfo', aMano(GOLFO))).estado, 'actualizada')
  assert.deepEqual(esperas, [3000], 'un 429 que no es de cuota global se espera igual')
  assert.equal(freno.hasta, frenoAntes, 'y no frena a los demás tenants')
  const previas = readFileSync(join(carpeta('t-golfo'), 'fuente', 'jira', 'metricas.json'))
  sim.interruptores.limitar = { restantes: 1, retryAfter: 900, razon: 'jira-quota-global-based' }
  ahora += 11 * MIN
  const r = await actualizaJira(deps({ freno }), 't-golfo', aMano(GOLFO))
  assert.deepEqual(r.estado === 'fallo' ? r.motivo : r.estado, 'limite', 'quince minutos no se esperan dentro de una actualización')
  assert.deepEqual(readFileSync(join(carpeta('t-golfo'), 'fuente', 'jira', 'metricas.json')), previas)
  await conecta(CENTRO)
  await elige(CENTRO, ['ALFA'])
  const otro = await actualizaJira(deps({ freno }), 't-centro', aMano(CENTRO))
  assert.deepEqual(otro.estado === 'fallo' ? otro.motivo : otro.estado, 'limite', 'la cuota global frena al otro tenant sin llamar')
})

test('TAR-12 · RF-31, RF-32: ante un fallo temporal se conservan los datos con su antigüedad real, y se avisa sin credencial', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  assert.equal((await actualizaJira(deps(), 't-golfo', aMano(GOLFO))).estado, 'actualizada')
  const archivo = join(carpeta('t-golfo'), 'fuente', 'jira', 'metricas.json')
  const previas = readFileSync(archivo)
  const primera = (await estadoJira(deps(), GOLFO)).actualizada
  ahora += 11 * MIN
  sim.interruptores.caer = 1
  const r = await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
  assert.deepEqual(r.estado === 'fallo' ? r.motivo : r.estado, 'temporal')
  assert.deepEqual(readFileSync(archivo), previas, 'los agregados anteriores, intactos')
  const e = await estadoJira(deps(), GOLFO)
  assert.equal(e.actualizada, primera, 'la antigüedad es la real: la del último acierto')
  assert.equal(e.error?.motivo, 'temporal')
  assert.match(e.error?.mensaje ?? '', /Se conservan los datos anteriores/)
  const visible = JSON.stringify([e, await bitacora()])
  for (const t of tokens) assert.ok(!visible.includes(t), 'ningún token en el estado ni en la bitácora')
  assert.ok(!visible.includes(sim.url) && !visible.includes(sim.cloudId), 'ni la dirección ni el sitio')
  ahora += 11 * MIN
  assert.equal((await actualizaJira(deps(), 't-golfo', aMano(GOLFO))).estado, 'actualizada')
  assert.equal((await estadoJira(deps(), GOLFO)).error, null, 'el acierto siguiente borra el aviso')
})

test('TAR-12 · D-13: con el presupuesto de puntos del día agotado para y conserva; al día siguiente vuelve a contar desde cero', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  const r = await actualizaJira(deps({ presupuesto: 10 }), 't-golfo', aMano(GOLFO))
  assert.deepEqual(r.estado === 'fallo' ? r.motivo : r.estado, 'presupuesto')
  assert.equal(await almacen.lee('t-golfo'), null)
  const [f] = await filas("select dia::text dia, puntos from t25.fuentes_jira where tenant_id = 't-golfo'")
  assert.equal(f?.['dia'], '2026-11-30')
  assert.ok(Number(f?.['puntos']) >= 10, 'lo gastado queda contado')
  ahora += 864e5
  assert.equal((await actualizaJira(deps({ presupuesto: 10 }), 't-golfo', aMano(GOLFO))).estado, 'fallo', 'otro día, el mismo tope')
  ahora += 864e5
  assert.equal((await actualizaJira(deps(), 't-golfo', aMano(GOLFO))).estado, 'actualizada')
})

test('TAR-12 · RF-33: con más de 48 h desde el último acierto, las métricas salen desactualizadas', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  assert.equal((await estadoJira(deps(), GOLFO)).actualizada, null, 'antes de la primera, sin fecha')
  await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
  assert.equal((await estadoJira(deps(), GOLFO)).desactualizada, false)
  ahora += 48 * 60 * MIN - MIN // las 48 h de RF-33, escritas aquí: importar la constante del código haría que se moviera con él
  assert.equal((await estadoJira(deps(), GOLFO)).desactualizada, false)
  ahora += 2 * MIN
  const e = await estadoJira(deps(), GOLFO)
  assert.equal(e.desactualizada, true)
  assert.ok((e.antiguedadHoras ?? 0) > 48)
})

test('TAR-12 · D-14 sabotaje: el token rotado se guarda antes de usarse, así que dos actualizaciones a más de 10 minutos siguen conectadas', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  const sobre = async () => (await filas("select sobre from t25_priv.jira_secretos where tenant_id = 't-golfo'"))[0]?.['sobre']
  const antes = await sobre()
  assert.equal((await actualizaJira(deps(), 't-golfo', aMano(GOLFO))).estado, 'actualizada')
  assert.notEqual(await sobre(), antes, 'el sobre cambió: se guardó el token rotado')
  assert.ok(tokens.includes((await leeRefresco({ base, llave }, 't-golfo')) ?? ''), 'y es uno que dio Atlassian')
  ahora += 11 * MIN
  const r = await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
  assert.equal(r.estado, 'actualizada', 'con el token viejo, pasada la gracia, Atlassian diría invalid_grant')
  assert.equal((await estadoJira(deps(), GOLFO)).conectada, true)
})

test('TAR-12 · RF-38: la revocación desconecta, borra todo y deja una constancia que ve el admin de datos', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
  const grupos = (await guardadas()).proyectos.length
  sim.interruptores.revocado = true
  ahora += 11 * MIN
  const r = await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
  assert.equal(r.estado, 'revocada')
  assert.equal(r.estado === 'revocada' ? r.constancia?.motivo : '', 'revocacion')
  assert.deepEqual(r.estado === 'revocada' ? { ...r.constancia?.conteos, grupos: grupos > 0 } : null, { credenciales: 1, proyectos: 1, archivos: 1, grupos: true })
  assert.equal((await filas('select * from t25.fuentes_jira')).length, 0)
  assert.equal((await filas('select * from t25_priv.jira_secretos')).length, 0)
  assert.ok(soloVacio('t-golfo'))
  const admin = await estadoJira(deps(), GOLFO)
  assert.deepEqual([admin.conectada, admin.constancia?.motivo], [false, 'revocacion'])
  assert.equal((await estadoJira(deps(), { ...GOLFO, roles: ['direccion'] })).constancia, null, 'la constancia es del admin de datos')
})

// --- TAR-13 · los proyectos ----------------------------------------------------------------------------------------

test('TAR-13 · RF-6, RF-7, RF-9: sin elegir no se lee nada; solo se ofrece Jira Software; lo que nadie elige no se lee', async () => {
  await conecta(GOLFO)
  assert.deepEqual(await actualizaJira(deps(), 't-golfo', aMano(GOLFO)), { estado: 'actualizada', grupos: 0, puntos: 0 })
  assert.deepEqual(busquedas(), [], 'recién conectado, ninguna búsqueda')
  const d = await proyectosDisponibles(deps(), GOLFO)
  assert.deepEqual(d.ok ? d.proyectos.map((p) => p.clave) : d.motivo, ['ALFA', 'BETA', 'GAMMA', 'RRHH'], 'la mesa de servicio no se ofrece')
  const sop = await eligeProyectos(deps(), GOLFO, ['ALFA', 'SOP'])
  assert.deepEqual(sop.ok ? [] : [sop.motivo, sop.detalle], ['no-disponible', ['SOP']])
  assert.deepEqual((await eligeProyectos(deps(), { ...GOLFO, roles: ['analista'] }, ['ALFA'])).ok, false)
  await assert.rejects(comoRol(base, 't25_superficie', { tenant: 't-golfo', sub: 'x', roles: ['admin_datos'] }, (s) => s.consulta("update t25.fuentes_jira set cloud_id = 'otro'")), /permission denied/, 'por superficie solo se toca la columna de proyectos')
  await elige(GOLFO, ['GAMMA', 'ALFA'])
  ahora += 11 * MIN
  assert.equal((await actualizaJira(deps(), 't-golfo', aMano(GOLFO))).estado, 'actualizada')
  assert.ok(busquedas().length > 0)
  for (const jql of busquedas()) assert.match(jql, /^project in \(ALFA, GAMMA\) AND /, jql)
  assert.deepEqual((await guardadas()).proyectos.map((p) => p.proyecto), ['ALFA', 'GAMMA'])
})

test('TAR-13 · RF-8: quitar un proyecto borra lo suyo en el acto; volver a añadirlo lo copia otra vez desde Jira', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA', 'GAMMA'])
  await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
  const deGamma = (m: MetricasJira) => [...m.proyectos, ...m.tableros, ...m.sprints, ...m.ciclo, ...m.backlog].filter((g) => g.proyecto === 'GAMMA').length
  const tenia = deGamma(await guardadas())
  assert.ok(tenia > 0)
  const r = await eligeProyectos(deps(), GOLFO, ['ALFA'])
  assert.deepEqual(r.ok ? [r.quitados, r.gruposBorrados] : r.motivo, [['GAMMA'], tenia])
  assert.equal(deGamma(await guardadas()), 0, 'sin esperar a la siguiente actualización')
  assert.deepEqual((await bitacora()).at(-1), { accion: 'jira:proyectos_elegidos', detalle: { elegidos: 1, quitados: 1, gruposBorrados: tenia } })
  await elige(GOLFO, ['ALFA', 'GAMMA'])
  ahora += 11 * MIN
  await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
  assert.equal(deGamma(await guardadas()), tenia)
})

test('TAR-13 · RF-8: un proyecto quitado mientras corre una actualización no llega a escribirse', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA', 'GAMMA'])
  const p = conPausa((u) => u.pathname.endsWith('/search/jql'))
  const enCurso = actualizaJira(deps({ fetch: p.f }), 't-golfo', aMano(GOLFO))
  await p.llego(enCurso)
  await elige(GOLFO, ['ALFA'])
  p.suelta()
  assert.equal((await enCurso).estado, 'actualizada')
  assert.deepEqual((await guardadas()).proyectos.map((g) => g.proyecto), ['ALFA'])
})

test('RF-35: un ticket borrado en Jira deja de pesar en la siguiente actualización', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
  const backlog = (m: MetricasJira) => m.backlog.find((g) => g.proyecto === 'ALFA' && g.etiqueta === null)
  const antes = backlog(await guardadas())
  assert.ok(antes?.visible)
  assert.ok(antes.personas >= 4, 'con cuatro personas, quitar un ticket deja el grupo a la vista')
  const borrado = juego.tickets.find((t) => t.meta.proyecto === 'ALFA' && t.meta.categoria !== 'done')
  assert.ok(borrado)
  const i = juego.tickets.indexOf(borrado)
  ;(juego.tickets as TicketJuego[]).splice(i, 1)
  try {
    ahora += 11 * MIN
    await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
    const despues = backlog(await guardadas())
    assert.ok(despues?.visible)
    assert.equal(despues.tamano.tickets, antes.tamano.tickets - 1)
  } finally {
    ;(juego.tickets as TicketJuego[]).splice(i, 0, borrado)
  }
})

// --- TAR-14 · la desconexión ---------------------------------------------------------------------------------------

test('TAR-14 · sabotaje: después de desconectar no queda nada: ni el token, ni la fuente, ni los agregados (de su carpeta, solo el vacío)', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA', 'GAMMA'])
  await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
  const grupos = (await guardadas()).proyectos.length + (await guardadas()).tableros.length + (await guardadas()).sprints.length + (await guardadas()).ciclo.length + (await guardadas()).backlog.length
  const [{ sobre } = {}] = await filas("select sobre from t25_priv.jira_secretos where tenant_id = 't-golfo'")
  assert.deepEqual(await desconecta(deps(), { ...GOLFO, roles: ['analista'] }), { ok: false, motivo: 'sin-permiso', mensaje: 'Desconectar Jira exige el permiso «datos:ingestar» (admin de datos).' })
  const r = await desconecta(deps(), GOLFO)
  assert.ok(r.ok)
  assert.deepEqual(r.constancia.conteos, { credenciales: 1, proyectos: 2, archivos: 1, grupos })
  const tablas = await filas("select table_schema || '.' || table_name t from information_schema.tables where table_schema in ('t25', 't25_priv') and table_type = 'BASE TABLE'")
  const buscados = [...tokens, String(sobre), sim.cloudId, 'ALFA', 'GAMMA', 'Alfa 1']
  for (const { t } of tablas) {
    const texto = JSON.stringify(await filas(`select * from ${String(t)}`))
    for (const x of buscados) assert.ok(!texto.includes(x), `«${x.slice(0, 12)}…» sigue en ${String(t)}`)
  }
  assert.ok(soloVacio('t-golfo'), 'en la carpeta de Jira del tenant solo queda el vacío, sin datos')
  if (existsSync(carpeta('t-golfo'))) {
    for (const a of readdirSync(carpeta('t-golfo'), { recursive: true, withFileTypes: true }).filter((x) => x.isFile())) {
      const texto = readFileSync(join(a.parentPath, a.name), 'utf8')
      for (const x of ['ALFA', 'GAMMA', 'Alfa 1']) assert.ok(!texto.includes(x), `${a.name} lleva ${x}`)
    }
  }
  assert.deepEqual((await bitacora()).at(-1), { accion: 'jira:desconectada', detalle: { ...r.constancia.conteos } })
  assert.deepEqual(await desconecta(deps(), GOLFO), { ok: false, motivo: 'no-conectada', mensaje: 'Este tenant no tiene Jira conectado: no había nada que borrar.' })
  await assert.rejects(base.consulta("update t25.jira_constancias set conteos = '{}'"), /append-only/, 'la constancia no se reescribe')
})

for (const [donde, cuando] of [['durante la lectura', (u: URL) => u.pathname.endsWith('/search/jql')], ['antes de guardar el token rotado', (u: URL) => u.pathname.endsWith('/oauth/token')]] as const) {
  test(`TAR-14 · sabotaje: el borrado gana a una actualización en curso (${donde}): la actualización no escribe nada después`, async () => {
    await conecta(GOLFO)
    await elige(GOLFO, ['ALFA'])
    await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
    ahora += 11 * MIN
    const p = conPausa(cuando)
    const enCurso = actualizaJira(deps({ fetch: p.f }), 't-golfo', aMano(GOLFO))
    await p.llego(enCurso)
    const r = await desconecta(deps(), GOLFO)
    assert.ok(r.ok)
    assert.equal(r.constancia.conteos.archivos, 1)
    p.suelta()
    assert.equal((await enCurso).estado, 'descartada')
    assert.equal((await filas('select * from t25.fuentes_jira')).length, 0)
    assert.equal((await filas('select * from t25_priv.jira_secretos')).length, 0, 'el token rotado no resucita la credencial')
    assert.ok(soloVacio('t-golfo'), 'ningún agregado escrito después del borrado')
  })
}

// --- TAR-20 · lo que cabe en la cuota --------------------------------------------------------------------------------

test('TAR-20 · D-13: al elegir proyectos se estima lo que costaría su actualización; lo que no cabe en el presupuesto no se elige, y se dice con números', async () => {
  await conecta(GOLFO)
  // 6 meses de ventana: del 1 de junio al 30 de noviembre; el margen es el 31 de mayo. Escrito aquí, no importado.
  const contados = juego.tickets.filter((t) => ['ALFA', 'GAMMA'].includes(t.meta.proyecto) && (t.meta.categoria !== 'done' || t.meta.actualizado.slice(0, 10) >= '2026-05-31')).length
  const poco = await eligeProyectos(deps({ presupuesto: 100 }), GOLFO, ['ALFA', 'GAMMA'])
  assert.ok(!poco.ok)
  assert.equal(poco.motivo, 'no-cabe')
  assert.deepEqual(poco.detalle, [`unos ${contados} tickets`, `unos ${(contados * 12).toLocaleString('es-MX')} puntos por actualización`, 'presupuesto de 100 al día'])
  assert.deepEqual((await estadoJira(deps(), GOLFO)).proyectos, [], 'no se eligió nada')
  const bien = await eligeProyectos(deps(), GOLFO, ['ALFA', 'GAMMA'])
  assert.ok(bien.ok)
  assert.deepEqual(bien.estimacion, { tickets: contados, puntos: contados * 12, presupuesto: 36_000, cabe: true })
})

test('TAR-20: la búsqueda por sprint solo va por los sprints a caballo de la ventana, y la diaria sigue dando lo mismo que el núcleo sobre un año entero', async () => {
  const escalado: JuegoJira = juegoEscalado(TAMANOS[0]!, INICIO)
  const otro = await arrancaJiraSimulado({ juego: escalado, reloj: () => ahora, vuelta: 'http://127.0.0.1:9/jira/vuelta' })
  try {
    const d = deps({ config: { auth: otro.url, api: otro.url, cliente: otro.cliente } })
    const i = await iniciaConsentimiento(d, GOLFO)
    assert.ok(i.ok)
    const v = new URL((await fetch(i.url, { redirect: 'manual' })).headers.get('location') ?? '').searchParams
    assert.ok((await completaConsentimiento(d, GOLFO, { code: v.get('code') ?? '', state: v.get('state') ?? '' })).ok)
    const claves = escalado.proyectos.map((p) => p.key)
    assert.ok((await eligeProyectos(d, GOLFO, claves)).ok)
    const desde = otro.registro.peticiones.length
    assert.equal((await actualizaJira(d, 't-golfo', aMano(GOLFO))).estado, 'actualizada')
    const conSprint = otro.registro.peticiones.slice(desde).flatMap((p) => (p.jql?.includes('sprint in') ? [p.jql] : []))
    const aCaballo = escalado.sprints.filter((s) => s.state === 'closed' && (s.startDate ?? '') <= '2026-05-31T23:59' && (s.completeDate ?? '') >= '2026-06-01').map((s) => s.id)
    assert.ok(aCaballo.length >= 1, 'el juego de un año tiene un sprint a caballo de la ventana')
    assert.deepEqual([...new Set(conSprint)], [`project in (${claves.join(', ')}) AND sprint in (${aCaballo.join(', ')})`])
    const directa = calculaMetricas({
      ahora: new Date(ahora).toISOString(), zona: 'America/Mexico_City', proyectos: escalado.proyectos, tableros: escalado.tableros, sprints: escalado.sprints,
      campoPuntos: Object.fromEntries(escalado.tableros.map((t) => [t.id, (escalado.configuraciones[t.id]?.['estimation'] as { field?: { fieldId: string } }).field?.fieldId ?? null])),
      campoSprint: CAMPO_SPRINT, categorias: Object.fromEntries(escalado.estados.map((e) => [e.id, e.statusCategory.key])),
      tickets: escalado.tickets.map((t) => t.api), historias: Object.fromEntries(escalado.tickets.map((t) => [t.api.id, t.historias])),
    })
    assert.deepEqual(await guardadas(), directa, 'ningún ticket de un sprint a caballo se queda fuera')
    assert.ok(directa.sprints.some((s) => s.visible), 'hay sprints visibles que comparar')
  } finally {
    await otro.cierra()
  }
})

// --- Hallazgos del revisor fresco (TAR-22) ---------------------------------------------------------------------------

test('revisor B-1: reaplicar las migraciones (cada arranque del laboratorio) no abre jira_tocan a las superficies', async () => {
  await migra(base)
  for (const rol of ['t25_superficie', 't25_sync'] as const) {
    await assert.rejects(comoRol(base, rol, { tenant: 't-norte', sub: 'x', roles: ['analista'] }, (s) => s.consulta('select t25_priv.jira_tocan(now())')), /permission denied/, rol)
  }
})

test('revisor: desconectar y volver a conectar mientras una actualización renueva el token no pisa la credencial nueva', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  const p = conPausa((u) => u.pathname.endsWith('/oauth/token'))
  const vieja = actualizaJira(deps({ fetch: p.f }), 't-golfo', aMano(GOLFO))
  await p.llego(vieja)
  assert.ok((await desconecta(deps(), GOLFO)).ok)
  await conecta(GOLFO)
  const nueva = await leeRefresco({ base, llave }, 't-golfo')
  p.suelta()
  assert.equal((await vieja).estado, 'descartada')
  assert.equal(await leeRefresco({ base, llave }, 't-golfo'), nueva, 'la credencial de la conexión nueva sigue siendo la suya')
  assert.equal(await almacen.lee('t-golfo'), null, 'la actualización vieja no escribió agregados')
})

test('revisor · D-14: dos renovaciones a la vez del mismo tenant rotan el token una sola vez, y ninguna se lee como desconexión', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  let refrescos = 0
  const cuenta = (f: Fetch): Fetch => async (u, init) => {
    if (u.pathname.endsWith('/oauth/token')) refrescos += 1
    return f(u, init)
  }
  const p = conPausa((u) => u.pathname.endsWith('/oauth/token'))
  const act = actualizaJira(deps({ fetch: cuenta(p.f) }), 't-golfo', aMano(GOLFO))
  await p.llego(act)
  const lista = proyectosDisponibles(deps({ fetch: cuenta(espia) }), GOLFO)
  p.suelta()
  assert.ok((await lista).ok, 'la lista no se queda en «no conectada»')
  assert.equal((await act).estado, 'actualizada', 'la actualización no se descarta ni deja su cerrojo puesto')
  assert.equal(refrescos, 1, 'una sola rotación en Atlassian')
})

test('revisor · D-14: si otro proceso rota el token durante una actualización, esta se descarta y suelta su cerrojo', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  const p = conPausa((u) => u.pathname.endsWith('/oauth/token'))
  const act = actualizaJira(deps({ fetch: p.f }), 't-golfo', aMano(GOLFO))
  await p.llego(act)
  /** Otro proceso: la misma base de datos, sin compartir las renovaciones en vuelo de este. */
  const otroProceso: Base = {
    motor: base.motor,
    consulta: <T,>(sql: string, ps?: readonly unknown[]) => base.consulta<T>(sql, ps),
    transaccion: <T,>(fn: (s: Sesion) => Promise<T>) => base.transaccion(fn),
    ejecuta: (sql) => base.ejecuta(sql),
    cierra: async () => {},
  }
  assert.ok(await renuevaAcceso({ ...deps(), base: otroProceso }, 't-golfo'), 'el otro proceso rota y guarda su token')
  p.suelta()
  assert.equal((await act).estado, 'descartada')
  assert.equal((await filas("select en_curso from t25.fuentes_jira where tenant_id = 't-golfo'"))[0]?.['en_curso'], null, 'el cerrojo quedó suelto')
  assert.equal((await actualizaJira(deps(), 't-golfo', { manual: false, actor: 'plataforma:jira-diaria' })).estado, 'actualizada', 'la siguiente no espera una hora')
})

test('revisor · D-13: los puntos del día se suman, no se pisan, aunque una consulta termine durante una actualización', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  const puntos = async () => Number((await filas("select puntos from t25.fuentes_jira where tenant_id = 't-golfo'"))[0]?.['puntos'])
  const [antes, cobradosAntes] = [await puntos(), sim.registro.puntos]
  const p = conPausa((u) => u.pathname.endsWith('/search/jql'))
  const act = actualizaJira(deps({ fetch: p.f }), 't-golfo', aMano(GOLFO))
  await p.llego(act)
  assert.ok((await proyectosDisponibles(deps(), GOLFO)).ok)
  p.suelta()
  assert.equal((await act).estado, 'actualizada')
  assert.equal(await puntos() - antes, sim.registro.puntos - cobradosAntes, 'lo que cuenta el tenant es todo lo que cobró Atlassian')
})

test('revisor · D-14: si el refresco trae un permiso de más, el token rotado se guarda igual y ese acceso no se usa; la siguiente actualización no es una revocación', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  sim.interruptores.escrituraAlRefrescar = true
  ahora += 11 * MIN
  const pedidas = sim.registro.peticiones.length
  const r = await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
  assert.deepEqual(r.estado === 'fallo' ? r.motivo : r.estado, 'permisos')
  assert.equal(sim.registro.peticiones.length, pedidas, 'con un acceso de más no se lee nada')
  sim.interruptores.escrituraAlRefrescar = false
  ahora += 11 * MIN
  assert.equal((await actualizaJira(deps(), 't-golfo', aMano(GOLFO))).estado, 'actualizada', 'el token rotado quedó guardado: no hay invalid_grant')
})

test('revisor · RF-34: si Atlassian pide esperar más de lo que se espera dentro de una actualización, se recuerda y no se vuelve a llamar antes', async () => {
  await conecta(GOLFO)
  await elige(GOLFO, ['ALFA'])
  sim.interruptores.limitar = { restantes: 1, retryAfter: 7200, razon: 'jira-quota-tenant-based' }
  ahora += 11 * MIN
  const r = await actualizaJira(deps(), 't-golfo', aMano(GOLFO))
  assert.deepEqual(r.estado === 'fallo' ? r.motivo : r.estado, 'limite')
  const pedidas = sim.registro.peticiones.length
  ahora += 11 * MIN
  assert.equal((await actualizaJira(deps(), 't-golfo', aMano(GOLFO))).estado, 'en-espera')
  assert.equal((await proyectosDisponibles(deps(), GOLFO)).ok, false, 'tampoco la lista de proyectos')
  assert.equal(sim.registro.peticiones.length, pedidas, 'ninguna llamada antes de la hora que pidió Atlassian')
  assert.ok((await estadoJira(deps(), GOLFO)).esperaHasta, 'el estado dice hasta cuándo')
  ahora += 2 * 60 * MIN
  assert.equal((await actualizaJira(deps(), 't-golfo', aMano(GOLFO))).estado, 'actualizada')
})
