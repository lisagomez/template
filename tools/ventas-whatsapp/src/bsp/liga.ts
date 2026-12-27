/**
 * La liga de alta y el origen del mensaje (C3, «alta fraudulenta»).
 *
 * Embedded Signup no lleva un `state` propio (FB.login solo acepta `config_id`, `response_type`,
 * `override_default_response_type` y `extras.setup`), así que la sesión se ata en NUESTRA página:
 * la liga que le damos a una pyme lleva su inquilino, un nonce y una fecha de vencimiento, firmados
 * con HMAC. Sirve una vez: quien la usa da de alta a ESA pyme y a nadie más.
 *
 * El origen: la muestra de Meta acepta `event.origin.endsWith('facebook.com')`, que también deja
 * pasar `https://evilfacebook.com`. Aquí se exige https y que el host sea facebook.com o un
 * subdominio suyo (developers.facebook.com/…/embedded-signup/implementation, consultado el 2026-10-01).
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { DIA, esObjeto, texto } from '../comun/base.js';

/**
 * Lo que manda la ventana de Embedded Signup (evento de sesión `WA_EMBEDDED_SIGNUP`), en la forma de la
 * versión 5 (developers.facebook.com/…/embedded-signup/version-5, publicada el 2026-10-20; leída el 2026-12-27).
 *
 * `wabaId` es el id de la **Messaging account**: plantillas, cobro y webhooks. Meta convirtió cada WABA en una
 * Messaging account con el mismo id, y v5 lo manda en `messaging_account_ids`, que «reemplaza a `waba_id`». Se
 * conserva el nombre porque el webhook y la Graph API lo siguen usando igual. La **cuenta de WhatsApp** (el
 * número) llega aparte en `primary_waac_ids`, vacío hasta que Meta la exponga (account-model-evolution).
 */
export type EventoSignup =
  | { tipo: 'fin'; wabaId: string; cuentaWhatsappId?: string; phoneNumberId: string; businessId: string; datasetIds: string[]; catalogIds: string[]; coexistencia: boolean }
  | { tipo: 'abandono'; paso: string }
  | { tipo: 'error'; mensaje: string; codigo?: string };

const ids = (x: unknown) => (Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string' && i !== '') : []);

/** Lee el `message` que la ventana de Embedded Signup manda a nuestra página (la página lo reenvía). */
export function leeEventoSignup(v: unknown): EventoSignup | null {
  if (!esObjeto(v) || v.type !== 'WA_EMBEDDED_SIGNUP' || !esObjeto(v.data)) return null;
  const d = v.data;
  if (v.event === 'CANCEL') return { tipo: 'abandono', paso: texto(d.current_step) ?? 'desconocido' };
  if (v.event === 'ERROR') return { tipo: 'error', mensaje: texto(d.error_message) ?? 'error sin mensaje', codigo: texto(d.error_code) };
  if (typeof v.event !== 'string' || !v.event.startsWith('FINISH')) return null;
  const businessId = texto(d.business_id);
  // v5 manda la lista; una versión anterior todavía puede mandar `waba_id`, que ya es el id de la Messaging account.
  const cuentas = 'messaging_account_ids' in d ? ids(d.messaging_account_ids) : ids([d.waba_id]);
  if (!businessId || cuentas.length === 0) return null;
  // No se adivina cuál: el alta de una pyme crea o comparte UNA cuenta con nosotros.
  if (cuentas.length > 1) return { tipo: 'error', mensaje: `Meta compartió ${cuentas.length} cuentas de mensajería en una sola alta: se revisa a mano` };
  const phoneNumberId = texto(d.phone_number_id);
  if (!phoneNumberId) return { tipo: 'error', mensaje: 'el alta terminó sin número: desde Embedded Signup v5 el flujo empieza por el número' };
  const waac = ids(d.primary_waac_ids);
  return {
    tipo: 'fin', wabaId: cuentas[0]!, phoneNumberId, businessId, ...(waac.length === 1 ? { cuentaWhatsappId: waac[0]! } : {}),
    datasetIds: ids(d.dataset_ids), catalogIds: ids(d.catalog_ids),
    // `is_on_biz_app` manda en v5 (de ahí sale RF-100); sin él, el nombre del evento de las versiones anteriores.
    coexistencia: typeof d.is_on_biz_app === 'boolean' ? d.is_on_biz_app : v.event === 'FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING',
  };
}

export const VIDA_LIGA_ALTA_MS = 7 * DIA;
/** `agencia`: la liga es de un cliente del modo agencia (Tech Provider y sus comprobaciones, RF-97 y RF-98). Va firmada. */
export interface LigaAlta { inquilinoId: string; nonce: string; expira: number; agencia: boolean }

const firma = (secreto: string, datos: string) => createHmac('sha256', secreto).update(`liga-alta|${datos}`).digest('base64url');

export function emiteLigaAlta(secreto: string, inquilinoId: string, ahora: number, vidaMs = VIDA_LIGA_ALTA_MS, agencia = false): string {
  const datos = Buffer.from(JSON.stringify({ i: inquilinoId, n: randomBytes(12).toString('base64url'), e: ahora + vidaMs, ...(agencia ? { a: 1 } : {}) })).toString('base64url');
  return `${datos}.${firma(secreto, datos)}`;
}

export function leeLigaAlta(secreto: string, liga: string, ahora: number): LigaAlta | null {
  const [datos, f] = liga.split('.');
  if (!datos || !f) return null;
  const a = Buffer.from(f);
  const b = Buffer.from(firma(secreto, datos));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const v: unknown = JSON.parse(Buffer.from(datos, 'base64url').toString('utf8'));
    if (!esObjeto(v) || typeof v.i !== 'string' || typeof v.n !== 'string' || typeof v.e !== 'number' || v.e < ahora) return null;
    return { inquilinoId: v.i, nonce: v.n, expira: v.e, agencia: v.a === 1 };
  } catch {
    return null;
  }
}

export function esOrigenDeMeta(origen: string): boolean {
  try {
    const u = new URL(origen);
    return u.protocol === 'https:' && u.port === '' && (u.hostname === 'facebook.com' || u.hostname.endsWith('.facebook.com'));
  } catch {
    return false;
  }
}

/** Lo que nuestra página recibe por `postMessage` (Meta lo manda como texto JSON); solo vale con origen de Meta. */
export function filtraMensajeSignup(origen: string, data: unknown): EventoSignup | null {
  if (!esOrigenDeMeta(origen)) return null;
  let v = data;
  if (typeof data === 'string') { try { v = JSON.parse(data); } catch { return null; } }
  return leeEventoSignup(v);
}
