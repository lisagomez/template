/**
 * El almacén de landings: el mismo contrato en archivo y en Supabase, y el RLS de la migración actuando como cada
 * rol en un Postgres REAL y efímero (PGlite, en proceso, sin red). La migración se aplica dos veces. Se prueba el
 * caso malo: otro negocio no ve ni edita, `anon` no ejecuta nada, una versión no se reescribe y dos pestañas que
 * guardan a la vez no se pisan. Nada de esto toca una base real.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { ConflictoDeVersion, deshaz, edita } from '../dist/editor/index.js';
import { ErrorAlmacen, almacenArchivo, almacenSupabase, type ClienteRpc, type PuertoAlmacen } from '../dist/almacen/index.js';
import type { Especificacion } from '../dist/index.js';
import { REPO, especificacion, inquilinos, temporal } from './_ayuda.ts';

const SQL = ['20261109100000_lp_landings.sql', '20261109200000_lp_bloques.sql', '20261109300000_lp_aprobaciones.sql'].map((f) => readFileSync(join(REPO, 'supabase/migrations', f), 'utf8')).join('\n');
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
const CIRO = '10000000-0000-4000-8000-0000000000c1';
const CUANDO = '2026-11-09T10:00:00.000Z';

async function base(): Promise<PGlite> {
  const db = new PGlite();
  await db.exec(SUPABASE_MINIMO);
  await db.exec(SQL);
  await db.exec(SQL);
  await db.exec(`
    insert into auth.users (id) values ('${ANA}'), ('${BETO}'), ('${CIRO}');
    insert into lp_inquilino (slug, nombre) values ('turno-25', 'Turno 25'), ('nogal-y-sal', 'Nogal y Sal');
    insert into lp_membresia (inquilino, usuario, rol) values ('turno-25', '${ANA}', 'editor'), ('nogal-y-sal', '${BETO}', 'dueno');
  `);
  return db;
}

type Rol = 'authenticated' | 'anon';

/** Lo que haría PostgREST con el JWT del usuario: su rol y su `sub`, en una transacción. */
function como(db: PGlite, rol: Rol, usuario: string | null): ClienteRpc {
  return {
    rpc: async (f, args = {}) => {
      const nombres = Object.keys(args);
      const valores = nombres.map((n) => (args[n] !== null && typeof args[n] === 'object' ? JSON.stringify(args[n]) : args[n]));
      try {
        const r = await db.transaction(async (tx) => {
          await tx.exec(`set local role ${rol}`);
          await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario ?? '']);
          return (await tx.query<{ r: unknown }>(`select public.${f}(${nombres.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as r`, valores)).rows[0]?.r ?? null;
        });
        return { data: r, error: null };
      } catch (e) {
        const x = e as { message?: string; code?: string; detail?: string };
        return { data: null, error: { message: x.message ?? String(e), code: x.code, details: x.detail ?? null } };
      }
    },
  };
}

