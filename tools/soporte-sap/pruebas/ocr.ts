/**
 * Confirmar lo que lee el OCR de una imagen (PRP-017, fase 3; decisión OCR-1): de una imagen solo sale una transacción
 * del catálogo de la mesa, la leída o la única variante que el OCR confunde con ella; una ambigua o de fuera del
 * catálogo no sale y se cuenta. Los errores de ABAP, los nombres Z y los mensajes siguen las reglas del texto. Los
 * grupos ambiguos se CALCULAN del catálogo: si el catálogo cambia, la prueba sigue sabiendo cuáles son.
 *
 * Y el puerto `ocr` de `informeDeCorreo` (fase 4) con un motor FALSO en el proceso: los motivos de lo que no se lee, el
 * tope de imágenes y que sin el puerto el informe es el de antes. Corre en cualquier máquina; el camino entero, con
 * `bwrap` y `tesseract.py`, está en `correo.ts`.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { RAIZ } from './_ayuda.ts'
import { huellaTecnica } from '../dist/huella.js'
import { catalogoDeLaMesa } from '../dist/catalogo-mesa.js'
import { CLASES_DE_CONFUSION, ambiguas, canonica, confirmaOcr, uneGuionesBajos } from '../dist/confirma-ocr.js'
import { AVISO_OCR, AVISOS_DEL_TRIAGE, IMAGENES_POR_CORREO, informeDeCorreo, type LecturaOcr, type PuertoOcr } from '../dist/correo.js'
import { PERFIL_PANTALLA, VERSION_DEL_PERFIL, argumentosBwrap, idDelMotor } from '../dist/motor-pantalla.js'
import { conocimientoDeMatriz, MATRIZ_LABORATORIO } from '../dist/index.js'
import { evaluaSeguro } from '../../grafo-conocimiento/dist/index.js'
import { validaCurp, validaNss, validaRfc } from '../../extractor-documental/dist/index.js'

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

// ─────────────────────────── el puerto, con un motor falso en el proceso ───────────────────────────
const conocimiento = conocimientoDeMatriz(MATRIZ_LABORATORIO, '2026-11-16')
const BASE = {
  catalogo: CATALOGO, capa: { leeCapaCero: async () => ({ hayTexto: false, paginas: [], motivo: 'sin capa' }), cuentaPaginasPdf: () => null },
  motor: (q: unknown) => evaluaSeguro(conocimiento, q as Parameters<typeof evaluaSeguro>[1]), matriz: MATRIZ_LABORATORIO,
  validadores: { rfc: (x: string) => validaRfc(x), curp: validaCurp, nss: validaNss },
}
const PNG = (marca: string) => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new TextEncoder().encode(marca)])
/** Un motor falso: contesta según la marca que lleva la imagen después de su firma. */
const falso = (lecturas: Record<string, LecturaOcr | 'lanza'>): PuertoOcr => ({
  motor: idDelMotor('5.5.0'),
  lee: async (b) => { const r = lecturas[new TextDecoder().decode(b.subarray(8))]; if (r === 'lanza' || !r) throw new Error('el motor no dice nada útil'); return r },
})
const correo = (adjuntos: Array<[string, Uint8Array]>) => ({ texto: 'Dump en S/4HANA', textoGrande: false, adjuntos: adjuntos.map(([nombre, bytes]) => ({ nombre, bytes })) })

