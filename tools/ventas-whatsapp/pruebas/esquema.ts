/**
 * La propuesta de esquema, validada en un Postgres 17 EFÍMERO (PGlite, en proceso, sin red ni
 * Docker) con un Supabase mínimo imitado. NO se aplica a ninguna base: se prueba y se tira.
 * Comprueba: se aplica dos veces (idempotente); toda tabla con RLS y con `inquilino_id`; el panel
 * de un dueño no ve, no escribe y no modifica lo de otro inquilino; y la idempotencia vive en el
 * esquema (wamid, origen_wamid, event_id únicos). Del modo agencia (fase 8): la persona de la agencia ve solo los
 * clientes que tiene asignados en t25, la versión y la cadena no se reescriben, las huellas y las constancias no las lee
 * ninguna sesión, y sacar a un cliente borra todo lo suyo salvo su constancia y los casos comunes.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';

const SQL = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'migraciones', 'propuesta-ventas-whatsapp.sql'), 'utf8');
const SUPABASE_MINIMO = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;
create schema t25;
create table t25.workspace_personas (workspace_id text not null, usuario_id text not null, primary key (workspace_id, usuario_id));
`;
const DUENA_RESTAURANTE = '11111111-1111-1111-1111-111111111111';
const DUENA_TIENDA = '22222222-2222-2222-2222-222222222222';

async function base() {
  const db = new PGlite();
  await db.exec(SUPABASE_MINIMO);
  await db.exec(SQL);
  await db.exec(SQL);
  await db.exec(`
    insert into vw_inquilino (id, nombre, giro, waba_id, phone_number_id, dataset_id, catalogo_id) values
      ('pyme_restaurante', 'La Parroquia de Doña Chela', 'restaurante', 'waba_1', 'pn_1', 'ds_1', 'cat_1'),
      ('pyme_tienda', 'Huipiles Xalapeños', 'tienda', 'waba_2', 'pn_2', 'ds_2', 'cat_2');
    insert into vw_miembro values ('pyme_restaurante', '${DUENA_RESTAURANTE}', 'dueno'), ('pyme_tienda', '${DUENA_TIENDA}', 'dueno');
    insert into vw_contacto (inquilino_id, wa_id) values ('pyme_restaurante', '522291112233'), ('pyme_tienda', '522281112233');
    insert into vw_conversacion (inquilino_id, id, context_id, wa_id) values ('pyme_restaurante', 'conv_a', 'ctx_a', '522291112233'), ('pyme_tienda', 'conv_b', 'ctx_b', '522281112233');
    insert into vw_pedido (inquilino_id, id, conversacion_id, origen_wamid, items, subtotal_centavos, total_centavos, estado) values
      ('pyme_restaurante', 'ped_1', 'conv_a', 'wamid.A', '[]', 19000, 22500, 'pagado'),
      ('pyme_tienda', 'ped_1', 'conv_b', 'wamid.B', '[]', 95000, 101000, 'pagado');
  `);
  return db;
}

const como = async (db: PGlite, usuario: string, sql: string) => {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${usuario}', false);`);
  try { return await db.query(sql); } finally { await db.exec('reset role;'); }
};

test('esquema: se aplica dos veces; toda tabla con RLS y con inquilino_id', async () => {
  const db = await base();
  const sinRls = await db.query<{ n: string }>(`select relname as n from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relname like 'vw_%' and not relrowsecurity`);
  assert.deepEqual(sinRls.rows, []);
  const tablas = await db.query<{ n: string }>(`select relname as n from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relname like 'vw_%'`);
  assert.equal(tablas.rows.length, 21);
  const sinInquilino = await db.query<{ n: string }>(`select c.relname as n from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname like 'vw_%' and c.relname not in ('vw_inquilino', 'vw_caso_comun')
    and not exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'inquilino_id')`);
  assert.deepEqual(sinInquilino.rows, []);
});

test('RLS: la dueña del restaurante no ve, no escribe y no modifica lo de la tienda', async () => {
  const db = await base();
  const suyos = await como(db, DUENA_RESTAURANTE, 'select inquilino_id, id from vw_pedido');
  assert.deepEqual(suyos.rows, [{ inquilino_id: 'pyme_restaurante', id: 'ped_1' }]);
  const inquilinos = await como(db, DUENA_RESTAURANTE, 'select id from vw_inquilino');
  assert.deepEqual(inquilinos.rows, [{ id: 'pyme_restaurante' }]);
  await assert.rejects(como(db, DUENA_RESTAURANTE, `insert into vw_producto (inquilino_id, retailer_id, nombre, precio_centavos, existencias) values ('pyme_tienda', 'x', 'x', 100, 1)`), /row-level security/);
  const cambio = await como(db, DUENA_RESTAURANTE, `update vw_pedido set total_centavos = 1 where inquilino_id = 'pyme_tienda'`);
  assert.equal(cambio.affectedRows ?? 0, 0);
  const intacto = await db.query<{ total_centavos: number }>(`select total_centavos from vw_pedido where inquilino_id = 'pyme_tienda'`);
  assert.equal(Number(intacto.rows[0]!.total_centavos), 101000);
  const anonimo = await db.exec(`set role anon;`).then(() => db.query('select count(*) from vw_pedido').then(() => 'leyó', () => 'sin permiso'));
  await db.exec('reset role;');
  assert.equal(anonimo, 'sin permiso');
});

test('idempotencia en el esquema: wamid, origen_wamid y event_id únicos por inquilino', async () => {
  const db = await base();
  await db.exec(`insert into vw_mensaje (inquilino_id, wamid, conversacion_id, direccion, autor, tipo, resumen, instante) values ('pyme_restaurante', 'wamid.X', 'conv_a', 'entrante', 'cliente', 'text', 'hola', now())`);
  await assert.rejects(db.exec(`insert into vw_mensaje (inquilino_id, wamid, conversacion_id, direccion, autor, tipo, resumen, instante) values ('pyme_restaurante', 'wamid.X', 'conv_a', 'entrante', 'cliente', 'text', 'hola', now())`), /duplicate key/);
  await assert.rejects(db.exec(`insert into vw_pedido (inquilino_id, id, conversacion_id, origen_wamid, items, subtotal_centavos, total_centavos, estado) values ('pyme_restaurante', 'ped_2', 'conv_a', 'wamid.A', '[]', 1, 1, 'carrito')`), /duplicate key/);
  await db.exec(`insert into vw_evento_conversion (inquilino_id, event_id, nombre, conversacion_id, estado) values ('pyme_restaurante', 'ped_1:Purchase', 'Purchase', 'conv_a', 'aceptado')`);
  await assert.rejects(db.exec(`insert into vw_evento_conversion (inquilino_id, event_id, nombre, conversacion_id, estado) values ('pyme_restaurante', 'ped_1:Purchase', 'Purchase', 'conv_a', 'aceptado')`), /duplicate key/);
  await db.exec(`insert into vw_uso_ia (inquilino_id, id, conversacion_id, modelo, simulado) values ('pyme_restaurante', 'u1', 'conv_a', 'real', false)`);
  const uso = await db.query<{ costo_micro_usd: number | null }>(`select costo_micro_usd from vw_uso_ia where id = 'u1'`);
  assert.equal(uso.rows[0]!.costo_micro_usd, null, 'sin datos de uso: costo NULL, no cero');
});

// ── Modo agencia ──────────────────────────────────────────────────────────────────────────────────────────────────
const ANA = '33333333-3333-3333-3333-333333333333';
const CIRO = '44444444-4444-4444-4444-444444444444';
const H = 'a'.repeat(64);

/** Los dos clientes, cada uno en su workspace de t25: ana tiene asignado el restaurante; ciro, ninguno. */
async function conAgencia() {
  const db = await base();
  await db.exec(`
    update vw_inquilino set workspace_id = 'ws_' || id;
    insert into t25.workspace_personas values ('ws_pyme_restaurante', '${ANA}');
    insert into vw_version (inquilino_id, id, n, huella, contenido, creada_en, por) values
      ('pyme_restaurante', 'v1', 1, '${H}', '{}', now(), 'ana'), ('pyme_tienda', 'v1', 1, '${H}', '{}', now(), 'beto');
    insert into vw_eslabon (inquilino_id, seq, instante, tipo, ref, huella, actor, anterior, hash) values
      ('pyme_restaurante', 1, now(), 'ACCESO_AGENCIA', 'x', '${H}', 'agencia:ana', '0', '${H}');
    insert into vw_huella (inquilino_id, id, wa_id, instante, hs) values ('pyme_restaurante', 'h1', '522291112233', now(), array['${H}']);
    insert into vw_informe (inquilino_id, mes, datos, generado_en) values ('pyme_restaurante', '2026-10', '{}', now());
    insert into vw_caso_comun (id, titulo, turnos, espera, por, en) values ('queja', 'Una queja pasa', '[]', '[]', 'ana', now());
  `);
  return db;
}