/** SQL directo como un usuario, saltándose las funciones: lo que intentaría alguien con la llave anónima y su sesión. */
async function sqlComo(db: PGlite, rol: Rol, usuario: string | null, sql: string) {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${rol}`);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario ?? '']);
    return tx.query<Record<string, unknown>>(sql);
  });
}

const turno = () => especificacion('turno-25', 'despachos-contables', 'descubre');
const ctx = { inquilino: inquilinos.get('turno-25')!, autor: 'ana' };
const nueva = (s: Especificacion, origen: string | null = 'trio:t1') => ({ inquilino: s.inquilino, titulo: 'Despachos contables', origen, especificacion: s, autor: 'ana', cuando: CUANDO });
const codigo = (c: string) => (e: unknown) => e instanceof ErrorAlmacen && e.codigo === c;

const ADAPTADORES: readonly (readonly [string, () => Promise<PuertoAlmacen>])[] = [
  ['archivo', async () => almacenArchivo(temporal())],
  ['supabase', async () => almacenSupabase(como(await base(), 'authenticated', ANA))],
];

/** Una sección para la biblioteca: los casos de una página de Turno 25. */
const casosDe = (s: Especificacion) => structuredClone(s.bloques.find((b) => b.tipo === 'casos')!);

const HUELLA = 'a'.repeat(64);
const aprobacion = (version: number) => ({ version, huella: HUELLA, reglasHuella: 'r1', gates: 27, autor: 'ana', cuando: CUANDO });

for (const [nombre, abre] of ADAPTADORES) {
  test(`${nombre}: se aprueba solo la versión actual, una vez; editar deja la aprobación en la versión vieja`, async () => {
    const a = await abre();
    const l = await a.crea(nueva(await turno()));
    const ap = a.aprobaciones('turno-25');
    assert.deepEqual(await ap.lee(l.id), []);
    const una = await ap.aprueba(l.id, aprobacion(1));
    assert.deepEqual({ v: una.version, h: una.huella, g: una.gates }, { v: 1, h: HUELLA, g: 27 });
    assert.deepEqual(await ap.aprueba(l.id, { ...aprobacion(1), huella: 'b'.repeat(64) }), una, 'aprobar otra vez devuelve la que hay');
    const pv = a.versiones('turno-25');
    const r = edita(await pv.lee(l.id), ctx, { op: 'diseno', diseno: 'portada' }, CUANDO);
    assert.ok(r.ok);
    await pv.agrega(l.id, r.version);
    assert.deepEqual(await ap.aprueba(l.id, aprobacion(1)), una, 'la versión 1 ya estaba aprobada: es su constancia, no una aprobación nueva');
    await assert.rejects(ap.aprueba(l.id, aprobacion(3)), (e) => e instanceof ConflictoDeVersion && e.actual === 2);
    assert.deepEqual((await ap.lee(l.id)).map((x) => x.version), [1]);
    await assert.rejects(ap.aprueba(l.id, { ...aprobacion(2), huella: 'no-es-huella' }));
    assert.equal((await ap.aprueba(l.id, aprobacion(2))).version, 2);
    assert.deepEqual(await a.aprobaciones('nogal-y-sal').lee(l.id), [], 'otro negocio no ve la aprobación');
  });

  test(`${nombre}: la biblioteca guarda secciones con nombre y las lista; lo fijo o mal formado no entra`, async () => {
    const a = await abre();
    const s = await turno();
    const bib = a.biblioteca('turno-25');
    assert.deepEqual(await bib.lista(), []);
    const g = await bib.guarda({ nombre: '  Casos de despachos ', bloque: casosDe(s), autor: 'ana', cuando: CUANDO });
    assert.equal(g.nombre, 'Casos de despachos');
    assert.equal(g.bloque.tipo, 'casos');
    assert.deepEqual((await bib.lista()).map((x) => x.id), [g.id]);
    assert.deepEqual(await a.biblioteca('nogal-y-sal').lista(), [], 'otro negocio no ve la biblioteca');
    await assert.rejects(bib.guarda({ nombre: 'Portada', bloque: s.bloques[0]!, autor: 'ana', cuando: CUANDO }), codigo('invalida'));
    await assert.rejects(bib.guarda({ nombre: 'Rota', bloque: { tipo: 'casos', items: 'x' } as never, autor: 'ana', cuando: CUANDO }), codigo('invalida'));
    await assert.rejects(bib.guarda({ nombre: '', bloque: casosDe(s), autor: 'ana', cuando: CUANDO }));
    assert.equal((await bib.lista()).length, 1);
  });


  test(`${nombre}: crea con su versión 1, la lista y la lee; el mismo origen devuelve la misma`, async () => {
    const a = await abre();
    const s = await turno();
    const l = await a.crea(nueva(s));
    assert.equal(l.version, 1);
    assert.equal(l.ruta, s.url.ruta);
    assert.equal((await a.crea(nueva(s))).id, l.id);
    assert.deepEqual((await a.lista('turno-25')).map((x) => x.id), [l.id]);
    assert.deepEqual(await a.lee('turno-25', l.id), l);
    assert.equal(await a.lee('nogal-y-sal', l.id), null, 'la landing no se lee desde otro negocio');
    const h = await a.versiones('turno-25').lee(l.id);
    assert.equal(h.length, 1);
    assert.deepEqual(h[0]!.movimiento, { op: 'inicio' });
    assert.deepEqual(h[0]!.especificacion, s);
    assert.deepEqual(await a.versiones('nogal-y-sal').lee(l.id), []);
  });

  test(`${nombre}: el editor guarda encima; sobre una versión vieja o con hueco se rechaza`, async () => {
    const a = await abre();
    const l = await a.crea(nueva(await turno()));
    const pv = a.versiones('turno-25');
    const r = edita(await pv.lee(l.id), ctx, { op: 'diseno', diseno: 'portada' }, CUANDO);
    assert.ok(r.ok);
    await pv.agrega(l.id, r.version);
    assert.equal((await a.lee('turno-25', l.id))!.version, 2);
    await assert.rejects(pv.agrega(l.id, r.version), (e) => e instanceof ConflictoDeVersion && e.actual === 2);
    await assert.rejects(pv.agrega(l.id, { ...r.version, numero: 4 }), ConflictoDeVersion);
    const d = deshaz(await pv.lee(l.id), 'ana', CUANDO);
    assert.ok(d.ok);
    await pv.agrega(l.id, d.version);
    const h = await pv.lee(l.id);
    assert.deepEqual(h.map((v) => v.numero), [1, 2, 3]);
    assert.deepEqual(h[2]!.especificacion, h[0]!.especificacion);
    assert.equal(h[1]!.especificacion.diseno, 'portada');
  });

  test(`${nombre}: dos pestañas guardan a la vez sobre la misma versión: una entra y la otra es conflicto`, async () => {
    const a = await abre();
    const l = await a.crea(nueva(await turno()));
    const pv = a.versiones('turno-25');
    const h = await pv.lee(l.id);
    const uno = edita(h, ctx, { op: 'diseno', diseno: 'portada' }, CUANDO);
    const otro = edita(h, ctx, { op: 'diseno', diseno: 'video-central' }, CUANDO);
    assert.ok(uno.ok && otro.ok);
    const r = await Promise.allSettled([pv.agrega(l.id, uno.version), pv.agrega(l.id, otro.version)]);
    assert.deepEqual(r.map((x) => x.status).sort(), ['fulfilled', 'rejected']);
    assert.ok(r.some((x) => x.status === 'rejected' && x.reason instanceof ConflictoDeVersion));
    assert.equal((await pv.lee(l.id)).length, 2);
  });

  test(`${nombre}: no guarda la página de otro negocio, una mal formada ni en una landing que no existe`, async () => {
    const a = await abre();
    const s = await turno();
    const ajena = await especificacion('nogal-y-sal', 'comedores-de-oficina', 'compara');
    await assert.rejects(a.crea({ ...nueva(ajena), inquilino: 'turno-25' }), codigo('otro-negocio'));
    await assert.rejects(a.crea(nueva({ ...s, bloques: 'x' } as unknown as Especificacion)), codigo('invalida'));
    await assert.rejects(a.crea({ ...nueva(s), inquilino: '../turno-25' }), codigo('invalida'));
    const l = await a.crea(nueva(s));
    const pv = a.versiones('turno-25');
    const v1 = (await pv.lee(l.id))[0]!;
    await assert.rejects(pv.agrega(l.id, { ...v1, numero: 2, especificacion: ajena }), codigo('otro-negocio'));
    await assert.rejects(pv.agrega(l.id, { ...v1, numero: 2, movimiento: { op: 'borra-todo' } } as never), codigo('invalida'));
    await assert.rejects(pv.agrega('10000000-0000-4000-8000-000000000999', { ...v1, numero: 2 }), codigo('no-existe'));
    assert.equal((await a.lee('turno-25', l.id))!.version, 1);
  });
}

test('supabase: otro negocio y quien no es miembro no ven ni editan la landing, ni por las funciones ni por SQL', async () => {
  const db = await base();
  const ana = almacenSupabase(como(db, 'authenticated', ANA));
  const s = await turno();
  const l = await ana.crea(nueva(s));
  const v1 = (await ana.versiones('turno-25').lee(l.id))[0]!;
  for (const usuario of [BETO, CIRO]) {
    const otro = almacenSupabase(como(db, 'authenticated', usuario));
    assert.deepEqual(await otro.lista('turno-25'), []);
    assert.equal(await otro.lee('turno-25', l.id), null);
    assert.deepEqual(await otro.versiones('turno-25').lee(l.id), []);
    await assert.rejects(otro.versiones('turno-25').agrega(l.id, { ...v1, numero: 2 }), codigo('no-existe'));
    await assert.rejects(otro.crea(nueva(s, `trio:${usuario}`)), codigo('sin-permiso'));
    assert.deepEqual((await sqlComo(db, 'authenticated', usuario, 'select count(*)::int as n from lp_landing union all select count(*)::int from lp_version')).rows, [{ n: 0 }, { n: 0 }]);
    await assert.rejects(sqlComo(db, 'authenticated', usuario, `insert into lp_version (landing, numero, especificacion, movimiento) values ('${l.id}', 2, '${JSON.stringify(s).replaceAll("'", "''")}', '{"op":"inicio"}')`), /row-level security/);
    await assert.rejects(sqlComo(db, 'authenticated', usuario, `insert into lp_membresia (inquilino, usuario, rol) values ('turno-25', '${usuario}', 'dueno')`), /permission denied/);
  }
  assert.equal((await ana.lee('turno-25', l.id))!.version, 1);
  assert.deepEqual((await ana.lista('nogal-y-sal')), [], 'Ana tampoco ve lo de Nogal y Sal');
});

