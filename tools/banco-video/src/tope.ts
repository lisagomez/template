/**
 * El tope de la prueba (RF-20 a RF-22), sobre el libro de gasto del trío.
 *
 *  - Un solo tope de 25 USD para TODO: fotogramas, GPU con clip y sin clip, almacenamiento y
 *    referencia. Los topes del trío por tarea, inquilino y ventana valen lo mismo: aquí no hay otro
 *    reparto que proteger, hay una cifra.
 *  - Antes de cada clip, la proyección es el costo medido del clip anterior del MISMO motor (RF-22).
 *    El primer clip de un motor no tiene anterior: cuenta con la estimación del plan. Un clip anterior
 *    sin costo (desconocido) proyecta `null`, y el trío lo cuenta con el supuesto: no abre margen.
 *  - Aviso a 20 USD (RF-21): lo emite quien lee el libro después de cada clip, una sola vez.
 */
import type { FilaGasto, Proyeccion, Topes } from '../../trio/dist/index.js';

export const TOPE_USD = 25;
export const AVISO_USD = 20;
/** Lo que cuenta para el tope una fila sin costo: más que un clip caro estimado. Cierra margen, nunca lo abre. */
export const SUPUESTO_SIN_DATO_USD = 1.5;

export const TOPES_BANCO: Topes = {
  porTareaUsd: TOPE_USD,
  porInquilinoUsd: TOPE_USD,
  totalUsd: TOPE_USD,
  ventana: { ms: 365 * 24 * 3_600_000, usd: TOPE_USD },
  supuestoSinDatoUsd: SUPUESTO_SIN_DATO_USD,
};

export const CLASE_CLIP = 'clip';
export const CLASE_FOTOGRAMA = 'fotograma';
export const CLASE_GPU_SIN_CLIP = 'gpu_sin_clip';
export const CLASE_ALMACENAMIENTO = 'almacenamiento';

/** RF-22: lo que costará el siguiente clip de `motor`, según el anterior del mismo motor. */
export function proyeccionDe(filas: readonly FilaGasto[], motor: string, estimadoInicialUsd: number): Proyeccion {
  const previos = filas.filter((f) => f.clase === CLASE_CLIP && f.modelo === motor);
  const ultimo = previos[previos.length - 1];
  return { usd: ultimo ? ultimo.costoUsd : estimadoInicialUsd };
}

/** Lo gastado para el tope: lo desconocido cuenta con el supuesto. */
export const gastadoParaTope = (filas: readonly FilaGasto[]) => filas.reduce((n, f) => n + (f.costoUsd ?? SUPUESTO_SIN_DATO_USD), 0);

/** Lo gastado conocido, y cuántas filas no tienen costo: el resumen nunca suma un hueco como cero. */
export function gastadoConocido(filas: readonly FilaGasto[]): { usd: number; sinCosto: number } {
  return { usd: filas.reduce((n, f) => n + (f.costoUsd ?? 0), 0), sinCosto: filas.filter((f) => f.costoUsd === null).length };
}

export interface Aviso { readonly gastadoUsd: number; readonly mensaje: string }

/** RF-21: el aviso a 20 USD, una vez. `yaAvisado` lo lleva quien llama. */
export function avisoSiToca(filas: readonly FilaGasto[], yaAvisado: boolean): Aviso | null {
  const g = gastadoParaTope(filas);
  if (yaAvisado || g < AVISO_USD) return null;
  return { gastadoUsd: g, mensaje: `AVISO RF-21: el gasto de la prueba llegó a US$${g.toFixed(2)} de US$${TOPE_USD} (80 % del tope)` };
}