test('ocr · con el puerto, cada imagen dice su motivo de una lista cerrada, hay tope de imágenes y sin el puerto el informe es el de antes', async () => {
  const leer = { texto: 'Transaction "VAO1"  Runtime Errors DBSQL_ DUPLICATE_KEY_ERROR' }
  const ocr = falso({ BIEN: leer, PIXELES: { motivo: 'pixeles' }, FALLA: { motivo: 'ocr-fallo' }, LANZA: 'lanza' })
  const adjuntos: Array<[string, Uint8Array]> = [['a.png', PNG('PIXELES')], ['b.png', PNG('FALLA')], ['c.png', PNG('LANZA')],
    ...Array.from({ length: IMAGENES_POR_CORREO }, (_, i): [string, Uint8Array] => [`d${i}.png`, PNG('BIEN')]),
    ['e.gif', new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61])], ['f.tif', new Uint8Array([0x49, 0x49, 0x2a, 0])], ['g.bmp', new Uint8Array([0x42, 0x4d, 1])]]
  const i = await informeDeCorreo(correo(adjuntos), { ...BASE, ocr })
  const motivos = i.noLeidos.map((n) => `${n.tipo}:${n.motivo}`)
  assert.deepEqual(motivos, ['png:pixeles', 'png:ocr-fallo', 'png:ocr-fallo', ...Array(3).fill('png:ocr-tope'), 'gif:imagen-sin-ocr', 'tiff:imagen-sin-ocr', 'bmp:imagen-sin-ocr'],
    `las tres primeras cuentan para el tope de ${IMAGENES_POR_CORREO}; GIF, TIFF y BMP no se leen`)
  const imagenes = i.partes.filter((x) => x.tipo === 'imagen')
  assert.equal(imagenes.length, IMAGENES_POR_CORREO - 3)
  assert.deepEqual([imagenes[0]!.transacciones, imagenes[0]!.objetos, imagenes[0]!.paginas], [['VA01'], ['DBSQL_DUPLICATE_KEY_ERROR'], 1])
  assert.equal(i.motorOcr, 'tesseract-5.5.0-eng-pantalla-1')
  assert.equal(i.ocrSinConfirmar, 0)
  assert.deepEqual(i.avisos, [...AVISOS_DEL_TRIAGE, AVISO_OCR], 'con una parte de imagen, el cuarto aviso')

  const aislado = await informeDeCorreo(correo([['a.png', PNG('BIEN')]]), { ...BASE, ocr: { motor: null, motivo: 'sin-aislamiento' } })
  assert.deepEqual([aislado.noLeidos, aislado.motorOcr, aislado.ocrSinConfirmar, aislado.avisos.length], [[{ tipo: 'png', motivo: 'sin-aislamiento' }], null, 0, 3], 'sin bwrap no hay OCR, y se dice')

  const antes = await informeDeCorreo(correo([['a.png', PNG('BIEN')]]), BASE)
  assert.deepEqual(Object.keys(antes).sort(), ['avisos', 'descartados', 'lectura', 'noLeidos', 'partes', 'sistemaPorque', 'sistemas', 'triage'], 'sin el puerto, ni un campo nuevo')
  assert.deepEqual([antes.noLeidos, antes.avisos], [[{ tipo: 'png', motivo: 'imagen-sin-ocr' }], [...AVISOS_DEL_TRIAGE]])
})

test('ocr · de una pila leída por OCR, lo estándar sale en objetos y lo generado (/1BCWDY/…) no infla «sin confirmar» (PRP-018)', async () => {
  const pila = [
    '7 METHOD CL_WDR_MAIN_TASK==============CP CL_WDR_MAIN_TASK==============CM00Z 104 CL_WDR_MAIN_TASK=>EXECUTE',
    '6 METHOD /1BCWDY/0O2TQ8HPMN0D3QZ1XK5N==CP /1BCWDY/B_0O2TQ8HPMN0D3QZ1XK5N 562 CL_V_MAIN_CTR=>WDDOMODIFYVIEW',
    '5 METHOD /IWBEP/CL_MGW_ABS_DATA========CP /IWBEP/CL_MGW_ABS_DATA========CM00C 77 GET_ENTITYSET',
    '4 FUNCTION SAPLHTTP_RUNTIME LHTTP_RUNTIMEU02 1154 HTTP_DISPATCH_REQUEST   Runtime Errors OBJECTS_OBJREF_NOT_ASSIGNED',
  ].join('\n')
  const i = await informeDeCorreo(correo([['a.png', PNG('PILA')]]), { ...BASE, ocr: falso({ PILA: { texto: pila } }) })
  const imagen = i.partes.find((x) => x.tipo === 'imagen')!
  assert.deepEqual(imagen.transacciones, [])
  assert.deepEqual(imagen.objetos, ['OBJECTS_OBJREF_NOT_ASSIGNED', 'CL_WDR_MAIN_TASK', '/IWBEP/CL_MGW_ABS_DATA', 'CL_V_MAIN_CTR', 'SAPLHTTP_RUNTIME'], 'el error primero; después lo estándar por frecuencia, que pasa la confirmación y la segunda comprobación')
  assert.equal(i.ocrSinConfirmar, 0, 'lo generado y una clase con espacio de nombres se contaban como transacciones sin confirmar')
  assert.equal(i.descartados, 0)
})

