/**
 * Los servicios externos de cada negocio en archivo (fase 7b): el mismo contrato y las mismas reglas que
 * `supabase/migrations/20261113200000_lp_plano_servicios.sql`. Viven en `<raíz>/.externos.json`, que se reescribe entero
 * por renombrado. Quién es del laboratorio, quién es miembro y quién tiene `aprueba` se lee de `.acceso.json`.
 *
 * El proceso de medios (el que tiene las llaves) lee este mismo archivo para saber qué está encendido: `permisosDeArchivo`.
 */
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import type { ArchivoDeAcceso, EstadoAcceso } from './acceso.js';
import {
  ErrorAlmacen, PERSONAS_EN_IMAGEN, SERVICIOS_EXTERNOS, SLUG, esquemaOpcionesDeServicio, faltaAlEncender,
  type MovimientoDeServicio, type OpcionesDeServicio, type PersonasEnImagen, type ServicioDelNegocio, type ServicioExterno, type ServiciosExternos,
} from './puerto.js';

const esquemaServicio = z.strictObject({
  inquilino: z.string().regex(SLUG), servicio: z.enum(SERVICIOS_EXTERNOS), encendido: z.boolean(), opciones: esquemaOpcionesDeServicio,
  personas: z.enum(PERSONAS_EN_IMAGEN), encendidoPor: z.string().min(1).nullable(), cuando: z.string().min(1).nullable(), topeUsdMes: z.number().positive().max(1000).nullable(),
});
const esquemaMovimiento = z.strictObject({
  inquilino: z.string().regex(SLUG), servicio: z.enum(SERVICIOS_EXTERNOS), accion: z.enum(['enciende', 'apaga', 'tope']),
  por: z.string().min(1).nullable(), cuando: z.string().min(1), topeUsdMes: z.number().positive().nullable().optional(),
});
const esquemaEstado = z.strictObject({ servicios: z.array(esquemaServicio), bitacora: z.array(esquemaMovimiento) });
type Estado = z.output<typeof esquemaEstado>;

const esMiembro = (e: EstadoAcceso, inquilino: string, u: string) => e.miembros.some((m) => m.inquilino === inquilino && m.usuario === u);
const esLab = (e: EstadoAcceso, u: string) => e.laboratorio.includes(u);
const aprueba = (e: EstadoAcceso, inquilino: string, u: string) => e.permisos.some((p) => p.inquilino === inquilino && p.usuario === u && p.permiso === 'aprueba');

/** RF-86: lo enciende una persona del cliente con permiso de aprobar; el laboratorio, no. */
export const puedeEncender = (e: EstadoAcceso, inquilino: string, por: string) => esMiembro(e, inquilino, por) && !esLab(e, por) && aprueba(e, inquilino, por);
/** RF-87: lo apaga alguien del cliente con permiso de aprobar o el laboratorio. */
export const puedeApagar = (e: EstadoAcceso, inquilino: string, por: string) => esMiembro(e, inquilino, por) && (esLab(e, por) || aprueba(e, inquilino, por));
/** El tope lo fija el laboratorio, que paga las llaves. */
export const puedeFijarTope = (e: EstadoAcceso, inquilino: string, por: string) => esMiembro(e, inquilino, por) && esLab(e, por);

const apagado = (servicio: ServicioExterno): ServicioDelNegocio => ({ servicio, encendido: false, opciones: {}, personas: 'ninguna', encendidoPor: null, cuando: null, topeUsdMes: null });

function archivoDeServicios(raiz: string) {
  const archivo = join(raiz, '.externos.json');
  const lee = (): Estado => (existsSync(archivo) ? esquemaEstado.parse(JSON.parse(readFileSync(archivo, 'utf8'))) : { servicios: [], bitacora: [] });
  const cambia = (f: (e: Estado) => Estado) => {
    const nuevo = esquemaEstado.parse(f(lee()));
    mkdirSync(dirname(archivo), { recursive: true });
    const temporal = `${archivo}.${randomUUID()}`;
    writeFileSync(temporal, JSON.stringify(nuevo, null, 1), { mode: 0o600 });
    renameSync(temporal, archivo);
    return nuevo;
  };
  return { lee, cambia };
}

