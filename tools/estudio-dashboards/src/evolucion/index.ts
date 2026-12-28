/**
 * `./evolucion`: genes y cápsulas (spec 022). El núcleo (`nucleo/`) no importa nada del Estudio; lo del Estudio vive
 * en `estudio/`. El Estudio en sí no importa este punto de entrada.
 */
export * from './nucleo/esquemas.js'
export { canonico, entidadDe, erroresDeParametros, firmado, huellaGene, idGene, revisaCapsula, revisaGene, sha256, type OpcionesCapsula } from './nucleo/revisa.js'
export { claveEquivalencia } from './nucleo/clave.js'
export { cargaGenes, GenesInvalidos } from './nucleo/genes.js'
export { DOMINIO_ESTUDIO, RAZONES_ESTUDIO } from './estudio/dominio.js'
export { activas, ARCHIVO_ESTRATEGIA, capsulaDe, dirCapa, estrategiaDeclarada, versionCapa, encadena, esquemaVuelta, GENESIS, huellaVuelta, libroEnArchivos, LibroInvalido, SERIES, verificaSerie, type Ancla, type EventoNuevo, type LibroCapa, type OpcionesLibroArchivos, type Serie, type Verificacion, type Vuelta, type VueltaNueva } from './nucleo/libro.js'
export { admiteCategoria, CAMPOS_TOPE, estrategiaDe, EstrategiaInvalida, excede, topeEfectivo, type Conteos, type TopeEfectivo, type Topes } from './nucleo/estrategia.js'
export { aplicaCapsula, argumentosDe, metricasTocadas, normaliza, OPERACIONES_ESTUDIO, precondicionesFallidas, type Aplicacion, type PlanConMetricas } from './estudio/aplica.js'
export { conteosDe, metricasDe, radioDe, vueltasQueDispara, type EntradaRadio, type Radio } from './estudio/radio.js'
export { benchmarkPaquete, MINIMO_LABORATORIO, sombraCliente, type Benchmark, type Cambio, type Minimo, type Sombra } from './estudio/sombra.js'
export { corrige, CorreccionInvalida, geneDeRazon, terminoSugerido, type Correccion } from './estudio/corrige.js'
export { ACTOR_CAPA, capaEstudio, capaVigente, contradice, contradiccion, type CapaEstudio, type Conflicto, type FormaContradiccion, type GenePaquete, type OpcionesCapa } from './estudio/capa.js'
export { armaPropuesta, esquemaAplicacion, esquemaEvidencia, esquemaPropuesta, evidenciaDeCapa, revisaPropuesta, seudonimoDe, type AnonimizadorCapa, type CapaParaEvidencia, type Evidencia, type Propuesta } from './nucleo/paquete.js'
