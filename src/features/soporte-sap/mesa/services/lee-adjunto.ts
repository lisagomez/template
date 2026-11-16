/**
 * Leer un adjunto en el navegador del experto, sin dependencias y sin servidor: CSV como texto, Excel (.xlsx) por su ZIP
 * y su XML, y PDF por su capa de texto (la capa 0 del extractor documental, que corre con APIs web). De lo leído solo
 * queda la huella técnica (`adjunto.ts`); el texto no sale de aquí.
 *
 * El lector vive en `tools/soporte-sap/src/lee-adjunto.ts`, una sola copia para la mesa y para `ss-triage --correo`
 * (PRP-016). Aquí se le pone la capa 0 del PDF, que la herramienta recibe inyectada.
 *
 * Lo que no se lee, se dice: un .xls viejo, un PDF escaneado (en el navegador no hay OCR), un ZIP64 o un archivo que
 * infla más que su tope. Nunca se devuelve una lectura a medias como si estuviera completa.
 */
import { cuentaPaginasPdf, leeCapaCero } from '../../../../../tools/extractor-documental/dist/capa-cero.js'
import { leeAdjunto as leeConCapa, type CapaCeroPdf, type Lectura } from '../../../../../tools/soporte-sap/dist/lee-adjunto.js'

export { TOPE_INFLADO, partesDelZip, type Lectura } from '../../../../../tools/soporte-sap/dist/lee-adjunto.js'

const CAPA_CERO: CapaCeroPdf = { leeCapaCero: (pdf) => leeCapaCero(pdf), cuentaPaginasPdf }

/** Lee un adjunto y devuelve su huella técnica, o por qué no se pudo. El texto leído no sale de esta función. */
export const leeAdjunto = (nombre: string, bytes: Uint8Array, catalogo: ReadonlySet<string>): Promise<Lectura> =>
  leeConCapa(nombre, bytes, catalogo, CAPA_CERO)