test('supabase: anon no ejecuta nada; una versión no se reescribe ni se borra; autor y hora los pone la base', async () => {
  const db = await base();
  const ana = almacenSupabase(como(db, 'authenticated', ANA));
  const l = await ana.crea(nueva(await turno()));
  await assert.rejects(almacenSupabase(como(db, 'anon', null)).lista('turno-25'), codigo('sin-permiso'));
  await assert.rejects(sqlComo(db, 'anon', null, 'select * from lp_landing'), /permission denied/);
  for (const sql of [
    `update lp_version set especificacion = '{}'::jsonb`, 'delete from lp_version', `update lp_landing set version_actual = 9`,
    'delete from lp_landing', `insert into lp_landing (inquilino, ruta, titulo, creada_por) values ('turno-25', '/x/', 'x', '${BETO}')`,
    `insert into lp_version (landing, numero, especificacion, movimiento, autor) values ('${l.id}', 2, '{}', '{}', '${BETO}')`,
  ]) await assert.rejects(sqlComo(db, 'authenticated', ANA, sql), /permission denied/, sql);
  const ajena = JSON.stringify(await especificacion('nogal-y-sal', 'comedores-de-oficina', 'compara')).replaceAll("'", "''");
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `insert into lp_version (landing, numero, especificacion, movimiento) values ('${l.id}', 2, '${ajena}', '{"op":"inicio"}')`), /otro negocio/);
  const [v1] = await ana.versiones('turno-25').lee(l.id);
  assert.equal(v1!.autor, ANA);
  assert.equal(l.creadaPor, ANA);
  assert.notEqual(v1!.cuando, CUANDO, 'la hora es de la base, no de quien llama');
});

