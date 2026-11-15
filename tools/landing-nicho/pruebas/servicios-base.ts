/**
 * Los servicios externos en la base (spec 016, fase 7b, RF-86 a RF-89): todas las migraciones `lp_` en PGlite, dos
 * clientes sintéticos. Apagados al empezar; los enciende una persona del cliente con permiso de aprobar (el laboratorio
 * no); los apaga ella o el laboratorio; el tope, solo el laboratorio; cada movimiento queda en la bitácora; el proceso
 * de medios lee lo encendido con su rol y nada más. Las siembras rompen la migración y exigen que caiga lo que le toca.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PGlite } from '@electric-sql/pglite';
import { A, ANA, B, BETO, CIRO, LAB } from './_acceso.ts';
import { almacenDe, base, comoRol, falla, migracion } from './_base.ts';

const ESTA = '20261113200000_lp_plano_servicios.sql';
const CUANDO = '2026-11-13T10:00:00.000Z';
const VOZ = 'VozDePrueba12345';
const porDebajo = (db: PGlite, usuario: string, sql: string) => db.transaction(async (tx) => {
  await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [usuario]);
  return tx.query(sql);
});
const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
const mp4 = Uint8Array.from([0, 0, 0, 24, ...Buffer.from('ftypisom'), 0, 0, 2, 0, 9, 9, 9, 9]);

async function rotas(db: PGlite): Promise<string[]> {
  const fallos: string[] = [];
  const exige = (nombre: string, ok: boolean) => { if (!ok) fallos.push(nombre); };
  const como = almacenDe(db);
  const eleven = async (u: string) => (await como(u).servicios(A).lista().catch(() => [])).find((s) => s.servicio === 'elevenlabs');

  exige('apagados al empezar', (await como(ANA).servicios(A).lista()).every((s) => !s.encendido));
  exige('sin el permiso de aprobar no se enciende', (await falla(como(ANA).servicios(A).enciende('elevenlabs', { voz: VOZ }, 'ninguna', ANA, CUANDO))) !== 'paso');
  await como(LAB).accesos(A).otorga(LAB, LAB, 'aprueba');
  exige('el laboratorio no lo enciende', (await falla(como(LAB).servicios(A).enciende('elevenlabs', { voz: VOZ }, 'ninguna', LAB, CUANDO))) !== 'paso');
  exige('el laboratorio no lo enciende, ni por debajo', (await falla(porDebajo(db, LAB,
    `insert into lp_servicio_externo (inquilino, servicio, encendido, opciones) values ('${A}', 'heygen', true, '{"avatar":"avatar_de_prueba"}')`))) !== 'paso');
  await como(LAB).accesos(A).otorga(LAB, ANA, 'aprueba');
  const s = await como(ANA).servicios(A).enciende('elevenlabs', { voz: VOZ }, 'ninguna', ANA, CUANDO).catch(() => null);
  exige('una persona del cliente con el permiso lo enciende, a su nombre', s?.encendido === true && s.encendidoPor === ANA && s.opciones.voz === VOZ);
  exige('ElevenLabs sin voz no se enciende', (await falla(porDebajo(db, ANA,
    `update lp_servicio_externo set opciones = '{}' where inquilino = '${A}' and servicio = 'elevenlabs'`))) !== 'paso');
  exige('quién lo encendió no se cambia, ni por debajo', await porDebajo(db, ANA,
    `update lp_servicio_externo set tope_usd_mes = tope_usd_mes, encendido_por = '${BETO}' where inquilino = '${A}' and servicio = 'elevenlabs'`)
    .then(async () => (await eleven(ANA))?.encendidoPor === ANA, () => true));
  exige('otro negocio no lo ve', Number((await comoRol(db, 'authenticated', CIRO, (tx) => tx.query<{ n: number }>('select count(*)::int as n from lp_servicio_externo'))).rows[0]?.n) === 0
    && Number((await comoRol(db, 'authenticated', CIRO, (tx) => tx.query<{ n: number }>('select count(*)::int as n from lp_bitacora_servicio'))).rows[0]?.n) === 0);
  exige('otro negocio no lo enciende', (await falla(como(CIRO).servicios(A).enciende('openai-imagenes', {}, 'ninguna', CIRO, CUANDO))) !== 'paso');
  exige('sin el permiso no se apaga', (await falla(como(BETO).servicios(A).apaga('elevenlabs', BETO, CUANDO))) !== 'paso' && (await eleven(ANA))?.encendido === true);
  exige('el tope lo fija el laboratorio', (await falla(como(ANA).servicios(A).fijaTope('elevenlabs', 2, ANA, CUANDO))) !== 'paso'
    && (await como(LAB).servicios(A).fijaTope('elevenlabs', 3, LAB, CUANDO).catch(() => null))?.topeUsdMes === 3);
  exige('la bitácora no se escribe a mano', (await falla(comoRol(db, 'authenticated', ANA, (tx) => tx.query(
    `insert into lp_bitacora_servicio (inquilino, servicio, accion, por) values ($1, 'heygen', 'enciende', $2)`, [A, ANA])))) !== 'paso');
  const medios = await comoRol(db, 'lp_medios', null, (tx) => tx.query<{ s: { servicio: string; encendido: boolean; topeUsdMes: number }[] }>(`select lp_medios_api.servicios('${A}') as s`)).catch(() => null);
  const m = medios?.rows[0]?.s.find((x) => x.servicio === 'elevenlabs');
  exige('el proceso de medios lee lo encendido y su tope, sin quién', m?.encendido === true && Number(m.topeUsdMes) === 3 && !JSON.stringify(medios?.rows[0]?.s).includes(ANA));
  exige('una persona no usa la entrada del proceso de medios', (await falla(comoRol(db, 'authenticated', ANA, (tx) => tx.query(`select lp_medios_api.servicios('${A}')`)))) !== 'paso');
  exige('el proceso de medios no lee tablas', (await falla(comoRol(db, 'lp_medios', null, (tx) => tx.query('select * from lp_servicio_externo')))) !== 'paso');
  const apagado = await como(LAB).servicios(A).apaga('elevenlabs', LAB, CUANDO).catch(() => null);
  exige('el laboratorio lo apaga', apagado?.encendido === false);
  const bitacora = await como(BETO).servicios(A).bitacora().catch(() => []);
  exige('cada movimiento queda en la bitácora, con quién', JSON.stringify(bitacora.map((b) => [b.accion, b.por])) === JSON.stringify([['apaga', LAB], ['tope', LAB], ['enciende', ANA]]));
  exige('anon no lee nada', (await falla(comoRol(db, 'anon', null, (tx) => tx.query(`select public.lp_servicios_externos('${A}')`)))) === '42501');
  const v = await como(ANA).videos(A).guarda({
    id: 'video-despachos-v1-0a1b2c3d', landing: 'despachos', version: 1, huellaVersion: `sha256:${'c'.repeat(64)}`, huellaPaquete: 'd'.repeat(64),
    tratamiento: { idea: 'La voz lee lo que la página ya dice.', motivo: 'la página tal cual', descartadas: [] },
    guion: [{ texto: 'Esto es para despachos contables', hechos: ['v:bloques.0.titular'], pantalla: 'bloques.0.titular' }],
    cola: { titulo: 'Esto es para despachos · Nogal y Sal', descripcion: 'Agenda', segundoMiniatura: 1 }, composicion: { version: 1, escenas: [] },
    externos: [{ servicio: 'openai-imagenes', usado: true, motivo: null }],
    archivos: [{ nombre: 'borrador-9x16.mp4', bytes: mp4 }, { nombre: 'imagen-generada.png', bytes: png }, { nombre: 'avatar.mp4', bytes: mp4 }],
  }, ANA, CUANDO).catch(() => null);
  exige('el video guarda lo que usó de los servicios externos, su imagen generada y su avatar', v?.externos[0]?.usado === true && v.archivos.some((x) => x.nombre === 'imagen-generada.png') && v.archivos.some((x) => x.nombre === 'avatar.mp4'));
  assert.ok(B);
  return fallos;
}

test('la migración de verdad cumple las garantías de los servicios externos', async () => {
  assert.deepEqual(await rotas(await base()), []);
});

const SIEMBRAS: readonly (readonly [string, readonly (readonly [string, string])[], string])[] = [
  ['el laboratorio enciende', [[`    if lp_privado.lp_es_laboratorio() or not lp_privado.lp_tiene(new.inquilino, 'aprueba') then`, `    if not lp_privado.lp_tiene(new.inquilino, 'aprueba') then`]], 'el laboratorio no lo enciende, ni por debajo'],
  ['se enciende sin aprobar', [[`    if lp_privado.lp_es_laboratorio() or not lp_privado.lp_tiene(new.inquilino, 'aprueba') then`, `    if lp_privado.lp_es_laboratorio() then`]], 'sin el permiso de aprobar no se enciende'],
  ['cualquiera fija el tope', [[`    if not lp_privado.lp_es_laboratorio() then
      raise exception 'el tope lo fija el laboratorio'`, `    if false then
      raise exception 'el tope lo fija el laboratorio'`]], 'el tope lo fija el laboratorio'],
  ['cualquiera apaga', [[`    if not (lp_privado.lp_es_laboratorio() or lp_privado.lp_tiene(new.inquilino, 'aprueba')) then`, '    if false then']], 'sin el permiso no se apaga'],
  ['quién lo encendió se cambia', [['    new.encendido_por := old.encendido_por;\n', '']], 'quién lo encendió no se cambia, ni por debajo'],
  ['otro negocio lo ve', [[`create policy "miembro: ver" on public.lp_servicio_externo for select to authenticated using (lp_privado.lp_es_miembro(inquilino));`,
    `create policy "miembro: ver" on public.lp_servicio_externo for select to authenticated using (true);`]], 'otro negocio no lo ve'],
  ['una persona usa la entrada del proceso de medios', [['grant execute on function lp_medios_api.servicios(text) to lp_medios;', 'grant execute on function lp_medios_api.servicios(text) to lp_medios, authenticated;\ngrant usage on schema lp_medios_api to authenticated;']], 'una persona no usa la entrada del proceso de medios'],
];

test('cada siembra sobre la migración de servicios externos rompe la garantía que le toca', async () => {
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