test('modo agencia: la persona ve solo los clientes que tiene asignados en t25, y el dueño solo su informe', async () => {
  const db = await conAgencia();
  assert.deepEqual((await como(db, ANA, 'select inquilino_id from vw_version')).rows, [{ inquilino_id: 'pyme_restaurante' }]);
  assert.deepEqual((await como(db, ANA, 'select id from vw_conversacion')).rows, [{ id: 'conv_a' }], 'las conversaciones de su cliente (RF-112)');
  assert.deepEqual((await como(db, CIRO, 'select inquilino_id from vw_version')).rows, [], 'sin asignación no ve nada');
  await assert.rejects(como(db, CIRO, `insert into vw_marca (inquilino_id, id, wamid, conversacion_id, motivo, por, en) values ('pyme_restaurante', 'm1', 'w', 'conv_a', 'tono', 'ciro', now())`), /row-level security/);
  await assert.rejects(como(db, ANA, `insert into vw_marca (inquilino_id, id, wamid, conversacion_id, motivo, por, en) values ('pyme_tienda', 'm1', 'w', 'conv_b', 'tono', 'ana', now())`), /row-level security/);
  await assert.rejects(como(db, ANA, `insert into vw_marca (inquilino_id, id, wamid, conversacion_id, motivo, por, en) values ('pyme_restaurante', 'm2', 'w', 'conv_a', 'me cae mal', 'ana', now())`), /check constraint/, 'el motivo es de la lista');
  assert.deepEqual((await como(db, DUENA_RESTAURANTE, 'select mes from vw_informe')).rows, [{ mes: '2026-10' }]);
  assert.deepEqual((await como(db, DUENA_RESTAURANTE, 'select id from vw_version')).rows, [], 'las versiones son de la agencia');
  assert.deepEqual((await como(db, ANA, 'select id from vw_caso_comun')).rows, [{ id: 'queja' }]);
  assert.deepEqual((await como(db, DUENA_RESTAURANTE, 'select id from vw_caso_comun')).rows, [], 'los casos comunes son de la agencia');
});

