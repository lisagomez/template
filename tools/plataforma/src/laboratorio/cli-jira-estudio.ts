/**
 * `node dist/laboratorio/cli-jira-estudio.js <tenant>`: el recorrido de la fase 7 de la spec 021 sobre un tenant del
 * laboratorio que ya tiene instalado un release con el paquete semántico de Jira. Corre contra el Jira SIMULADO, con un
 * plano de control en memoria, y usa el runtime y el Estudio DE LA RANURA instalada (el código que corre, no el del repo):
 *   1. el contrato instalado trae las siete `jira_*`;
 *   2. conectar, elegir y actualizar deja los agregados en la carpeta de Jira del tenant;
 *   3. `consultar_metricas` da por sprint las cifras del núcleo, y rechaza la consulta sin su nivel (D-3);
 *   4. el componente lleva la fecha de los datos, desactualizada pasadas 48 h (RF-30, RF-33);
 *   5. desconectar deja la capa sin filas de Jira y sin fecha, sin errores.
 * Solo imprime conteos, cifras sintéticas y veredictos. Sale con 1 si algo no se cumple.
 */
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { basePglite, migra } from '../base/pglite.js'
import { altaCelda, altaTenant, siembraCatalogo } from '../control/plano.js'
import { actualizaJira, type DepsActualiza } from '../fuentes/jira/actualiza.js'
import { almacenEnCarpeta } from '../fuentes/jira/almacen.js'
import { completaConsentimiento, iniciaConsentimiento, type Quien } from '../fuentes/jira/conexion.js'
import { desconecta } from '../fuentes/jira/desconecta.js'
import { eligeProyectos } from '../fuentes/jira/proyectos.js'
import { abreRuntime, leeContratos } from '../runtime/tenant.js'
import { enRanura, leeActual, rutas } from '../sync/ranuras.js'
import { arrancaJiraSimulado } from './jira-simulado.js'
import { dirDe, TENANTS } from './tenants.js'

type Celda = string | number | boolean | null
interface Estudio {
  cargaCatalogo(p: unknown): Promise<unknown>
  consultor(p: unknown, cat: unknown): unknown
  resuelveComponente(x: unknown, d: unknown, c: unknown, o?: { ahora?: () => number }): Promise<{ error: string | null; frescura?: { actualizada: string | null; desactualizada: boolean }[] }>
}

const tenant = process.argv[2] ?? 't-golfo'
const def = TENANTS.find((t) => t.id === tenant)
if (!def) throw new Error(`no hay tenant ${tenant} en el laboratorio`)
const dir = dirDe(tenant)
const actual = leeActual(dir)
if (!actual) throw new Error(`${tenant} no tiene release instalado`)
const fallos: string[] = []
const comprueba = (ok: boolean, que: string) => { console.log(`${ok ? '✓' : '✗'} ${que}`); if (!ok) fallos.push(que) }

// 1. El contrato instalado.
const jira = leeContratos(actual.ranura).plataforma.map((h) => h.name).filter((n) => n.startsWith('jira_'))
comprueba(jira.length === 7, `el contrato de la plataforma instalado (${actual.version}) trae ${jira.length} herramientas jira_*`)

// 2. Conectar, elegir y actualizar contra el simulado, con un plano de control en memoria.
const base = await basePglite()
await migra(base)
await siembraCatalogo(base)
await altaCelda(base, { id: def.celda, region: 'mx-lab', modo: def.modo, anillo: 'anillo-1' })
await altaTenant(base, { id: def.id, nombre: def.nombre, modo: def.modo, celda: def.celda, rfc: def.rfc })
const sim = await arrancaJiraSimulado({ vuelta: 'http://127.0.0.1:9/jira/vuelta' })
const d: DepsActualiza = { base, config: { auth: sim.url, api: sim.url, cliente: sim.cliente }, llave: randomBytes(32), almacen: almacenEnCarpeta(dirDe) }
const quien: Quien = { tenant, sub: `datos@${tenant}`, roles: ['admin_datos'] }
const inicio = await iniciaConsentimiento(d, quien)
if (!inicio.ok) throw new Error(inicio.mensaje)
const vuelta = new URL((await fetch(inicio.url, { redirect: 'manual' })).headers.get('location') ?? '').searchParams
comprueba((await completaConsentimiento(d, quien, { code: vuelta.get('code') ?? '', state: vuelta.get('state') ?? '' })).ok, 'conectado al Jira simulado')
comprueba((await eligeProyectos(d, quien, ['ALFA', 'BETA', 'GAMMA'])).ok, 'proyectos elegidos: ALFA, BETA y GAMMA')
const a = await actualizaJira(d, tenant, { manual: true, actor: quien.sub })
comprueba(a.estado === 'actualizada', `actualización: ${a.estado}${a.estado === 'actualizada' ? ` (${a.grupos} grupos)` : ''}`)