test('supabase: la biblioteca de un negocio no la ve ni la llena otro, ni por SQL; autor y hora los pone la base', async () => {
  const db = await base();
  const s = await turno();
  const g = await almacenSupabase(como(db, 'authenticated', ANA)).biblioteca('turno-25').guarda({ nombre: 'Casos', bloque: casosDe(s), autor: 'beto', cuando: CUANDO });
  assert.equal(g.autor, ANA);
  assert.notEqual(g.creado, CUANDO);
  for (const usuario of [BETO, CIRO]) {
    const otro = almacenSupabase(como(db, 'authenticated', usuario)).biblioteca('turno-25');
    assert.deepEqual(await otro.lista(), []);
    await assert.rejects(otro.guarda({ nombre: 'Colado', bloque: casosDe(s), autor: 'x', cuando: CUANDO }), codigo('sin-permiso'));
    assert.deepEqual((await sqlComo(db, 'authenticated', usuario, 'select count(*)::int as n from lp_bloque_guardado')).rows, [{ n: 0 }]);
  }
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `insert into lp_bloque_guardado (inquilino, nombre, bloque) values ('turno-25', 'Portada', '{"tipo":"hero"}')`), /check constraint/);
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `update lp_bloque_guardado set nombre = 'otro'`), /permission denied/);
  await assert.rejects(almacenSupabase(como(db, 'anon', null)).biblioteca('turno-25').lista(), codigo('sin-permiso'));
});

