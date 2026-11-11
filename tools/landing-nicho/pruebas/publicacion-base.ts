/**
 * La publicación en la base: la migración de la fase 9 actuando como cada rol en un Postgres REAL y efímero (PGlite, en
 * proceso, sin red), aplicada dos veces sobre las de las fases 2 a 8. Se prueba el caso malo: el gate cerrado, el rol del
 * publicador que no lee ninguna tabla, nadie de la API que escriba, el dominio de otro negocio, el dominio sin
 * verificar, una huella que no es la aprobada, una versión sin aprobar, una dirección canónica de otro dominio y la ruta
 * pisada sin pedirlo. Nada de esto toca una base real.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { ErrorPublicacion, type NuevaPublicacion, type PuertoPublicacion } from '../dist/publicacion/puerto.js';
import { publicacionPostgres, type Consulta } from '../dist/publicacion/postgres.js';
import { REPO } from './_ayuda.ts';

const MIGRACIONES = ['20261109100000_lp_landings.sql', '20261109200000_lp_bloques.sql', '20261109300000_lp_aprobaciones.sql', '20261110100000_lp_contactos.sql', '20261110200000_lp_publicacion.sql'];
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
const OTRA = '20000000-0000-4000-8000-0000000000a2';
const NOGAL = '20000000-0000-4000-8000-0000000000b1';
const HUELLA = 'a'.repeat(64);
const HUELLA_3 = 'c'.repeat(64);
const ABIERTO = { LANDINGS_PUBLICACION_REAL: '1' };
const DOMINIO_TURNO = 'turno25.test';

const version = (landing: string, n: number, slug: string, canonica: string) =>
  `insert into lp_version (landing, numero, especificacion, movimiento) values ('${landing}', ${n}, '{"inquilino":"${slug}","url":{"canonica":"${canonica}","ruta":"/despachos/compara/"}}', '{"op":"inicio"}');`;
const aprueba = (landing: string, n: number, huella: string) => `insert into lp_aprobacion (landing, version, huella, gates) values ('${landing}', ${n}, '${huella}', 27);`;

/**
 * Dos negocios con un miembro cada uno. TURNO: la versión 1 aprobada, la 2 sin aprobar y la 3 aprobada, todas de
 * `turno25.test`. OTRA (Turno 25): aprobada, pero su dirección canónica es de otro dominio. NOGAL: de Nogal y Sal.
 */
async function base(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_MINIMO);
  await db.exec(SQL);
  await db.exec(SQL);
  await db.exec(`
    insert into auth.users (id) values ('${ANA}'), ('${BETO}');
    insert into lp_inquilino (slug, nombre) values ('turno-25', 'Turno 25'), ('nogal-y-sal', 'Nogal y Sal');
    insert into lp_membresia (inquilino, usuario, rol) values ('turno-25', '${ANA}', 'editor'), ('nogal-y-sal', '${BETO}', 'dueno');
    insert into lp_landing (id, inquilino, ruta, titulo) values ('${TURNO}', 'turno-25', '/despachos/compara/', 'Compara'),
      ('${OTRA}', 'turno-25', '/despachos/compara/', 'Otra'), ('${NOGAL}', 'nogal-y-sal', '/despachos/compara/', 'Nogal');
    ${version(TURNO, 1, 'turno-25', `https://${DOMINIO_TURNO}/despachos/compara/`)} ${aprueba(TURNO, 1, HUELLA)}
    ${version(TURNO, 2, 'turno-25', `https://${DOMINIO_TURNO}/despachos/compara/`)}
    ${version(TURNO, 3, 'turno-25', `https://${DOMINIO_TURNO}/despachos/compara/`)} ${aprueba(TURNO, 3, HUELLA_3)}
    ${version(OTRA, 1, 'turno-25', 'https://otro-dominio.test/despachos/compara/')} ${aprueba(OTRA, 1, HUELLA)}
    ${version(NOGAL, 1, 'nogal-y-sal', `https://${DOMINIO_TURNO}/despachos/compara/`)} ${aprueba(NOGAL, 1, HUELLA)}
  `);
  return db;
}

type Rol = 'authenticated' | 'anon' | 'lp_formulario' | 'lp_publicador';

async function sqlComo(db: PGlite, rol: Rol, usuario: string | null, sql: string) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${rol}`);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario ?? '']);
    return tx.query<Record<string, unknown>>(sql);
  });
}

/** La conexión del publicador: un usuario miembro de `lp_publicador`, y nada más. */
const comoPublicador = (db: PGlite): Consulta => (sql, params) =>
  db.transaction(async (tx) => {
    await tx.exec('set local role lp_publicador');
    return tx.query<Record<string, unknown>>(sql, [...params]);
  });

