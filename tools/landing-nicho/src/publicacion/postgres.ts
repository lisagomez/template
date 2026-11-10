/**
 * Los dominios y las publicaciones en la base, por las funciones de `lp_publicador_api`
 * (`supabase/migrations/20261110200000_lp_publicacion.sql`). Solo las llama el publicador: el proceso del servidor que
 * vuelve a juzgar el paquete exacto, escribe la carpeta del dominio y responde a Caddy si un dominio tiene certificado.
 *
 * La conexión es la de un usuario de base con login que es miembro de `lp_publicador`: sin `bypassrls`, sin privilegio
 * sobre ninguna tabla y con permiso para ejecutar solo esas funciones. Ese usuario lo crea una persona al abrir el gate
 * de la publicación real, con su contraseña en el entorno del servidor. **Nunca `service_role`** (C7): con él, el RLS no
 * aplica y el publicador podría tocar cualquier tabla.
 *
 * Los autores son ids de `auth.users`: el publicador ya autenticó a la persona con su sesión antes de llamar aquí. No
 * importa un cliente de Postgres: recibe cualquier `Consulta` con la forma de `pg` o de PGlite. Sin
 * `LANDINGS_PUBLICACION_REAL=1` no se construye (`gate-cerrado`).
 */
import { z } from 'zod';
import type { Consulta } from '../contactos/postgres.js';
import {
  ErrorPublicacion, HOSTNAME, SLUG, UUID, VARIABLE_GATE, esquemaDominio, esquemaNuevaPublicacion, esquemaPublicacion, publicacionRealAbierta,
  type CodigoPublicacion, type Dominio, type Dominios, type Publicacion, type PuertoPublicacion,
} from './puerto.js';

export type { Consulta };

/** Lo que dice la base, en el error de la publicación. LP403 distingue por `detail`. */
const CODIGOS: Readonly<Record<string, CodigoPublicacion>> = {
  LP404: 'no-existe', LP409: 'ocupado', LP410: 'ruta-ocupada', LP422: 'rechazada', '42501': 'sin-permiso',
  '23514': 'invalida', '22P02': 'invalida', '23503': 'invalida', '23502': 'invalida', '22001': 'invalida',
};

function aPublicacion(e: unknown): ErrorPublicacion {
  const x = (e ?? {}) as { code?: unknown; message?: unknown; detail?: unknown };
  const codigo = typeof x.code === 'string' ? x.code : '';
  const mensaje = typeof x.message === 'string' ? x.message : 'la base no hizo el cambio';
  if (codigo === 'LP403') return new ErrorPublicacion(x.detail === 'sin-verificar' ? 'sin-verificar' : 'sin-permiso', mensaje);
  return new ErrorPublicacion(CODIGOS[codigo] ?? 'base', mensaje);
}

const valida = (re: RegExp, v: string, que: string) => {
  if (!re.test(v)) throw new ErrorPublicacion('invalida', `${que} no tiene la forma esperada`);
  return v;
};

export function publicacionPostgres(consulta: Consulta, env: Readonly<Record<string, string | undefined>>): PuertoPublicacion {
  if (!publicacionRealAbierta(env)) {
    throw new ErrorPublicacion('gate-cerrado', `publicar en la base exige un servidor contratado, el dominio apuntado y ${VARIABLE_GATE}=1, que pone una persona`);
  }

  /** Una función de `lp_publicador_api`, con sus argumentos tipados en el SQL. */
  async function llama(funcion: string, tipos: readonly string[], args: readonly unknown[]): Promise<unknown> {
    const sql = `select lp_publicador_api.${funcion}(${tipos.map((t, i) => `$${i + 1}::${t}`).join(', ')}) as r`;
    try {
      return (await consulta(sql, args)).rows[0]?.r ?? null;
    } catch (e) {
      throw aPublicacion(e);
    }
  }
  const comoDominio = (r: unknown): Dominio => esquemaDominio.parse(r);
  const comoPublicacion = (r: unknown): Publicacion => esquemaPublicacion.parse(r);

  const dominios = (inquilino: string): Dominios => ({
    async lista() {
      return z.array(esquemaDominio).parse(await llama('dominios', ['text'], [valida(SLUG, inquilino, 'el negocio')]));
    },
    async registra(hostname, autor) {
      const args = [valida(SLUG, inquilino, 'el negocio'), valida(HOSTNAME, hostname, 'el dominio'), valida(UUID, autor, 'el autor')];
      return comoDominio(await llama('registra_dominio', ['text', 'text', 'uuid'], args));
    },
  });

  return {
    dominios,
    async verifica(hostname) {
      return comoDominio(await llama('verifica_dominio', ['text'], [valida(HOSTNAME, hostname, 'el dominio')]));
    },
    async permitido(hostname) {
      if (!HOSTNAME.test(hostname)) return false;
      return (await llama('permitido', ['text'], [hostname])) === true;
    },
    async dominio(hostname) {
      if (!HOSTNAME.test(hostname)) return null;
      const r = await llama('dominio', ['text'], [hostname]);
      return r === null ? null : comoDominio(r);
    },
    async publicaciones(inquilino) {
      return z.array(esquemaPublicacion).parse(await llama('publicaciones', ['text'], [valida(SLUG, inquilino, 'el negocio')]));
    },
    async activas(hostname) {
      if (!HOSTNAME.test(hostname)) return [];
      return z.array(esquemaPublicacion).parse(await llama('activas', ['text'], [hostname]));
    },
    async registra(entrada) {
      const p = esquemaNuevaPublicacion.safeParse(entrada);
      if (!p.success) throw new ErrorPublicacion('invalida', 'la publicación no tiene la forma esperada');
      const n = p.data;
      const args = [n.inquilino, n.dominio, n.ruta, n.landing, n.version, n.huella, JSON.stringify(n.promesas), valida(UUID, n.autor, 'el autor'), n.reemplaza];
      return comoPublicacion(await llama('registra_publicacion', ['text', 'text', 'text', 'uuid', 'int', 'text', 'jsonb', 'uuid', 'boolean'], args));
    },
    async retira(inquilino, id, autor) {
      if (!UUID.test(id)) return null;
      const r = await llama('retira_publicacion', ['text', 'uuid', 'uuid'], [valida(SLUG, inquilino, 'el negocio'), id, valida(UUID, autor, 'el autor')]);
      return r === null ? null : comoPublicacion(r);
    },
  };
}
