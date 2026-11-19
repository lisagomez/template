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
/**
 * Un nombre que empieza o acaba como uno de la lista no es uno de la lista: así entraría «TIME_OUT_JUAN_PEREZ». (Hasta el
 * PRP-018 estaba aquí `CX_SALV_NOT_FOUND_2`: con HUELLA-1 = 1a entra por su forma de excepción de SAP, no por la lista,
 * y lo dice la última aserción de esta prueba.)
 */
const VECINOS = ['TIME_OUT_JUAN_PEREZ', 'TIME_OUTS', 'UNCAUGHT_EXCEPTION_ACEROS', 'XTIME_OUT', 'DBIF_RSQL_SQL_ERROR_NORTE', 'MEMORY_NO_MORE', 'PERFORM_NOT_FOUND_JPEREZ', 'TABLE_INVALID']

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
  assert.ok(!huella.ERRORES_ABAP.has('CX_SALV_NOT_FOUND_2') && huella.esEstandar('CX_SALV_NOT_FOUND_2'), 'un vecino con forma de excepción de SAP entra como estándar (HUELLA-1a), nunca por la lista')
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

// ─────────────────────────── PRP-018: lo estándar de SAP de una pila (HUELLA-1 = 1a, HUELLA-2 = 2b) ───────────────────────────
const inc = (clase: string, sufijo: string) => clase.padEnd(30, '=') + sufijo
const met = (n: number, clase: string, sufijo: string, linea: number, nombre: string) => `${n} METHOD ${inc(clase, 'CP')} ${inc(clase, sufijo)} ${linea} ${nombre}`
/** Una pila de Web Dynpro inventada con nombres estándar de SAP, como la deja ST22 en su tabla (y lo del cliente con esas formas). */
const PILA_WDY = [
  'Runtime Errors OBJECTS_OBJREF_NOT_ASSIGNED   Exception CX_SY_REF_IS_INITIAL   CX_WD_CONTEXT',
  `9 METHOD /1BCWDY/0O2TQ8HPMN0D3QZ1XK5N==CP /1BCWDY/B_0O2TQ8HPMN0D3QZ1XK5N 562 CL_V_POSICIONES_CTR=>WDDOMODIFYVIEW`,
  met(8, 'ZCL_SD_PEDIDOS_WD', 'CM003', 21, 'ZCL_SD_PEDIDOS_WD=>LEE_POSICIONES'),
  '7 FUNCTION SAPLZSD_PEDIDOS LZSD_PEDIDOSU01 45 Z_SD_LEE_PEDIDO',
  met(6, 'CL_WDR_DELEGATING_VIEW', 'CM006', 37, 'CL_WDR_DELEGATING_VIEW=>MODIFY_VIEW'),
  met(5, 'CL_WDR_MAIN_TASK', 'CM00Y', 42, 'CL_WDR_MAIN_TASK=>IF_HTTP_EXTENSION~HANDLE_REQUEST'),
  met(4, 'CL_HTTP_SERVER', 'CM00I', 1204, 'CL_HTTP_SERVER=>EXECUTE_REQUEST'),
  '3 FUNCTION SAPLHTTP_RUNTIME LHTTP_RUNTIMEU02 1154 HTTP_DISPATCH_REQUEST',
  '2 MODULE (PBO) SAPMHTTP SAPMHTTP 13 %_HTTP_START   IF_WD_CONTEXT_NODE~GET_ELEMENT',
].join('\n')
/** Una pila clásica de SD inventada: el module pool, el grupo de funciones y un user exit con código del cliente. */
const PILA_SD = [
  'Runtime Errors MESSAGE_TYPE_X   Transaction VA01   Message V1 001',
  '6 FUNCTION SAPLSTXD LSTXDU02 230 SAVE_TEXT',
  '5 FORM SAPLV45A LV45AF0B 214 BELEG_PRUEFEN',
  met(4, 'YCL_SD_EXIT', 'CM001', 9, 'YCL_SD_EXIT=>VALIDA'),
  '3 FORM ZSD_PEDIDOS_CARGA ZSD_PEDIDOS_CARGA_F01 210 INSERTA_POSICIONES',
  '2 FORM SAPMV45A MV45AFZZ 1120 USEREXIT_SAVE_DOCUMENT',
  '1 EVENT SAPMZSD01 SAPMZSD01 1 %_PAI   ZCX_SD_PEDIDO ZIF_SD_PEDIDO SAPLYHR_NOMINA',
].join('\n')
const DEL_CLIENTE = ['ZCL_SD_PEDIDOS_WD', 'SAPLZSD_PEDIDOS', 'YCL_SD_EXIT', 'SAPMZSD01', 'ZCX_SD_PEDIDO', 'ZIF_SD_PEDIDO', 'SAPLYHR_NOMINA']

