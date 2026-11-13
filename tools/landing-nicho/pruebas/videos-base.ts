/**
 * Los videos en la base (spec 016, fase 7 del PRP-015): todas las migraciones `lp_` en PGlite, dos clientes sintéticos.
 * Los ven y los guardan los miembros del negocio y nadie más; los guarda una persona; no se cambian; los aprueba una
 * persona con el permiso, una vez, y solo entonces entran los finales; y un archivo que no es lo que dice no entra. Las
 * siembras rompen la migración y exigen que caiga la garantía que le toca.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PGlite } from '@electric-sql/pglite';
import type { NuevoVideo } from '../dist/almacen/index.js';
import { A, ANA, B, BETO, CIRO, LAB } from './_acceso.ts';
import { almacenDe, base, comoRol, falla, migracion, rpc } from './_base.ts';

const ESTA = '20261113100000_lp_plano_videos.sql';
const CUANDO = '2026-11-13T10:00:00.000Z';
const ID = 'video-despachos-v1-0a1b2c3d';
const OTRO = 'video-despachos-v1-0a1b2c3e';
const TERCERO = 'video-despachos-v1-0a1b2c3f';
const porDebajo = (db: PGlite, usuario: string, sql: string) => db.transaction(async (tx) => {
  await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario]);
  return tx.query(sql);
});
const mp4 = Uint8Array.from([0, 0, 0, 24, ...Buffer.from('ftypisom'), 0, 0, 2, 0, 9, 9, 9, 9]);
const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
const wav = Uint8Array.from([...Buffer.from('RIFF'), 4, 0, 0, 0, ...Buffer.from('WAVE'), 1, 2]);
const b64 = (b: Uint8Array) => Buffer.from(b).toString('base64');
const nuevo = (id: string, borrador = mp4): NuevoVideo => ({
  id, landing: 'despachos', version: 1, huellaVersion: `sha256:${'c'.repeat(64)}`, huellaPaquete: 'd'.repeat(64),
  tratamiento: { idea: 'La voz lee lo que la página ya dice.', motivo: 'la página tal cual', descartadas: [] },
  guion: [{ texto: 'Esto es para despachos contables', hechos: ['v:bloques.0.titular'], pantalla: 'bloques.0.titular' }],
  cola: { titulo: 'Esto es para despachos contables · Turno 25', descripcion: 'Agenda un diagnóstico', segundoMiniatura: 1 },
  composicion: { version: 1, escenas: [] },
  externos: [],
  archivos: [{ nombre: 'borrador-9x16.mp4', bytes: borrador }, { nombre: 'hoja-9x16.png', bytes: png }, { nombre: 'voz.wav', bytes: wav }],
});
const finales = [{ nombre: 'final-9x16.mp4' as const, bytes: mp4 }, { nombre: 'miniatura.png' as const, bytes: png }];

/** Cada garantía de los videos contra una base: devuelve las que NO se cumplen. */
async function rotas(db: PGlite): Promise<string[]> {
  const fallos: string[] = [];
  const exige = (nombre: string, ok: boolean) => { if (!ok) fallos.push(nombre); };
  const como = almacenDe(db);

  const f = await como(ANA).videos(A).guarda(nuevo(ID), ANA, CUANDO).catch(() => null);
  exige('una persona del negocio lo guarda a su nombre, sin aprobar', f?.pedidoPor === ANA && f.aprobado === null && f.archivos.length === 3);
  exige('los bytes vuelven iguales', Buffer.from((await como(BETO).videos(A).archivo(ID, 'borrador-9x16.mp4').catch(() => null)) ?? []).equals(Buffer.from(mp4)));
  exige('lo ve el laboratorio', (await como(LAB).videos(A).lista().catch(() => [])).length === 1);
  exige('otro negocio no lo ve', (await como(CIRO).videos(A).lista().catch(() => [])).length === 0
    && (await como(CIRO).videos(A).archivo(ID, 'borrador-9x16.mp4').catch(() => null)) === null
    && Number((await comoRol(db, 'authenticated', CIRO, (tx) => tx.query<{ n: number }>('select count(*)::int as n from lp_video_archivo'))).rows[0]?.n) === 0);
  exige('otro negocio no guarda', (await falla(como(CIRO).videos(A).guarda(nuevo(OTRO), CIRO, CUANDO))) !== 'paso');
  exige('sin persona no se guarda', (await falla(rpc(db, 'authenticated', null).rpc('lp_guarda_video', {
    p_inquilino: A, p_id: OTRO, p_landing: 'despachos', p_version: 1, p_huella_version: `sha256:${'c'.repeat(64)}`, p_huella_paquete: 'd'.repeat(64),
    p_tratamiento: {}, p_guion: [{}], p_cola: {}, p_composicion: {}, p_archivos: [{ nombre: 'voz.wav', bytes: b64(wav) }],
  }).then((r) => { if (r.error) throw r.error; }))) !== 'paso');
  exige('sin persona no se guarda, ni por debajo', (await falla(db.query(
    `insert into lp_video (inquilino, id, landing, version, huella_version, huella_paquete, tratamiento, guion, cola, composicion)
     values ('${A}', '${OTRO}', 'x', 1, 'sha256:${'c'.repeat(64)}', '${'d'.repeat(64)}', '{}', '[{}]', '{}', '{}')`))) !== 'paso');
  exige('un archivo que no es lo que dice no entra', (await falla(rpc(db, 'authenticated', ANA).rpc('lp_guarda_video', {
    p_inquilino: A, p_id: OTRO, p_landing: 'despachos', p_version: 1, p_huella_version: `sha256:${'c'.repeat(64)}`, p_huella_paquete: 'd'.repeat(64),
    p_tratamiento: {}, p_guion: [{}], p_cola: {}, p_composicion: {}, p_archivos: [{ nombre: 'borrador-9x16.mp4', bytes: b64(png) }],
  }).then((r) => { if (r.error) throw r.error; }))) !== 'paso');
  exige('el peso es el de los bytes, ni por debajo', (await falla(porDebajo(db, ANA,
    `insert into lp_video_archivo (inquilino, video, nombre, peso, bytes) values ('${A}', '${ID}', 'hoja-16x9.png', 99, '\\x${Buffer.from(png).toString('hex')}')`))) !== 'paso');
  exige('los finales entran solo con la aprobación', (await falla(comoRol(db, 'authenticated', ANA, (tx) => tx.query(
    'insert into lp_video_archivo (inquilino, video, nombre, peso, bytes) values ($1, $2, $3, $4, $5)', [A, ID, 'final-9x16.mp4', mp4.length, mp4])))) !== 'paso');
  exige('otro del negocio no agrega borradores', (await falla(comoRol(db, 'authenticated', BETO, (tx) => tx.query(
    'insert into lp_video_archivo (inquilino, video, nombre, peso, bytes) values ($1, $2, $3, $4, $5)', [A, ID, 'hoja-16x9.png', png.length, png])))) !== 'paso');
  exige('sin el permiso de aprobar no se aprueba', (await falla(como(ANA).videos(A).aprueba(ID, finales, ANA, CUANDO))) !== 'paso');
  exige('sin el permiso no se aprueba, ni por debajo', (await falla(porDebajo(db, ANA, `update lp_video set aprobado_por = '${ANA}', aprobado_en = now() where id = '${ID}'`))) !== 'paso');
  exige('los archivos no se cambian, ni por debajo', (await falla(porDebajo(db, ANA, `update lp_video_archivo set peso = peso where video = '${ID}'`))) !== 'paso');
  await como(LAB).accesos(A).otorga(LAB, ANA, 'aprueba');
  // Con el permiso de aprobar y sobre un video sin aprobar, lo único que frena el cambio es que la ficha no se cambia.
  const tercero = await como(ANA).videos(A).guarda(nuevo(TERCERO), ANA, CUANDO).catch(() => null);
  exige('la ficha no se cambia, ni por debajo', tercero !== null && (await falla(porDebajo(db, ANA, `update lp_video set guion = '[{"texto":"otra cosa"}]' where id = '${TERCERO}'`))) !== 'paso');
  const aprobado = await como(ANA).videos(A).aprueba(ID, finales, ANA, CUANDO).catch(() => null);
  exige('con el permiso se aprueba, a su nombre, con sus finales', aprobado?.aprobado?.por === ANA && aprobado.archivos.some((x) => x.nombre === 'final-9x16.mp4'));
  exige('se aprueba una vez', (await falla(como(ANA).videos(A).aprueba(ID, [{ nombre: 'final-16x9.mp4', bytes: mp4 }], ANA, CUANDO))) !== 'paso');
  exige('aprobado, ya no se agregan borradores', (await falla(comoRol(db, 'authenticated', ANA, (tx) => tx.query(
    'insert into lp_video_archivo (inquilino, video, nombre, peso, bytes) values ($1, $2, $3, $4, $5)', [A, ID, 'hoja-16x9.png', png.length, png])))) !== 'paso');
  const otraVez = await como(BETO).videos(A).guarda(nuevo(ID), BETO, CUANDO).catch(() => null);
  exige('el mismo id no cambia de dueño', otraVez?.pedidoPor === ANA);
  exige('el mismo id en otro negocio es otro video', (await como(CIRO).videos(B).guarda(nuevo(ID), CIRO, CUANDO).catch(() => null))?.pedidoPor === CIRO);
  exige('anon no lee nada', (await falla(comoRol(db, 'anon', null, (tx) => tx.query(`select public.lp_videos('${A}')`)))) === '42501');
  return fallos;
}

