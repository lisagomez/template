/**
 * Cómo habla `plano` con Plano: por las mismas rutas de la app que usa la pantalla (`/api/landing-pages/…`), con la
 * credencial del agente en `Authorization`. No tiene otra llave ni otro camino: ni la galería, ni la base, ni el trío.
 * Lo que puede y lo que no lo decide Plano con esa credencial (spec 016, RF-59), no este cliente.
 *
 * La credencial viene del entorno (`PLANO_CREDENCIAL`) y no se imprime nunca: ni en un error, ni en la ayuda. Sin TLS
 * solo se manda a esta misma máquina.
 */

export const VARIABLE_URL = 'PLANO_URL';
export const VARIABLE_CREDENCIAL = 'PLANO_CREDENCIAL';
const CREDENCIAL = /^plano_ag_[A-Za-z0-9_-]{43}$/;
const LOCALES = new Set(['localhost', '127.0.0.1', '[::1]']);

export interface Configuracion {
  readonly url: string;
  readonly credencial: string;
}

/** Lo que Plano contestó que no: el estado HTTP y su motivo, en sus palabras. */
export class ErrorPlano extends Error {
  readonly estado: number;
  readonly accion: string | undefined;
  // Sin propiedades en el constructor: Node corre este archivo quitándole los tipos, sin compilar.
  constructor(estado: number, mensaje: string, accion?: string) {
    super(mensaje);
    this.estado = estado;
    this.accion = accion;
  }
}

/** La configuración del entorno, o por qué no sirve. Nunca repite el valor de la credencial. */
export function configuracionDe(env: Readonly<Record<string, string | undefined>>): Configuracion {
  const credencial = env[VARIABLE_CREDENCIAL]?.trim() ?? '';
  if (!credencial) throw new ErrorPlano(0, `Falta la credencial del agente en ${VARIABLE_CREDENCIAL}: la da el laboratorio en «Personas y permisos» de cada negocio.`);
  if (!CREDENCIAL.test(credencial)) throw new ErrorPlano(0, `${VARIABLE_CREDENCIAL} no tiene la forma de una credencial de Plano (empieza con plano_ag_).`);
  let u: URL;
  try { u = new URL(env[VARIABLE_URL]?.trim() || 'http://localhost:3000'); } catch { throw new ErrorPlano(0, `${VARIABLE_URL} no es una dirección.`); }
  if (u.protocol !== 'https:' && !(u.protocol === 'http:' && LOCALES.has(u.hostname))) {
    throw new ErrorPlano(0, `${VARIABLE_URL}: fuera de esta máquina la credencial solo viaja por https.`);
  }
  if (u.username || u.password) throw new ErrorPlano(0, `${VARIABLE_URL} no lleva usuario ni contraseña.`);
  return { url: u.origin, credencial };
}

export interface ClientePlano {
  /** Una ruta de `/api/landing-pages`, con su cuerpo JSON si lo lleva. */
  pide<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo?: unknown, esperaMs?: number): Promise<T>;
  /** El negocio de la credencial (el único que ve). */
  negocio(): Promise<{ readonly slug: string; readonly nombre: string }>;
}

export function creaCliente(c: Configuracion, f: typeof fetch = fetch): ClientePlano {
  let suyo: Promise<{ slug: string; nombre: string }> | null = null;
  async function pide<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo?: unknown, esperaMs = 30_000): Promise<T> {
    let r: Response;
    try {
      r = await f(`${c.url}/api/landing-pages${ruta}`, {
        method: metodo, redirect: 'error', signal: AbortSignal.timeout(esperaMs),
        headers: { authorization: `Bearer ${c.credencial}`, accept: 'application/json', ...(cuerpo === undefined ? {} : { 'content-type': 'application/json' }) },
        ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
      });
    } catch (e) {
      const motivo = e instanceof Error && e.name === 'TimeoutError' ? `no contestó en ${Math.round(esperaMs / 1000)} s` : 'no contesta';
      throw new ErrorPlano(0, `Plano ${motivo} en ${c.url}.`);
    }
    const texto = await r.text();
    let datos: unknown = null;
    try { datos = texto ? JSON.parse(texto) : null; } catch { /* no es JSON: se dice abajo */ }
    if (!r.ok) {
      const d = (datos ?? {}) as { error?: unknown; accion?: unknown };
      throw new ErrorPlano(r.status, typeof d.error === 'string' ? d.error : `Plano respondió ${r.status}.`, typeof d.accion === 'string' ? d.accion : undefined);
    }
    if (datos === null) throw new ErrorPlano(r.status, 'Plano respondió algo que no es JSON.');
    return datos as T;
  }
  return {
    pide,
    negocio() {
      suyo ??= pide<{ negocios: { slug: string; nombre: string }[] }>('GET', '').then((p) => {
        const n = p.negocios[0];
        if (!n) throw new ErrorPlano(404, 'Esta credencial no ve ningún negocio.');
        return { slug: n.slug, nombre: n.nombre };
      });
      suyo.catch(() => { suyo = null; });
      return suyo;
    },
  };
}
