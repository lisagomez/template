/**
 * Quién llama a la galería (`@tu-scope/landing-nicho/sesion`). La app comprueba la sesión de la persona (Supabase) y
 * firma, con una llave que solo tienen la app y la galería, quién es, para qué método y qué ruta, con vida de un minuto.
 * La galería lo comprueba antes de atender: sin firma válida no hay persona, y sin persona no se ve ni se cambia nada
 * (spec 016, RF-1). La firma no sirve para otra ruta ni después de vencer. Sin dependencias: HMAC-SHA256 de Node.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const CABECERA_PERSONA = 'x-plano-persona';
export const VARIABLE_LLAVE = 'LANDING_GALERIA_LLAVE';
/** Una firma vale un minuto: lo justo para el viaje de la app a la galería en la misma máquina. */
export const VIDA_MS = 60_000;
const MINIMO_LLAVE = 32;

export interface Persona { readonly usuario: string }

const b64 = (b: Buffer | string) => Buffer.from(b).toString('base64url');
const firma = (llave: string, cuerpo: string, clase = '') => createHmac('sha256', llave).update(`plano.v1.${clase}${cuerpo}`).digest();

function exigeLlave(llave: string): string {
  if (llave.length < MINIMO_LLAVE) throw new Error(`la llave de la galería tiene que tener al menos ${MINIMO_LLAVE} caracteres`);
  return llave;
}

/** Lo que firma la app: la persona, el método y la ruta exactos (sin la consulta), y cuándo vence. */
export function firmaPersona(llave: string, usuario: string, metodo: string, ruta: string, ahora = Date.now()): string {
  const cuerpo = b64(JSON.stringify({ u: usuario, m: metodo.toUpperCase(), r: ruta, e: ahora + VIDA_MS }));
  return `${cuerpo}.${b64(firma(exigeLlave(llave), cuerpo))}`;
}

/** La persona, si la firma es de esta llave, para este método y esta ruta, y no ha vencido. Si no, `null`. */
export function verificaPersona(llave: string, valor: string | undefined, metodo: string, ruta: string, ahora = Date.now()): Persona | null {
  if (!valor || valor.length > 2048) return null;
  const [cuerpo, sello, ...resto] = valor.split('.');
  if (!cuerpo || !sello || resto.length) return null;
  const esperado = firma(exigeLlave(llave), cuerpo);
  const dado = Buffer.from(sello, 'base64url');
  if (dado.length !== esperado.length || !timingSafeEqual(dado, esperado)) return null;
  try {
    const d = JSON.parse(Buffer.from(cuerpo, 'base64url').toString('utf8')) as { u?: unknown; m?: unknown; r?: unknown; e?: unknown };
    if (typeof d.u !== 'string' || !d.u || d.u.length > 200 || typeof d.e !== 'number') return null;
    if (d.m !== metodo.toUpperCase() || d.r !== ruta) return null;
    if (d.e <= ahora || d.e > ahora + VIDA_MS) return null;
    return { usuario: d.u };
  } catch {
    return null;
  }
}

// --- Fase 8: un agente que entra por MCP o por CLI ----------------------------------------------------------------
/**
 * El agente no tiene sesión: trae su credencial (`Authorization: Bearer plano_ag_…`). La app no la guarda ni la reenvía:
 * calcula su huella y firma para la galería esa huella, el método, la ruta y el vencimiento, en otra cabecera y con otra
 * clase de sello, para que la firma de una persona nunca valga como la de un agente ni al revés. La galería busca la
 * credencial por la huella y decide.
 */
export const CABECERA_AGENTE = 'x-plano-agente';
export const PREFIJO_CREDENCIAL = 'plano_ag_';
const CREDENCIAL = /^plano_ag_[A-Za-z0-9_-]{43}$/;
const CLASE_AGENTE = 'agente.';

export interface AgenteFirmado { readonly huella: string }

/** Un secreto nuevo (256 bits) y su huella. El secreto se muestra una vez; se guarda la huella. */
export function nuevaCredencial(): { secreto: string; huella: string } {
  const secreto = `${PREFIJO_CREDENCIAL}${randomBytes(32).toString('base64url')}`;
  return { secreto, huella: huellaDeCredencial(secreto) };
}

export const huellaDeCredencial = (secreto: string) => createHash('sha256').update(secreto, 'utf8').digest('hex');

/**
 * El secreto que trae `Authorization`, si tiene la forma de una credencial de agente. `undefined`: no trae ninguna
 * (es una persona, o nadie); `null`: trae algo que no es una credencial (se rechaza, no se prueba como sesión).
 */
export function credencialDe(autorizacion: string | null | undefined): string | null | undefined {
  if (autorizacion === null || autorizacion === undefined) return undefined;
  const m = /^Bearer (\S+)$/.exec(autorizacion);
  return m && CREDENCIAL.test(m[1]!) ? m[1]! : null;
}

export function firmaAgente(llave: string, huella: string, metodo: string, ruta: string, ahora = Date.now()): string {
  const cuerpo = b64(JSON.stringify({ g: huella, m: metodo.toUpperCase(), r: ruta, e: ahora + VIDA_MS }));
  return `${cuerpo}.${b64(firma(exigeLlave(llave), cuerpo, CLASE_AGENTE))}`;
}

export function verificaAgente(llave: string, valor: string | undefined, metodo: string, ruta: string, ahora = Date.now()): AgenteFirmado | null {
  if (!valor || valor.length > 2048) return null;
  const [cuerpo, sello, ...resto] = valor.split('.');
  if (!cuerpo || !sello || resto.length) return null;
  const esperado = firma(exigeLlave(llave), cuerpo, CLASE_AGENTE);
  const dado = Buffer.from(sello, 'base64url');
  if (dado.length !== esperado.length || !timingSafeEqual(dado, esperado)) return null;
  try {
    const d = JSON.parse(Buffer.from(cuerpo, 'base64url').toString('utf8')) as { g?: unknown; m?: unknown; r?: unknown; e?: unknown };
    if (typeof d.g !== 'string' || !/^[0-9a-f]{64}$/.test(d.g) || typeof d.e !== 'number') return null;
    if (d.m !== metodo.toUpperCase() || d.r !== ruta) return null;
    if (d.e <= ahora || d.e > ahora + VIDA_MS) return null;
    return { huella: d.g };
  } catch {
    return null;
  }
}

/**
 * La llave: la del entorno (`LANDING_GALERIA_LLAVE`) si la hay. En el laboratorio, sin ella, la galería crea una al
 * arrancar en `archivo` (solo para su usuario, `0600`) y la app la lee de ahí. En producción no hay archivo: sin la
 * variable, la app no firma y la galería no atiende.
 */
export function llaveDeGaleria(env: Readonly<Record<string, string | undefined>>, archivo: string | null, crea: boolean): string | null {
  const delEntorno = env[VARIABLE_LLAVE];
  if (delEntorno) return exigeLlave(delEntorno);
  if (!archivo) return null;
  if (existsSync(archivo)) {
    const leida = readFileSync(archivo, 'utf8').trim();
    return leida.length >= MINIMO_LLAVE ? leida : null;
  }
  if (!crea) return null;
  mkdirSync(dirname(archivo), { recursive: true });
  const nueva = randomBytes(32).toString('base64url');
  writeFileSync(archivo, nueva, { mode: 0o600, flag: 'wx' });
  return nueva;
}
