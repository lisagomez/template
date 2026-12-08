/**
 * Lo común de las pruebas de la conexión con Meta (PRP-026): un `fetch` que no sale de 127.0.0.1, credenciales canario
 * y el simulado con su cierre.
 */
import { metaSimulado, type OpcionesDelSimulado, type MetaSimulado } from '../dist/laboratorio/meta-simulado.js';
import type { CredencialesMeta, Fetch } from '../dist/meta/cliente.js';

/** El token canario: si aparece en una salida, se fugó. */
export const TOKEN_CANARIO = 'EAAGcanarioDelTokenQueNoSale0123456789';
export const SECRETO_CANARIO = 'secreto-canario-de-la-app-0123456789';
export const CREDENCIALES: CredencialesMeta = { token: TOKEN_CANARIO, secretoApp: SECRETO_CANARIO };

export class SalioDeLoopback extends Error {}

/** El `fetch` de toda prueba de Meta: si la petición no es a 127.0.0.1, la prueba se detiene sin abrir conexión. */
export const fetchLocal: Fetch = (u, i) => {
  if (u.hostname !== '127.0.0.1') return Promise.reject(new SalioDeLoopback(`una prueba intentó salir de 127.0.0.1 (${u.hostname})`));
  return fetch(u, i);
};

/** Corre `cuerpo` con un simulado levantado y lo cierra pase lo que pase. */
export async function conSimulado<T>(o: Partial<OpcionesDelSimulado>, cuerpo: (m: MetaSimulado) => Promise<T>): Promise<T> {
  const m = await metaSimulado({ token: TOKEN_CANARIO, secretoApp: SECRETO_CANARIO, ...o });
  try {
    return await cuerpo(m);
  } finally {
    await m.cierra();
  }
}

/** Una espera que no espera y anota cuánto se le pidió. */
export function esperaAnotada(): { readonly pedidas: number[]; readonly espera: (ms: number) => Promise<void> } {
  const pedidas: number[] = [];
  return { pedidas, espera: async (ms) => void pedidas.push(ms) };
}
