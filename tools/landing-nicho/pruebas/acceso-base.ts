/**
 * Quién puede qué en la base (spec 016, fase 1 del PRP-015): todas las migraciones `lp_` aplicadas dos veces en un
 * Postgres REAL y efímero (PGlite, en proceso, sin red), actuando como cada rol con dos clientes sintéticos. Se prueba
 * el caso malo: lo de otro negocio no se lee, sin el permiso no se aprueba, no se ven contactos ni se publica, una
 * aprobación sin revisión del Supervisor se rechaza y la revisión solo la escribe el revisor.
 *
 * Las siembras rompen la migración a propósito (una política abierta, un permiso sin comprobar, un disparador que
 * falta) y exigen que alguna garantía caiga: si una siembra pasa, la prueba no estaba mirando.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { almacenSupabase, type ClienteRpc, type PuertoAlmacen } from '../dist/almacen/index.js';
import type { Consulta } from '../dist/contactos/postgres.js';
import { A, ANA, B, BETO, CIRO, LAB, escenarioDeAcceso, escenarioDeRevision, revisionDe } from './_acceso.ts';
import { REPO, especificacion } from './_ayuda.ts';

const DIR = join(REPO, 'supabase/migrations');
const ESTA = '20261112100000_lp_plano_acceso.sql';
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

/** Todas las migraciones `lp_` en orden, dos veces; `esta` reemplaza el texto de la de esta fase (para sembrar). */
async function base(esta = readFileSync(join(DIR, ESTA), 'utf8')): Promise<PGlite> {
  const sql = MIGRACIONES.map((f) => (f === ESTA ? esta : readFileSync(join(DIR, f), 'utf8'))).join('\n');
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

type Rol = 'authenticated' | 'anon' | 'lp_revisor' | 'lp_publicador';

async function comoRol<T>(db: PGlite, rol: Rol, usuario: string | null, f: (tx: Parameters<Parameters<PGlite['transaction']>[0]>[0]) => Promise<T>): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.exec(`set local role ${rol}`);
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario ?? '']);
    return f(tx);
  });
}

