/**
 * `./obs`: las trazas OpenTelemetry sin contenido y el error que ve una persona, para las herramientas que los usan
 * fuera de la plataforma (Growth NOVA, PRP-024). Antes las importaban del archivo interno de `dist`, que puede cambiar
 * sin aviso; desde 0.7.0 este subpath es el contrato. Solo depende de Node y de zod: sin SDK, sin base, sin servidor
 * que no levante quien lo llama.
 */
export { leeTraceparent, permitido, SCHEMA_URL, SEMCONV, sinObs, trazador } from './traza.js'
export type { Atributo, Obs, OpcionesTrazador, SpanOtlp, SpanVivo } from './traza.js'
export { arbol, leeSpans, servidorColector } from './colector.js'
export type { Guardado } from './colector.js'
export { AREAS, clasificaError, errorVisible, forma, huellaError } from './errores.js'
export type { Area, ErrorVisible } from './errores.js'
