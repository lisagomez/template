/**
 * `./evolucion`: genes y cápsulas (spec 022). El núcleo (`nucleo/`) no importa nada del Estudio; lo del Estudio vive
 * en `estudio/`. El Estudio en sí no importa este punto de entrada.
 */
export * from './nucleo/esquemas.js'
export { canonico, entidadDe, firmado, huellaGene, idGene, revisaCapsula, revisaGene, sha256, type OpcionesCapsula } from './nucleo/revisa.js'
export { claveEquivalencia } from './nucleo/clave.js'
export { cargaGenes, GenesInvalidos } from './nucleo/genes.js'
export { DOMINIO_ESTUDIO, RAZONES_ESTUDIO } from './estudio/dominio.js'