// 3 y 4. El runtime y el Estudio de la ranura instalada.
const rt = await abreRuntime(actual.ranura, { datos: rutas(dir).datos, procesos: 1, tableros: {}, corte: '2026-09' })
try {
  const r = await rt.ejecuta('consultar_metricas', { metricas: ['jira_velocidad', 'jira_comprometido'], agrupar: ['sprint__sprint_nombre'] })
  const t = JSON.parse(r.content[0]?.text ?? '{}') as { columnas?: string[]; filas?: Celda[][] }
  const col = (n: string) => (t.columnas ?? []).indexOf(n)
  const porSprint = Object.fromEntries((t.filas ?? []).map((f) => [String(f[col('sprint__sprint_nombre')]).replace(/ · #.*/, '').slice(0, 7), f[col('jira_velocidad')]]))
  console.log(`  velocidad por sprint: ${JSON.stringify(porSprint)}`)
  comprueba(porSprint['Alfa 1'] === 25 && porSprint['Alfa 2'] === 8 && porSprint['Alfa 3 '] === 12 && porSprint['Alfa 0'] === null, 'consultar_metricas da por sprint las cifras del núcleo (25, 8 y 12; el sprint de dos personas, sin cifra)')
  const sinNivel = await rt.ejecuta('consultar_metricas', { metricas: ['jira_velocidad'] })
  comprueba(sinNivel.isError === true && /solo existe por sprint__sprint_nombre/.test(sinNivel.content[0]?.text ?? ''), 'sin agrupar por sprint, la consulta se rechaza: no se suma un nivel desde otro')
  const estudio = (await import(pathToFileURL(join(enRanura(actual.ranura).estudio, 'dist', 'index.js')).href)) as Estudio
  const x = estudio.consultor(rt.puerto, await estudio.cargaCatalogo(rt.puerto))
  const tablero = { titulo: 'Jira', filtros: { periodo: { desde: '2026-09', hasta: '2026-11' }, dimensiones: [] }, componentes: [] }
  const componente = { id: 'velocidad', tipo: 'barras', metrica: 'jira_velocidad', dimension: 'sprint__sprint_nombre' }
  const hoy = await estudio.resuelveComponente(x, tablero, componente)
  const fecha = hoy.frescura?.[0]
  comprueba(hoy.error === null && fecha?.actualizada !== null && fecha?.desactualizada === false, `el componente lleva la fecha de sus datos (${fecha?.actualizada ?? 'ninguna'}), al día`)
  const pasado = await estudio.resuelveComponente(x, tablero, componente, { ahora: () => Date.now() + 49 * 3_600_000 })
  comprueba(pasado.frescura?.[0]?.desactualizada === true, 'con 49 h de antigüedad sale desactualizada')

  // 5. Desconectar.
  const fin = await desconecta(d, quien, 'el recorrido de la fase 7')
  comprueba(fin.ok, `desconectado: ${fin.ok ? JSON.stringify(fin.constancia.conteos) : fin.motivo}`)
  const vacio = await rt.ejecuta('consultar_metricas', { metricas: ['jira_velocidad'], agrupar: ['sprint__sprint_nombre'] })
  const filas = (JSON.parse(vacio.content[0]?.text ?? '{}') as { filas?: unknown[] }).filas
  comprueba(vacio.isError !== true && Array.isArray(filas) && filas.length === 0, 'tras desconectar, la capa no tiene filas de Jira y no da error')
  const sinFecha = await estudio.resuelveComponente(x, tablero, componente)
  comprueba(sinFecha.frescura?.[0]?.actualizada === null, 'y el componente dice que no hay datos de Jira')
} finally {
  await rt.cierra()
  await sim.cierra()
  await base.cierra()
}
console.log(fallos.length ? `\n${fallos.length} comprobaciones fallaron` : '\nTodo en verde')
process.exitCode = fallos.length ? 1 : 0
