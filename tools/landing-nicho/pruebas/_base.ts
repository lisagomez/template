/**
 * La base de las pruebas de Plano: todas las migraciones `lp_` aplicadas dos veces en un Postgres REAL y efímero (PGlite,
 * en proceso, sin red), con dos clientes sintéticos sembrados, y cómo actuar como cada rol. Lo comparten
 * `acceso-base.ts` y `comentarios-base.ts`.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { almacenSupabase, type ClienteRpc, type PuertoAlmacen } from '../dist/almacen/index.js';
import type { Consulta } from '../dist/contactos/postgres.js';
import { A, ANA, B, BETO, CIRO, LAB } from './_acceso.ts';
import { REPO } from './_ayuda.ts';

export const DIR = join(REPO, 'supabase/migrations');
const MIGRACIONES = readdirSync(DIR).filter((f) => /_lp_.*\.sql$/.test(f)).sort();
const SUPABASE_MINIMO = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;

export const migracion = (f: string) => readFileSync(join(DIR, f), 'utf8');

/** Todas las migraciones `lp_` en orden, dos veces. `reemplazos` cambia el texto de alguna (para sembrar). */
export async function base(reemplazos: Readonly<Record<string, string>> = {}): Promise<PGlite> {
  const sql = MIGRACIONES.map((f) => reemplazos[f] ?? migracion(f)).join('\n');
  const db = new PGlite();
  await db.exec(SUPABASE_MINIMO);
  await db.exec(sql);
  await db.exec(sql);
  await db.exec(`
    insert into auth.users (id) values ('${LAB}'), ('${ANA}'), ('${BETO}'), ('${CIRO}');
    insert into lp_inquilino (slug, nombre) values ('${A}', 'Nogal y Sal'), ('${B}', 'Sonrisa Norte');
    insert into lp_laboratorio (usuario) values ('${LAB}');
    insert into lp_membresia (inquilino, usuario, rol) values ('${A}', '${LAB}', 'dueno'), ('${B}', '${LAB}', 'dueno'),
      ('${A}', '${ANA}', 'dueno'), ('${A}', '${BETO}', 'editor'), ('${B}', '${CIRO}', 'dueno');
  `);
  return db;
}

export type Rol = 'authenticated' | 'anon' | 'lp_revisor' | 'lp_publicador' | 'lp_medios' | 'lp_agente';
type Tx = Parameters<Parameters<PGlite['transaction']>[0]>[0];

export async function comoRol<T>(db: PGlite, rol: Rol, usuario: string | null, f: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${rol}`);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario ?? '']);
    return f(tx);
  });
}

/** Lo que haría PostgREST con el JWT de la persona. */
export function rpc(db: PGlite, rol: Rol, usuario: string | null): ClienteRpc {
  return {
    rpc: async (f, args = {}) => {
      const nombres = Object.keys(args);
      const valores = nombres.map((n) => (args[n] !== null && typeof args[n] === 'object' ? JSON.stringify(args[n]) : args[n]));
      try {
        const r = await comoRol(db, rol, usuario, async (tx) => (await tx.query<{ r: unknown }>(`select public.${f}(${nombres.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as r`, valores)).rows[0]?.r ?? null);
        return { data: r, error: null };
      } catch (e) {
        const x = e as { message?: string; code?: string; detail?: string };
        return { data: null, error: { message: x.message ?? String(e), code: x.code, details: x.detail ?? null } };
      }
    },
  };
}

/** La conexión de un rol dedicado (el revisor, el publicador), con la forma de `pg`. */
export const consulta = (db: PGlite, rol: Rol): Consulta => (sql, params) => comoRol(db, rol, null, async (tx) => tx.query<Record<string, unknown>>(sql, [...params]));

export const almacenDe = (db: PGlite) => (usuario: string): PuertoAlmacen => almacenSupabase(rpc(db, 'authenticated', usuario), { revisor: consulta(db, 'lp_revisor'), agente: consulta(db, 'lp_agente') });

/** El código del error (de la base o del almacén), o `paso` si no falló. */
export async function falla(p: PromiseLike<unknown>): Promise<string> {
  try {
    await p;
    return 'paso';
  } catch (e) {
    const x = e as { code?: string; codigo?: string };
    return x.code ?? x.codigo ?? 'error';
  }
}