const puerto = (db: PGlite) => publicacionPostgres(comoPublicador(db), ABIERTO);
const nueva = (o: Partial<NuevaPublicacion> = {}): NuevaPublicacion => ({
  inquilino: 'turno-25', dominio: DOMINIO_TURNO, ruta: '/despachos/compara/', landing: TURNO, version: 1, huella: HUELLA,
  promesas: ['Lo construimos contigo'], autor: ANA, cuando: '2026-11-10T10:00:00.000Z', reemplaza: false, ...o,
});
const codigo = (c: string) => (e: unknown) => e instanceof ErrorPublicacion && e.codigo === c;
const negado = /permission denied|row-level security/;
const cuenta = async (db: PGlite) => Number((await db.query<{ n: number }>('select count(*)::int as n from lp_publicacion')).rows[0]!.n);

async function conDominio(db: PGlite, verificado = true): Promise<PuertoPublicacion> {
  const p = puerto(db);
  await p.dominios('turno-25').registra(DOMINIO_TURNO, ANA, '');
  if (verificado) await p.verifica(DOMINIO_TURNO, '');
  return p;
}

test('sin LANDINGS_PUBLICACION_REAL=1 el publicador en la base no se construye', async () => {
  const db = await base();
  for (const env of [{}, { LANDINGS_PUBLICACION_REAL: '0' }, { LANDINGS_PUBLICACION_REAL: 'true' }, { LANDINGS_PUBLICACION_REAL: ' 1' }]) {
    assert.throws(() => publicacionPostgres(comoPublicador(db), env), codigo('gate-cerrado'));
  }
  assert.ok(puerto(db));
});

test('el publicador no lee ni escribe ninguna tabla, ni llama al panel; nadie más llama al publicador', async () => {
  const db = await base();
  for (const t of ['lp_dominio', 'lp_publicacion', 'lp_landing', 'lp_version', 'lp_aprobacion', 'lp_contacto']) {
    await assert.rejects(sqlComo(db, 'lp_publicador', null, `select * from ${t}`), negado, t);
  }
  await assert.rejects(sqlComo(db, 'lp_publicador', null, `insert into lp_dominio (hostname, inquilino) values ('x.test', 'turno-25')`), negado);
  await assert.rejects(sqlComo(db, 'lp_publicador', null, `update lp_publicacion set retiro_en = now()`), negado);
  await assert.rejects(sqlComo(db, 'lp_publicador', null, `select public.lp_aprobaciones('turno-25', '${TURNO}')`), negado);
  for (const rol of ['anon', 'authenticated', 'lp_formulario'] as const) {
    await assert.rejects(sqlComo(db, rol, ANA, `select lp_publicador_api.permitido('${DOMINIO_TURNO}')`), negado, rol);
    await assert.rejects(sqlComo(db, rol, ANA, `select lp_publicador_api.registra_dominio('turno-25', 'y.test', '${ANA}')`), negado, rol);
  }
  for (const f of [`lp_privado.lp_exige_publicable('turno-25', '${DOMINIO_TURNO}', '${TURNO}', 1, '${HUELLA}')`]) {
    await assert.rejects(sqlComo(db, 'lp_publicador', null, `select ${f}`), negado);
    await assert.rejects(sqlComo(db, 'authenticated', ANA, `select ${f}`), negado);
  }
});

test('un dominio nace sin verificar, es de un solo negocio y Caddy solo recibe sí cuando está verificado', async () => {
  const db = await base();
  const p = puerto(db);
  const d = await p.dominios('turno-25').registra(DOMINIO_TURNO, ANA, '');
  assert.deepEqual([d.hostname, d.inquilino, d.verificado, d.verificadoEn], [DOMINIO_TURNO, 'turno-25', false, null]);
  assert.match(d.token, /^[0-9a-f]{32}$/);
  assert.equal(await p.permitido(DOMINIO_TURNO), false);
  assert.deepEqual(await p.dominios('turno-25').registra(DOMINIO_TURNO, ANA, ''), d, 'el mismo negocio otra vez: el mismo dominio');
  await assert.rejects(p.dominios('nogal-y-sal').registra(DOMINIO_TURNO, BETO, ''), codigo('ocupado'));
  await assert.rejects(p.dominios('turno-25').registra('No-Valido..test', ANA, ''), codigo('invalida'));
  await assert.rejects(p.dominios('turno-25').registra('z.test', 'no-es-uuid', ''), codigo('invalida'));
  await assert.rejects(p.verifica('desconocido.test', ''), codigo('no-existe'));
  const v = await p.verifica(DOMINIO_TURNO, '');
  assert.equal(v.verificado, true);
  assert.ok(v.verificadoEn);
  assert.equal(await p.permitido(DOMINIO_TURNO), true);
  assert.equal(await p.permitido('desconocido.test'), false);
  assert.equal(await p.permitido('NO VALIDO'), false);
  assert.deepEqual((await p.dominios('turno-25').lista()).map((x) => x.hostname), [DOMINIO_TURNO]);
  assert.deepEqual(await p.dominios('nogal-y-sal').lista(), []);
  assert.equal((await p.dominio(DOMINIO_TURNO))?.verificado, true);
  assert.equal(await p.dominio('desconocido.test'), null);
});

