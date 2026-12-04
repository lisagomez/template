/**
 * Las dimensiones por componente del anuncio: cada dato citado LITERAL de la página de desgloses de Meta (registro
 * de `scripts/verifica-citas.mjs` en `fuentes/citas.json`), y `revisaConsulta` rechaza lo que esa página no admite.
 * Cada comprobación lleva su siembra: lo que vigila, roto a propósito, tiene que caer.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DIMENSIONES, dimension, revisaConsulta, DimensionInexistente, type Dimension, type Cita } from '../dist/index.js'
import { json } from './_comun.ts'

interface Registro { readonly paginas: Record<string, { readonly citas: readonly { readonly texto: string; readonly encontrada: boolean }[] }> }

function revisaDimensiones(ds: readonly Dimension[], registro: Registro): string[] {
  const errores: string[] = []
  const verificada = (c: Cita) => registro.paginas[c.url]?.citas.some((x) => x.texto === c.texto && x.encontrada) ?? false
  const ids = new Set<string>()
  for (const d of ds) {
    if (ids.has(d.id)) errores.push(`${d.id}: repetida`)
    ids.add(d.id)
    for (const [que, c] of [['definición', d.definicion], ['métricas', d.metricasCita], ['combinaciones', d.combinableCita], ['nivel', d.sinNivelCita]] as const) {
      if (c && !verificada(c)) errores.push(`${d.id}: la cita de ${que} no está literal en ${c.url}`)
      if (c && (c.fuente !== 'meta' || new URL(c.url).hostname !== 'developers.facebook.com')) errores.push(`${d.id}: cita de ${que} que no es de developers.facebook.com`)
    }
    if ((d.metricas === null) !== (d.metricasCita === null)) errores.push(`${d.id}: un límite de métricas sin su cita (o al revés)`)
    if ((d.sinNivel.length === 0) !== (d.sinNivelCita === null)) errores.push(`${d.id}: un nivel no disponible sin su cita (o al revés)`)
  }
  return errores
}

test('dimensiones: cada dato citado literal de la página de desgloses de Meta', () => {
  const errores = revisaDimensiones(DIMENSIONES, json<Registro>('fuentes/citas.json'))
  assert.deepEqual(errores, [], errores.join('\n'))
  assert.equal(DIMENSIONES.filter((d) => d.grupo === 'componente-dinamico').length, 8)
  console.log(`dimensiones: ${DIMENSIONES.length} citadas (${DIMENSIONES.filter((d) => d.grupo === 'componente-dinamico').length} de componentes del creativo dinámico)`)
})

test('dimensiones (siembra): una cita retocada, un límite sin cita y una dimensión repetida caen', () => {
  const registro = json<Registro>('fuentes/citas.json')
  const t = dimension('title_asset')
  assert.ok(revisaDimensiones([{ ...t, definicion: { ...t.definicion, texto: 'The ID of the headline asset involved in impression, click, or action.' } }], registro).some((x) => x.includes('no está literal')))
  assert.ok(revisaDimensiones([{ ...t, metricasCita: null }], registro).some((x) => x.includes('sin su cita')))
  assert.ok(revisaDimensiones([t, t], registro).some((x) => x.includes('repetida')))
  assert.throws(() => dimension('headline_asset'), DimensionInexistente)
})

test('revisaConsulta: admite lo que la página de Meta admite y rechaza combinar, métricas fuera de la lista y la cuenta', () => {
  const buena = { breakdowns: ['title_asset'], fields: ['ad_id', 'ad_name', 'date_start', 'impressions', 'clicks', 'spend', 'actions', 'action_values'], nivel: 'ad' as const }
  assert.deepEqual(revisaConsulta(buena), [])
  assert.deepEqual(revisaConsulta({ breakdowns: ['action_carousel_card_id', 'age'], fields: ['impressions'] }), [])
  assert.deepEqual(revisaConsulta({ breakdowns: ['age', 'gender'], fields: ['impressions', 'inline_link_clicks'] }), [], 'lo que no está en el catálogo no se juzga')
  const combinada = revisaConsulta({ ...buena, breakdowns: ['title_asset', 'body_asset'] })
  assert.ok(combinada.some((x) => x.includes('tabla de combinaciones')), combinada.join('\n'))
  const conEdad = revisaConsulta({ ...buena, breakdowns: ['title_asset', 'age'] })
  assert.ok(conEdad.some((x) => x.includes('no junto con age')), conEdad.join('\n'))
  const fuera = revisaConsulta({ ...buena, fields: [...buena.fields, 'inline_link_clicks', 'cpm'] })
  assert.equal(fuera.length, 2, fuera.join('\n'))
  assert.ok(revisaConsulta({ ...buena, breakdowns: ['image_asset'], nivel: 'account' }).some((x) => x.includes('nivel account')))
  assert.deepEqual(revisaConsulta({ ...buena, breakdowns: ['image_asset'], nivel: 'campaign' }), [])
})

test('revisaConsulta (siembra): con el límite de métricas o la marca de combinación borrados, deja pasar lo que Meta no admite', () => {
  // La revisión lee el catálogo: si el catálogo pierde el dato, la consulta mala pasa. Lo que vigila es el dato citado.
  const t = dimension('title_asset')
  const otros = DIMENSIONES.filter((d) => d.id !== 'title_asset')
  const conCpm = { breakdowns: ['title_asset'], fields: ['impressions', 'cpm'] }
  const conEdad = { breakdowns: ['title_asset', 'age'], fields: ['impressions'] }
  assert.ok(revisaConsulta(conCpm).length > 0 && revisaConsulta(conEdad).length > 0, 'con el catálogo real, las dos caen')
  assert.deepEqual(revisaConsulta(conCpm, [...otros, { ...t, metricas: null, metricasCita: null }]), [], 'sin el límite, cpm pasa')
  assert.deepEqual(revisaConsulta(conEdad, [...otros, { ...t, combinable: true }]), [], 'marcada combinable, pasa con age')
})