const deNegocio = (e: Estado, inquilino: string, servicio: ServicioExterno): ServicioDelNegocio => {
  const x = e.servicios.find((s) => s.inquilino === inquilino && s.servicio === servicio);
  if (!x) return apagado(servicio);
  return { servicio: x.servicio, encendido: x.encendido, opciones: x.opciones, personas: x.personas, encendidoPor: x.encendidoPor, cuando: x.cuando, topeUsdMes: x.topeUsdMes };
};

export function serviciosArchivo(raiz: string, acceso: ArchivoDeAcceso, inquilino: string): ServiciosExternos {
  if (!SLUG.test(inquilino)) throw new ErrorAlmacen('invalida', 'el negocio no tiene un identificador válido');
  const a = archivoDeServicios(raiz);
  const servicio = (s: string) => z.enum(SERVICIOS_EXTERNOS).parse(s);
  const guarda = (s: ServicioDelNegocio, m: MovimientoDeServicio) => deNegocio(a.cambia((e) => ({
    servicios: [...e.servicios.filter((x) => !(x.inquilino === inquilino && x.servicio === s.servicio)), { inquilino, ...s }],
    bitacora: [...e.bitacora, { inquilino, ...m }],
  })), inquilino, s.servicio);
  return {
    async lista() { const e = a.lee(); return SERVICIOS_EXTERNOS.map((s) => deNegocio(e, inquilino, s)); },
    async bitacora() { return a.lee().bitacora.filter((b) => b.inquilino === inquilino).reverse().map((b) => ({ servicio: b.servicio, accion: b.accion, por: b.por, cuando: b.cuando, ...(b.topeUsdMes !== undefined ? { topeUsdMes: b.topeUsdMes } : {}) })); },
    async enciende(s, opciones: OpcionesDeServicio, personas: PersonasEnImagen, por, cuando) {
      const id = servicio(s);
      if (!puedeEncender(acceso.lee(), inquilino, por)) throw new ErrorAlmacen('sin-permiso', 'lo enciende una persona del negocio con permiso de aprobar');
      const o = esquemaOpcionesDeServicio.parse(opciones);
      const falta = faltaAlEncender(id, o);
      if (falta) throw new ErrorAlmacen('invalida', falta);
      const antes = deNegocio(a.lee(), inquilino, id);
      return guarda({ ...antes, encendido: true, opciones: o, personas: z.enum(PERSONAS_EN_IMAGEN).parse(personas), encendidoPor: por, cuando }, { servicio: id, accion: 'enciende', por, cuando });
    },
    async apaga(s, por, cuando) {
      const id = servicio(s);
      if (!puedeApagar(acceso.lee(), inquilino, por)) throw new ErrorAlmacen('sin-permiso', 'lo apaga una persona del negocio con permiso de aprobar, o el laboratorio');
      const antes = deNegocio(a.lee(), inquilino, id);
      if (!antes.encendido) return antes;
      return guarda({ ...antes, encendido: false }, { servicio: id, accion: 'apaga', por, cuando });
    },
    async fijaTope(s, topeUsdMes, por, cuando) {
      const id = servicio(s);
      if (!puedeFijarTope(acceso.lee(), inquilino, por)) throw new ErrorAlmacen('sin-permiso', 'el tope lo fija el laboratorio');
      const tope = topeUsdMes === null ? null : z.number().positive().max(1000).parse(topeUsdMes);
      const antes = deNegocio(a.lee(), inquilino, id);
      return guarda({ ...antes, topeUsdMes: tope }, { servicio: id, accion: 'tope', por, cuando, topeUsdMes: tope });
    },
  };
}

/** Lo que lee el proceso de medios: qué está encendido en cada negocio, con lo elegido y su tope. Solo lectura. */
export function permisosDeArchivo(raiz: string) {
  const a = archivoDeServicios(raiz);
  return {
    registros(inquilino: string) {
      if (!SLUG.test(inquilino)) return Promise.resolve([]);
      const e = a.lee();
      return Promise.resolve(SERVICIOS_EXTERNOS.map((s) => {
        const x = deNegocio(e, inquilino, s);
        return { servicio: s, encendido: x.encendido, opciones: x.opciones, topeUsdMes: x.topeUsdMes };
      }));
    },
  };
}