test('publicar exige dominio verificado, la huella aprobada de esa versión, la landing del negocio y su dirección canónica', async () => {
  const db = await base();
  const sinVerificar = await conDominio(db, false);
  await assert.rejects(sinVerificar.registra(nueva()), codigo('sin-verificar'));
  const p = await conDominio(db);
  await assert.rejects(p.registra(nueva({ huella: 'b'.repeat(64) })), codigo('sin-permiso'), 'una huella que no es la aprobada');
  await assert.rejects(p.registra(nueva({ version: 2 })), codigo('sin-permiso'), 'una versión sin aprobar');
  await assert.rejects(p.registra(nueva({ landing: NOGAL })), codigo('no-existe'), 'la landing de otro negocio');
  await assert.rejects(p.registra(nueva({ landing: OTRA })), codigo('rechazada'), 'la dirección canónica es de otro dominio');
  await assert.rejects(p.registra(nueva({ inquilino: 'nogal-y-sal', landing: NOGAL })), codigo('no-existe'), 'el dominio es de otro negocio');
  await assert.rejects(p.registra(nueva({ ruta: '/../etc/' })), codigo('invalida'));
  await assert.rejects(p.registra(nueva({ autor: 'el laboratorio' })), codigo('invalida'));
  assert.equal(await cuenta(db), 0, 'nada se guardó');
});

test('una ruta tiene una sola publicación activa: pisarla hay que pedirlo, y retirar es una marca', async () => {
  const db = await base();
  const p = await conDominio(db);
  const primera = await p.registra(nueva());
  assert.deepEqual([primera.dominio, primera.version, primera.huella, primera.autor, primera.retiro], [DOMINIO_TURNO, 1, HUELLA, ANA, null]);
  assert.deepEqual(primera.promesas, ['Lo construimos contigo']);
  await assert.rejects(p.registra(nueva({ version: 3, huella: HUELLA_3 })), codigo('ruta-ocupada'));
  const segunda = await p.registra(nueva({ version: 3, huella: HUELLA_3, reemplaza: true }));
  const historia = await p.publicaciones('turno-25');
  assert.deepEqual(historia.map((x) => x.id), [segunda.id, primera.id], 'de la más reciente a la más vieja');
  assert.equal(historia[1]!.retiro?.motivo, 'reemplazada');
  assert.equal(historia[1]!.retiro?.autor, null);
  assert.deepEqual((await p.activas(DOMINIO_TURNO)).map((x) => x.id), [segunda.id]);
  assert.equal(await p.retira('nogal-y-sal', segunda.id, BETO, ''), null, 'otro negocio no la retira');
  const retirada = await p.retira('turno-25', segunda.id, ANA, '');
  assert.deepEqual([retirada?.retiro?.motivo, retirada?.retiro?.autor], ['despublicada', ANA]);
  assert.equal(await p.retira('turno-25', segunda.id, ANA, ''), null, 'dos veces: ya estaba retirada');
  assert.deepEqual(await p.activas(DOMINIO_TURNO), []);
  assert.equal(await cuenta(db), 2, 'retirar no borra la historia');
});

test('un miembro solo lee lo de su negocio y no escribe nada', async () => {
  const db = await base();
  const p = await conDominio(db);
  await p.registra(nueva());
  assert.equal((await sqlComo(db, 'authenticated', ANA, 'select * from lp_dominio')).rows.length, 1);
  assert.equal((await sqlComo(db, 'authenticated', ANA, 'select * from lp_publicacion')).rows.length, 1);
  assert.equal((await sqlComo(db, 'authenticated', BETO, 'select * from lp_dominio')).rows.length, 0);
  assert.equal((await sqlComo(db, 'authenticated', BETO, 'select * from lp_publicacion')).rows.length, 0);
  assert.equal((await sqlComo(db, 'anon', null, 'select 1')).rows.length, 1);
  await assert.rejects(sqlComo(db, 'anon', null, 'select * from lp_dominio'), negado);
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `insert into lp_dominio (hostname, inquilino) values ('mio.test', 'turno-25')`), negado);
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `update lp_dominio set verificado = true, verificado_en = now()`), negado);
  await assert.rejects(sqlComo(db, 'authenticated', ANA, 'delete from lp_dominio'), negado);
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `insert into lp_publicacion (inquilino, dominio, ruta, landing, version, huella, autor) values ('turno-25', '${DOMINIO_TURNO}', '/x/', '${TURNO}', 1, '${HUELLA}', '${ANA}')`), negado);
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `update lp_publicacion set retiro_motivo = 'despublicada', retiro_en = now()`), negado);
  await assert.rejects(sqlComo(db, 'authenticated', ANA, 'delete from lp_publicacion'), negado);
});
