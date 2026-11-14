/**
 * Las credenciales de agente en la base (spec 016, fase 8, RF-61 a RF-63 y RF-65): todas las migraciones `lp_` en PGlite,
 * dos clientes sintéticos. El escenario compartido con el archivo y, además, lo que solo la base puede garantizar: nadie
 * lee la huella, la bitácora no se escribe a mano ni se cambia, una revocada no vuelve, y el rol `lp_agente` no lee
 * ninguna tabla (tampoco los contactos) ni ejecuta nada fuera de `lp_agente_api`. Las siembras rompen la migración y
 * exigen que caiga lo que le toca.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PGlite } from '@electric-sql/pglite';
import { A, ANA, B, BETO, CIRO, CUANDO, LAB } from './_acceso.ts';
import { escenarioDeAgentes, huellaDe } from './_agentes.ts';
import { almacenDe, base, comoRol, consulta, falla, migracion } from './_base.ts';
import { almacenSupabase } from '../dist/almacen/index.js';

const ESTA = '20261114100000_lp_plano_agentes.sql';
const porDebajo = (db: PGlite, usuario: string, sql: string) => comoRol(db, 'authenticated', usuario, (tx) => tx.query(sql));
const cuenta = async (db: PGlite, usuario: string, tabla: string) =>
  Number((await comoRol(db, 'authenticated', usuario, (tx) => tx.query<{ n: number }>(`select count(*)::int as n from ${tabla}`))).rows[0]?.n);

async function rotas(db: PGlite): Promise<string[]> {
  const fallos: string[] = [];
  const exige = (nombre: string, ok: boolean) => { if (!ok) fallos.push(nombre); };
  const como = almacenDe(db);
  const entrada = como(LAB).entradaDeAgentes();

  exige('alguien del cliente no da una credencial', (await falla(como(ANA).agentes(A).emite('Hermes', huellaDe(1), ANA, CUANDO))) !== 'paso');
  const c = await como(LAB).agentes(A).emite('Hermes', huellaDe(1), LAB, CUANDO).catch(() => null);
  exige('el laboratorio la da, a su nombre', c?.creadaPor === LAB && c.revocada === null);
  exige('quién la dio no lo elige la app', (await falla(porDebajo(db, LAB,
    `insert into lp_credencial_agente (inquilino, nombre, huella_secreto, creada_por) values ('${A}', 'Otro', '${huellaDe(2)}', '${ANA}')`))) !== 'paso');
  exige('nadie lee la huella', (await falla(porDebajo(db, LAB, 'select huella_secreto from lp_credencial_agente'))) !== 'paso');
  exige('otro negocio no la ve', (await cuenta(db, CIRO, 'lp_credencial_agente').catch(() => -1)) === 0);
  await entrada.anota(huellaDe(1), { accion: 'ajusta', objeto: '/api/landings/x', resultado: 'hecha (200)', cuando: CUANDO }).catch(() => undefined);
  exige('la galería anota con la huella', (await como(BETO).agentes(A).bitacora().catch(() => [])).length === 1);
  exige('otro negocio no ve su bitácora', (await cuenta(db, CIRO, 'lp_bitacora_agente').catch(() => -1)) === 0);
  exige('la bitácora no se escribe a mano', (await falla(porDebajo(db, LAB,
    `insert into lp_bitacora_agente (credencial, inquilino, accion, resultado) values ('${c?.id}', '${A}', 'lista', 'hecha (200)')`))) !== 'paso');
  exige('la bitácora no se cambia ni se borra', (await falla(porDebajo(db, LAB, `update lp_bitacora_agente set resultado = 'otra'`))) !== 'paso'
    && (await falla(porDebajo(db, LAB, 'delete from lp_bitacora_agente'))) !== 'paso');
  exige('de una credencial no cambia el nombre ni el negocio', (await falla(porDebajo(db, LAB, `update lp_credencial_agente set nombre = 'Otro nombre' where id = '${c?.id}'`))) !== 'paso');
  exige('una credencial no se borra', (await falla(porDebajo(db, LAB, `delete from lp_credencial_agente where id = '${c?.id}'`))) !== 'paso'
    && (await como(BETO).agentes(A).lista().catch(() => [])).length === 1);
  exige('sin el permiso de aprobar no se revoca, ni por debajo', (await falla(porDebajo(db, BETO, `update lp_credencial_agente set revocada_en = now() where id = '${c?.id}'`))) !== 'paso');
  await como(LAB).agentes(A).revoca(c?.id ?? '', LAB, CUANDO).catch(() => null);
  exige('el laboratorio la revoca', (await entrada.conectado(huellaDe(1)).catch(() => null))?.revocada === true);
  exige('una revocada no vuelve', (await falla(porDebajo(db, LAB, `update lp_credencial_agente set revocada_en = null where id = '${c?.id}'`))) !== 'paso'
    && (await entrada.conectado(huellaDe(1)).catch(() => null))?.revocada === true);

  // El rol de los agentes: solo su punto de entrada.
  const agente = consulta(db, 'lp_agente');
  exige('el agente no lee tablas', (await falla(agente('select * from lp_credencial_agente', []))) !== 'paso' && (await falla(agente('select * from lp_landing', []))) !== 'paso');
  exige('el agente no ve contactos (RF-65)', (await falla(agente('select * from lp_contacto', []))) !== 'paso' && (await falla(agente('select * from lp_bitacora_contactos', []))) !== 'paso');
  const ejecuta = await agente(`select p.oid::regprocedure::text as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname not in ('pg_catalog', 'information_schema', 'lp_agente_api') and n.nspname not like 'pg_%'
      and has_schema_privilege('lp_agente', n.oid, 'usage') and has_function_privilege('lp_agente', p.oid, 'execute') and p.proname like 'lp%'`, []).catch(() => null);
  exige('el agente no ejecuta nada fuera de su entrada', ejecuta !== null && ejecuta.rows.length === 0);
  exige('una persona no usa la entrada de los agentes', (await falla(comoRol(db, 'authenticated', LAB, (tx) => tx.query(`select lp_agente_api.conectado('${huellaDe(1)}')`)))) !== 'paso');
  exige('anon no lee nada', (await falla(comoRol(db, 'anon', null, (tx) => tx.query(`select public.lp_credenciales_agente('${A}')`)))) === '42501');
  assert.ok(B);
  return fallos;
}

test('las credenciales de agente cumplen en la base lo mismo que en el archivo', async () => {
  const db = await base();
  const como = almacenDe(db);
  await escenarioDeAgentes(como, () => como(LAB).entradaDeAgentes());
});

test('la migración de verdad cumple las garantías de las credenciales de agente', async () => {
  assert.deepEqual(await rotas(await base()), []);
});

test('sin la conexión de los agentes, ningún agente entra', async () => {
  const db = await base();
  const sinAgente = almacenSupabase({ rpc: async () => ({ data: null, error: null }) }).entradaDeAgentes();
  assert.equal(await falla(sinAgente.conectado(huellaDe(1))), 'sin-permiso');
  assert.ok(db);
});

const SIEMBRAS: readonly (readonly [string, readonly (readonly [string, string])[], string])[] = [
  ['alguien del cliente la da', [[`    if not lp_privado.lp_es_laboratorio() then
      raise exception 'la credencial de un agente la da el laboratorio'`, `    if false then
      raise exception 'la credencial de un agente la da el laboratorio'`]], 'alguien del cliente no da una credencial'],
  ['la app elige quién la dio', [['    new.creada_por := v_uid;\n', ''], ['grant insert (inquilino, nombre, huella_secreto)', 'grant insert (inquilino, nombre, huella_secreto, creada_por)']], 'quién la dio no lo elige la app'],
  ['la huella se lee', [['grant select (id, inquilino, nombre, creada_por, creada_en, revocada_por, revocada_en) on public.lp_credencial_agente', 'grant select on public.lp_credencial_agente']], 'nadie lee la huella'],
  ['otro negocio la ve', [[`create policy "miembro: ver" on public.lp_credencial_agente for select to authenticated using (lp_privado.lp_es_miembro(inquilino));`,
    `create policy "miembro: ver" on public.lp_credencial_agente for select to authenticated using (true);`]], 'otro negocio no la ve'],
  ['la bitácora se escribe a mano', [['grant select on public.lp_bitacora_agente to authenticated;', `grant select, insert on public.lp_bitacora_agente to authenticated;
drop policy if exists "miembro: anota" on public.lp_bitacora_agente;
create policy "miembro: anota" on public.lp_bitacora_agente for insert to authenticated with check (true);`]], 'la bitácora no se escribe a mano'],
  ['cualquiera revoca', [[`  if not (lp_privado.lp_es_laboratorio() or lp_privado.lp_tiene(new.inquilino, 'aprueba')) then
    raise exception 'la revoca`, `  if false then
    raise exception 'la revoca`]], 'sin el permiso de aprobar no se revoca, ni por debajo'],
  ['una revocada vuelve', [[`  if old.revocada_en is not null then
    raise exception 'una credencial revocada no vuelve' using errcode = '42501';
  end if;`, `  if old.revocada_en is not null then
    new.revocada_por := null;
    return new;
  end if;`]], 'una revocada no vuelve'],
  ['el agente lee tablas', [['grant usage on schema lp_agente_api to lp_agente;', 'grant usage on schema lp_agente_api to lp_agente;\ngrant select on public.lp_landing to lp_agente;']], 'el agente no lee tablas'],
  ['el agente ejecuta lo de las personas', [[`    execute format('revoke execute on function public.%s from public, anon, lp_formulario, lp_publicador, lp_revisor, lp_medios, lp_agente', f);`,
    `    execute format('revoke execute on function public.%s from anon, lp_formulario, lp_publicador, lp_revisor, lp_medios', f);
    execute format('grant execute on function public.%s to lp_agente', f);`]], 'el agente no ejecuta nada fuera de su entrada'],
  ['una persona usa la entrada de los agentes', [['grant execute on function lp_agente_api.conectado(text) to lp_agente;', 'grant execute on function lp_agente_api.conectado(text) to lp_agente, authenticated;\ngrant usage on schema lp_agente_api to authenticated;']], 'una persona no usa la entrada de los agentes'],
];

test('cada siembra sobre la migración de agentes rompe la garantía que le toca', async () => {
  const real = migracion(ESTA);
  for (const [nombre, pares, garantia] of SIEMBRAS) {
    let sembrada = real;
    for (const [original, sembrado] of pares) {
      assert.ok(sembrada.includes(original), `${nombre}: la siembra ya no encuentra su texto`);
      sembrada = sembrada.replace(original, sembrado);
    }
    const fallos = await rotas(await base({ [ESTA]: sembrada }));
    assert.ok(fallos.includes(garantia), `${nombre}: no cayó «${garantia}» (cayeron: ${JSON.stringify(fallos)})`);
  }
});
