/**
 * Los contactos de un negocio en Supabase, por las funciones de `supabase/migrations/20261110100000_lp_contactos.sql`
 * (SECURITY INVOKER: el RLS por membresía aplica siempre). Como el almacén, no importa `@supabase/supabase-js`:
 * recibe cualquier cosa con `rpc`, con el cliente de la SESIÓN del usuario. Con `service_role` el RLS no aplica: las
 * superficies de negocio no lo usan (C7).
 *
 * Quién exporta o borra y cuándo lo pone la base (`auth.uid()`, `now()`): el `autor` que recibe este adaptador se
 * ignora. Lo que vuelve se valida con Zod antes de llegar al panel.
 */
import { z } from 'zod';
import type { ClienteRpc, ErrorRpc } from '../almacen/supabase.js';
import { ErrorContactos, SLUG, UUID, esquemaContacto, esquemaEntrada, type CodigoContactos, type Contactos } from './puerto.js';

const CODIGOS: Readonly<Record<string, CodigoContactos>> = { LP404: 'no-existe', LP403: 'sin-permiso', '42501': 'sin-permiso', '23514': 'invalido', '22P02': 'invalido' };

const aContactos = (funcion: string, e: ErrorRpc) => new ErrorContactos(CODIGOS[e.code ?? ''] ?? 'base', `${funcion}: ${e.message}`);

export function contactosSupabase(cliente: ClienteRpc, inquilino: string): Contactos {
  if (!SLUG.test(inquilino)) throw new ErrorContactos('invalido', 'el negocio no tiene un identificador válido');
  async function llama(funcion: string, args: Record<string, unknown>): Promise<unknown> {
    const { data, error } = await cliente.rpc(funcion, args);
    if (error) throw aContactos(funcion, error);
    return data;
  }
  const lista = (datos: unknown) => z.array(esquemaContacto).parse(datos ?? []);
  return {
    async lista() {
      return lista(await llama('lp_contactos', { p_inquilino: inquilino }));
    },
    async exporta() {
      return lista(await llama('lp_exporta_contactos', { p_inquilino: inquilino }));
    },
    async borra(id) {
      if (!UUID.test(id)) return false;
      return z.boolean().parse(await llama('lp_borra_contacto', { p_inquilino: inquilino, p_contacto: id }));
    },
    async bitacora() {
      return z.array(esquemaEntrada).parse((await llama('lp_bitacora_de_contactos', { p_inquilino: inquilino })) ?? []);
    },
  };
}
