/**
 * Los contactos en la base: la migración de la fase 8 actuando como cada rol en un Postgres REAL y efímero (PGlite, en
 * proceso, sin red), aplicada dos veces sobre las de las fases 2 a 5. Se prueba el caso malo: el gate cerrado, el rol de
 * internet que no lee nada, una versión sin aprobar, otro negocio, el tope del día, constancias que nadie edita, el
 * borrado que deja su lápida sin datos personales y la retención. Nada de esto toca una base real.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import type { ClienteRpc } from '../dist/almacen/index.js';
import { ErrorContactos, type Envio } from '../dist/contactos/puerto.js';
import { contactosSupabase } from '../dist/contactos/supabase.js';
import { recepcionPostgres, type Consulta } from '../dist/contactos/postgres.js';
import { REPO } from './_ayuda.ts';

const MIGRACIONES = ['20261109100000_lp_landings.sql', '20261109200000_lp_bloques.sql', '20261109300000_lp_aprobaciones.sql', '20261110100000_lp_contactos.sql'];
const SQL = MIGRACIONES.map((f) => readFileSync(join(REPO, 'supabase/migrations', f), 'utf8')).join('\n');
const SUPABASE_MINIMO = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`;
const ANA = '10000000-0000-4000-8000-0000000000a1';
const BETO = '10000000-0000-4000-8000-0000000000b1';
const TURNO = '20000000-0000-4000-8000-0000000000a1';
const NOGAL = '20000000-0000-4000-8000-0000000000b1';
const ABIERTO = { LANDINGS_CAPTURA_REAL: '1' };
const TABLAS = ['lp_contacto', 'lp_envio', 'lp_consentimiento', 'lp_borrado', 'lp_bitacora_contactos'];

/** Dos negocios con un miembro cada uno, y una landing por negocio: la versión 1 aprobada y la 2 sin aprobar. */
async function base(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_MINIMO);
  await db.exec(SQL);
  await db.exec(SQL);
  const landing = (id: string, slug: string) => `
    insert into lp_landing (id, inquilino, ruta, titulo) values ('${id}', '${slug}', '/', 'Madre');
    insert into lp_version (landing, numero, especificacion, movimiento) values ('${id}', 1, '{"inquilino":"${slug}"}', '{"op":"inicio"}');
    insert into lp_aprobacion (landing, version, huella, gates) values ('${id}', 1, repeat('a', 64), 27);
    insert into lp_version (landing, numero, especificacion, movimiento) values ('${id}', 2, '{"inquilino":"${slug}"}', '{"op":"inicio"}');`;
  await db.exec(`
    insert into auth.users (id) values ('${ANA}'), ('${BETO}');
    insert into lp_inquilino (slug, nombre) values ('turno-25', 'Turno 25'), ('nogal-y-sal', 'Nogal y Sal');
    insert into lp_membresia (inquilino, usuario, rol) values ('turno-25', '${ANA}', 'editor'), ('nogal-y-sal', '${BETO}', 'dueno');
    ${landing(TURNO, 'turno-25')} ${landing(NOGAL, 'nogal-y-sal')}
  `);
  return db;
}

type Rol = 'authenticated' | 'anon' | 'lp_formulario';

