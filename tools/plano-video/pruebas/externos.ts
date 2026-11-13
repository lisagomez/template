/**
 * Los servicios externos del video (spec 016, fase 7b) contra un proveedor SIMULADO con testigo: un servidor local que
 * hace de ElevenLabs, OpenAI y HeyGen y anota cada pedido que le llega. Lo que se prueba es lo nuestro: qué sale, cuándo
 * no sale nada, la caché por huella y por negocio, el tope y la bitácora. Ninguna llamada va a un servicio real.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  atiendeMedios, cacheArchivo, clienteMedios, creaAdaptadores, creaPuerta, leeExternos, libroArchivo, revisaLoQueSale,
  type ConfigExternos, type IdExterno, type RegistroServicio,
} from '../dist/index.js';
import { temporal } from './_ayuda.ts';

const LLAVE = { elevenlabs: 'llave-eleven-SECRETA-123', 'openai-imagenes': 'llave-openai-SECRETA-456', heygen: 'llave-heygen-SECRETA-789' } as const;
const VOZ = 'VozDePrueba12345';
const AVATAR = 'avatar_de_prueba';
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...Array.from({ length: 40 }, (_, i) => i)]);
const MP4 = Uint8Array.from([0, 0, 0, 24, ...Buffer.from('ftypisom'), ...Array.from({ length: 64 }, (_, i) => i)]);

interface Visto { metodo: string; ruta: string; cabeceras: Record<string, string | string[] | undefined>; cuerpo: Buffer }

/** El proveedor simulado. `falla` responde ese código a todo; `ajeno` hace que HeyGen mande a bajar de otro dominio. */
async function proveedor(o: { falla?: number; ajeno?: boolean } = {}) {
  const vistos: Visto[] = [];
  let estados = 0;
  const srv: Server = createServer(async (req, res) => {
    const partes: Buffer[] = [];
    for await (const p of req) partes.push(p as Buffer);
    const v = { metodo: req.method ?? '', ruta: req.url ?? '', cabeceras: req.headers, cuerpo: Buffer.concat(partes) };
    vistos.push(v);
    if (o.falla) {
      res.writeHead(o.falla, { 'content-type': 'text/plain' });
      return res.end(`no autorizado: ${String(req.headers['xi-api-key'] ?? req.headers.authorization ?? '')}`);
    }
    const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
    const json = (x: unknown) => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(x)); };
    if (v.ruta.startsWith('/v1/text-to-speech/')) { res.writeHead(200, { 'content-type': 'audio/pcm' }); return res.end(Buffer.alloc(4800, 1)); }
    if (v.ruta === '/v1/images/generations') return json({ data: [{ b64_json: Buffer.from(PNG).toString('base64') }] });
    if (v.ruta === '/v1/asset') return json({ code: 100, data: { id: 'asset_123' } });
    if (v.ruta === '/v2/video/generate') return json({ error: null, data: { video_id: 'video_123' } });
    if (v.ruta.startsWith('/v1/video_status.get')) {
      estados += 1;
      return json({ data: estados < 2 ? { status: 'processing' } : { status: 'completed', video_url: o.ajeno ? 'https://descargas.ajeno.example/v.mp4' : `${base}/descarga/v.mp4` } });
    }
    if (v.ruta === '/descarga/v.mp4') { res.writeHead(200, { 'content-type': 'video/mp4' }); return res.end(Buffer.from(MP4)); }
    res.writeHead(404); res.end();
  });
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  return { base, vistos, cierra: () => new Promise<void>((r) => srv.close(() => r())) };
}

function arma(base: string, registros: Record<string, RegistroServicio[]>, o: { llaves?: Partial<typeof LLAVE>; config?: ConfigExternos; fetch?: typeof fetch } = {}) {
  const dir = temporal('plano-externos-');
  const config = o.config ?? leeExternos();
  const libro = libroArchivo(dir);
  const adaptadores = creaAdaptadores({
    config, llaves: o.llaves ?? LLAVE, bases: { elevenlabs: base, 'openai-imagenes': base, heygen: base },
    heygen: { cadaMs: 5, hastaMs: 5000 }, ...(o.fetch ? { fetch: o.fetch } : {}),
  });
  const puerta = creaPuerta({ config, permisos: { registros: (i) => Promise.resolve(registros[i] ?? []) }, libro, cache: cacheArchivo(dir), adaptadores });
  return { puerta, libro, dir, config };
}

const encendido = (servicio: IdExterno, extra: Partial<RegistroServicio> = {}): RegistroServicio => ({ servicio, encendido: true, opciones: { voz: VOZ, avatar: AVATAR }, topeUsdMes: null, ...extra });
const todos = (extra: Partial<RegistroServicio> = {}) => (['elevenlabs', 'openai-imagenes', 'heygen'] as const).map((s) => encendido(s, extra));
const FRASE = 'En Turno 25 tu recepción atiende sin filas.';
const WAV = (() => { const b = Buffer.alloc(44 + 4800); b.write('RIFF', 0); b.write('WAVE', 8); return new Uint8Array(b); })();

