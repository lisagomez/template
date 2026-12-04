/**
 * `@tu-scope/glosario-meta`: el glosario de referencia de las fórmulas para analizar datos de Meta, fuente única.
 *
 *   import { agrega, calcula, entrada } from '@tu-scope/glosario-meta'
 *   agrega('cpm', filasDiarias)            // razón de sumas, no promedio de CPM diarios
 *   agrega('reach', filasDiarias)          // null + motivo: el alcance no se suma entre días
 *   calcula('roas_ventas_atribuibles', { ventas_atribuibles, spend })
 */
export * from './tipos.js'
export { ejecuta, texto, sql, variablesDe } from './expresion.js'
export { agregaEntrada, numero, suma, type Fila, type OpcionesAgrega, type Resultado } from './agrega.js'
export { GLOSARIO, DESCARTES, entrada, existe, porArea, agrega, calcula, valor, redondea, formulaTexto, EntradaInexistente } from './glosario.js'
export { aplanaInsights } from './insights.js'
export { DIMENSIONES, dimension, revisaConsulta, DimensionInexistente, type Dimension, type GrupoDimension, type Consulta } from './dimensiones.js'
