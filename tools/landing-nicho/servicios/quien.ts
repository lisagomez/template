/**
 * Quién pide algo en la galería: la persona que firmó la app (spec 016, RF-1) y lo que puede en cada negocio, leído del
 * almacén. Lo de otro negocio responde como si no existiera (404, RF-3); lo del propio sin el permiso, 403 con quién lo da.
 */
import type { ServerResponse } from 'node:http';
import type { Acceso, Permiso, PuertoAlmacen } from '../dist/almacen/index.js';
import { responde } from './http.ts';

export interface Quien {
  readonly usuario: string;
  /** Un agente (la fase 8) y no una persona: no cierra comentarios, no aprueba ni publica. */
  readonly agente?: boolean;
  acceso(inquilino: string): Promise<Acceso>;
}

/** Lo que puede, leído una vez por petición y por negocio. */
export function quienDe(almacen: PuertoAlmacen, usuario: string): Quien {
  const leidos = new Map<string, Promise<Acceso>>();
  return {
    usuario,
    acceso(inquilino) {
      const hecho = leidos.get(inquilino) ?? almacen.accesos(inquilino).de(usuario);
      leidos.set(inquilino, hecho);
      return hecho;
    },
  };
}

const QUIEN_LO_DA: Readonly<Record<Permiso, string>> = {
  aprueba: 'No tienes el permiso de aprobar en este negocio. Lo da el laboratorio.',
  publica: 'No tienes el permiso de publicar en este negocio. Lo da el laboratorio.',
  ve_contactos: 'No tienes el permiso de ver los contactos de este negocio. Te lo da alguien del negocio que ya lo tiene.',
};

/** Sigue solo si es miembro del negocio y, si se pide, tiene el permiso. Si no, ya respondió. */
export async function exige(res: ServerResponse, quien: Quien, inquilino: string, permiso?: Permiso, noExiste = 'Eso no existe.'): Promise<boolean> {
  const a = await quien.acceso(inquilino);
  if (!a.miembro) { responde(res, 404, { error: noExiste }); return false; }
  if (permiso && !a.permisos.includes(permiso)) { responde(res, 403, { error: QUIEN_LO_DA[permiso], falta: permiso }); return false; }
  return true;
}