test('modo agencia: la versión y la cadena no se reescriben, y las huellas y las constancias no las lee ninguna sesión', async () => {
  const db = await conAgencia();
  await assert.rejects(db.exec(`update vw_version set contenido = '{"x":1}' where id = 'v1'`), /no se modifica/, 'ni el dueño de la base');
  await assert.rejects(como(db, ANA, `update vw_eslabon set actor = 'nadie'`), /permission denied/);
  await assert.rejects(como(db, ANA, 'delete from vw_eslabon'), /permission denied/);
  await assert.rejects(como(db, ANA, 'select * from vw_huella'), /permission denied/);
  await assert.rejects(como(db, ANA, 'select * from vw_constancia_borrado'), /permission denied/);
});

test('modo agencia: sacar a un cliente borra todo lo suyo; quedan su constancia y los casos comunes', async () => {
  const db = await conAgencia();
  await db.exec(`insert into vw_constancia_borrado (inquilino_id, en, constancia, firma) values ('pyme_restaurante', now(), '{"borrado":{}}', 'firma')`);
  await db.exec(`delete from vw_inquilino where id = 'pyme_restaurante'`);
  const tablas = (await db.query<{ n: string }>(`select c.relname as n from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname like 'vw_%'
    and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'inquilino_id')`)).rows.map((r) => r.n);
  const quedan: string[] = [];
  for (const t of tablas) if (Number((await db.query<{ n: number }>(`select count(*) as n from ${t} where inquilino_id = 'pyme_restaurante'`)).rows[0]!.n) > 0) quedan.push(t);
  assert.deepEqual(quedan, ['vw_constancia_borrado']);
  assert.equal(Number((await db.query<{ n: number }>('select count(*) as n from vw_caso_comun')).rows[0]!.n), 1);
  assert.equal(Number((await db.query<{ n: number }>(`select count(*) as n from vw_version where inquilino_id = 'pyme_tienda'`)).rows[0]!.n), 1, 'el otro cliente sigue');
});
