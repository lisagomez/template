/**
 * Los comentarios en la base (spec 016, fase 2 del PRP-015): todas las migraciones `lp_` en PGlite, dos clientes
 * sintéticos. Los ven el laboratorio y el cliente de esa página, no otro negocio; la base firma quién lo dejó; el texto
 * no se edita; y solo una persona lo cierra: sin `auth.uid()` (lo que sería un agente) se rechaza. Las siembras rompen
 * la migración y exigen que caiga la garantía que le toca.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PGlite } from '@electric-sql/pglite';
import { A, ANA, BETO, CIRO, LAB } from './_acceso.ts';
import { almacenDe, base, comoRol, falla, migracion } from './_base.ts';
import { especificacion } from './_ayuda.ts';

const ESTA = '20261112200000_lp_plano_comentarios.sql';
const CUANDO = '2026-11-12T10:00:00.000Z';
/** SQL como el dueño de la base (sin RLS ni permisos de columna) pero con la sesión de alguien: «por debajo». */
const porDebajo = (db: PGlite, usuario: string, sql: string) => db.transaction(async (tx) => {
  await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario]);
  return tx.query(sql);
});
const nuevo = (texto: string, autor: string | null = ANA) => ({ numero: 1, bloque: 1, seccion: 'Casos', texto, autor, agente: null, cuando: CUANDO });

/** Cada garantía de los comentarios contra una base: devuelve las que NO se cumplen. */
async function rotas(db: PGlite): Promise<string[]> {
  const fallos: string[] = [];
  const exige = (nombre: string, ok: boolean) => { if (!ok) fallos.push(nombre); };
  const como = almacenDe(db);
  const s = await especificacion(A, 'comedores-de-oficina', 'descubre');
  const l = await como(ANA).crea({ inquilino: A, titulo: 'Comedores', origen: 'trio:comentarios', especificacion: s, autor: ANA, cuando: CUANDO });

  const c = await como(ANA).comentarios(A).crea(l.id, nuevo('Falta un caso grande.', BETO));
  exige('la base firma a quien lo dejó', c.autor === ANA && c.agente === null);
  exige('lo ve otro del cliente', (await como(BETO).comentarios(A).lista(l.id)).length === 1);
  exige('lo ve el laboratorio', (await como(LAB).comentarios(A).lista(l.id)).length === 1);
  exige('otro negocio no lo ve', (await como(CIRO).comentarios(A).lista(l.id)).length === 0
    && Number((await comoRol(db, 'authenticated', CIRO, (tx) => tx.query<{ n: number }>('select count(*)::int as n from lp_comentario'))).rows[0]?.n) === 0);
  exige('otro negocio no comenta', (await falla(como(CIRO).comentarios(A).crea(l.id, nuevo('intruso', CIRO)))) !== 'paso');
  exige('solo sobre una versión que existe', (await falla(como(ANA).comentarios(A).crea(l.id, { ...nuevo('versión 9'), numero: 9 }))) !== 'paso');
  exige('una persona no edita el texto', (await falla(comoRol(db, 'authenticated', ANA, (tx) => tx.query(`update lp_comentario set texto = 'otro' where id = '${c.id}'`)))) !== 'paso');
  exige('nadie edita el texto, ni por debajo', (await falla(porDebajo(db, ANA, `update lp_comentario set texto = 'otro' where id = '${c.id}'`))) !== 'paso');
  exige('sin persona no se cierra', (await falla(db.query(`update lp_comentario set cerrado_en = now() where id = '${c.id}'`))) !== 'paso');
  exige('ni sin sesión', (await falla(comoRol(db, 'authenticated', null, (tx) => tx.query(`select public.lp_cierra_comentario('${A}', '${l.id}', '${c.id}')`)))) !== 'paso');
  exige('otro negocio no lo cierra', (await falla(como(CIRO).comentarios(A).cierra(l.id, c.id, CIRO, CUANDO))) !== 'paso');

  // Con una siembra, lo que vuelve puede no tener forma de comentario: eso también es una garantía rota.
  const cerrado = await como(BETO).comentarios(A).cierra(l.id, c.id, BETO, CUANDO).catch(() => null);
  exige('lo cierra una persona del negocio, a su nombre', cerrado?.cerrado?.por === BETO);
  const otraVez = await como(ANA).comentarios(A).cierra(l.id, c.id, ANA, CUANDO).catch(() => null);
  exige('cerrado no se reabre ni cambia de dueño', otraVez?.cerrado?.por === BETO);

  await db.query(`insert into lp_comentario (landing, numero, bloque, texto, agente) values ('${l.id}', 1, null, 'del agente', '${CIRO}')`);
  const todos = await como(ANA).comentarios(A).lista(l.id).catch(() => []);
  exige('un agente deja un comentario a su nombre de agente', todos.some((x) => x.agente === CIRO && x.autor === null));
  exige('nunca de los dos a la vez', (await falla(db.query(`insert into lp_comentario (landing, numero, texto, autor, agente) values ('${l.id}', 1, 'doble', '${ANA}', '${CIRO}')`))) === '23514');
  exige('anon no lee nada', (await falla(comoRol(db, 'anon', null, (tx) => tx.query(`select public.lp_comentarios('${A}', '${l.id}')`)))) === '42501');
  return fallos;
}

test('la migración de verdad cumple las garantías de los comentarios', async () => {
  assert.deepEqual(await rotas(await base()), []);
});

/** Cada siembra: los cambios que rompen una garantía (a veces hay dos defensas y hay que quitar las dos). */
const SIEMBRAS: readonly (readonly [string, readonly (readonly [string, string])[], string])[] = [
  ['se cierra sin persona (sin el chequeo ni la restricción)', [
    [`  if (select auth.uid()) is null then
    raise exception 'cerrar un comentario lo hace una persona'`, `  if false then
    raise exception 'cerrar un comentario lo hace una persona'`],
    [`check ((cerrado_por is null) = (cerrado_en is null))`, `check (true)`],
  ], 'sin persona no se cierra'],
  ['el texto se edita', [[`is distinct from (old.landing, old.numero, old.bloque, old.seccion, old.texto, old.autor, old.agente, old.creado_en)`,
    `is distinct from (new.landing, new.numero, new.bloque, new.seccion, new.texto, new.autor, new.agente, new.creado_en)`]], 'nadie edita el texto, ni por debajo'],
  ['otro negocio lo ve', [[`for select to authenticated using (lp_privado.lp_puede_landing(landing));`, `for select to authenticated using (true);`]], 'otro negocio no lo ve'],
  ['de los dos a la vez', [[`check ((autor is null) <> (agente is null))`, `check (true)`]], 'nunca de los dos a la vez'],
];

test('cada siembra sobre la migración de comentarios rompe la garantía que le toca', async () => {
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
