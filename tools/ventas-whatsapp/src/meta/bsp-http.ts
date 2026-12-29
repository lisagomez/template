/**
 * Las llamadas del alta contra la Graph API (N-02), para el custodio de Cloudflare: es el único que las hace con un
 * token. Endpoints de la documentación de Embedded Signup leída el 2026-12-27 (ver la cabecera de `bsp/alta.ts`):
 *  - `GET /oauth/access_token?client_id&client_secret&code` → `{ access_token }`;
 *  - `POST` / `DELETE /{waba_id}/subscribed_apps` → `{ success }`;
 *  - `POST /{phone_number_id}/register` con `{ messaging_product, pin }` → `{ success }`;
 *  - `GET /{phone_number_id}?fields=display_phone_number`;
 *  - `POST /{extended_credit_line_id}/whatsapp_credit_sharing_and_attach?waba_id&waba_currency` → `{ allocation_config_id }`,
 *    con el token del usuario de sistema (solo Solution Partner; el modo agencia es Tech Provider y no lo usa).
 * SUPUESTO: las formas de respuesta, tal como las da la documentación; se confirman en la primera alta real.
 */
import { esObjeto, numero, texto } from '../comun/base.js';
import type { GraphBsp } from '../bsp/alta.js';
import { VERSION_GRAPH } from './graph.js';

type FetchBsp = (url: string, init: { method: string; headers: Record<string, string>; body?: string }) => Promise<{ status: number; json(): Promise<unknown> }>;

export interface OpcionesBspHttp {
  base: string;
  version?: string;
  appId: string;
  /** El secreto de la app: solo para canjear el código, servidor a servidor. Nunca se registra. */
  appSecret: string;
  /** El token del usuario de sistema (60 días, decisión del 2026-12-28), solo para compartir la línea de crédito. */
  tokenSistema?: string;
  fetch: FetchBsp;
}

const errorDe = (c: unknown, status: number) => {
  const e = esObjeto(c) && esObjeto(c.error) ? c.error : {};
  return { codigo: numero(e.code) ?? status, error: texto(e.message) ?? `HTTP ${status}` };
};

export function graphBspHttp(o: OpcionesBspHttp): GraphBsp {
  const raiz = `${o.base.replace(/\/$/, '')}/${o.version ?? VERSION_GRAPH}`;
  const llama = async (metodo: string, ruta: string, token?: string, cuerpo?: unknown) => {
    const headers: Record<string, string> = { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) };
    const r = await o.fetch(`${raiz}/${ruta}`, { method: metodo, headers, ...(cuerpo !== undefined ? { body: JSON.stringify(cuerpo) } : {}) });
    return { status: r.status, cuerpo: await r.json().catch(() => null) };
  };
  const exito = (r: { status: number; cuerpo: unknown }) => r.status === 200 && esObjeto(r.cuerpo) && r.cuerpo.success === true;
  return {
    async canjeaCodigo(code) {
      const q = new URLSearchParams({ client_id: o.appId, client_secret: o.appSecret, code });
      const r = await llama('GET', `oauth/access_token?${q}`);
      const token = esObjeto(r.cuerpo) ? texto(r.cuerpo.access_token) : undefined;
      return r.status === 200 && token ? { ok: true, token } : { ok: false, error: errorDe(r.cuerpo, r.status).error };
    },
    async suscribe(wabaId, token) {
      const r = await llama('POST', `${wabaId}/subscribed_apps`, token);
      return exito(r) ? { ok: true } : { ok: false, error: errorDe(r.cuerpo, r.status).error };
    },
    async desuscribe(wabaId, token) {
      return { ok: exito(await llama('DELETE', `${wabaId}/subscribed_apps`, token)) };
    },
    async comparteCredito(lineaId, wabaId, moneda) {
      if (!o.tokenSistema) return { ok: false, error: 'sin token del usuario de sistema: compartir crédito es de Solution Partner' };
      const q = new URLSearchParams({ waba_id: wabaId, waba_currency: moneda });
      const r = await llama('POST', `${lineaId}/whatsapp_credit_sharing_and_attach?${q}`, o.tokenSistema);
      const id = esObjeto(r.cuerpo) ? texto(r.cuerpo.allocation_config_id) : undefined;
      return r.status === 200 && id ? { ok: true, allocationConfigId: id } : { ok: false, error: errorDe(r.cuerpo, r.status).error };
    },
    async registra(phoneNumberId, pin, token) {
      const r = await llama('POST', `${phoneNumberId}/register`, token, { messaging_product: 'whatsapp', pin });
      return exito(r) ? { ok: true } : { ok: false, ...errorDe(r.cuerpo, r.status) };
    },
    async telefonoDe(phoneNumberId, token) {
      const r = await llama('GET', `${phoneNumberId}?fields=display_phone_number`, token);
      return r.status === 200 && esObjeto(r.cuerpo) ? texto(r.cuerpo.display_phone_number) : undefined;
    },
  };
}
