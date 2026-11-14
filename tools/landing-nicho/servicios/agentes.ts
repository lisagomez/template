/**
 * Las credenciales de los agentes de un negocio, en la galería (fase 8). Decisión del laboratorio del 2026-11-14:
 *   · **la da solo el laboratorio**, para un solo negocio: el secreto se genera aquí, se muestra una vez en la respuesta
 *     y no se guarda (el almacén recibe su huella);
 *   · **la revoca, al instante,** el laboratorio o una persona del negocio con permiso de aprobar;
 *   · **el negocio ve la bitácora** de lo que hizo cada agente, también lo rechazado.
 * Lo ve cualquier persona miembro del negocio. Un agente no llega aquí (la entrada lo cierra) y, si llegara, 403.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import type { Inquilino } from '../dist/index.js';
import { ErrorAlmacen, UUID, type PuertoAlmacen } from '../dist/almacen/index.js';
import { nuevaCredencial } from '../dist/sesion/index.js';
import { leeJson, responde } from './http.ts';
import { exige, type Quien } from './quien.ts';

const RUTA = /^\/api\/agentes\/([a-z0-9-]{1,64})$/;
const esquemaCambio = z.union([
  z.strictObject({ accion: z.literal('emite'), nombre: z.string().max(200) }),
  z.strictObject({ accion: z.literal('revoca'), credencial: z.string().regex(UUID) }),
]);
const ESTADO: Readonly<Record<string, number>> = { 'sin-permiso': 403, 'no-existe': 404, invalida: 422 };
/** Lo que se muestra de la bitácora: lo último. Lo anterior sigue guardado. */
const MOSTRADAS = 200;

export interface OpcionesAgentes {
  readonly almacen: PuertoAlmacen;
  readonly negocios: ReadonlyMap<string, Inquilino>;
  readonly reloj?: () => Date;
}

export interface RutasDeAgentes {
  atiende(req: IncomingMessage, res: ServerResponse, ruta: string, quien: Quien): Promise<boolean>;
}

export function creaAgentes(o: OpcionesAgentes): RutasDeAgentes {
  const reloj = o.reloj ?? (() => new Date());

  async function vista(slug: string, quien: Quien) {
    const a = await quien.acceso(slug);
    const ag = o.almacen.agentes(slug);
    return {
      negocio: o.negocios.get(slug)!.nombre,
      puede: { emite: a.laboratorio, revoca: a.laboratorio || a.permisos.includes('aprueba') },
      credenciales: await ag.lista(),
      bitacora: (await ag.bitacora()).slice(0, MOSTRADAS),
    };
  }

  async function cambia(req: IncomingMessage, res: ServerResponse, slug: string, quien: Quien): Promise<void> {
    const c = esquemaCambio.safeParse(await leeJson(req));
    if (!c.success) { responde(res, 422, { error: 'Di si das una credencial (con su nombre) o cuál revocas.' }); return; }
    const ag = o.almacen.agentes(slug);
    try {
      if (c.data.accion === 'emite') {
        const { secreto, huella } = nuevaCredencial();
        const credencial = await ag.emite(c.data.nombre, huella, quien.usuario, reloj().toISOString());
        // El secreto sale una sola vez, en esta respuesta, y nunca se guarda en caché.
        res.setHeader('cache-control', 'no-store');
        responde(res, 201, { ...(await vista(slug, quien)), nueva: { credencial, secreto } });
        return;
      }
      await ag.revoca(c.data.credencial, quien.usuario, reloj().toISOString());
    } catch (e) {
      if (!(e instanceof ErrorAlmacen)) throw e;
      responde(res, ESTADO[e.codigo] ?? 422, { error: e.message });
      return;
    }
    responde(res, 200, await vista(slug, quien));
  }

  return {
    async atiende(req, res, ruta, quien) {
      const m = RUTA.exec(ruta);
      if (!m) return false;
      const slug = m[1]!;
      if (quien.agente) { responde(res, 403, { error: 'Las credenciales de los agentes las da y las revoca una persona.' }); return true; }
      if (!o.negocios.has(slug)) { responde(res, 404, { error: 'Ese negocio no existe.' }); return true; }
      if (!(await exige(res, quien, slug, undefined, 'Ese negocio no existe.'))) return true;
      if (req.method === 'GET') responde(res, 200, await vista(slug, quien));
      else if (req.method === 'POST') await cambia(req, res, slug, quien);
      else responde(res, 405, { error: 'Método no permitido.' });
      return true;
    },
  };
}
