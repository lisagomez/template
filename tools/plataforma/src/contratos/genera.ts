/**
 * Escribe (o comprueba) los archivos de contrato GENERADOS que leen los productos sin dependencias (el Oráculo).
 * `comprueba` no escribe: devuelve qué archivos difieren de su fuente zod — lo que corre la prueba de contrato.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { aArchivoGenerado } from '../contrato/generadores.js'
import { CONTRATO_ORACULO } from './oraculo.js'

/** `tools/` del repo: este archivo vive en `tools/plataforma/dist/contratos/`. */
export const DIR_TOOLS = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

export const GENERADOS = [
  { contrato: CONTRATO_ORACULO, ruta: join(DIR_TOOLS, 'oraculo-empresarial', 'src', 'contrato.generado.json') },
] as const

const texto = (o: unknown) => `${JSON.stringify(o, null, 2)}\n`

export function generaContratos(modo: 'escribe' | 'comprueba'): { ruta: string; igual: boolean }[] {
  return GENERADOS.map(({ contrato, ruta }) => {
    const esperado = texto(aArchivoGenerado(contrato))
    const igual = existsSync(ruta) && readFileSync(ruta, 'utf8') === esperado
    if (modo === 'escribe' && !igual) writeFileSync(ruta, esperado)
    return { ruta, igual }
  })
}
