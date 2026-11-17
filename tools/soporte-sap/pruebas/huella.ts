/**
 * La huella técnica, UNA sola copia (PRP-016, fase 1): la mesa del experto y `ss-triage --correo` leen y comprueban con
 * `src/huella.ts` y `src/lee-adjunto.ts`, y sacan las transacciones de solo letras de los mismos catálogos. Y la lista
 * cerrada de errores de ABAP (decisión B2) entra por nombre exacto, nunca por prefijo, en la mesa y en el correo.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { importa } from './_mesa.mts'
import { RAIZ } from './_ayuda.ts'
import * as huella from '../dist/huella.js'
import * as lector from '../dist/lee-adjunto.js'
import { catalogoDeLaMesa } from '../dist/catalogo-mesa.js'

const adj = await importa('src/features/soporte-sap/mesa/services/adjunto.ts')
const lee = await importa('src/features/soporte-sap/mesa/services/lee-adjunto.ts')
const { transaccionesConocidas } = await importa('src/features/soporte-sap/mesa/services/mesa.ts')
const CATALOGO: ReadonlySet<string> = transaccionesConocidas()

test('huella · la mesa lee y comprueba con la copia de la herramienta, y el correo usa su mismo catálogo', () => {
  for (const f of ['huellaTecnica', 'esTransaccion', 'esObjeto', 'transaccionesDe'] as const) assert.equal(adj[f], huella[f], `la mesa tiene su propia ${f}`)
  assert.equal(lee.partesDelZip, lector.partesDelZip, 'la mesa tiene su propio lector de Excel')
  const delCorreo = catalogoDeLaMesa(RAIZ)
  assert.ok(CATALOGO.size > 200, `el catálogo de la mesa trae sus transacciones (${CATALOGO.size})`)
  assert.deepEqual([...delCorreo].sort(), [...CATALOGO].sort(), 'ss-triage --correo y la mesa dejan pasar las mismas transacciones de solo letras')
})

const B2 = [...huella.ERRORES_ABAP]
/** Un nombre que empieza o acaba como uno de la lista no es uno de la lista: así entraría «TIME_OUT_JUAN_PEREZ». */
const VECINOS = ['TIME_OUT_JUAN_PEREZ', 'TIME_OUTS', 'UNCAUGHT_EXCEPTION_ACEROS', 'XTIME_OUT', 'CX_SALV_NOT_FOUND_2', 'DBIF_RSQL_SQL_ERROR_NORTE', 'MEMORY_NO_MORE', 'PERFORM_NOT_FOUND_JPEREZ', 'TABLE_INVALID']

test('huella · B2: los errores de ABAP de la lista cerrada pasan por su nombre exacto, en la mesa y en el correo, y nunca como prefijo', async () => {
  assert.equal(B2.length, 12, 'los 12 de la muestra del PRP-016 que la forma de la revisión 15 no dejaba pasar')
  const texto = `Error de ejecución ${B2.join(' y ')}. ${VECINOS.join(' ')}. Usuario JPEREZ.`
  const h = huella.huellaTecnica(texto, CATALOGO)
  assert.deepEqual([...h.objetos].sort(), [...B2].sort())
  for (const v of VECINOS) assert.ok(!huella.esObjeto(v) && ![...h.transacciones, ...h.objetos].includes(v), `«${v}» entró como error de ABAP`)
  // La mesa aplica la misma lista: la lee de un archivo y su servidor la acepta.
  const csv = `Fecha;Usuario;Error\n2026-11-16;JPEREZ;TIME_OUT\n2026-11-16;MARIA;CX_SALV_NOT_FOUND\n2026-11-16;NORTE;TIME_OUT_JUAN_PEREZ\n`
  const r = await lee.leeAdjunto('st22.csv', new TextEncoder().encode(csv), CATALOGO)
  assert.ok('adjunto' in r, JSON.stringify(r))
  assert.deepEqual([...r.adjunto.objetos].sort(), ['CX_SALV_NOT_FOUND', 'TIME_OUT'])
  assert.equal(adj.adjuntoFueraDeForma(r.adjunto, CATALOGO), null, 'el servidor de la mesa acepta un error de la lista')
  assert.match(adj.adjuntoFueraDeForma({ ...r.adjunto, objetos: ['TIME_OUT_JUAN_PEREZ'] }, CATALOGO) ?? '', /no tienen forma/, 'y rechaza un vecino')
})

/**
 * Una pila de llamadas de ST22 en texto, inventada con clases estándar de SAP: cada línea trae el include de su clase
 * (`…====CP`, `…====CM002`). La tercera, como la deja el OCR: un guion bajo perdido y un «=» del relleno leído «-».
 */
const PILA = [
  '7 METHOD CL_WDR_MAIN_TASK==============CP CL_WDR_MAIN_TASK==============CM00Z 14',
  'CL_WDR_MAIN_TASK=>IF_WDR_RUNTIME~CREATE',
  '6 METHOD CL_WDR_CLIENT_ABSTRACT_HTTP===CP CL_WDR_CLIENT_ABSTRACT_HTTP===CM01C 102',
  '5 METHOD CL_WDR_MAIN TASK==============CP CL_WDR_MAIN_TASK====-==-=====CM019 83',
  '4 METHOD CL_SALV_TABLE=================CP CL_SALV_TABLE=================CM002 7',
  `3 METHOD ${'CL_' + 'A'.repeat(26)}=CP ${'CL_' + 'A'.repeat(26)}=CM004 12`,
  'Transacción VA01 · mensaje V1 001 · ~transaction=ME21N',
].join('\n')

test('huella · el sufijo del include de una clase (…====CM002) no sale como transacción ni como mensaje, y un «=» suelto no se come una transacción', () => {
  const h = huella.huellaTecnica(PILA, CATALOGO)
  assert.deepEqual(h.mensajes, ['V1 001'], 'CM002, CM004 y CM019 salían como los mensajes «CM 002», «CM 004» y «CM 019»')
  assert.deepEqual([...h.transacciones].sort(), ['ME21N', 'VA01'], 'CM00Z y CM01C salían como transacciones; ME21N va tras un solo «=»')
  assert.equal(huella.sinSufijosDeClase('CL_WDR_VIEW=>INIT_CONTROLLER'), 'CL_WDR_VIEW=>INIT_CONTROLLER', 'la llamada a un método no se toca')
  assert.equal(huella.sinSufijosDeClase('CL_HTTP_SERVER================CM00I'), 'CL_HTTP_SERVER ', 'la clase se queda; el sufijo se va')
})

test('huella · la segunda comprobación cuenta lo que no tiene forma y no lo repite', () => {
  const buena = { transacciones: ['MIGO', 'ME21N'], mensajes: ['M7 053'], objetos: ['ZFI_CIERRE', 'TIME_OUT'] }
  assert.equal(huella.fueraDeForma(buena, CATALOGO), 0)
  const mala = { transacciones: ['ACEROS', 'MIGO'], mensajes: ['Juan 123'], objetos: ['ZAPATA_MARIA', 'JPEREZ'] }
  assert.equal(huella.fueraDeForma(mala, CATALOGO), 4, 'una transacción, un mensaje y dos objetos sin forma')
  assert.equal(typeof huella.fueraDeForma(mala, CATALOGO), 'number', 'devuelve cuántos, nunca cuáles')
})
