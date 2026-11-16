#!/usr/bin/env node
/**
 * ss-triage — categoriza una incidencia y consulta la matriz problema-solución sobre el motor
 * REAL del grafo de conocimiento (conocimiento sintético del laboratorio). Solo lectura.
 *
 * Uso:  node tools/soporte-sap/clis/ss-triage.mjs --sistema S4HANA "texto de la incidencia"
 *       echo "texto" | node tools/soporte-sap/clis/ss-triage.mjs --sistema ECC
 *       node tools/soporte-sap/clis/ss-triage.mjs --correo <carpeta>
 *
 * `--correo` (PRP-016) lee la carpeta de un correo que bajó el Oráculo (`correo.txt` y `adjuntos/`) y devuelve SOLO
 * su huella técnica, lo que no se leyó y el triage en el sistema que nombre el correo (o en los dos), sin prioridad
 * ni parámetros. El crudo llega por carpeta, nunca por argumento. Si algo falla, el error no repite nada del correo.
 *
 * Las capturas (PRP-017): con `TESSERACT_CMD`, `TESSDATA_PREFIX` y `LD_LIBRARY_PATH` en el entorno, cada imagen PNG, JPEG
 * o WebP pasa por el Tesseract local con el perfil «pantalla», AISLADO con `bwrap` (sin red, sin ver `$HOME`, sin
 * escribir en disco); sin `bwrap`, no hay OCR y se dice. Su carpeta de trabajo vive dentro de la del correo y se borra
 * al terminar. Sin esas variables, el informe es el de antes.
 * Exit: 0 · 2 uso · 3 falta construir tools/soporte-sap, tools/grafo-conocimiento o tools/extractor-documental · 4 el
 * correo no se pudo leer.
 */
import { readFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const construido = async (ruta) => {
  try { return await import(ruta) } catch {
    console.error('ss-triage: falta construir las herramientas (tools/soporte-sap, tools/grafo-conocimiento y tools/extractor-documental): corre `npm run prepara:gate`')
    process.exit(3)
  }
}
const ss = await construido('../dist/index.js')
const { evaluaSeguro } = await construido('../../grafo-conocimiento/dist/index.js')
const { categoriza, consultaMatriz, conocimientoDeMatriz, extraeParametros, MATRIZ_LABORATORIO, leeArgumentos, ayuda } = ss

export const DESCRIPCION = { nombre: 'ss-triage', que: 'categoriza una incidencia y consulta la matriz sobre el grafo; --correo lee un correo bajado (y sus capturas con el OCR local aislado, si hay motor) y solo devuelve su huella técnica', uso: 'ss-triage --sistema S4HANA|ECC "texto" · ss-triage --correo <carpeta>', readOnly: true, dryRunPorDefecto: false }

let a
try { a = leeArgumentos(process.argv.slice(2), ['sistema', 'correo']) } catch (e) { console.error(`ss-triage: ${e.message}`); process.exit(2) }
if (a.banderas.has('help')) { console.log(ayuda(DESCRIPCION)); process.exit(0) }
const conocimiento = conocimientoDeMatriz(MATRIZ_LABORATORIO, new Date().toISOString().slice(0, 10))
const motor = (p) => evaluaSeguro(conocimiento, p)

if (a.valores.correo !== undefined) {
  const { leeCarpetaDeCorreo, informeDeCorreo } = await construido('../dist/correo.js')
  const { catalogoDeLaMesa } = await construido('../dist/catalogo-mesa.js')
  const { cuentaPaginasPdf, leeCapaCero } = await construido('../../extractor-documental/dist/capa-cero.js')
  const { validaRfc, validaCurp, validaNss } = await construido('../../extractor-documental/dist/index.js')
  const { puertoDelEntorno } = await construido('../dist/motor-pantalla.js')
  const { motorPorProceso } = await construido('../../extractor-documental/dist/motores/proceso-local.js')
  const SCRIPT_DEL_MOTOR = join(RAIZ, 'tools', 'extractor-documental', 'motores-locales', 'tesseract.py')
  let trabajo
  let salida = 0
  try {
    const correo = leeCarpetaDeCorreo(a.valores.correo)
    const conOcr = puertoDelEntorno(process.env, a.valores.correo, SCRIPT_DEL_MOTOR, motorPorProceso)
    trabajo = conOcr.trabajo
    const puertos = {
      catalogo: catalogoDeLaMesa(RAIZ), capa: { leeCapaCero: (pdf) => leeCapaCero(pdf), cuentaPaginasPdf }, motor, matriz: MATRIZ_LABORATORIO,
      validadores: { rfc: (x) => validaRfc(x), curp: validaCurp, nss: validaNss }, ...(conOcr.ocr ? { ocr: conOcr.ocr } : {}),
    }
    console.log(JSON.stringify(await informeDeCorreo(correo, puertos), null, 1))
  } catch {
    // Sin el mensaje del error: podría citar un nombre de archivo o un pedazo del correo.
    console.error('ss-triage: el correo no se pudo leer')
    salida = 4
  } finally {
    if (trabajo) rmSync(trabajo, { recursive: true, force: true })
  }
  process.exit(salida)
}

const sistema = a.valores.sistema ?? 'S4HANA'
if (!['S4HANA', 'ECC'].includes(sistema)) { console.error('--sistema es S4HANA o ECC'); process.exit(2) }
const texto = a.posicionales.join(' ') || (process.stdin.isTTY ? '' : readFileSync(0, 'utf8'))
if (!texto.trim()) { console.error(ayuda(DESCRIPCION)); process.exit(2) }

const c = categoriza(texto)
const m = consultaMatriz(motor, MATRIZ_LABORATORIO, texto, sistema)
const salida = { clasificacion: c, matriz: m.tipo === 'sin_solucion' ? m : { tipo: m.tipo, regla: m.entrada.regla, grado: m.entrada.grado, fuente: m.fuente, solucion: m.entrada.solucion.resumen, parametros: extraeParametros(m.entrada, texto) } }
console.log(JSON.stringify(salida, null, 1))
