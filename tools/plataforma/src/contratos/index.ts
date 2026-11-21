/** Los contratos de los productos que recorren la plataforma. Subpath aparte: importa el `dist` del Estudio. */
import { CONTRATO_ESTUDIO } from './estudio.js'
import { CONTRATO_ORACULO } from './oraculo.js'
import { CONTRATO_PLATAFORMA } from './plataforma.js'
import type { Contrato } from '../contrato/tipos.js'

export { CONTRATO_ESTUDIO, CONTRATO_ORACULO, CONTRATO_PLATAFORMA }
export const CONTRATOS: Readonly<Record<string, Contrato>> = { oraculo: CONTRATO_ORACULO, estudio: CONTRATO_ESTUDIO, plataforma: CONTRATO_PLATAFORMA }
