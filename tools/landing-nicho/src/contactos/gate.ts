/**
 * El gate de la captura real (C3 T-16). Firmar C3 y AISIA (2026-11-10) abrió construir y probar el formulario en el
 * laboratorio, con contactos de prueba y el adaptador de archivo. Guardar contactos de personas reales pide, además,
 * el aviso de privacidad revisado por un abogado con los datos reales del responsable y una página publicada (fase 9).
 * Cuando las dos cosas existen, una persona lo declara con `LANDINGS_CAPTURA_REAL=1` en el entorno del servidor.
 * Sin esa declaración, la recepción en la base no se construye y la ruta pública responde 503.
 */
import { ErrorContactos } from './puerto.js';

export const VARIABLE_GATE = 'LANDINGS_CAPTURA_REAL';

export function capturaRealAbierta(env: Readonly<Record<string, string | undefined>>): boolean {
  return env[VARIABLE_GATE] === '1';
}

export function exigeCapturaReal(env: Readonly<Record<string, string | undefined>>): void {
  if (!capturaRealAbierta(env)) {
    throw new ErrorContactos('gate-cerrado', `guardar contactos reales exige el aviso vigente, una página publicada y ${VARIABLE_GATE}=1, que pone una persona`);
  }
}