test('huella · lo estándar de SAP de una pila entra en objetos por su forma (HUELLA-1 = 1a), y lo del cliente con esa forma no (HUELLA-2 = 2b)', async () => {
  const wdy = huella.huellaTecnica(PILA_WDY, CATALOGO)
  for (const x of ['CL_WDR_DELEGATING_VIEW', 'CL_WDR_MAIN_TASK', 'CL_HTTP_SERVER', 'IF_HTTP_EXTENSION', 'IF_WD_CONTEXT_NODE', 'CX_WD_CONTEXT', 'SAPLHTTP_RUNTIME', 'SAPMHTTP']) {
    assert.ok(wdy.objetos.includes(x), `«${x}» (estándar de SAP) no salió de la pila de Web Dynpro`)
    assert.ok(huella.esEstandar(x), `«${x}» tiene la forma de lo estándar`)
  }
  assert.deepEqual(wdy.transacciones, [], 'de una pila de Web Dynpro sin transacción no sale ninguna (ni el sufijo de un include, ni lo generado)')
  const sd = huella.huellaTecnica(PILA_SD, CATALOGO)
  for (const x of ['SAPLSTXD', 'SAPLV45A', 'SAPMV45A']) assert.ok(sd.objetos.includes(x), `«${x}» (estándar de SAP) no salió de la pila de SD`)
  assert.deepEqual([sd.transacciones, sd.mensajes], [['VA01'], ['V1 001']])
  // Lo que ya salía sigue saliendo: el error de ABAP, su excepción y los nombres propios.
  for (const x of ['OBJECTS_OBJREF_NOT_ASSIGNED', 'CX_SY_REF_IS_INITIAL', 'Z_SD_LEE_PEDIDO']) assert.ok(wdy.objetos.includes(x), `«${x}» dejó de salir`)
  for (const x of ['MESSAGE_TYPE_X', 'ZSD_PEDIDOS_CARGA', 'ZSD_PEDIDOS_CARGA_F01']) assert.ok(sd.objetos.includes(x), `«${x}» dejó de salir`)
  assert.ok(!huella.esEstandar('CX_SY_REF_IS_INITIAL') && !huella.esEstandar('CX_SALV_NOT_FOUND'), 'un error de ABAP con esa forma sigue siendo error, no estándar')
  // HUELLA-2 = 2b: lo del cliente con la forma de lo estándar no entra, en ninguna clase.
  for (const x of DEL_CLIENTE) {
    assert.ok(![...wdy.transacciones, ...wdy.mensajes, ...wdy.objetos, ...sd.transacciones, ...sd.mensajes, ...sd.objetos].includes(x), `«${x}» (del cliente) entró en la huella`)
    assert.ok(!huella.esObjeto(x) && !huella.esEstandar(x), `«${x}» tiene forma de objeto`)
  }
  // Brecha por forma, declarada: un nombre con la forma de una clase de SAP sale, como ZFI_JUAN_PEREZ con la de un nombre propio.
  assert.ok(huella.esEstandar('CL_JUAN_PEREZ'), 'brecha declarada: CL_JUAN_PEREZ tiene la forma de una clase de SAP')
  // La mesa lee con la misma copia: una clase estándar sale de un adjunto y su servidor la acepta.
  const r = await lee.leeAdjunto('pila.csv', new TextEncoder().encode('Tipo;Programa;Nombre\nMETHOD;CL_WDR_MAIN_TASK==============CP;ZCL_SD_PEDIDOS_WD=>LEE\n'), CATALOGO)
  assert.ok('adjunto' in r, JSON.stringify(r))
  assert.deepEqual(r.adjunto.objetos, ['CL_WDR_MAIN_TASK'])
  assert.equal(adj.adjuntoFueraDeForma(r.adjunto, CATALOGO), null, 'el servidor de la mesa acepta lo estándar')
})

test('huella · una clase con espacio de nombres es un objeto, lo que genera SAP (/1BCWDY/…) no sale, y /UI2/FLP sigue como transacción', () => {
  const texto = '/IWBEP/CL_MGW_ABS_DATA=>GET_ENTITYSET /BOBF/CL_FRW==================CP /1BCWDY/0O2TQ8HPMN0D3QZ1XK5N==CP /1BCWDY/B_0O2TQ8HPMN0D3QZ1XK5N /1BCDWB/SF00000042 /IWBEP/CX_MGW_BUSI_EXCEPTION /UI2/FLP /SCWM/MON'
  const h = huella.huellaTecnica(texto, CATALOGO)
  assert.deepEqual([...h.transacciones].sort(), ['/SCWM/MON', '/UI2/FLP'], 'una clase o un nombre generado salía como transacción')
  assert.deepEqual([...h.objetos].sort(), ['/BOBF/CL_FRW', '/IWBEP/CL_MGW_ABS_DATA', '/IWBEP/CX_MGW_BUSI_EXCEPTION'], 'la clase con espacio de nombres va a objetos')
  assert.ok(![...h.transacciones, ...h.objetos].some((x) => x.startsWith('/1')), 'lo generado no sale en ninguna clase')
  // La segunda comprobación usa las mismas formas: lo generado no tiene forma de nada.
  assert.equal(huella.fueraDeForma({ transacciones: ['/1BCWDY/0O2TQ8HPMN0D3QZ1XK5N', '/IWBEP/CL_MGW_ABS_DATA'], mensajes: [], objetos: ['/1BCDWB/SF00000042'] }, CATALOGO), 3)
  assert.equal(huella.fueraDeForma(h, CATALOGO), 0)
})

test('huella · el orden por rango: en una pila de 40 nombres estándar, el error de ABAP y el nombre Z siguen en objetos, con su tope de 20', () => {
  const estandar = Array.from({ length: 40 }, (_, i) => `CL_WDR_CLASE_${String(i).padStart(2, '0')}`)
  const texto = [...estandar.flatMap((c) => [c, c, c]), 'OBJECTS_OBJREF_NOT_ASSIGNED', 'ZSD_PEDIDOS_CARGA'].join('\n')
  const h = huella.huellaTecnica(texto, CATALOGO)
  assert.equal(h.objetos.length, huella.POR_CLASE)
  assert.deepEqual(h.objetos.slice(0, 2), ['OBJECTS_OBJREF_NOT_ASSIGNED', 'ZSD_PEDIDOS_CARGA'], 'el error de ABAP y el nombre Z, que se repiten menos, quedaban fuera del tope')
  assert.ok(h.objetos.slice(2).every((x) => huella.esEstandar(x)))
})
