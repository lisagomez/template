/**
 * Las fórmulas, ejecutadas: el motor de agregación sobre las entradas que usan los consumidores, y las regresiones de
 * lo que ya se rompió una vez (Auto-Blindaje).
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { agrega, aplanaInsights, calcula, entrada, EntradaInexistente, GLOSARIO, redondea, sql, texto, valor } from '../dist/index.js'

test('CPM de varios días = razón de sumas, no el promedio de los CPM diarios', () => {
  const dias = [{ spend: 100, impressions: 1000 }, { spend: 300, impressions: 10000 }]
  assert.equal(agrega('cpm', dias).valor, (400 / 11000) * 1000)
  assert.notEqual(agrega('cpm', dias).valor, (100 + 30) / 2)
})

test('con UNA fila manda la cifra que Meta ya calculó en ese nivel', () => {
  const r = agrega('cpm', [{ spend: 100, impressions: 1000, cpm: '99.5' }])
  assert.equal(r.valor, 99.5)
  assert.equal(r.origen, 'meta')
})

test('regresión 2026-12-04: un insumo de la fórmula no se toma como la cifra de Meta (costo por venta ≠ su gasto)', () => {
  assert.equal(valor('cost_per_sale', { spend: 30000, ventas: 2 }), 15000)
  assert.equal(valor('cost_per_sale', { spend: 15000, ventas: 0 }), null)
  for (const e of GLOSARIO.filter((x) => x.area === 'negocio')) assert.equal(e.campoMeta, null, `${e.id}: una fórmula de negocio no tiene campo de Meta propio`)
})

test('alcance y frecuencia: con varias filas, null y el motivo; con una, la cuenta de Meta', () => {
  const r = agrega('reach', [{ reach: 100 }, { reach: 120 }])
  assert.equal(r.valor, null)
  assert.match(r.motivo ?? '', /no es aditiva/)
  assert.equal(agrega('frequency', [{ impressions: 300, reach: 100 }]).valor, 3)
  assert.equal(agrega('frequency', [{ impressions: 300, reach: 100 }, { impressions: 300, reach: 100 }]).valor, null)
  assert.equal(agrega('frecuencia_diaria_maxima', [{ frequency: 2.1 }, { frequency: 3.4 }, { frequency: null }]).valor, 3.4)
})

test('null no es cero; dividir entre cero da null', () => {
  const r = agrega('impressions', [{ impressions: 10 }, { impressions: null }])
  assert.equal(r.valor, 10)
  assert.equal(r.completa, false)
  assert.equal(agrega('impressions', [{ impressions: null }]).valor, null)
  assert.equal(valor('purchase_roas', { purchase_value: null, spend: 100 }), null)
  const cero = calcula('cpc', { spend: 50, clicks: 0 })
  assert.equal(cero.valor, null)
  assert.equal(cero.motivo, 'división entre cero')
})

test('tipos de resultado y ventanas de atribución no se mezclan', () => {
  assert.match(agrega('cost_per_result', [{ spend: 1, results: 1, tipo: 'lead' }, { spend: 1, results: 1, tipo: 'purchase' }]).motivo ?? '', /mezcla tipos/)
  assert.match(agrega('purchase_roas', [{ purchase_value: 5, spend: 1, ventana: '7d_click' }, { purchase_value: 5, spend: 1, ventana: '1d_view' }]).motivo ?? '', /mezcla ventanas/)
})

test('una foto (seguidores) se suma entre cuentas y toma la última en el tiempo', () => {
  const e = GLOSARIO.find((x) => x.agregacion === 'semiaditiva' && x.formula)!
  const v = e.formula!.variables[0]!.nombre
  const r = agrega(e.id, [{ [v]: 100, fecha: '2026-11-01', entidad: 'a' }, { [v]: 130, fecha: '2026-11-30', entidad: 'a' }, { [v]: 50, fecha: '2026-11-30', entidad: 'b' }])
  assert.equal(r.valor, 180)
})

test('una fila cruda de Insights: números como cadena, acciones como lista, la ventana pedida', () => {
  const fila = { spend: '200.00', action_values: [{ action_type: 'omni_purchase', value: '500', '7d_click': '450' }], attribution_setting: '7d_click_1d_view' }
  const e = entrada('purchase_roas')
  assert.equal(agrega('purchase_roas', [aplanaInsights(fila, e)]).valor, 2.5)
  assert.equal(agrega('purchase_roas', [aplanaInsights(fila, e, { ventana: '7d_click' })]).valor, 2.25)
  assert.throws(() => aplanaInsights({ spend: '1', actions: [] }, entrada('cost_per_action_type')), /accion/)
})

test('la misma expresión se imprime y se compila: texto para personas, SQL con nullif', () => {
  const e = entrada('cpm')
  assert.equal(texto(e.formula!.expr), 'spend ÷ impressions × 1000')
  assert.equal(sql(e.formula!.expr, (x) => x), 'spend / nullif(impressions, 0) * 1000')
  assert.equal(redondea(2.6149, 2), 2.61)
  assert.equal(redondea(null, 2), null)
})

test('una entrada que no existe es un error, no una cuenta por fuera', () => {
  assert.throws(() => valor('roas_inventado', {}), EntradaInexistente)
})

test('toda métrica es ejecutable: sus variables están en su expresión y la expresión corre', () => {
  for (const e of GLOSARIO.filter((x) => x.tipo === 'metrica')) {
    assert.ok(e.formula, `${e.id}: métrica sin fórmula`)
    const fila = Object.fromEntries(e.formula!.variables.map((v) => [v.nombre, 7]))
    const r = calcula(e.id, fila)
    assert.ok(r.valor === null || Number.isFinite(r.valor), `${e.id}: ${r.valor}`)
    for (const v of e.formula!.variables) assert.ok(texto(e.formula!.expr).includes(v.nombre), `${e.id}: la variable ${v.nombre} no está en la fórmula`)
  }
})
