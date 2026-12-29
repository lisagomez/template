/**
 * El cifrado de los compartimentos del custodio (P-02, TAR-29): AES-GCM de 256 bits con Web Crypto, que existe igual
 * en Node 22 y en un Worker de Cloudflare. Cada sobre dice con qué versión de la llave maestra se cerró, y el nombre
 * del compartimento va como dato asociado: un sobre copiado a otro compartimento no abre.
 */

export interface LlavesMaestras {
  /** La versión con la que se cierran los sobres nuevos. */
  activa: string;
  /** Versión → 32 bytes en base64. Las viejas se quedan hasta que `recierra` vuelva a cerrar todo con la activa. */
  llaves: Record<string, string>;
}

export interface Sobre { v: string; iv: string; ct: string }

const utf8 = new TextEncoder();
const deUtf8 = new TextDecoder();
const aBytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const aBase64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const VERSION = /^[A-Za-z0-9_-]{1,32}$/;

/** Bytes aleatorios en base64url, para referencias y llaves de prueba. */
export function aleatorioBase64url(bytes: number): string {
  return aBase64(globalThis.crypto.getRandomValues(new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Una llave maestra nueva (32 bytes en base64). La del laboratorio vive en el proceso y muere con él. */
export function llaveMaestraNueva(): string {
  return aBase64(globalThis.crypto.getRandomValues(new Uint8Array(32)));
}

/** Lee las llaves del entorno (`{"activa":"v1","llaves":{"v1":"<base64>"}}`). Lanza con el motivo, nunca con el valor. */
export function leeLlavesMaestras(json: string): LlavesMaestras {
  let v: unknown;
  try { v = JSON.parse(json); } catch { throw new Error('las llaves maestras no son un JSON válido'); }
  const o = v as { activa?: unknown; llaves?: unknown };
  if (typeof o?.activa !== 'string' || typeof o.llaves !== 'object' || o.llaves === null) throw new Error('las llaves maestras piden `activa` y `llaves`');
  const llaves: Record<string, string> = {};
  for (const [version, b64] of Object.entries(o.llaves as Record<string, unknown>)) {
    if (!VERSION.test(version)) throw new Error(`versión de llave maestra inválida: ${version.slice(0, 32)}`);
    let largo = 0;
    try { largo = typeof b64 === 'string' ? aBytes(b64).length : 0; } catch { largo = 0; }
    if (largo !== 32) throw new Error(`la llave maestra ${version} no tiene 32 bytes en base64`);
    llaves[version] = b64 as string;
  }
  if (!llaves[o.activa]) throw new Error('la llave activa no está entre las llaves maestras');
  return { activa: o.activa, llaves };
}

const llave = (b64: string, uso: KeyUsage) => globalThis.crypto.subtle.importKey('raw', aBytes(b64), 'AES-GCM', false, [uso]);

/** Cierra `claro` en un sobre del compartimento `compartimento`, con la llave activa. */
export async function cierra(ll: LlavesMaestras, compartimento: string, claro: string): Promise<Sobre> {
  const b64 = ll.llaves[ll.activa];
  if (!b64) throw new Error('sin llave activa');
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: utf8.encode(compartimento) }, await llave(b64, 'encrypt'), utf8.encode(claro));
  return { v: ll.activa, iv: aBase64(iv), ct: aBase64(new Uint8Array(ct)) };
}

/** Abre un sobre. `undefined` si falta su versión de llave, si es de otro compartimento o si lo alteraron. */
export async function abre(ll: LlavesMaestras, compartimento: string, s: Sobre): Promise<string | undefined> {
  const b64 = ll.llaves[s.v];
  if (!b64) return undefined;
  try {
    const claro = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv: aBytes(s.iv), additionalData: utf8.encode(compartimento) }, await llave(b64, 'decrypt'), aBytes(s.ct));
    return deUtf8.decode(claro);
  } catch {
    return undefined;
  }
}
