/**
 * Dos reglas que pide una fuente que llega ya agregada (las métricas de Jira, spec 021):
 *   - una métrica con `meta.grano` solo se consulta agrupada por su nivel y no se suma en el cliente (D-3: la capa no
 *     suma filas finas para dar un nivel grueso);
 *   - la que declara `meta.frescura` lleva junto a su componente la fecha de sus datos, y la marca de desactualizada
 *     pasadas sus horas (RF-30, RF-33).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { construyeCatalogo, consultor, define, esSumable, proponeAlerta, resuelveComponente, validaConsulta, type CatalogoCrudo, type ConsultaSemantica, type Dashboard, type PuertoSemantico } from '../dist/index.js'
import { FOTO } from './_doble.ts'

type Cruda = CatalogoCrudo['metricas'][number]
const base = { descripcion: '', expr: null, numerador: null, denominador: null, entradas: [], filtro: [], noAditivaEn: null }
const SPRINT = 'sprint__sprint_nombre'
const VELOCIDAD: Cruda = {
  ...base, nombre: 'jira_velocidad', etiqueta: 'Velocidad', tipo: 'simple', medida: 'terminado_puntos', agregacion: 'sum',
  meta: { grano: [SPRINT], frescura: 'jira_actualizada', fuente: 'Jira', desactualizado_h: 48, unidad: 'puntos', alertas: false },
  dimensiones: [{ nombre: SPRINT, tipo: 'categorica', etiqueta: null }, { nombre: 'metric_time__day', tipo: 'tiempo', etiqueta: null }],
}
const ACTUALIZADA: Cruda = { ...base, nombre: 'jira_actualizada', etiqueta: 'Datos de Jira', tipo: 'simple', medida: 'actualizada_epoch', agregacion: 'max', meta: { fuente: 'Jira' }, dimensiones: [{ nombre: 'metric_time__day', tipo: 'tiempo', etiqueta: null }] }
const PROYECTO = 'proyecto__proyecto_nombre'
const ETIQUETA = 'ciclo_etiqueta__etiqueta'
const CICLO_ETIQUETA: Cruda = {
  ...base, nombre: 'jira_ciclo_etiqueta_tickets', etiqueta: 'Tickets por etiqueta', tipo: 'simple', medida: 'tickets', agregacion: 'sum',
  meta: { grano: [PROYECTO, ETIQUETA], fuente: 'Jira', alertas: false },
  dimensiones: [{ nombre: PROYECTO, tipo: 'categorica', etiqueta: null }, { nombre: ETIQUETA, tipo: 'categorica', etiqueta: null }, { nombre: 'metric_time__month', tipo: 'tiempo', etiqueta: null }],
}
const crudo: CatalogoCrudo = { version: 'prueba', metricas: [...FOTO.metricas, VELOCIDAD, ACTUALIZADA, CICLO_ETIQUETA] }
const cat = construyeCatalogo(crudo, FOTO.dominios)
const INSTANTE = Date.parse('2026-12-02T10:00:00.000Z')

function puerto(): PuertoSemantico & { pedidas: ConsultaSemantica[] } {
  const pedidas: ConsultaSemantica[] = []
  return {
    pedidas,
    async catalogo() { return crudo },
    async valores() { return [] },
    async consulta(c) {
      pedidas.push(c)
      if (c.metricas[0] === 'jira_actualizada') return { columnas: ['jira_actualizada'], filas: [[INSTANTE / 1000]], sql: null, truncada: false, ms: 0 }
      return { columnas: [SPRINT, 'jira_velocidad'], filas: [['Alfa 1 · #101', 25], ['Alfa 2 · #102', 8]], sql: null, truncada: false, ms: 0 }
    },
  }
}

test('una métrica con grano solo se consulta agrupada por su nivel, y no se suma en el cliente', () => {
  const sinNivel = validaConsulta(cat, { metricas: ['jira_velocidad'] })
  assert.equal(sinNivel.length, 1)
  assert.match(sinNivel[0]!.mensaje, /solo existe por sprint__sprint_nombre/)
  assert.equal(validaConsulta(cat, { metricas: ['jira_velocidad'], agrupar: ['metric_time__month'] }).length, 1, 'agrupar por mes no basta: sumaría los sprints del mes')
  assert.deepEqual(validaConsulta(cat, { metricas: ['jira_velocidad'], agrupar: [SPRINT] }), [])
  assert.equal(esSumable(cat, 'jira_velocidad', 'categorica'), false)
  assert.equal(esSumable(cat, 'ventas_netas', 'categorica'), true, 'las demás no cambian')
  assert.ok(define(cat, 'jira_velocidad')?.advertencias.some((a) => a.includes('solo existe por sprint__sprint_nombre')))
})

test('el componente de una métrica con frescura lleva la fecha de sus datos, y la marca de desactualizado pasadas sus horas', async () => {
  const p = puerto()
  const x = consultor(p, cat)
  const d = { titulo: 'Jira', filtros: { periodo: { desde: '2026-09', hasta: '2026-11' }, dimensiones: [] }, componentes: [] } as unknown as Dashboard
  const c = { id: 'velocidad', tipo: 'barras', metrica: 'jira_velocidad', dimension: SPRINT } as never
  const fresco = await resuelveComponente(x, d, c, { ahora: () => INSTANTE + 47 * 3_600_000 })
  assert.equal(fresco.error, null)
  assert.deepEqual(fresco.frescura, [{ fuente: 'Jira', actualizada: '2026-12-02T10:00:00.000Z', horas: 48, desactualizada: false }])
  const viejo = await resuelveComponente(x, d, c, { ahora: () => INSTANTE + 49 * 3_600_000 })
  assert.equal(viejo.frescura?.[0]?.desactualizada, true)
  const sinFrescura = await resuelveComponente(x, d, { id: 'ventas', tipo: 'hero', metrica: 'ventas_netas' } as never)
  assert.equal(sinFrescura.frescura, undefined, 'una métrica sin frescura no la lleva')
})

test('lo que viene de una fuente que se actualiza aparte (meta.fuente) no se cachea: una cifra de Jira no sobrevive a la siguiente actualización ni a desconectar', async () => {
  const p = puerto()
  const x = consultor(p, cat)
  const pide = { metricas: ['jira_velocidad'], agrupar: [SPRINT] }
  await x.consulta(pide)
  const segunda = await x.consulta(pide)
  assert.equal(segunda.desdeCache, false)
  assert.equal(p.pedidas.filter((c) => c.metricas[0] === 'jira_velocidad').length, 2, 'las dos van a la capa')
  await x.consulta({ metricas: ['ventas_netas'] })
  assert.equal((await x.consulta({ metricas: ['ventas_netas'] })).desdeCache, true, 'lo demás se sigue cacheando')
})

test('revisor: un nivel de dos dimensiones exige las dos', () => {
  const soloProyecto = validaConsulta(cat, { metricas: ['jira_ciclo_etiqueta_tickets'], agrupar: [PROYECTO] })
  assert.equal(soloProyecto.length, 1)
  assert.match(soloProyecto[0]!.mensaje, /solo existe por ciclo_etiqueta__etiqueta/)
  assert.equal(validaConsulta(cat, { metricas: ['jira_ciclo_etiqueta_tickets'], agrupar: [ETIQUETA] }).length, 1, 'la etiqueta sola, tampoco: es de un proyecto')
  assert.deepEqual(validaConsulta(cat, { metricas: ['jira_ciclo_etiqueta_tickets'], agrupar: [PROYECTO, ETIQUETA] }), [])
})

test('revisor: basta una métrica de una fuente viva para que la consulta entera no se cachee', async () => {
  const p = puerto()
  const x = consultor(p, cat)
  const mixta = { metricas: ['ventas_netas', 'jira_actualizada'], agrupar: ['metric_time__month'] }
  assert.deepEqual(x.valida(mixta), [], 'la consulta mixta es válida')
  await x.consulta(mixta)
  assert.equal((await x.consulta(mixta)).desdeCache, false)
})

test('revisor: una métrica con meta.alertas = false no admite alertas (las de rendimiento de equipos quedan fuera de la spec 021)', () => {
  const regla = { metrica: 'jira_velocidad', filtros: [], condicion: 'cae_mas_de', valor: 10, unidad: '%', ventana: 'mensual' }
  const p = proponeAlerta(cat, regla)
  assert.equal(p.ok, false)
  assert.match(JSON.stringify(p), /no admite alertas/)
  assert.equal(proponeAlerta(cat, { ...regla, metrica: 'ventas_netas', ventana: 'semanal' }).ok, true, 'las demás, sí')
})