test('la migración de verdad cumple las garantías de los videos', async () => {
  assert.deepEqual(await rotas(await base()), []);
});

/** Cada siembra: los cambios que rompen una garantía (a veces hay dos defensas y hay que quitar las dos). */
const SIEMBRAS: readonly (readonly [string, readonly (readonly [string, string])[], string])[] = [
  ['otro negocio lo ve', [[`create policy "miembro: ver" on public.lp_video_archivo for select to authenticated using (lp_privado.lp_es_miembro(inquilino));`,
    `create policy "miembro: ver" on public.lp_video_archivo for select to authenticated using (true);`]], 'otro negocio no lo ve'],
  ['se guarda sin persona (sin el chequeo ni el «not null»)', [
    [`  if (select auth.uid()) is null then
    raise exception 'guardar un video lo hace una persona'`, `  if false then
    raise exception 'guardar un video lo hace una persona'`],
    ['pedido_por uuid not null references auth.users (id)', 'pedido_por uuid references auth.users (id)'],
  ], 'sin persona no se guarda, ni por debajo'],
  ['se aprueba sin permiso (sin la política ni el disparador)', [
    [`  using (lp_privado.lp_tiene(inquilino, 'aprueba')) with check (lp_privado.lp_tiene(inquilino, 'aprueba'));`, '  using (lp_privado.lp_es_miembro(inquilino)) with check (true);'],
    [`  if (select auth.uid()) is null or not lp_privado.lp_tiene(new.inquilino, 'aprueba') then`, '  if false then'],
    // La tercera defensa: sin el permiso tampoco entran los finales, y la aprobación entera se cae con ellos.
    [`  lp_privado.lp_tiene(inquilino, 'aprueba') and (nombre like 'final-%' or nombre = 'miniatura.png')`, `  lp_privado.lp_es_miembro(inquilino) and (nombre like 'final-%' or nombre = 'miniatura.png')`],
  ], 'sin el permiso de aprobar no se aprueba'],
  ['lo guardado se cambia', [[`    raise exception 'un video no se cambia: otra idea es otro video' using errcode = '42501';`, '    null;']], 'la ficha no se cambia, ni por debajo'],
  ['los finales entran sin aprobación', [[` and v.aprobado_por is not null));`, '));'], [`  lp_privado.lp_tiene(inquilino, 'aprueba') and (nombre like 'final-%' or nombre = 'miniatura.png')`, `  lp_privado.lp_es_miembro(inquilino) and (nombre like 'final-%' or nombre = 'miniatura.png')`]], 'los finales entran solo con la aprobación'],
  ['un archivo que no es lo que dice entra', [[`    when nombre like '%.mp4' then substring(bytes from 5 for 4) = '\\x66747970'::bytea`, `    when nombre like '%.mp4' then true`]], 'un archivo que no es lo que dice no entra'],
];

test('cada siembra sobre la migración de videos rompe la garantía que le toca', async () => {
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
