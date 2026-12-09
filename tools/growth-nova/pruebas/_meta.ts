/**
 * Lo común de las pruebas de la conexión con Meta (PRP-026): un `fetch` que no sale de 127.0.0.1, credenciales canario,
 * el simulado con su cierre y, desde la fase 2, un GROWTH_NOVA_HOME desechable con los secretos en sus archivos.
 */
import { metaSimulado, type OpcionesDelSimulado, type MetaSimulado } from '../dist/laboratorio/meta-simulado.js';
import type { CredencialesMeta, Fetch } from '../dist/meta/cliente.js';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hogarDe, type Ambito } from '../dist/index.js';
import { ejecutaAnuncios } from '../dist/laboratorio/anuncios-cli.js';
import { rutasDeSecretos } from '../dist/meta/secretos.js';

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

export const REPO_META = fileURLToPath(new URL('../../../', import.meta.url));
export const AHORA_META = new Date('2026-12-08T12:00:00.000Z');
/** El workspace ficticio de la sandbox y su vecino de la misma agencia (Tostadora Bruma), que no se conecta. */
export const SANDBOX: Ambito = { agencia: 'agencia-lumbre', espacio: 'sandbox-meta' };
export const VECINO: Ambito = { agencia: 'agencia-lumbre', espacio: 'agencia-lumbre' };

export function mundoMeta() {
  const home = mkdtempSync(join(tmpdir(), 'gn-meta-'));
  const h = hogarDe(home, REPO_META);
  const corre = async (...args: string[]) => (await ejecutaAnuncios(args, { home, repo: REPO_META, ahora: () => AHORA_META, fetch: fetchLocal }))!;
  /** Escribe un secreto como lo haría `read -rsp` con `umask 077`: carpetas 700 y archivo 600. */
  const guarda = (a: Ambito, cual: 'token' | 'app', valor: string) => {
    const r = rutasDeSecretos(h.secretos, a);
    const ruta = cual === 'token' ? r.token : r.app;
    for (const d of [h.raiz, h.secretos, dirname(dirname(ruta)), dirname(ruta)]) { mkdirSync(d, { recursive: true, mode: 0o700 }); chmodSync(d, 0o700); }
    writeFileSync(ruta, valor, { mode: 0o600 });
    chmodSync(ruta, 0o600);
    return ruta;
  };
  const guardaAmbos = (a: Ambito = SANDBOX) => ({ token: guarda(a, 'token', TOKEN_CANARIO), app: guarda(a, 'app', SECRETO_CANARIO) });
  return { home, h, corre, guarda, guardaAmbos, limpia: () => rmSync(home, { recursive: true, force: true }) };
}