test('externos: apagado, ningún pedido sale a ningún servicio y la bitácora lo anota', async () => {
  const p = await proveedor();
  try {
    const { puerta, libro } = arma(p.base, { 'turno-25': [{ ...encendido('elevenlabs'), encendido: false }] });
    const r1 = await puerta.pide({ servicio: 'elevenlabs', inquilino: 'turno-25', texto: FRASE, toma: 1 });
    const r2 = await puerta.pide({ servicio: 'openai-imagenes', inquilino: 'turno-25', indicacion: 'una recepción luminosa', proporcion: '9:16' });
    const r3 = await puerta.pide({ servicio: 'heygen', inquilino: 'turno-25', voz: WAV, segundos: 5, proporcion: '9:16' });
    for (const r of [r1, r2, r3]) {
      assert.equal(r.ok, false);
      if (!r.ok) assert.equal(r.codigo, 'apagado');
    }
    if (!r1.ok) assert.match(r1.motivo, /apagado para este negocio: la voz se graba en la máquina/);
    assert.equal(p.vistos.length, 0, 'el testigo no recibe nada');
    assert.deepEqual(libro.todas().map((l) => l.resultado), ['apagado', 'apagado', 'apagado']);
  } finally { await p.cierra(); }
});

test('externos: encendido, a ElevenLabs sale solo el texto de la frase y vuelve la voz en WAV', async () => {
  const p = await proveedor();
  try {
    const { puerta, libro } = arma(p.base, { 'turno-25': todos() });
    const r = await puerta.pide({ servicio: 'elevenlabs', inquilino: 'turno-25', texto: FRASE, toma: 1 });
    assert.ok(r.ok);
    if (!r.ok) return;
    assert.equal(Buffer.from(r.bytes.subarray(0, 4)).toString(), 'RIFF');
    assert.equal(Buffer.from(r.bytes).readUInt32LE(24), 24_000);
    assert.equal(r.deCache, false);
    assert.equal(p.vistos.length, 1);
    const v = p.vistos[0]!;
    assert.equal(v.ruta, `/v1/text-to-speech/${VOZ}?output_format=pcm_24000`);
    assert.equal(v.cabeceras['xi-api-key'], LLAVE.elevenlabs);
    const cuerpo = JSON.parse(v.cuerpo.toString()) as Record<string, unknown>;
    assert.deepEqual(Object.keys(cuerpo).sort(), ['model_id', 'text', 'voice_settings']);
    assert.equal(cuerpo['text'], FRASE);
    const [l] = libro.todas();
    assert.equal(l!.resultado, 'ok');
    assert.equal(l!.costeUsd, null, 'el servicio no dice cuánto costó: queda null, nunca cero');
    assert.ok(l!.estimadoUsd > 0);
  } finally { await p.cierra(); }
});

test('externos: lo mismo otra vez sale de la caché sin llamar; otra toma u otro negocio, sí llaman', async () => {
  const p = await proveedor();
  try {
    const { puerta, libro } = arma(p.base, { 'turno-25': todos(), 'nogal-y-sal': todos() });
    const a = await puerta.pide({ servicio: 'elevenlabs', inquilino: 'turno-25', texto: FRASE, toma: 1 });
    const b = await puerta.pide({ servicio: 'elevenlabs', inquilino: 'turno-25', texto: FRASE, toma: 1 });
    assert.ok(a.ok && b.ok);
    if (!a.ok || !b.ok) return;
    assert.equal(b.deCache, true);
    assert.equal(b.huella, a.huella);
    assert.deepEqual(b.bytes, a.bytes);
    assert.equal(p.vistos.length, 1, 'la segunda vez no llama');
    await puerta.pide({ servicio: 'elevenlabs', inquilino: 'turno-25', texto: FRASE, toma: 2 });
    assert.equal(p.vistos.length, 2, 'otra toma es otro pedido');
    const otro = await puerta.pide({ servicio: 'elevenlabs', inquilino: 'nogal-y-sal', texto: FRASE, toma: 1 });
    assert.ok(otro.ok && !otro.deCache, 'lo de un negocio no se le da a otro');
    assert.equal(p.vistos.length, 3);
    assert.deepEqual(libro.todas().map((l) => l.resultado), ['ok', 'cache', 'ok', 'ok']);
    assert.equal(libro.todas()[1]!.estimadoUsd, 0, 'de la caché no se gasta');
  } finally { await p.cierra(); }
});