/** SQL directo como un rol, en una transacción: lo que intentaría alguien con esa conexión o con su sesión. */
async function sqlComo(db: PGlite, rol: Rol, usuario: string | null, sql: string) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${rol}`);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario ?? '']);
    return tx.query<Record<string, unknown>>(sql);
  });
}

/** La conexión de la ruta pública: un usuario miembro de `lp_formulario`, y nada más. */
const comoFormulario = (db: PGlite): Consulta => (sql, params) =>
  db.transaction(async (tx) => {
    await tx.exec('set local role lp_formulario');
    return tx.query<Record<string, unknown>>(sql, [...params]);
  });

/** Lo que haría PostgREST con el JWT del usuario: su rol y su `sub`, en una transacción. */
function como(db: PGlite, rol: Rol, usuario: string | null): ClienteRpc {
  return {
    rpc: async (f, args = {}) => {
      const nombres = Object.keys(args);
      try {
        const r = await db.transaction(async (tx) => {
          await tx.exec(`set local role ${rol}`);
          await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario ?? '']);
          return (await tx.query<{ r: unknown }>(`select public.${f}(${nombres.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as r`, nombres.map((n) => args[n]))).rows[0]?.r ?? null;
        });
        return { data: r, error: null };
      } catch (e) {
        const x = e as { message?: string; code?: string; detail?: string };
        return { data: null, error: { message: x.message ?? String(e), code: x.code, details: x.detail ?? null } };
      }
    },
  };
}

const envio = (o: Partial<Envio> = {}): Envio => ({
  inquilino: 'turno-25', landing: TURNO, version: 1,
  datos: { nombre: 'Ana Prueba', correo: 'Ana@Ejemplo.invalid', telefono: null, empresa: 'Despacho de prueba' },
  clave: 'correo:ana@ejemplo.invalid', utm: { utm_source: 'prueba', utm_campaign: 'fase-8' },
  aviso: 'aviso-landings-borrador-2026-11-09', finalidad: 'agendar tu diagnóstico', cuando: '2026-11-10T10:00:00.000Z', ...o,
});

const codigo = (c: string) => (e: unknown) => e instanceof ErrorContactos && e.codigo === c;
const negado = /permission denied|row-level security/;
const cuenta = async (db: PGlite, tabla: string) => Number((await db.query<{ n: number }>(`select count(*)::int as n from ${tabla}`)).rows[0]!.n);

test('sin LANDINGS_CAPTURA_REAL=1 la recepción en la base no se construye', async () => {
  const db = await base();
  for (const env of [{}, { LANDINGS_CAPTURA_REAL: '0' }, { LANDINGS_CAPTURA_REAL: 'true' }, { LANDINGS_CAPTURA_REAL: ' 1' }]) {
    assert.throws(() => recepcionPostgres(comoFormulario(db), env), codigo('gate-cerrado'));
  }
  assert.ok(recepcionPostgres(comoFormulario(db), ABIERTO));
});

test('un envío deja un contacto, un envío y su consentimiento, y el miembro lo ve', async () => {
  const db = await base();
  assert.equal(await recepcionPostgres(comoFormulario(db), ABIERTO).recibe(envio()), 'guardado');
  const lista = await contactosSupabase(como(db, 'authenticated', ANA), 'turno-25').lista();
  assert.equal(lista.length, 1);
  const c = lista[0]!;
  assert.deepEqual([c.nombre, c.correo, c.telefono, c.empresa], ['Ana Prueba', 'Ana@Ejemplo.invalid', null, 'Despacho de prueba']);
  assert.equal(c.envios.length, 1);
  assert.deepEqual({ ...c.envios[0], cuando: undefined }, { landing: TURNO, version: 1, utm: { utm_source: 'prueba', utm_campaign: 'fase-8' }, aviso: 'aviso-landings-borrador-2026-11-09', finalidad: 'agendar tu diagnóstico', cuando: undefined });
  assert.deepEqual([await cuenta(db, 'lp_contacto'), await cuenta(db, 'lp_envio'), await cuenta(db, 'lp_consentimiento')], [1, 1, 1]);
});

test('la misma persona dos veces es un contacto con dos envíos, y lo que ya dio no se pierde', async () => {
  const db = await base();
  const r = recepcionPostgres(comoFormulario(db), ABIERTO);
  await r.recibe(envio());
  await r.recibe(envio({ datos: { nombre: 'Ana P.', correo: 'ana@ejemplo.invalid', telefono: '55 1234 5678', empresa: null }, utm: {} }));
  const [c] = await contactosSupabase(como(db, 'authenticated', ANA), 'turno-25').lista();
  assert.equal(await cuenta(db, 'lp_contacto'), 1);
  assert.deepEqual([c!.nombre, c!.telefono, c!.empresa], ['Ana P.', '55 1234 5678', 'Despacho de prueba']);
  assert.equal(c!.envios.length, 2);
  assert.deepEqual(c!.envios[1]!.utm, {});
  assert.ok(c!.ultimoEnvio >= c!.creado);
});

test('una versión sin aprobar, la landing de otro negocio o una clave ajena a los datos no guardan nada', async () => {
  const db = await base();
  const r = recepcionPostgres(comoFormulario(db), ABIERTO);
  await assert.rejects(r.recibe(envio({ version: 2 })), codigo('sin-permiso'));
  await assert.rejects(r.recibe(envio({ landing: NOGAL })), codigo('no-existe'));
  await assert.rejects(r.recibe(envio({ landing: '20000000-0000-4000-8000-0000000000ff' })), codigo('no-existe'));
  await assert.rejects(r.recibe(envio({ clave: 'correo:otra@ejemplo.invalid' })), codigo('invalido'));
  await assert.rejects(r.recibe(envio({ landing: 'no-es-uuid' })), codigo('invalido'));
  for (const t of TABLAS) assert.equal(await cuenta(db, t), 0, t);
});

test('el envío 201 del día a una landing devuelve «tope» y no guarda nada', async () => {
  const db = await base();
  await db.exec(`
    insert into lp_contacto (id, inquilino, clave) values ('30000000-0000-4000-8000-000000000001', 'turno-25', 'correo:siembra@ejemplo.invalid');
    insert into lp_envio (contacto, inquilino, landing, version) select '30000000-0000-4000-8000-000000000001', 'turno-25', '${TURNO}', 1 from generate_series(1, 199);`);
  const r = recepcionPostgres(comoFormulario(db), ABIERTO);
  assert.equal(await r.recibe(envio()), 'guardado');
  assert.equal(await r.recibe(envio({ clave: 'correo:beto@ejemplo.invalid', datos: { nombre: 'Beto', correo: 'beto@ejemplo.invalid', telefono: null, empresa: null } })), 'tope');
  assert.deepEqual([await cuenta(db, 'lp_contacto'), await cuenta(db, 'lp_envio'), await cuenta(db, 'lp_consentimiento')], [2, 200, 1]);
  // Los envíos de ayer no cuentan para el tope de hoy.
  await db.exec(`update lp_envio set creado = now() - interval '1 day'`);
  assert.equal(await r.recibe(envio({ clave: 'correo:beto@ejemplo.invalid', datos: { nombre: 'Beto', correo: 'beto@ejemplo.invalid', telefono: null, empresa: null } })), 'guardado');
});

test('el rol de internet no lee ni escribe ninguna tabla ni llama al panel; solo él recibe; nadie de la API purga', async () => {
  const db = await base();
  await recepcionPostgres(comoFormulario(db), ABIERTO).recibe(envio());
  for (const t of [...TABLAS, 'lp_landing', 'lp_version', 'lp_aprobacion', 'lp_membresia']) {
    await assert.rejects(sqlComo(db, 'lp_formulario', null, `select * from ${t}`), negado, t);
    await assert.rejects(sqlComo(db, 'lp_formulario', null, `delete from ${t}`), negado, t);
  }
  await assert.rejects(sqlComo(db, 'lp_formulario', null, `insert into lp_contacto (inquilino, clave) values ('turno-25', 'correo:x@y.invalid')`), negado);
  await assert.rejects(sqlComo(db, 'lp_formulario', null, `update lp_contacto set nombre = 'x'`), negado);
  for (const f of ["lp_contactos('turno-25')", "lp_exporta_contactos('turno-25')", "lp_bitacora_de_contactos('turno-25')"]) {
    await assert.rejects(sqlComo(db, 'lp_formulario', null, `select public.${f}`), negado, f);
  }
  const llamada = `select lp_recepcion.recibe_envio('turno-25', '${TURNO}', 1, '{"correo":"z@y.invalid"}', 'correo:z@y.invalid', '{}', 'a', 'b')`;
  await assert.rejects(sqlComo(db, 'anon', null, llamada), negado);
  await assert.rejects(sqlComo(db, 'authenticated', ANA, llamada), negado);
  for (const rol of ['anon', 'authenticated', 'lp_formulario'] as const) {
    await assert.rejects(sqlComo(db, rol, ANA, 'select lp_privado.purga_contactos()'), negado, rol);
    await assert.rejects(sqlComo(db, rol, ANA, `select lp_privado.reaplica_borrados(array['${TURNO}']::uuid[])`), negado, rol);
  }
  const roles = await db.query<{ rolcanlogin: boolean; rolbypassrls: boolean; rolsuper: boolean }>(`select rolcanlogin, rolbypassrls, rolsuper from pg_roles where rolname = 'lp_formulario'`);
  assert.deepEqual(roles.rows[0], { rolcanlogin: false, rolbypassrls: false, rolsuper: false });
  assert.equal(await cuenta(db, 'lp_contacto'), 1);
});

test('otro negocio no ve ni borra los contactos; anon no llama a nada', async () => {
  const db = await base();
  await recepcionPostgres(comoFormulario(db), ABIERTO).recibe(envio());
  const [c] = await contactosSupabase(como(db, 'authenticated', ANA), 'turno-25').lista();
  const deBeto = contactosSupabase(como(db, 'authenticated', BETO), 'turno-25');
  assert.deepEqual(await deBeto.lista(), []);
  assert.equal(await deBeto.borra(c!.id, 'beto'), false);
  await assert.rejects(deBeto.exporta('beto'), codigo('sin-permiso'));
  assert.deepEqual(await contactosSupabase(como(db, 'authenticated', BETO), 'nogal-y-sal').lista(), []);
  await assert.rejects(contactosSupabase(como(db, 'anon', null), 'turno-25').lista(), codigo('sin-permiso'));
  assert.equal((await sqlComo(db, 'authenticated', BETO, 'select * from lp_contacto')).rows.length, 0);
  assert.equal((await sqlComo(db, 'authenticated', BETO, 'delete from lp_contacto')).affectedRows ?? 0, 0);
  assert.equal(await cuenta(db, 'lp_contacto'), 1);
  assert.throws(() => contactosSupabase(como(db, 'authenticated', ANA), 'Turno 25'), codigo('invalido'));
});

test('las constancias no se editan: consentimientos, lápidas y bitácora son de solo agregar', async () => {
  const db = await base();
  const r = recepcionPostgres(comoFormulario(db), ABIERTO);
  await r.recibe(envio());
  await r.recibe(envio({ clave: 'correo:beto@ejemplo.invalid', datos: { nombre: 'Beto', correo: 'beto@ejemplo.invalid', telefono: null, empresa: null } }));
  const panel = contactosSupabase(como(db, 'authenticated', ANA), 'turno-25');
  await panel.borra((await panel.lista())[0]!.id, 'ana');
  for (const t of ['lp_consentimiento', 'lp_envio', 'lp_borrado', 'lp_bitacora_contactos']) {
    const columna = t === 'lp_bitacora_contactos' ? 'cuantos = 9' : 'inquilino = inquilino';
    await assert.rejects(sqlComo(db, 'authenticated', ANA, `update ${t} set ${columna}`), negado, t);
    await assert.rejects(sqlComo(db, 'authenticated', ANA, `delete from ${t}`), negado, t);
  }
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `update lp_contacto set nombre = 'otra'`), negado);
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `insert into lp_contacto (inquilino, clave) values ('turno-25', 'correo:x@y.invalid')`), negado);
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `insert into lp_borrado (contacto, inquilino, motivo) values (gen_random_uuid(), 'turno-25', 'peticion')`), negado);
  // Un miembro solo anota exportaciones, y a su nombre.
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `insert into lp_bitacora_contactos (inquilino, accion, cuantos) values ('turno-25', 'purga', 3)`), negado);
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `insert into lp_bitacora_contactos (inquilino, accion, cuantos) values ('nogal-y-sal', 'exporta', 3)`), negado);
  await sqlComo(db, 'authenticated', ANA, `insert into lp_bitacora_contactos (inquilino, accion, cuantos) values ('turno-25', 'exporta', 3)`);
  const [ultima] = await panel.bitacora();
  assert.equal(ultima!.autor, ANA);
});

test('borrar a petición quita contacto, envíos y consentimientos, deja la lápida sin datos personales y anota quién', async () => {
  const db = await base();
  const r = recepcionPostgres(comoFormulario(db), ABIERTO);
  await r.recibe(envio());
  await r.recibe(envio());
  await r.recibe(envio({ clave: 'telefono:5512345678', datos: { nombre: 'Ciro', correo: null, telefono: '55-1234-5678', empresa: null } }));
  const panel = contactosSupabase(como(db, 'authenticated', ANA), 'turno-25');
  assert.equal((await panel.exporta('ana')).length, 2);
  const ana = (await panel.lista()).find((c) => c.nombre === 'Ana Prueba')!;
  assert.equal(await panel.borra(ana.id, 'ana'), true);
  assert.equal(await panel.borra(ana.id, 'ana'), false);
  assert.deepEqual((await panel.lista()).map((c) => c.nombre), ['Ciro']);
  assert.deepEqual([await cuenta(db, 'lp_envio'), await cuenta(db, 'lp_consentimiento')], [1, 1]);
  const lapida = (await db.query<Record<string, unknown>>('select * from lp_borrado')).rows;
  assert.equal(lapida.length, 1);
  assert.deepEqual(Object.keys(lapida[0]!).sort(), ['autor', 'contacto', 'cuando', 'inquilino', 'motivo']);
  assert.deepEqual([lapida[0]!.contacto, lapida[0]!.inquilino, lapida[0]!.motivo, lapida[0]!.autor], [ana.id, 'turno-25', 'peticion', ANA]);
  const b = await panel.bitacora();
  assert.deepEqual(b.map((e) => [e.accion, e.cuantos, e.autor]), [['borra', 1, ANA], ['exporta', 2, ANA]]);
  assert.equal(await panel.borra('no-es-uuid', 'ana'), false);
});

test('la retención borra a los 12 meses del último envío, con su lápida y un renglón de purga sin autor', async () => {
  const db = await base();
  await recepcionPostgres(comoFormulario(db), ABIERTO).recibe(envio());
  const purga = async (meses: number) => Number((await db.query<{ n: number }>(`select lp_privado.purga_contactos(now() + interval '${meses} months') as n`)).rows[0]!.n);
  assert.equal(await purga(11), 0);
  assert.equal(await cuenta(db, 'lp_contacto'), 1);
  assert.equal(await purga(13), 1);
  assert.deepEqual([await cuenta(db, 'lp_contacto'), await cuenta(db, 'lp_envio'), await cuenta(db, 'lp_consentimiento')], [0, 0, 0]);
  const lapida = (await db.query<{ motivo: string; autor: string | null }>('select motivo, autor from lp_borrado')).rows;
  assert.deepEqual(lapida, [{ motivo: 'retencion', autor: null }]);
  const b = await contactosSupabase(como(db, 'authenticated', ANA), 'turno-25').bitacora();
  assert.deepEqual(b.map((e) => [e.accion, e.cuantos, e.autor]), [['purga', 1, null]]);
  // Con sesión nadie se hace pasar por la retención: el motivo de un borrado con sesión es la petición.
  await recepcionPostgres(comoFormulario(db), ABIERTO).recibe(envio());
  await db.transaction(async (tx) => {
    await tx.exec(`set local role authenticated`);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [ANA]);
    await tx.query(`select set_config('lp.motivo', 'retencion', true)`);
    await tx.query('delete from lp_contacto');
  });
  assert.deepEqual((await db.query<{ motivo: string }>(`select motivo from lp_borrado order by cuando desc limit 1`)).rows[0]!.motivo, 'peticion');
});

test('tras restaurar una copia, reaplicar los borrados quita a los listados y nada más', async () => {
  const db = await base();
  const r = recepcionPostgres(comoFormulario(db), ABIERTO);
  await r.recibe(envio());
  await r.recibe(envio({ clave: 'correo:beto@ejemplo.invalid', datos: { nombre: 'Beto', correo: 'beto@ejemplo.invalid', telefono: null, empresa: null } }));
  const panel = contactosSupabase(como(db, 'authenticated', ANA), 'turno-25');
  const ana = (await panel.lista()).find((c) => c.nombre === 'Ana Prueba')!;
  const reaplica = async (ids: string[]) => Number((await db.query<{ n: number }>(`select lp_privado.reaplica_borrados($1::uuid[]) as n`, [ids])).rows[0]!.n);
  assert.equal(await reaplica([ana.id, '30000000-0000-4000-8000-0000000000ff']), 1);
  assert.equal(await reaplica([ana.id]), 0);
  assert.deepEqual((await panel.lista()).map((c) => c.nombre), ['Beto']);
  assert.equal(await cuenta(db, 'lp_borrado'), 1);
  assert.deepEqual((await panel.bitacora()).map((e) => [e.accion, e.cuantos, e.autor]), [['borra', 1, null]]);
});
