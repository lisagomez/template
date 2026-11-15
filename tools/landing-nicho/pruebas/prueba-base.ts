/**
 * La prueba del laboratorio en la base (spec 016, fase 9, RF-68; regla del 2026-11-10 «se prueba primero en el
 * laboratorio»): todas las migraciones `lp_` en PGlite. La deja solo una persona del laboratorio, miembro del negocio,
 * sobre una versión con una aprobación de esa huella; quién y cuándo los pone la base; no se cambia ni se borra; y el
 * publicador no registra una publicación sin la prueba de la huella exacta. Las siembras rompen la migración y exigen que
 * caiga lo que le toca.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PGlite } from '@electric-sql/pglite';
import { ErrorPublicacion, type NuevaPublicacion } from '../dist/publicacion/puerto.js';
import { publicacionPostgres } from '../dist/publicacion/postgres.js';
import { A, ANA, B, BETO, CIRO, LAB } from './_acceso.ts';
import { almacenDe, base, comoRol, consulta, falla, migracion } from './_base.ts';

const ESTA = '20261114200000_lp_plano_prueba.sql';
const L = '40000000-0000-4000-8000-0000000000a1';
const LB = '40000000-0000-4000-8000-0000000000b1';
const HUELLA = 'a'.repeat(64);
const DOMINIO = 'nogal.test';
const CUANDO = '2026-11-14T10:00:00.000Z';

const version = (landing: string, n: number, slug: string) =>
  `insert into lp_version (landing, numero, especificacion, movimiento) values ('${landing}', ${n}, '{"inquilino":"${slug}","url":{"canonica":"https://${DOMINIO}/comedores/","ruta":"/comedores/"}}', '{"op":"inicio"}');`;

/** A: la landing L con la versión 1 aprobada y la 2 sin aprobar, y el laboratorio con `publica`; B: LB aprobada. Sembrado por debajo, sin disparadores. */
async function sembrada(reemplazos: Readonly<Record<string, string>> = {}): Promise<PGlite> {
  const db = await base(reemplazos);
  await db.exec(`
    set session_replication_role = replica;
    insert into lp_landing (id, inquilino, ruta, titulo) values ('${L}', '${A}', '/comedores/', 'Comedores'), ('${LB}', '${B}', '/comedores/', 'Otra');
    ${version(L, 1, A)} ${version(L, 2, A)} ${version(LB, 1, B)}
    insert into lp_aprobacion (landing, version, huella, gates) values ('${L}', 1, '${HUELLA}', 28), ('${LB}', 1, '${HUELLA}', 28);
    insert into lp_permiso (inquilino, usuario, permiso) values ('${A}', '${LAB}', 'publica');
    set session_replication_role = origin;
  `);
  return db;
}

const nueva = (o: Partial<NuevaPublicacion> = {}): NuevaPublicacion => ({
  inquilino: A, dominio: DOMINIO, ruta: '/comedores/', landing: L, version: 1, huella: HUELLA, promesas: [], autor: LAB, cuando: CUANDO, reemplaza: false, ...o,
});
const porDebajo = (db: PGlite, usuario: string, sql: string) => comoRol(db, 'authenticated', usuario, (tx) => tx.query(sql));

