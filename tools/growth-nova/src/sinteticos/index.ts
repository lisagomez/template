/**
 * Entry point `./sinteticos`: la pyme sintética (Tostadora Bruma) con su verdad plantada, sus fuentes observables y
 * el guion de la dueña. Lo usan las pruebas y el laboratorio; el núcleo nunca lo importa (lazo L2).
 */
export { VERDAD, textoSellado, type Verdad, type CanalPlantado, type DolorPlantado } from './verdad.js';
export { cfdiDeLaPyme, catalogoCsv, costosCsv, COSTOS_FIJOS, POLITICAS, clientesB2B, RFC_PROPIO, NOMBRE_PROPIO, MESES, type Documento } from './fuentes.js';
export { reunionesDeLaPyme, type ReunionGrabada } from './reuniones.js';
export { guionDeLaDuena, pesosDeLaDuena, eligeLaDuena, ESCENARIO_QUE_TEME, CONFIRMA_CHOQUES, observaCanales, observaBajas, sorteador, eventosDeLaSemana, type Respuesta, type CanalVisto } from './guion.js';
export * from './creativos.js';
export * from './estudio-ab.js';
export * from './ventas.js';
export * from './clinica-dental.js';
