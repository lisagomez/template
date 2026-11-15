/**
 * Los servicios externos del video por la galería (spec 016, fase 7b, RF-86 a RF-89), con el almacén en archivo: los
 * enciende una persona del cliente con permiso de aprobar (el laboratorio no, un agente no); los apaga ella o el
 * laboratorio; el tope, solo el laboratorio; cada movimiento queda en la bitácora; el proceso de medios lee lo encendido
 * del mismo archivo. Y el proceso de medios arranca con las llaves que se le dan (aquí, ninguna) y nada más.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { clienteMedios, huellaDe, imagenAWebp, type EstadoServicio, type MediosExternos } from '../../plano-video/dist/index.js';
import { almacenArchivo, archivoDeAcceso, permisosDeArchivo, type FichaVideo, type PuertoAlmacen } from '../dist/almacen/index.js';
import { creaExternos } from '../servicios/externos.ts';
import { levantaMedios } from '../servicios/levanta.ts';
import type { Quien } from '../servicios/quien.ts';
import { conImagenGenerada } from '../servicios/videos.ts';
import { inquilinos, temporal } from './_ayuda.ts';

const NEGOCIO = 'turno-25';
const VOZ = 'VozDePrueba12345';
const persona = (usuario: string, permisos: ('aprueba')[], laboratorio = false, agente = false): Quien =>
  ({ usuario, agente, negocios: async () => [NEGOCIO], acceso: async (i) => ({ usuario, miembro: i === NEGOCIO, laboratorio, permisos: i === NEGOCIO ? permisos : [] }) });
const ANA = persona('ana', ['aprueba']);
const BETO = persona('beto', []);
const LAB = persona('lab', ['aprueba'], true);
const AGENTE = persona('agente-1', ['aprueba'], false, true);

function almacen(): { raiz: string; almacen: PuertoAlmacen } {
  const raiz = temporal();
  archivoDeAcceso(raiz).cambia(() => ({
    laboratorio: ['lab'],
    miembros: ['lab', 'ana', 'beto'].map((usuario) => ({ inquilino: NEGOCIO, usuario, rol: 'dueno' as const, creado: '2026-11-13T09:00:00.000Z' })),
    permisos: ['lab', 'ana'].map((usuario) => ({ inquilino: NEGOCIO, usuario, permiso: 'aprueba' as const, por: 'lab', cuando: '2026-11-13T09:00:00.000Z' })),
    bitacora: [],
  }));
  return { raiz, almacen: almacenArchivo(raiz) };
}

const medioFalso: MediosExternos = {
  estado: async () => (['elevenlabs', 'openai-imagenes', 'heygen'] as const).map((servicio): EstadoServicio => ({ servicio, encendido: true, disponible: servicio !== 'heygen', topeUsdMes: 5, gastadoUsdMes: servicio === 'elevenlabs' ? 4.2 : 0, aviso: servicio === 'elevenlabs' ? 'ElevenLabs lleva US$ 4.20 de su tope de US$ 5.00 este mes' : null })),
  pide: async () => ({ ok: false, codigo: 'apagado', motivo: 'no se usa en esta prueba' }),
  guardado: async () => null,
};

async function galeria(a: PuertoAlmacen, medios: MediosExternos | null = medioFalso) {
  const ext = creaExternos({ almacen: a, negocios: inquilinos, medios, reloj: () => new Date('2026-11-13T10:00:00.000Z') });
  let quien: Quien = ANA;
  const srv = createServer((req, res) => { void ext.atiende(req, res, new URL(req.url ?? '/', 'http://x').pathname, quien); });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/api/externos/${NEGOCIO}`;
  const cambia = (servicio: string, cuerpo: unknown) => fetch(`${base}/${servicio}`, { method: 'POST', body: JSON.stringify(cuerpo) });
  return { base, cambia, como: (q: Quien) => { quien = q; }, cierra: () => new Promise<void>((ok) => { srv.close(() => { ok(); }); }) };
}

interface Lista { medios: boolean; puede: { enciende: boolean; apaga: boolean; tope: boolean }; servicios: { servicio: string; encendido: boolean; encendidoPor: string | null; sale: string; aviso: string | null; disponible: boolean }[]; bitacora: { accion: string; por: string }[] }

test('externos en la galería: apagados al empezar, con qué sale y a quién, y quién puede qué', async () => {
  const { almacen: a } = almacen();
  const g = await galeria(a);
  try {
    const l = (await (await fetch(g.base)).json()) as Lista;
    assert.equal(l.medios, true);
    assert.deepEqual(l.servicios.map((s) => [s.servicio, s.encendido]), [['elevenlabs', false], ['openai-imagenes', false], ['heygen', false]]);
    assert.match(l.servicios[0]!.sale, /texto de cada frase del guion/);
    assert.match(l.servicios[0]!.aviso ?? '', /4\.20 de su tope/, 'el aviso del 80 % llega a la pantalla (RF-88)');
    assert.deepEqual(l.puede, { enciende: true, apaga: true, tope: false });
    g.como(LAB);
    assert.deepEqual(((await (await fetch(g.base)).json()) as Lista).puede, { enciende: false, apaga: true, tope: true });
    g.como(BETO);
    assert.deepEqual(((await (await fetch(g.base)).json()) as Lista).puede, { enciende: false, apaga: false, tope: false });
    g.como(persona('ciro', ['aprueba']));
    const otro = await fetch(g.base.replace(NEGOCIO, 'faro-textil'));
    assert.equal(otro.status, 404, 'otro negocio no existe para quien no es miembro');
  } finally { await g.cierra(); }
});

test('externos en la galería: lo enciende alguien del cliente con el permiso; el laboratorio y un agente no; queda en la bitácora', async () => {
  const { raiz, almacen: a } = almacen();
  const g = await galeria(a);
  try {
    g.como(LAB);
    assert.equal((await g.cambia('elevenlabs', { accion: 'enciende', opciones: { voz: VOZ }, personas: 'ninguna' })).status, 403, 'el laboratorio no lo enciende');
    g.como(AGENTE);
    assert.equal((await g.cambia('elevenlabs', { accion: 'enciende', opciones: { voz: VOZ }, personas: 'ninguna' })).status, 403, 'un agente no lo enciende');
    g.como(BETO);
    assert.equal((await g.cambia('elevenlabs', { accion: 'enciende', opciones: { voz: VOZ }, personas: 'ninguna' })).status, 403, 'sin el permiso de aprobar no se enciende');
    g.como(ANA);
    assert.equal((await g.cambia('elevenlabs', { accion: 'enciende', opciones: {}, personas: 'ninguna' })).status, 422, 'ElevenLabs sin voz no se enciende');
    assert.equal((await g.cambia('elevenlabs', { accion: 'enciende', opciones: { voz: 'x' }, personas: 'ninguna' })).status, 400);
    const r = await g.cambia('elevenlabs', { accion: 'enciende', opciones: { voz: VOZ }, personas: 'con-permiso' });
    assert.equal(r.status, 200);
    assert.deepEqual(await permisosDeArchivo(raiz).registros(NEGOCIO).then((x) => x.find((s) => s.servicio === 'elevenlabs')), { servicio: 'elevenlabs', encendido: true, opciones: { voz: VOZ }, topeUsdMes: null }, 'el proceso de medios lo lee del mismo archivo');
    assert.equal((await g.cambia('elevenlabs', { accion: 'tope', topeUsdMes: 2 })).status, 403, 'el tope lo fija el laboratorio');
    g.como(LAB);
    assert.equal((await g.cambia('elevenlabs', { accion: 'tope', topeUsdMes: 2 })).status, 200);
    g.como(BETO);
    assert.equal((await g.cambia('elevenlabs', { accion: 'apaga' })).status, 403, 'sin el permiso no se apaga');
    g.como(LAB);
    assert.equal((await g.cambia('elevenlabs', { accion: 'apaga' })).status, 200, 'el laboratorio lo apaga');
    const l = (await (await fetch(g.base)).json()) as Lista;
    assert.equal(l.servicios[0]!.encendido, false);
    assert.deepEqual(l.bitacora.map((b) => [b.accion, b.por]), [['apaga', 'lab'], ['tope', 'lab'], ['enciende', 'ana']]);
    assert.equal((await permisosDeArchivo(raiz).registros(NEGOCIO))[0]!.encendido, false);
  } finally { await g.cierra(); }
});

test('externos en la galería: sin proceso de medios, se dice y nada está disponible', async () => {
  const { almacen: a } = almacen();
  const g = await galeria(a, null);
  try {
    const l = (await (await fetch(g.base)).json()) as Lista;
    assert.equal(l.medios, false);
    assert.ok(l.servicios.every((s) => !s.disponible));
  } finally { await g.cierra(); }
});

test('el proceso de medios arranca con las llaves que se le dan (ninguna) y lee lo encendido del archivo', async () => {
  const datos = temporal();
  const m = await levantaMedios({ datos, salida: 'ignore', llaves: {} });
  try {
    const c = clienteMedios(m);
    const estado = await c.estado(NEGOCIO);
    assert.deepEqual(estado.map((e) => [e.servicio, e.encendido, e.disponible]), [['elevenlabs', false, false], ['openai-imagenes', false, false], ['heygen', false, false]]);
    const r = await c.pide({ servicio: 'elevenlabs', inquilino: NEGOCIO, texto: 'Hola', toma: 1 });
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.codigo, 'apagado');
    await assert.rejects(clienteMedios({ base: m.base, secreto: 'x'.repeat(64) }).estado(NEGOCIO), /401/);
    const bitacora = readFileSync(join(datos, 'medios', 'bitacora.jsonl'), 'utf8');
    assert.match(bitacora, /"resultado":"apagado"/);
  } finally { m.cierra(); }
});

test('el final de un video con imagen generada la rehace a WebP y exige que sea la del borrador', async () => {
  const dir = temporal();
  const ruta = join(dir, 'p.png');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=320x480', '-frames:v', '1', ruta]);
  const png = new Uint8Array(readFileSync(ruta));
  const huella = huellaDe((await imagenAWebp(png)).bytes);
  const ficha = { composicion: { version: 1, escenas: [{ elementos: [{ tipo: 'imagen', huella }] }] } } as unknown as FichaVideo;
  const material = { imagenes: new Map() } as never;
  const conElla = await conImagenGenerada(ficha, material, async (n) => (n === 'imagen-generada.png' ? png : null));
  assert.ok(typeof conElla !== 'string' && conElla.imagenes.has(huella));
  const otra = Uint8Array.from(png, (b, i) => (i === png.length - 20 ? b ^ 1 : b));
  assert.equal(typeof (await conImagenGenerada(ficha, material, async (n) => (n === 'imagen-generada.png' ? otra : null))), 'string');
  assert.match(String(await conImagenGenerada(ficha, material, async () => null)), /no es del negocio ni la generada/);
});
