/**
 * Confirmar lo que lee el OCR de una imagen (PRP-017, fase 3; decisión OCR-1): de una imagen solo sale una transacción
 * del catálogo de la mesa, la leída o la única variante que el OCR confunde con ella; una ambigua o de fuera del
 * catálogo no sale y se cuenta. Los errores de ABAP, los nombres Z y los mensajes siguen las reglas del texto. Los
 * grupos ambiguos se CALCULAN del catálogo: si el catálogo cambia, la prueba sigue sabiendo cuáles son.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RAIZ } from './_ayuda.ts'
import { huellaTecnica } from '../dist/huella.js'
import { catalogoDeLaMesa } from '../dist/catalogo-mesa.js'
import { CLASES_DE_CONFUSION, ambiguas, canonica, confirmaOcr, uneGuionesBajos } from '../dist/confirma-ocr.js'

const CATALOGO = catalogoDeLaMesa(RAIZ)
const solo = (transacciones: string[], mensajes: string[] = [], objetos: string[] = []) => ({ transacciones, mensajes, objetos })

test('ocr · una transacción leída por OCR sale confirmada por el catálogo: VAO1 → VA01, y una de fuera del catálogo no sale', () => {
  assert.ok(CATALOGO.has('VA01') && !CATALOGO.has('VAO1'), 'el catálogo de la mesa trae VA01 y no VAO1')
  assert.deepEqual(huellaTecnica('Transaction "VAO1"', CATALOGO).transacciones, ['VAO1'], 'la huella sola deja pasar VAO1: tiene forma de transacción')
  const r = confirmaOcr(solo(['VAO1', 'VAQ1', 'ST0S', 'CQ11N', 'ME21N', 'PEPJ80', 'ZSD01', 'XYZ12']), CATALOGO)
  assert.deepEqual(r.huella.transacciones, ['VA01', 'ST05', 'CO11N', 'ME21N'], 'la leída o su única variante del catálogo, sin repetir')
  assert.equal(r.sinConfirmar, 3, 'el pedazo de un RFC, una Z propia y una que no existe no salen, y se cuentan')
  assert.equal(typeof r.sinConfirmar, 'number', 'cuántos, nunca cuáles')
})

test('ocr · lo que el OCR no distingue en el catálogo no sale: los grupos ambiguos se calculan del catálogo', () => {
  const grupos = ambiguas(CATALOGO)
  assert.ok(grupos.length >= 1, 'el catálogo de hoy tiene al menos un grupo que el OCR no distingue')
  for (const g of grupos) {
    for (const t of g) {
      const r = confirmaOcr(solo([t]), CATALOGO)
      assert.deepEqual(r.huella.transacciones, [], `«${t}» es de un grupo ambiguo (${g.join('/')}) y salió de una imagen`)
      assert.equal(r.sinConfirmar, 1)
    }
  }
  // Y una lectura con forma canónica de un grupo ambiguo, aunque no esté en el catálogo, tampoco sale.
  const g = grupos[0]!
  const leida = [...g[0]!].map((x) => CLASES_DE_CONFUSION.find((c) => c.includes(x))?.replace(x, '').at(-1) ?? x).join('')
  assert.equal(canonica(leida), canonica(g[0]!))
  assert.deepEqual(confirmaOcr(solo([leida]), CATALOGO).huella.transacciones, [], `«${leida}» se lee como ${g.join(' o ')}: no sale ninguna`)
})

test('ocr · los errores de ABAP, los nombres Z y los mensajes pasan como en el texto, y la mesa no confirma nada', () => {
  const r = confirmaOcr(solo([], ['V1 001', 'M7 053'], ['DBSQL_DUPLICATE_KEY_ERROR', 'TIME_OUT', 'ZSD_PEDIDOS_CARGA', 'YPP_ORDENES']), CATALOGO)
  assert.deepEqual(r.huella, solo([], ['V1 001', 'M7 053'], ['DBSQL_DUPLICATE_KEY_ERROR', 'TIME_OUT', 'ZSD_PEDIDOS_CARGA', 'YPP_ORDENES']))
  assert.equal(r.sinConfirmar, 0)
  // En el camino del texto (la mesa y el cuerpo de un correo) basta la forma: una transacción fuera del catálogo sale.
  assert.deepEqual([...huellaTecnica('PC00_M32_CALC y /UI2/FLP', CATALOGO).transacciones].sort(), ['/UI2/FLP', 'PC00_M32_CALC'])
})

test('ocr · un nombre que el OCR parte por su guion bajo se une, y el guion bajo perdido no se inventa', () => {
  assert.equal(uneGuionesBajos('DBSQL_ DUPLICATE_KEY_ERROR y CX_SY _OPEN_SQL_DB'), 'DBSQL_DUPLICATE_KEY_ERROR y CX_SY_OPEN_SQL_DB')
  assert.equal(uneGuionesBajos('DBSQL DUPLICATE KEY ERROR'), 'DBSQL DUPLICATE KEY ERROR', 'sin guion bajo leído no se adivina')
  assert.equal(uneGuionesBajos('Juan _ Perez y lv_ total'), 'Juan _ Perez y lv_ total', 'solo entre mayúsculas o cifras')
})