async function rotas(db: PGlite): Promise<string[]> {
  const fallos: string[] = [];
  const exige = (nombre: string, ok: boolean) => { if (!ok) fallos.push(nombre); };
  const como = almacenDe(db);
  const publicador = publicacionPostgres(consulta(db, 'lp_publicador'), { LANDINGS_PUBLICACION_REAL: '1' });
  await publicador.dominios(A).registra(DOMINIO, LAB, CUANDO);
  await publicador.verifica(DOMINIO, CUANDO);

  const sinPrueba = await publicador.registra(nueva()).then(() => 'paso', (e: unknown) => (e instanceof ErrorPublicacion ? e.message : String(e)));
  exige('sin la prueba de esa huella no se publica', /laboratorio/.test(sinPrueba));

  exige('alguien del cliente no deja la prueba', (await falla(como(ANA).pruebas(A).registra(L, 1, HUELLA, ANA, CUANDO))) !== 'paso');
  exige('alguien de otro negocio no la deja', (await falla(como(CIRO).pruebas(A).registra(L, 1, HUELLA, CIRO, CUANDO))) !== 'paso');
  exige('una prueba sin aprobación de esa huella no entra', (await falla(como(LAB).pruebas(A).registra(L, 1, 'b'.repeat(64), LAB, CUANDO))) !== 'paso'
    && (await falla(como(LAB).pruebas(A).registra(L, 2, HUELLA, LAB, CUANDO))) !== 'paso');
  exige('quién la probó lo pone la base', (await falla(porDebajo(db, LAB,
    `insert into lp_prueba_laboratorio (inquilino, landing, version, huella, probada_por) values ('${A}', '${L}', 1, '${HUELLA}', '${ANA}')`))) !== 'paso');
  const p = await como(LAB).pruebas(A).registra(L, 1, HUELLA, LAB, CUANDO).catch(() => null);
  exige('una persona del laboratorio la deja, a su nombre', p?.por === LAB && p.huella === HUELLA && p.version === 1);
  exige('repetirla devuelve la primera', (await como(LAB).pruebas(A).registra(L, 1, HUELLA, LAB, CUANDO).catch(() => null))?.cuando === p?.cuando);
  exige('la ve cualquiera del negocio', (await como(BETO).pruebas(A).lee(L).catch(() => [])).length === 1);
  exige('otro negocio no la ve', Number((await comoRol(db, 'authenticated', CIRO, (tx) => tx.query<{ n: number }>('select count(*)::int as n from lp_prueba_laboratorio'))).rows[0]?.n) === 0);
  exige('no se cambia ni se borra', (await falla(porDebajo(db, LAB, `update lp_prueba_laboratorio set huella = '${'c'.repeat(64)}'`))) !== 'paso'
    && (await falla(porDebajo(db, LAB, 'delete from lp_prueba_laboratorio'))) !== 'paso');
  exige('ningún rol de servicio la toca', (await falla(consulta(db, 'lp_agente')('select * from lp_prueba_laboratorio', []))) !== 'paso'
    && (await falla(consulta(db, 'lp_publicador')('select * from lp_prueba_laboratorio', []))) !== 'paso');
  const publicada = await publicador.registra(nueva()).catch(() => null);
  exige('con la prueba de esa huella, se publica', publicada?.huella === HUELLA && publicada.version === 1);
  exige('anon no lee nada', (await falla(comoRol(db, 'anon', null, (tx) => tx.query(`select public.lp_pruebas_laboratorio('${A}', '${L}')`)))) === '42501');
  return fallos;
}

test('la migración de verdad cumple las garantías de la prueba del laboratorio', async () => {
  assert.deepEqual(await rotas(await sembrada()), []);
});

const SIEMBRAS: readonly (readonly [string, readonly (readonly [string, string])[], string])[] = [
  ['alguien del cliente la deja', [[`  if not lp_privado.lp_es_laboratorio() then
    raise exception 'la prueba del laboratorio la hace una persona del laboratorio'`, `  if false then
    raise exception 'la prueba del laboratorio la hace una persona del laboratorio'`]], 'alguien del cliente no deja la prueba'],
  ['sin aprobación', [[`  if not exists (select 1 from public.lp_aprobacion a where a.landing = new.landing and a.version = new.version and a.huella = new.huella) then`, '  if false then']],
    'una prueba sin aprobación de esa huella no entra'],
  ['la app elige quién la probó', [['  new.probada_por := v_uid;\n', ''], ['grant insert (inquilino, landing, version, huella)', 'grant insert (inquilino, landing, version, huella, probada_por)']], 'quién la probó lo pone la base'],
  ['se publica sin la prueba', [[`  if not exists (select 1 from public.lp_prueba_laboratorio t where t.landing = p_landing and t.version = p_version and t.huella = p_huella) then`, '  if false then']],
    'sin la prueba de esa huella no se publica'],
  ['otro negocio la ve', [[`create policy "miembro: ver" on public.lp_prueba_laboratorio for select to authenticated using (lp_privado.lp_es_miembro(inquilino));`,
    `create policy "miembro: ver" on public.lp_prueba_laboratorio for select to authenticated using (true);`]], 'otro negocio no la ve'],
  ['se cambia', [['grant select on public.lp_prueba_laboratorio to authenticated;', `grant select, update on public.lp_prueba_laboratorio to authenticated;
drop policy if exists "miembro: cambia" on public.lp_prueba_laboratorio;
create policy "miembro: cambia" on public.lp_prueba_laboratorio for update to authenticated using (true);`]], 'no se cambia ni se borra'],
];

test('cada siembra sobre la migración de la prueba rompe la garantía que le toca', async () => {
  const real = migracion(ESTA);
  for (const [nombre, pares, garantia] of SIEMBRAS) {
    let sembrada_ = real;
    for (const [original, sembrado] of pares) {
      assert.ok(sembrada_.includes(original), `${nombre}: la siembra ya no encuentra su texto`);
      sembrada_ = sembrada_.replace(original, sembrado);
    }
    const fallos = await rotas(await sembrada({ [ESTA]: sembrada_ }));
    assert.ok(fallos.includes(garantia), `${nombre}: no cayó «${garantia}» (cayeron: ${JSON.stringify(fallos)})`);
  }
});