/** Lo que haría PostgREST con el JWT de la persona. */
function rpc(db: PGlite, rol: Rol, usuario: string | null): ClienteRpc {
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
const consulta = (db: PGlite, rol: Rol): Consulta => (sql, params) => comoRol(db, rol, null, async (tx) => tx.query<Record<string, unknown>>(sql, [...params]));

const almacenDe = (db: PGlite) => (usuario: string): PuertoAlmacen => almacenSupabase(rpc(db, 'authenticated', usuario), { revisor: consulta(db, 'lp_revisor') });

async function falla(p: Promise<unknown>): Promise<string> {
  try { await p; return 'paso'; } catch (e) { return (e as { code?: string }).code ?? 'error'; }
}

test('la base cumple las mismas reglas que el archivo del laboratorio para dar y quitar permisos', async () => {
  const db = await base();
  await escenarioDeAcceso(almacenDe(db));
  const otro = almacenDe(db);
  assert.deepEqual(await otro(CIRO).accesos(A).bitacora(), [], 'RF-2: la bitácora de otro negocio no se ve');
  assert.deepEqual(await otro(CIRO).accesos(A).miembros(), [], 'ni sus miembros');
});

test('la revisión se guarda con su huella, la lee la galería reiniciada y solo la escribe el revisor', async () => {
  const db = await base();
  const id = await escenarioDeRevision(almacenDe(db), almacenDe(db));
  assert.deepEqual(await almacenDe(db)(CIRO).revisiones(A).lee(id), [], 'RF-3: la de otro negocio no existe');
  const conSesion = almacenSupabase(rpc(db, 'authenticated', ANA));
  await assert.rejects(conSesion.revisiones(A).guarda(id, revisionDe(1, 'c'.repeat(64))), /solo el revisor/);
  assert.equal(await falla(comoRol(db, 'authenticated', ANA, (tx) => tx.query(`insert into lp_revision (landing, numero, huella, aprobada, veredicto) values ('${id}', 1, '${'c'.repeat(64)}', true, '{}')`))), '42501');
  assert.equal(await falla(comoRol(db, 'authenticated', ANA, (tx) => tx.query(`select lp_revisor_api.guarda_revision('${A}', '${id}', 1, '${'c'.repeat(64)}', true, '{}')`))), '42501');
});

/**
 * Cada garantía de la fase contra una base: devuelve las que NO se cumplen. Vacío = verde. Así la misma batería juzga
 * la migración de verdad y cada siembra.
 */
async function rotas(db: PGlite): Promise<string[]> {
  const fallos: string[] = [];
  const exige = (nombre: string, ok: boolean) => { if (!ok) fallos.push(nombre); };
  const como = almacenDe(db);
  const s = await especificacion(A, 'comedores-de-oficina', 'descubre');
  const l = await como(ANA).crea({ inquilino: A, titulo: 'Comedores', origen: 'trio:siembra', especificacion: s, autor: ANA, cuando: '2026-11-12T10:00:00.000Z' });
  const h = 'd'.repeat(64);

  exige('lo de otro negocio no se lee', (await como(CIRO).lee(A, l.id)) === null);
  exige('quien no es del laboratorio no da aprobar', (await falla(como(ANA).accesos(A).otorga(ANA, BETO, 'aprueba'))) !== 'paso');
  exige('el laboratorio no se da ver contactos', (await falla(como(LAB).accesos(A).otorga(LAB, LAB, 've_contactos'))) !== 'paso');

  await db.exec(`insert into lp_permiso (inquilino, usuario, permiso) values ('${A}', '${ANA}', 'aprueba'), ('${A}', '${ANA}', 'publica'), ('${A}', '${ANA}', 've_contactos') on conflict do nothing`);
  const aprobacion = { version: 1, huella: h, reglasHuella: 'reglas@1', gates: 28, autor: ANA, cuando: '2026-11-12T10:00:00.000Z' };
  exige('sin revisión del Supervisor no se aprueba', (await falla(como(ANA).aprobaciones(A).aprueba(l.id, aprobacion))) !== 'paso');
  await como(ANA).revisiones(A).guarda(l.id, revisionDe(1, h, 'rechazado'));
  exige('con la revisión rechazada no se aprueba', (await falla(como(ANA).aprobaciones(A).aprueba(l.id, aprobacion))) !== 'paso');
  await como(ANA).revisiones(A).guarda(l.id, revisionDe(1, 'e'.repeat(64)));
  exige('la revisión aprobada de otra huella no sirve', (await falla(como(ANA).aprobaciones(A).aprueba(l.id, aprobacion))) !== 'paso');
  await como(ANA).revisiones(A).guarda(l.id, revisionDe(1, h));
  exige('sin el permiso no se aprueba', (await falla(como(BETO).aprobaciones(A).aprueba(l.id, { ...aprobacion, autor: BETO }))) !== 'paso');
  exige('con permiso y revisión, sí', (await falla(como(ANA).aprobaciones(A).aprueba(l.id, aprobacion))) === 'paso');

  await db.exec(`insert into lp_contacto (id, inquilino, clave) values ('30000000-0000-4000-8000-000000000001', '${A}', 'correo:siembra@ejemplo.invalid') on conflict do nothing`);
  const cuantos = async (u: string) => Number((await comoRol(db, 'authenticated', u, (tx) => tx.query<{ n: number }>('select count(*)::int as n from lp_contacto'))).rows[0]?.n);
  exige('sin el permiso no se ven contactos', (await cuantos(BETO)) === 0);
  exige('con el permiso, sí', (await cuantos(ANA)) === 1);
  exige('sin el permiso no se exportan', (await falla(Promise.resolve(rpc(db, 'authenticated', BETO).rpc('lp_exporta_contactos', { p_inquilino: A })).then((r) => { if (r.error) throw r.error; }))) !== 'paso');
  const borra = await comoRol(db, 'authenticated', BETO, (tx) => tx.query(`delete from lp_contacto where inquilino = '${A}'`));
  exige('sin el permiso no se borran', (borra.affectedRows ?? 0) === 0);

  // El dominio de la dirección canónica de la versión: así lo único que falta para publicar es el permiso.
  const host = new URL(s.url.canonica).hostname;
  const dominio = (autor: string, hostname: string) => falla(comoRol(db, 'lp_publicador', null, (tx) => tx.query(`select lp_publicador_api.registra_dominio('${A}', '${hostname}', '${autor}')`)));
  exige('sin el permiso no se registra un dominio', (await dominio(BETO, `beto.${host}`)) !== 'paso');
  exige('con el permiso, sí', (await dominio(ANA, host)) === 'paso');
  await db.exec(`update lp_dominio set verificado = true, verificado_en = now() where hostname = '${host}'`);
  const publica = (autor: string) => falla(comoRol(db, 'lp_publicador', null, (tx) => tx.query(
    `select lp_publicador_api.registra_publicacion('${A}', '${host}', '${s.url.ruta}', '${l.id}', 1, '${h}', '[]'::jsonb, '${autor}', false)`)));
  exige('sin el permiso no se publica', (await publica(BETO)) === 'LP403');
  exige('con el permiso, sí', (await publica(ANA)) === 'paso');
  exige('una persona y un agente no firman la misma versión', (await falla(db.query(`update lp_version set agente = '${CIRO}' where landing = '${l.id}' and numero = 1`))) === '23514');
  exige('anon no pregunta nada', (await falla(comoRol(db, 'anon', null, (tx) => tx.query(`select public.lp_mi_acceso('${A}')`)))) === '42501');
  return fallos;
}

test('la migración de verdad cumple todas las garantías de la fase', async () => {
  assert.deepEqual(await rotas(await base()), []);
});

const SIEMBRAS: readonly (readonly [string, string, string, string])[] = [
  ['política abierta: cualquiera aprueba', `with check (lp_privado.lp_tiene_landing(landing, 'aprueba'))`, 'with check (true)', 'sin el permiso no se aprueba'],
  ['permiso sin comprobar: alguien del cliente da aprobar', `when p_permiso in ('aprueba', 'publica') then lp_privado.lp_es_laboratorio()`, `when p_permiso in ('aprueba', 'publica') then true`, 'quien no es del laboratorio no da aprobar'],
  ['el laboratorio se da ver contactos', `      not lp_privado.lp_es_laboratorio() and lp_privado.lp_tiene(p_inquilino, 've_contactos')`,
    `      lp_privado.lp_es_laboratorio() or lp_privado.lp_tiene(p_inquilino, 've_contactos')`, 'el laboratorio no se da ver contactos'],
  ['sin el disparador de la revisión', 'create trigger lp_aprobacion_revisada before insert', 'create trigger lp_aprobacion_revisada before update', 'sin revisión del Supervisor no se aprueba'],
  ['cualquier revisión aprobada sirve', 'and r.huella = new.huella and r.aprobada', 'and r.aprobada', 'la revisión aprobada de otra huella no sirve'],
  ['contactos abiertos a todo miembro', `using (lp_privado.lp_tiene(inquilino, %L))', t, 've_contactos'`, `using (true)', t`, 'sin el permiso no se ven contactos'],
  ['dominio sin pedir el permiso', 'create trigger lp_dominio_exige_publica before insert', 'create trigger lp_dominio_exige_publica before update', 'sin el permiso no se registra un dominio'],
  ['publicar sin pedir el permiso', 'create trigger lp_publicacion_exige_publica before insert or update', 'create trigger lp_publicacion_exige_publica before update', 'sin el permiso no se publica'],
  ['una versión con dos autores', 'check (autor is null or agente is null)', 'check (true)', 'una persona y un agente no firman la misma versión'],
];

test('cada siembra sobre la migración rompe la garantía que le toca', async () => {
  const real = readFileSync(join(DIR, ESTA), 'utf8');
  for (const [nombre, original, sembrado, garantia] of SIEMBRAS) {
    assert.ok(real.includes(original), `${nombre}: la siembra ya no encuentra su texto`);
    const fallos = await rotas(await base(real.replace(original, sembrado)));
    assert.ok(fallos.includes(garantia), `${nombre}: no cayó «${garantia}» (cayeron: ${JSON.stringify(fallos)})`);
  }
});
