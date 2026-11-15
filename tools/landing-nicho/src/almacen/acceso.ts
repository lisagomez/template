/**
 * Quién puede qué en el laboratorio, en archivo: el mismo contrato y las mismas reglas que
 * `supabase/migrations/20261112100000_lp_plano_acceso.sql`, para que la galería se comporte igual sin una base.
 * Decisiones del laboratorio del 2026-11-12:
 *   · aprobar y publicar los da solo el laboratorio, y los puede dar a alguien del cliente;
 *   · ver contactos lo da el laboratorio o quien ya lo tiene; al laboratorio solo se lo da alguien del cliente;
 *   · cada alta y baja queda en la bitácora.
 *
 * Todo vive en `<raíz>/.acceso.json` y se reescribe entero por renombrado: nunca queda a medias.
 */
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import {
  ErrorAlmacen, SLUG, esquemaMovimientoDePermiso, esquemaPermiso, type Acceso, type Accesos, type Miembro, type MovimientoDePermiso, type Permiso,
} from './puerto.js';

const esquemaEstado = z.strictObject({
  laboratorio: z.array(z.string().min(1)),
  miembros: z.array(z.strictObject({ inquilino: z.string().regex(SLUG), usuario: z.string().min(1), rol: z.enum(['dueno', 'editor']), creado: z.string().min(1) })),
  permisos: z.array(z.strictObject({ inquilino: z.string().regex(SLUG), usuario: z.string().min(1), permiso: esquemaPermiso, por: z.string().nullable(), cuando: z.string().min(1) })),
  bitacora: z.array(esquemaMovimientoDePermiso.extend({ inquilino: z.string().regex(SLUG) })),
});
export type EstadoAcceso = z.output<typeof esquemaEstado>;

const VACIO: EstadoAcceso = { laboratorio: [], miembros: [], permisos: [], bitacora: [] };

const esMiembro = (e: EstadoAcceso, inquilino: string, usuario: string) => e.miembros.some((m) => m.inquilino === inquilino && m.usuario === usuario);
const tiene = (e: EstadoAcceso, inquilino: string, usuario: string, permiso: Permiso) =>
  e.permisos.some((p) => p.inquilino === inquilino && p.usuario === usuario && p.permiso === permiso);
const esLab = (e: EstadoAcceso, usuario: string) => e.laboratorio.includes(usuario);

/** `lp_privado.lp_puede_otorgar`, en TypeScript. */
export function puedeOtorgar(e: EstadoAcceso, inquilino: string, por: string, usuario: string, permiso: Permiso): boolean {
  if (!esMiembro(e, inquilino, por)) return false;
  if (permiso !== 've_contactos') return esLab(e, por);
  if (esLab(e, usuario)) return !esLab(e, por) && tiene(e, inquilino, por, 've_contactos');
  return esLab(e, por) || tiene(e, inquilino, por, 've_contactos');
}

/** `lp_privado.lp_puede_retirar`, en TypeScript. */
export function puedeRetirar(e: EstadoAcceso, inquilino: string, por: string, usuario: string, permiso: Permiso): boolean {
  if (!esMiembro(e, inquilino, por)) return false;
  if (esLab(e, por)) return permiso !== 've_contactos' || !esLab(e, usuario) || usuario === por;
  return permiso === 've_contactos' && tiene(e, inquilino, por, 've_contactos');
}

export function accesoDe(e: EstadoAcceso, inquilino: string, usuario: string): Acceso {
  const permisos = e.permisos.filter((p) => p.inquilino === inquilino && p.usuario === usuario).map((p) => p.permiso).sort();
  return { usuario, miembro: esMiembro(e, inquilino, usuario), laboratorio: esLab(e, usuario), permisos };
}

function miembrosDe(e: EstadoAcceso, inquilino: string): Miembro[] {
  return e.miembros.filter((m) => m.inquilino === inquilino).sort((a, b) => a.creado.localeCompare(b.creado) || a.usuario.localeCompare(b.usuario))
    .map((m) => ({ usuario: m.usuario, rol: m.rol, laboratorio: esLab(e, m.usuario), permisos: accesoDe(e, inquilino, m.usuario).permisos }));
}

export interface ArchivoDeAcceso {
  lee(): EstadoAcceso;
  cambia(f: (e: EstadoAcceso) => EstadoAcceso): EstadoAcceso;
}

export function archivoDeAcceso(raiz: string): ArchivoDeAcceso {
  const archivo = join(raiz, '.acceso.json');
  const lee = (): EstadoAcceso => (existsSync(archivo) ? esquemaEstado.parse(JSON.parse(readFileSync(archivo, 'utf8'))) : VACIO);
  return {
    lee,
    cambia(f) {
      const nuevo = esquemaEstado.parse(f(lee()));
      mkdirSync(dirname(archivo), { recursive: true });
      const temporal = `${archivo}.${randomUUID()}`;
      writeFileSync(temporal, JSON.stringify(nuevo, null, 1), { mode: 0o600 });
      renameSync(temporal, archivo);
      return nuevo;
    },
  };
}

