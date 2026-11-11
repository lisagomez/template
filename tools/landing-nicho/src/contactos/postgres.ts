/**
 * La recepción en la base: guarda un envío por `lp_recepcion.recibe_envio` (`supabase/migrations/
 * 20261110100000_lp_contactos.sql`), que valida la landing y su aprobación, aplica el tope por landing al día y no
 * devuelve nada de la persona.
 *
 * La conexión es la de un usuario de base con login que es miembro de `lp_formulario`: sin `bypassrls`, sin privilegio
 * sobre ninguna tabla y con permiso para ejecutar solo esa función. Ese usuario lo crea una persona al abrir el gate
 * de la captura real, con su contraseña en el entorno del servidor. **Nunca `service_role`** (C7): con él, el RLS no
 * aplica y la ruta pública podría leer todo.
 *
 * No importa un cliente de Postgres: recibe cualquier `Consulta` con la forma de `pg` (`pool.query(sql, params)`) o de
 * PGlite. Sin `LANDINGS_CAPTURA_REAL=1` no se construye (`gate-cerrado`).
 */
import { z } from 'zod';
import { exigeCapturaReal } from './gate.js';
import { ErrorContactos, esquemaEnvio, type CodigoContactos, type Recepcion, type Recibido } from './puerto.js';

export type Consulta = (sql: string, params: readonly unknown[]) => Promise<{ readonly rows: readonly Record<string, unknown>[] }>;

/** Lo que dice la base, en el error de los contactos. */
const CODIGOS: Readonly<Record<string, CodigoContactos>> = {
  LP404: 'no-existe', LP403: 'sin-permiso', '42501': 'sin-permiso', '23514': 'invalido', '22P02': 'invalido', '22001': 'invalido', '23502': 'invalido',
};

const SQL = 'select lp_recepcion.recibe_envio($1::text, $2::uuid, $3::int, $4::jsonb, $5::text, $6::jsonb, $7::text, $8::text) as r';
const esquemaRecibido = z.enum(['guardado', 'tope']);

function aContactos(e: unknown): ErrorContactos {
  const codigo = (e as { code?: unknown } | null)?.code;
  const mensaje = (e as { message?: unknown } | null)?.message;
  return new ErrorContactos(CODIGOS[typeof codigo === 'string' ? codigo : ''] ?? 'base', typeof mensaje === 'string' ? mensaje : 'la base no guardó el envío');
}

export function recepcionPostgres(consulta: Consulta, env: Readonly<Record<string, string | undefined>>): Recepcion {
  exigeCapturaReal(env);
  return {
    async recibe(entrada): Promise<Recibido> {
      const p = esquemaEnvio.safeParse(entrada);
      if (!p.success) throw new ErrorContactos('invalido', 'el envío no tiene la forma esperada');
      const e = p.data;
      let filas: readonly Record<string, unknown>[];
      try {
        // La hora la pone la base: `cuando` no viaja.
        filas = (await consulta(SQL, [e.inquilino, e.landing, e.version, JSON.stringify(e.datos), e.clave, JSON.stringify(e.utm), e.aviso, e.finalidad])).rows;
      } catch (x) {
        throw aContactos(x);
      }
      const r = esquemaRecibido.safeParse(filas[0]?.r);
      if (!r.success) throw new ErrorContactos('base', 'la base respondió algo que no es «guardado» ni «tope»');
      return r.data;
    },
  };
}
