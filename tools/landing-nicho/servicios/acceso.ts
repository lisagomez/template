/**
 * Las personas de cada negocio y sus permisos, en la galería: quién soy y qué negocios veo, los miembros de un negocio
 * con lo que puede cada uno y su bitácora, y dar o quitar un permiso. Las reglas son las de la base
 * (`20261112100000_lp_plano_acceso.sql`): aquí solo se traduce su respuesta a HTTP.
 *
 * Solo en el laboratorio, mientras nadie lo sea, la primera persona con sesión puede quedarse como laboratorio
 * (`reclama`). Con Supabase eso no existe: al laboratorio lo da de alta el operador con SQL.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import type { Inquilino } from '../dist/index.js';
import { ErrorAlmacen, PERMISOS, hayLaboratorio, reclamaLaboratorio, type ArchivoDeAcceso, type PuertoAlmacen } from '../dist/almacen/index.js';
import { leeJson, responde } from './http.ts';
import { exige, type Quien } from './quien.ts';

const RUTA = /^\/api\/acceso(?:\/(reclama|[a-z0-9-]{1,64}))?$/;
const persona = z.string().trim().min(1).max(200);
const esquemaCambio = z.union([
  z.strictObject({ accion: z.enum(['otorga', 'retira']), usuario: persona, permiso: z.enum(PERMISOS) }),
  z.strictObject({ accion: z.literal('agrega'), usuario: persona, rol: z.enum(['dueno', 'editor']) }),
]);
const ESTADO: Readonly<Record<string, number>> = { 'sin-permiso': 403, 'no-existe': 404, invalida: 422 };

export interface OpcionesAcceso {
  readonly almacen: PuertoAlmacen;
  readonly negocios: ReadonlyMap<string, Inquilino>;
  /** Solo con el almacén de archivo del laboratorio: deja reclamarlo mientras no haya nadie. */
  readonly archivo?: ArchivoDeAcceso;
  readonly reloj?: () => Date;
}

export interface RutasDeAcceso {
  atiende(req: IncomingMessage, res: ServerResponse, ruta: string, quien: Quien): Promise<boolean>;
}

export function creaAcceso(o: OpcionesAcceso): RutasDeAcceso {
  const reloj = o.reloj ?? (() => new Date());

  async function yo(res: ServerResponse, quien: Quien): Promise<void> {
    const negocios = (await o.almacen.negociosDe(quien.usuario)).filter((n) => o.negocios.has(n));
    const laboratorio = negocios.length ? (await quien.acceso(negocios[0]!)).laboratorio : false;
    responde(res, 200, {
      usuario: quien.usuario, laboratorio, negocios: negocios.map((slug) => ({ slug, nombre: o.negocios.get(slug)!.nombre })),
      // `null`: con Supabase no se reclama; `false`: el laboratorio todavía no tiene a nadie.
      hayLaboratorio: o.archivo ? hayLaboratorio(o.archivo) : null,
    });
  }

  async function reclama(res: ServerResponse, quien: Quien): Promise<void> {
    if (!o.archivo) { responde(res, 404, { error: 'Eso no existe.' }); return; }
    if (!reclamaLaboratorio(o.archivo, quien.usuario, [...o.negocios.keys()], reloj().toISOString())) {
      responde(res, 409, { error: 'El laboratorio ya tiene a alguien: pídele que te dé de alta.' });
      return;
    }
    await yo(res, quien);
  }

  async function negocio(req: IncomingMessage, res: ServerResponse, slug: string, quien: Quien): Promise<void> {
    if (!o.negocios.has(slug)) { responde(res, 404, { error: 'Ese negocio no existe.' }); return; }
    if (!(await exige(res, quien, slug, undefined, 'Ese negocio no existe.'))) return;
    const a = o.almacen.accesos(slug);
    if (req.method === 'POST') {
      const c = esquemaCambio.safeParse(await leeJson(req));
      if (!c.success) { responde(res, 422, { error: 'Di qué cambio, a quién y qué permiso.' }); return; }
      try {
        if (c.data.accion === 'agrega') await a.agrega(quien.usuario, c.data.usuario, c.data.rol);
        else if (c.data.accion === 'otorga') await a.otorga(quien.usuario, c.data.usuario, c.data.permiso);
        else await a.retira(quien.usuario, c.data.usuario, c.data.permiso);
      } catch (e) {
        if (!(e instanceof ErrorAlmacen)) throw e;
        responde(res, ESTADO[e.codigo] ?? 422, { error: e.message });
        return;
      }
    } else if (req.method !== 'GET') { responde(res, 405, { error: 'Método no permitido.' }); return; }
    responde(res, 200, { negocio: o.negocios.get(slug)!.nombre, yo: await a.de(quien.usuario), miembros: await a.miembros(), bitacora: await a.bitacora() });
  }

  return {
    async atiende(req, res, ruta, quien) {
      const m = RUTA.exec(ruta);
      if (!m) return false;
      if (!m[1]) { if (req.method === 'GET') await yo(res, quien); else responde(res, 405, { error: 'Método no permitido.' }); return true; }
      if (m[1] === 'reclama') { if (req.method === 'POST') await reclama(res, quien); else responde(res, 405, { error: 'Método no permitido.' }); return true; }
      await negocio(req, res, m[1], quien);
      return true;
    },
  };
}