/**
 * Los perfiles publicados, por versión (PRP-018). El id del motor lleva la versión (`…-pantalla-<n>`): cambiar un valor de
 * `PERFIL_PANTALLA` sin subir `VERSION_DEL_PERFIL` daría el mismo id a otra lectura, y subirla sin registrar aquí el perfil
 * nuevo lo dejaría sin rastro. El PRP-018 re-midió los perfiles con el corpus de la ventana de SAP GUI y, con su regla,
 * ninguno pasó: sigue el 1.
 */
const PUBLICADOS: Readonly<Record<number, object>> = {
  1: { escala: 3, binariza: true, idiomas: 'eng', psm: '4', pixelesMaximos: 80_000_000 },
}

test('ocr · el perfil vigente es el publicado con su versión: cambiar un valor sin subir VERSION_DEL_PERFIL no pasa', () => {
  assert.deepEqual({ ...PERFIL_PANTALLA }, PUBLICADOS[VERSION_DEL_PERFIL], `PERFIL_PANTALLA no es el perfil ${VERSION_DEL_PERFIL} publicado: un cambio de perfil sube VERSION_DEL_PERFIL y se registra aquí`)
  assert.equal(idDelMotor('5.5.0'), `tesseract-5.5.0-${PERFIL_PANTALLA.idiomas}-pantalla-${VERSION_DEL_PERFIL}`)
})

test('ocr · el aislamiento del motor: sin red ni nada compartido, raíz de solo lectura, /tmp propio y muere con ss-triage', () => {
  const m = { tesseract: '/h/.local/tesseract/usr/bin/tesseract', tessdata: '/h/.local/tesseract/usr/share/tessdata', bibliotecas: ['/h/.local/tesseract/usr/lib'], pytesseract: '/h/.local/lib/py/pytesseract', script: '/r/tesseract.py', trabajo: '/c/.ocr-1' }
  const a = argumentosBwrap(m)
  for (const x of ['--unshare-all', '--die-with-parent', '--new-session', '--clearenv']) assert.ok(a.includes(x), x)
  const tras = (op: string, ruta: string) => a.some((x, k) => x === op && a[k + 1] === ruta)
  assert.ok(tras('--tmpfs', '/tmp') && tras('--remount-ro', '/'), 'un /tmp propio y la raíz en solo lectura')
  assert.ok(!a.some((x, k) => ['--bind', '--bind-try', '--dev-bind'].includes(x) && k >= 0), 'nada se monta para escribir')
  const montados = a.flatMap((x, k) => (x === '--ro-bind' || x === '--ro-bind-try' ? [a[k + 1]!] : []))
  assert.deepEqual(montados.filter((x) => x.startsWith('/h') || x.startsWith('/c')).sort(), ['/c/.ocr-1', '/h/.local/lib/py/pytesseract', '/h/.local/tesseract/usr/bin', '/h/.local/tesseract/usr/lib', '/h/.local/tesseract/usr/share/tessdata'], 'de $HOME y del correo, solo lo del motor')
  assert.ok(!montados.includes('/') && !montados.includes('/h') && !montados.includes('/home'))
})