test('externos: un correo, un teléfono o una dirección web no salen, aunque el servicio esté encendido', async () => {
  const p = await proveedor();
  try {
    const { puerta } = arma(p.base, { 'turno-25': todos() });
    for (const texto of ['Escríbenos a ana.perez@correo.com', 'Llama al 55 1234 5678', 'Visita www.turno25.mx', 'Más en https://turno25.mx/agenda']) {
      const r = await puerta.pide({ servicio: 'elevenlabs', inquilino: 'turno-25', texto, toma: 1 });
      assert.equal(r.ok, false, texto);
      if (!r.ok) assert.equal(r.codigo, 'no-sale');
    }
    const i = await puerta.pide({ servicio: 'openai-imagenes', inquilino: 'turno-25', indicacion: 'Recepción de la clínica; contacto: 5512345678', proporcion: '9:16' });
    assert.equal(i.ok, false);
    assert.equal(p.vistos.length, 0);
  } finally { await p.cierra(); }
});

test('externos: el tamiz deja pasar el guion y para lo que parece un dato personal', () => {
  assert.equal(revisaLoQueSale('Desde 2010 cuidamos tu sonrisa en 25 consultorios.', 400), null);
  assert.equal(revisaLoQueSale('Turno 25 abre a las 9; agenda en línea.', 400), null);
  assert.match(revisaLoQueSale('hola@turno25.mx', 400) ?? '', /correo/);
  assert.match(revisaLoQueSale('+52 (55) 1234-5678', 400) ?? '', /ocho dígitos/);
  assert.match(revisaLoQueSale('turno25.mx/agenda', 400) ?? '', /dirección web/);
  assert.match(revisaLoQueSale('a'.repeat(401), 400) ?? '', /pasa de 400/);
});

test('externos: al 80 % del tope avisa; pasado el tope no llama y lo dice; el del negocio no pasa del de la configuración', async () => {
  const p = await proveedor();
  try {
    const config = leeExternos();
    const estimado = (FRASE.length / 1000) * config.servicios.elevenlabs.precio.usdPorMilCaracteres;
    const { puerta } = arma(p.base, { 'turno-25': [encendido('elevenlabs', { topeUsdMes: estimado * 1.1 })], 'faro-textil': [encendido('elevenlabs', { topeUsdMes: 999 })] });
    const a = await puerta.pide({ servicio: 'elevenlabs', inquilino: 'turno-25', texto: FRASE, toma: 1 });
    assert.ok(a.ok);
    if (a.ok) assert.match(a.aviso ?? '', /lleva US\$ 0\.01 de su tope/);
    const b = await puerta.pide({ servicio: 'elevenlabs', inquilino: 'turno-25', texto: FRASE, toma: 2 });
    assert.equal(b.ok, false);
    if (!b.ok) {
      assert.equal(b.codigo, 'tope');
      assert.match(b.motivo, /llegó a su tope del mes .*la voz se graba en la máquina/);
    }
    assert.equal(p.vistos.length, 1, 'pasado el tope no sale nada');
    const [e] = (await puerta.estado('faro-textil')).filter((x) => x.servicio === 'elevenlabs');
    assert.equal(e!.topeUsdMes, config.servicios.elevenlabs.topeUsdMes, 'un tope mayor que el de la configuración no cuenta');
    const [t] = (await puerta.estado('turno-25')).filter((x) => x.servicio === 'elevenlabs');
    assert.ok(t!.aviso && t!.gastadoUsdMes > 0);
  } finally { await p.cierra(); }
});

test('externos: a OpenAI sale la indicación con su tamaño y vuelve un PNG', async () => {
  const p = await proveedor();
  try {
    const { puerta } = arma(p.base, { 'turno-25': todos() });
    const r = await puerta.pide({ servicio: 'openai-imagenes', inquilino: 'turno-25', indicacion: 'Una recepción luminosa, sin texto y sin personas.', proporcion: '16:9' });
    assert.ok(r.ok);
    if (r.ok) assert.deepEqual(r.bytes, PNG);
    const v = p.vistos[0]!;
    assert.equal(v.cabeceras.authorization, `Bearer ${LLAVE['openai-imagenes']}`);
    const cuerpo = JSON.parse(v.cuerpo.toString()) as Record<string, unknown>;
    assert.deepEqual(Object.keys(cuerpo).sort(), ['model', 'n', 'output_format', 'prompt', 'quality', 'size']);
    assert.equal(cuerpo['size'], '1536x1024');
    assert.equal(cuerpo['prompt'], 'Una recepción luminosa, sin texto y sin personas.');
  } finally { await p.cierra(); }
});

