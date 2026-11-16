/**
 * El catálogo de transacciones de la mesa, leído por `ss-triage --correo` (PRP-016): las transacciones de solo letras
 * que pasan la huella son las mismas para la mesa y para el correo. Se leen de los dos catálogos GENERADOS que carga la
 * mesa (sapstack y la web de BASIS, fijados por SHA) con la misma función (`transaccionesDe`), no de una copia: la
 * herramienta no importa la app, lee sus datos. La prueba `huella.ts` compara este conjunto con el de la mesa.
 *
 * Solo Node (lee del disco): por eso no sale en `index.ts`, que la app importa.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { transaccionesDe } from './huella.js'

/** Los catálogos generados de la mesa, relativos a la raíz del repo. */
export const CATALOGOS_DE_LA_MESA = [
  'src/features/soporte-sap/mesa/fuentes/sapstack/candidatos-sapstack.json',
  'src/features/soporte-sap/mesa/fuentes/web/candidatos-web.json',
] as const

type Candidatos = { readonly candidatos?: ReadonlyArray<{ readonly tipo: string; readonly clave: string }> }

/** Las transacciones de la mesa. Un catálogo que falta o no se lee es error: sin él, «MIGO» no pasaría y nadie lo sabría. */
export function catalogoDeLaMesa(raiz: string): ReadonlySet<string> {
  const candidatos = CATALOGOS_DE_LA_MESA.flatMap((ruta) => {
    const c = JSON.parse(readFileSync(join(raiz, ruta), 'utf8')) as Candidatos
    if (!Array.isArray(c.candidatos)) throw new Error(`el catálogo de la mesa ${ruta} no trae candidatos`)
    return c.candidatos
  })
  return transaccionesDe(candidatos)
}