export function accesosArchivo(a: ArchivoDeAcceso, inquilino: string, reloj: () => Date = () => new Date()): Accesos {
  if (!SLUG.test(inquilino)) throw new ErrorAlmacen('invalida', 'el negocio no tiene un identificador válido');
  const permiso = (p: Permiso) => esquemaPermiso.parse(p);
  return {
    async de(usuario) { return accesoDe(a.lee(), inquilino, usuario); },
    async miembros() { return miembrosDe(a.lee(), inquilino); },
    async agrega(por, usuario, rol) {
      const e = a.lee();
      if (!esLab(e, por) || !esMiembro(e, inquilino, por)) throw new ErrorAlmacen('sin-permiso', 'solo el laboratorio da de alta a una persona');
      if (esMiembro(e, inquilino, usuario)) return miembrosDe(e, inquilino);
      return miembrosDe(a.cambia((x) => ({ ...x, miembros: [...x.miembros, { inquilino, usuario, rol, creado: reloj().toISOString() }] })), inquilino);
    },
    async otorga(por, usuario, p) {
      const e = a.lee();
      if (tiene(e, inquilino, usuario, permiso(p))) return miembrosDe(e, inquilino);
      if (!esMiembro(e, inquilino, usuario)) throw new ErrorAlmacen('no-existe', 'esa persona no es de este negocio');
      if (!puedeOtorgar(e, inquilino, por, usuario, p)) throw new ErrorAlmacen('sin-permiso', 'no puedes dar ese permiso');
      const cuando = reloj().toISOString();
      return miembrosDe(a.cambia((x) => ({
        ...x, permisos: [...x.permisos, { inquilino, usuario, permiso: p, por, cuando }], bitacora: [...x.bitacora, { inquilino, usuario, permiso: p, accion: 'otorga', por, cuando }],
      })), inquilino);
    },
    async retira(por, usuario, p) {
      const e = a.lee();
      if (!tiene(e, inquilino, usuario, permiso(p))) return miembrosDe(e, inquilino);
      if (!puedeRetirar(e, inquilino, por, usuario, p)) throw new ErrorAlmacen('sin-permiso', 'no puedes quitar ese permiso');
      const cuando = reloj().toISOString();
      return miembrosDe(a.cambia((x) => ({
        ...x, permisos: x.permisos.filter((q) => !(q.inquilino === inquilino && q.usuario === usuario && q.permiso === p)),
        bitacora: [...x.bitacora, { inquilino, usuario, permiso: p, accion: 'retira', por, cuando }],
      })), inquilino);
    },
    async bitacora(): Promise<MovimientoDePermiso[]> {
      return a.lee().bitacora.filter((b) => b.inquilino === inquilino).reverse()
        .map((b) => ({ usuario: b.usuario, permiso: b.permiso, accion: b.accion, por: b.por, cuando: b.cuando }));
    },
  };
}

/**
 * Solo en el laboratorio, y solo mientras no haya nadie de él: la primera persona con sesión que lo pide queda como
 * laboratorio, miembro de los negocios dados y con aprobar y publicar en cada uno. Ver contactos no: ese se lo da
 * alguien del cliente. Queda en la bitácora. En Supabase no existe: el laboratorio lo da de alta el operador con SQL.
 */
export function reclamaLaboratorio(a: ArchivoDeAcceso, usuario: string, negocios: readonly string[], cuando: string): boolean {
  if (a.lee().laboratorio.length > 0) return false;
  a.cambia((x) => {
    if (x.laboratorio.length > 0) return x;
    const nuevos = negocios.filter((n) => !esMiembro(x, n, usuario));
    const permisos = negocios.flatMap((inquilino) => (['aprueba', 'publica'] as const).filter((p) => !tiene(x, inquilino, usuario, p)).map((permiso) => ({ inquilino, usuario, permiso, por: usuario, cuando })));
    return {
      laboratorio: [usuario],
      miembros: [...x.miembros, ...nuevos.map((inquilino) => ({ inquilino, usuario, rol: 'dueno' as const, creado: cuando }))],
      permisos: [...x.permisos, ...permisos],
      bitacora: [...x.bitacora, ...permisos.map((p) => ({ ...p, accion: 'otorga' as const }))],
    };
  });
  return a.lee().laboratorio.includes(usuario);
}

export const hayLaboratorio = (a: ArchivoDeAcceso) => a.lee().laboratorio.length > 0;