test('externos: a HeyGen sube la voz, pide el avatar, espera y baja el MP4; de un dominio ajeno no baja', async () => {
  const p = await proveedor();
  try {
    const { puerta } = arma(p.base, { 'turno-25': todos() });
    const r = await puerta.pide({ servicio: 'heygen', inquilino: 'turno-25', voz: WAV, segundos: 5, proporcion: '9:16' });
    assert.ok(r.ok);
    if (r.ok) assert.deepEqual(r.bytes, MP4);
    assert.deepEqual(p.vistos.map((v) => v.ruta.split('?')[0]), ['/v1/asset', '/v2/video/generate', '/v1/video_status.get', '/v1/video_status.get', '/descarga/v.mp4']);
    assert.deepEqual(new Uint8Array(p.vistos[0]!.cuerpo), WAV, 'sale la voz ya grabada, tal cual');
    const pedido = JSON.parse(p.vistos[1]!.cuerpo.toString()) as { video_inputs: { character: { avatar_id: string }; voice: { audio_asset_id: string } }[] };
    assert.equal(pedido.video_inputs[0]!.character.avatar_id, AVATAR);
    assert.equal(pedido.video_inputs[0]!.voice.audio_asset_id, 'asset_123');
    assert.equal(p.vistos[4]!.cabeceras['x-api-key'], undefined, 'la llave no va a la descarga');
  } finally { await p.cierra(); }
  const q = await proveedor({ ajeno: true });
  try {
    const intentos: string[] = [];
    const espia: typeof fetch = (u, i) => { intentos.push(String(u)); return fetch(u, i); };
    const { puerta } = arma(q.base, { 'turno-25': todos() }, { fetch: espia });
    const r = await puerta.pide({ servicio: 'heygen', inquilino: 'turno-25', voz: WAV, segundos: 5, proporcion: '9:16' });
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.motivo, /descargas\.ajeno\.example, que no es suyo/);
    assert.ok(!intentos.some((u) => u.includes('ajeno.example')), 'ni lo intenta');
  } finally { await q.cierra(); }
});

test('externos: un fallo del servicio no deja ver su cuerpo ni la llave; sin llave no sale nada', async () => {
  const p = await proveedor({ falla: 401 });
  try {
    const { puerta, dir } = arma(p.base, { 'turno-25': todos() });
    const r = await puerta.pide({ servicio: 'elevenlabs', inquilino: 'turno-25', texto: FRASE, toma: 1 });
    assert.equal(r.ok, false);
    if (!r.ok) {
      assert.equal(r.codigo, 'fallo');
      assert.match(r.motivo, /no reconoce la llave/);
      assert.ok(!r.motivo.includes('SECRETA'));
    }
    assert.ok(!readFileSync(join(dir, 'bitacora.jsonl'), 'utf8').includes('SECRETA'), 'la bitácora no lleva la llave');
    assert.ok(!readFileSync(join(dir, 'bitacora.jsonl'), 'utf8').includes('Turno 25 tu recepción'), 'ni el contenido');
  } finally { await p.cierra(); }
  const q = await proveedor();
  try {
    const { puerta } = arma(q.base, { 'turno-25': todos() }, { llaves: {} });
    const r = await puerta.pide({ servicio: 'elevenlabs', inquilino: 'turno-25', texto: FRASE, toma: 1 });
    assert.equal(r.ok, false);
    if (!r.ok) assert.equal(r.codigo, 'sin-llave');
    assert.equal(q.vistos.length, 0);
  } finally { await q.cierra(); }
});

test('externos: el proceso de medios exige su secreto y devuelve lo mismo que la puerta', async () => {
  const p = await proveedor();
  const secreto = 's'.repeat(48);
  const { puerta } = arma(p.base, { 'turno-25': todos(), 'nogal-y-sal': [] });
  const srv = createServer(atiendeMedios(puerta, secreto));
  await new Promise<void>((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  try {
    await assert.rejects(clienteMedios({ base, secreto: 'x'.repeat(48) }).estado('turno-25'), /401/);
    const c = clienteMedios({ base, secreto });
    const r = await c.pide({ servicio: 'elevenlabs', inquilino: 'turno-25', texto: FRASE, toma: 1 });
    assert.ok(r.ok);
    if (r.ok) assert.equal(Buffer.from(r.bytes.subarray(0, 4)).toString(), 'RIFF');
    const h = await c.pide({ servicio: 'heygen', inquilino: 'turno-25', voz: WAV, segundos: 5, proporcion: '16:9' });
    assert.ok(h.ok, 'la voz viaja al proceso de medios y de ahí a HeyGen');
    const no = await c.pide({ servicio: 'elevenlabs', inquilino: 'nogal-y-sal', texto: FRASE, toma: 1 });
    assert.equal(no.ok, false);
    if (!no.ok) assert.equal(no.codigo, 'apagado');
    const estado = await c.estado('turno-25');
    assert.deepEqual(estado.map((e) => [e.servicio, e.encendido, e.disponible]), [['elevenlabs', true, true], ['openai-imagenes', true, true], ['heygen', true, true]]);
  } finally {
    await new Promise<void>((r) => srv.close(() => r()));
    await p.cierra();
  }
});
