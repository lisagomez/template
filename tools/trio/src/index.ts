/** El núcleo del trío: sin React, sin Next, sin Supabase y sin saber de ningún departamento. */
export * from './contrato.js';
export * from './plan.js';
export * from './errores.js';
export * from './supervisor/reglas.js';
export { creaSupervisor, correGates, emiteVeredicto, huellaDe, listaArchivos, SinReglas } from './supervisor/motor.js';
export type { Chequeo, ContextoChequeo, DatosVeredicto, OpcionesSupervisor, ResultadoGate, SalidaChequeo, Supervisor } from './supervisor/motor.js';
export * from './ejecutor/gasto.js';
export * from './ejecutor/ejecutor.js';
export * from './ejecutor/grupo.js';
export * from './orquestador/almacen.js';
export * from './orquestador/orquestador.js';
export * from './orquestador/enjambre.js';