test('supabase: otro negocio no ve ni aprueba; quién y cuándo los pone la base; una aprobación no se reescribe', async () => {
  const db = await base();
  const ana = almacenSupabase(como(db, 'authenticated', ANA));
  const l = await ana.crea(nueva(await turno()));
  const hecha = await ana.aprobaciones('turno-25').aprueba(l.id, { ...aprobacion(1), autor: 'beto' });
  assert.equal(hecha.autor, ANA);
  assert.notEqual(hecha.cuando, CUANDO);
  for (const usuario of [BETO, CIRO]) {
    const otro = almacenSupabase(como(db, 'authenticated', usuario)).aprobaciones('turno-25');
    assert.deepEqual(await otro.lee(l.id), []);
    await assert.rejects(otro.aprueba(l.id, aprobacion(1)), codigo('no-existe'));
    await assert.rejects(sqlComo(db, 'authenticated', usuario, `insert into lp_aprobacion (landing, version, huella, gates) values ('${l.id}', 1, '${HUELLA}', 1)`), /row-level security|duplicate key/);
  }
  for (const sql of [`update lp_aprobacion set huella = '${'c'.repeat(64)}'`, 'delete from lp_aprobacion', `insert into lp_aprobacion (landing, version, huella, gates, aprobada_por) values ('${l.id}', 1, '${HUELLA}', 1, '${BETO}')`]) {
    await assert.rejects(sqlComo(db, 'authenticated', ANA, sql), /permission denied/, sql);
  }
  await assert.rejects(sqlComo(db, 'authenticated', ANA, `insert into lp_aprobacion (landing, version, huella, gates) values ('${l.id}', 1, 'nohex', 1)`), /check constraint/);
});

test('supabase: la migración no deja una política abierta ni una para anon', async () => {
  const db = await base();
  const tablas = (await db.query<{ n: string; rls: boolean }>(`select relname as n, relrowsecurity as rls from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relname like 'lp\\_%' order by 1`)).rows;
  assert.deepEqual(tablas, [{ n: 'lp_aprobacion', rls: true }, { n: 'lp_bloque_guardado', rls: true }, { n: 'lp_inquilino', rls: true }, { n: 'lp_landing', rls: true }, { n: 'lp_membresia', rls: true }, { n: 'lp_version', rls: true }]);
  const politicas = (await db.query<{ roles: string; qual: string | null; check: string | null }>(`select roles::text, qual, with_check as check from pg_policies where tablename like 'lp\\_%'`)).rows;
  assert.equal(politicas.length, 10);
  assert.ok(politicas.every((p) => p.roles === '{authenticated}'), JSON.stringify(politicas));
  assert.ok(politicas.every((p) => /auth\.uid\(\)|lp_es_miembro|lp_puede_landing/.test(`${p.qual ?? ''}${p.check ?? ''}`)));
  assert.doesNotMatch(SQL.replace(/--.*$/gm, ''), /using\s*\(\s*true\s*\)|service_role/i);
});
