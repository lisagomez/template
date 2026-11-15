/**
 * Los servicios externos del video de un negocio en la galería (spec 016, fase 7b, RF-79 y RF-86 a RF-89).
 *
 *   GET  /api/externos/<negocio>             los tres, con qué sale y a quién, quién los encendió, el gasto del mes y la
 *                                            bitácora; y qué puede hacer quien pregunta
 *   POST /api/externos/<negocio>/<servicio>  { accion: 'enciende', opciones, personas } · { accion: 'apaga' } ·
 *                                            { accion: 'tope', topeUsdMes }
 *
 * Lo enciende una persona del cliente con permiso de aprobar; lo apaga ella o el laboratorio; el tope lo fija el
 * laboratorio. Las reglas las aplica el almacén (la base, con su RLS y sus disparadores); aquí solo se dice quién puede
 * para la pantalla. Un agente no enciende, ni apaga, ni fija nada. El gasto lo sabe el proceso de medios, que es el que
 * tiene las llaves; sin él, se dice.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import { FICHAS_EXTERNAS, type EstadoServicio, type MediosExternos } from '../../plano-video/dist/index.js';
import { ErrorAlmacen, PERSONAS_EN_IMAGEN, SERVICIOS_EXTERNOS, esquemaOpcionesDeServicio, type PuertoAlmacen, type ServicioExterno } from '../dist/almacen/index.js';
import { leeJson, responde } from './http.ts';
import { exige, type Quien } from './quien.ts';

const RUTA = /^\/api\/externos\/([a-z0-9-]{1,64})(?:\/(elevenlabs|openai-imagenes|heygen))?$/;

const esquemaCambio = z.discriminatedUnion('accion', [
  z.strictObject({ accion: z.literal('enciende'), opciones: esquemaOpcionesDeServicio, personas: z.enum(PERSONAS_EN_IMAGEN) }),
  z.strictObject({ accion: z.literal('apaga') }),
  z.strictObject({ accion: z.literal('tope'), topeUsdMes: z.number().positive().max(1000).nullable() }),
]);

export interface OpcionesExternos {
  readonly almacen: PuertoAlmacen;
  readonly negocios: ReadonlySet<string> | ReadonlyMap<string, unknown>;
  /** El proceso de medios. Sin él, la pantalla dice que no hay con qué usar los servicios. */
  readonly medios?: MediosExternos | null;
  readonly reloj?: () => Date;
}

export function creaExternos(o: OpcionesExternos) {
  const reloj = o.reloj ?? (() => new Date());

  async function lista(res: ServerResponse, slug: string, quien: Quien): Promise<void> {
    const a = await quien.acceso(slug);
    const [servicios, bitacora] = await Promise.all([o.almacen.servicios(slug).lista(), o.almacen.servicios(slug).bitacora()]);
    let estado: readonly EstadoServicio[] | null = null;
    if (o.medios) estado = await o.medios.estado(slug).catch(() => null);
    const aprueba = a.permisos.includes('aprueba');
    responde(res, 200, {
      medios: estado !== null,
      puede: { enciende: !quien.agente && !a.laboratorio && aprueba, apaga: !quien.agente && (a.laboratorio || aprueba), tope: !quien.agente && a.laboratorio },
      servicios: servicios.map((s) => {
        const f = FICHAS_EXTERNAS.find((x) => x.id === s.servicio)!;
        const e = estado?.find((x) => x.servicio === s.servicio) ?? null;
        return {
          ...s, nombre: f.nombre, estacion: f.estacion, sale: f.sale, aQuien: f.aQuien, sinEl: f.sinEl,
          disponible: e?.disponible ?? false, topeEfectivoUsdMes: e?.topeUsdMes ?? null, gastadoUsdMes: e?.gastadoUsdMes ?? null, aviso: e?.aviso ?? null,
        };
      }),
      bitacora: bitacora.slice(0, 50),
    });
  }

  async function cambia(req: IncomingMessage, res: ServerResponse, slug: string, servicio: ServicioExterno, quien: Quien): Promise<void> {
    if (quien.agente) { responde(res, 403, { error: 'Encender o apagar un servicio externo lo hace una persona.' }); return; }
    const c = esquemaCambio.safeParse(await leeJson(req).catch(() => null));
    if (!c.success) { responde(res, 400, { error: 'Ese cambio no tiene la forma esperada.' }); return; }
    const s = o.almacen.servicios(slug);
    const cuando = reloj().toISOString();
    try {
      const d = c.data;
      const r = d.accion === 'enciende' ? await s.enciende(servicio, d.opciones, d.personas, quien.usuario, cuando)
        : d.accion === 'apaga' ? await s.apaga(servicio, quien.usuario, cuando)
          : await s.fijaTope(servicio, d.topeUsdMes, quien.usuario, cuando);
      responde(res, 200, r);
    } catch (e) {
      if (!(e instanceof ErrorAlmacen)) throw e;
      responde(res, e.codigo === 'sin-permiso' ? 403 : e.codigo === 'invalida' ? 422 : 409, { error: e.message });
    }
  }

  return {
    async atiende(req: IncomingMessage, res: ServerResponse, ruta: string, quien: Quien): Promise<boolean> {
      const m = RUTA.exec(ruta);
      if (!m) return false;
      const [, slug, servicio] = m as unknown as [string, string, ServicioExterno | undefined];
      if (!o.negocios.has(slug)) { responde(res, 404, { error: 'Ese negocio no existe.' }); return true; }
      if (!(await exige(res, quien, slug, undefined, 'Ese negocio no existe.'))) return true;
      const metodo = req.method ?? 'GET';
      if (!servicio && metodo === 'GET') await lista(res, slug, quien);
      else if (servicio && (SERVICIOS_EXTERNOS as readonly string[]).includes(servicio) && metodo === 'POST') await cambia(req, res, slug, servicio, quien);
      else responde(res, 405, { error: 'Método no permitido.' });
      return true;
    },
  };
}
