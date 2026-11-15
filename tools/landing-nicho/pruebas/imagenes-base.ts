/**
 * Las imágenes en la base (spec 016, fase 5 del PRP-015): todas las migraciones `lp_` en PGlite, dos clientes
 * sintéticos. Las ven y las suben los miembros del negocio y nadie más (RF-37); las sube una persona, con su
 * declaración sobre quien sale en ellas (RF-70); no se cambian; y una variante que no es WebP o que dice traer EXIF no
 * entra (RF-38). Las siembras rompen la migración y exigen que caiga la garantía que le toca.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PGlite } from '@electric-sql/pglite';
import type { NuevaImagen } from '../dist/almacen/index.js';
import { A, ANA, B, BETO, CIRO, LAB } from './_acceso.ts';
import { almacenDe, base, comoRol, falla, migracion, rpc } from './_base.ts';
import { webp } from './_imagenes.ts';

const ESTA = '20261112400000_lp_plano_imagenes.sql';
const CUANDO = '2026-11-12T10:00:00.000Z';
const H1 = `sha256:${'1'.repeat(64)}`;
const H2 = `sha256:${'2'.repeat(64)}`;
/** SQL como el dueño de la base (sin RLS ni permisos de columna) pero con la sesión de alguien: «por debajo». */
const porDebajo = (db: PGlite, usuario: string, sql: string) => db.transaction(async (tx) => {
  await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario]);
  return tx.query(sql);
});
const nueva = (huella: string, bytes: Uint8Array, personas: string = 'ninguna'): NuevaImagen =>
  ({ huella, formato: 'jpeg', ancho: 40, alto: 30, personas: personas as NuevaImagen['personas'], variantes: [{ ancho: 40, alto: 30, peso: bytes.length, bytes }] });
const b64 = (b: Uint8Array) => Buffer.from(b).toString('base64');

/** Cada garantía de las imágenes contra una base: devuelve las que NO se cumplen. */
async function rotas(db: PGlite): Promise<string[]> {
  const fallos: string[] = [];
  const exige = (nombre: string, ok: boolean) => { if (!ok) fallos.push(nombre); };
  const como = almacenDe(db);
  const limpio = await webp();
  const conExif = await webp(true);

  const f = await como(ANA).imagenes(A).sube(nueva(H1, limpio), ANA, CUANDO).catch(() => null);
  exige('una persona del negocio la sube a su nombre, con su declaración', f?.subidaPor === ANA && f.personas === 'ninguna');
  exige('los bytes vuelven iguales', Buffer.from((await como(BETO).imagenes(A).bytes(H1, 40).catch(() => null)) ?? []).equals(Buffer.from(limpio)));
  exige('la ve el laboratorio', (await como(LAB).imagenes(A).lista().catch(() => [])).length === 1);
  exige('otro negocio no la ve', (await como(CIRO).imagenes(A).lista().catch(() => [])).length === 0
    && (await como(CIRO).imagenes(A).bytes(H1, 40).catch(() => null)) === null
    && Number((await comoRol(db, 'authenticated', CIRO, (tx) => tx.query<{ n: number }>('select count(*)::int as n from lp_imagen_variante'))).rows[0]?.n) === 0);
  exige('otro negocio no sube', (await falla(como(CIRO).imagenes(A).sube(nueva(H2, limpio), CIRO, CUANDO))) !== 'paso');
  exige('sin persona no se sube', (await falla(rpc(db, 'authenticated', null).rpc('lp_sube_imagen', {
    p_inquilino: A, p_huella: H2, p_formato: 'jpeg', p_ancho: 40, p_alto: 30, p_personas: 'ninguna', p_variantes: [{ ancho: 40, alto: 30, peso: limpio.length, bytes: b64(limpio) }],
  }).then((r) => { if (r.error) throw r.error; }))) !== 'paso');
  // Por debajo (sin RLS, como un rol que se saltara las políticas) solo queda la base: el disparador y el «not null».
  exige('sin persona no se sube, ni por debajo', (await falla(db.query(
    `insert into lp_imagen (inquilino, huella, formato, ancho, alto, personas) values ('${A}', '${H2}', 'jpeg', 40, 30, 'ninguna')`))) !== 'paso');
  exige('sin declaración no entra', (await falla(rpc(db, 'authenticated', ANA).rpc('lp_sube_imagen', {
    p_inquilino: A, p_huella: H2, p_formato: 'jpeg', p_ancho: 40, p_alto: 30, p_personas: 'tal-vez', p_variantes: [{ ancho: 40, alto: 30, peso: limpio.length, bytes: b64(limpio) }],
  }).then((r) => { if (r.error) throw r.error; }))) !== 'paso');
  exige('una variante que dice traer EXIF no entra', (await falla(como(ANA).imagenes(A).sube(nueva(H2, conExif), ANA, CUANDO))) !== 'paso');
  exige('una variante que no es WebP no entra', (await falla(como(ANA).imagenes(A).sube(nueva(H2, new Uint8Array(64).fill(7)), ANA, CUANDO))) !== 'paso');
  exige('el peso es el de los bytes', (await falla(rpc(db, 'authenticated', ANA).rpc('lp_sube_imagen', {
    p_inquilino: A, p_huella: H2, p_formato: 'jpeg', p_ancho: 40, p_alto: 30, p_personas: 'ninguna', p_variantes: [{ ancho: 40, alto: 30, peso: limpio.length + 1, bytes: b64(limpio) }],
  }).then((r) => { if (r.error) throw r.error; }))) !== 'paso');
  exige('la declaración no se cambia, ni por debajo', (await falla(porDebajo(db, ANA, `update lp_imagen set personas = 'con-permiso' where huella = '${H1}'`))) !== 'paso');
  exige('los bytes no se cambian, ni por debajo', (await falla(porDebajo(db, ANA, `update lp_imagen_variante set alto = 31 where huella = '${H1}'`))) !== 'paso');
  exige('solo quien la subió agrega variantes', (await falla(comoRol(db, 'authenticated', BETO, (tx) => tx.query(
    'insert into lp_imagen_variante (inquilino, huella, ancho, alto, peso, bytes) values ($1, $2, 41, 30, $3, $4)', [A, H1, limpio.length, limpio])))) !== 'paso');
  const otraVez = await como(BETO).imagenes(A).sube(nueva(H1, limpio, 'con-permiso'), BETO, CUANDO).catch(() => null);
  exige('la misma huella no cambia de dueño ni de declaración', otraVez?.subidaPor === ANA && otraVez.personas === 'ninguna');
  exige('el mismo archivo en otro negocio es otra imagen', (await como(CIRO).imagenes(B).sube(nueva(H1, limpio, 'con-permiso'), CIRO, CUANDO).catch(() => null))?.subidaPor === CIRO);
  exige('anon no lee nada', (await falla(comoRol(db, 'anon', null, (tx) => tx.query(`select public.lp_imagenes('${A}')`)))) === '42501');
  return fallos;
}

test('la migración de verdad cumple las garantías de las imágenes', async () => {
  assert.deepEqual(await rotas(await base()), []);
});

/** Cada siembra: los cambios que rompen una garantía (a veces hay dos defensas y hay que quitar las dos). */
const SIEMBRAS: readonly (readonly [string, readonly (readonly [string, string])[], string])[] = [
  ['otro negocio la ve', [[`create policy "miembro: ver" on public.lp_imagen_variante for select to authenticated using (lp_privado.lp_es_miembro(inquilino));`,
    `create policy "miembro: ver" on public.lp_imagen_variante for select to authenticated using (true);`]], 'otro negocio no la ve'],
  ['se sube sin persona (sin el chequeo ni el «not null»)', [
    [`  if (select auth.uid()) is null then
    raise exception 'subir una imagen lo hace una persona'`, `  if false then
    raise exception 'subir una imagen lo hace una persona'`],
    ['subida_por uuid not null references auth.users (id)', 'subida_por uuid references auth.users (id)'],
  ], 'sin persona no se sube, ni por debajo'],
  ['sin declaración', [[`personas text not null check (personas in ('ninguna', 'con-permiso'))`, 'personas text']], 'sin declaración no entra'],
  ['lo guardado se cambia', [[`  raise exception 'una imagen no se cambia: otra foto es otra imagen' using errcode = '42501';`, '  return new;']], 'la declaración no se cambia, ni por debajo'],
  ['una variante con EXIF entra', [[`(get_byte(substring(bytes from 21 for 1) || '\\x00'::bytea, 0) & 12) = 0`, 'true']], 'una variante que dice traer EXIF no entra'],
  ['otro del negocio agrega variantes', [[`
    and i.subida_por = (select auth.uid())));`, '));']], 'solo quien la subió agrega variantes'],
];

test('cada siembra sobre la migración de imágenes rompe la garantía que le toca', async () => {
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
