/**
 * Las imágenes por la galería (spec 016, fase 5 del PRP-015), con el almacén en archivo: subir pide la declaración de
 * quien sale en la foto y a una persona (RF-70); lo de otro negocio no se ve (RF-37); un SVG o un HTML disfrazado se
 * rechaza sin guardarse (RF-39); lo guardado no trae GPS (RF-38); y en el editor la foto se pone, el lienzo la sirve con
 * el mismo render del paquete (RF-19) y un agente no confirma su texto alternativo (RF-40).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { almacenArchivo } from '../dist/almacen/index.js';
import { metadatosDe } from '../dist/imagenes/index.js';
import { archivoDeImagen } from '../dist/index.js';
import type { VistaEditor } from '../dist/editor/index.js';
import { creaEditor } from '../servicios/editor.ts';
import { creaImagenes } from '../servicios/imagenes.ts';
import type { Quien } from '../servicios/quien.ts';
import { DISFRAZADO, SVG, fotoConGps } from './_imagenes.ts';
import { REPO, especificacion, inquilinos, quienCon, temporal } from './_ayuda.ts';

const CUANDO = '2026-11-12T10:00:00.000Z';
const NEGOCIO = 'faro-textil';
const deFaro = (slug: string) => slug === NEGOCIO;
const ANA = quienCon('ana', ['aprueba'], deFaro);
const AGENTE = quienCon('agente-1', ['aprueba'], deFaro, true);
const CIRO = quienCon('ciro', ['aprueba'], (slug) => slug === 'turno-25');

test('subir: con la declaración y por una persona del negocio; sin GPS; lo disfrazado no se guarda; otro negocio no ve nada', async () => {
  const almacen = almacenArchivo(temporal());
  const imagenes = creaImagenes({ almacen, existe: (slug) => inquilinos.has(slug), reloj: () => new Date(CUANDO) });
  let quien: Quien = ANA;
  const srv = createServer((req, res) => { void imagenes.atiende(req, res, new URL(req.url ?? '/', 'http://x').pathname, quien); });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  const url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/api/imagenes/${NEGOCIO}`;
  const sube = (cuerpo: Uint8Array, personas?: string) => fetch(url, { method: 'POST', body: new Blob([cuerpo.slice()]), headers: { 'content-type': 'application/octet-stream', ...(personas ? { 'x-plano-personas': personas } : {}) } });
  try {
    const foto = await fotoConGps();
    assert.equal((await sube(foto)).status, 422, 'sin declaración no se sube');
    assert.equal((await sube(foto, 'tal-vez')).status, 422);
    assert.deepEqual(await almacen.imagenes(NEGOCIO).lista(), []);

    for (const malo of [SVG, DISFRAZADO]) {
      const r = await sube(malo, 'ninguna');
      assert.equal(r.status, 422);
      assert.match(((await r.json()) as { error: string }).error, /^La foto no se subió: /);
    }
    assert.deepEqual(await almacen.imagenes(NEGOCIO).lista(), [], 'lo rechazado no se guardó');

    quien = AGENTE;
    assert.equal((await sube(foto, 'con-permiso')).status, 403, 'un agente no sube ni declara');
    quien = ANA;
    const r = await sube(foto, 'con-permiso');
    assert.equal(r.status, 201, await r.clone().text());
    const { imagen } = (await r.json()) as { imagen: { huella: string; personas: string; subidaPor: string; variantes: { ancho: number }[] } };
    assert.equal(imagen.personas, 'con-permiso');
    assert.equal(imagen.subidaPor, 'ana');
    const lista = (await (await fetch(url)).json()) as { imagenes: unknown[] };
    assert.equal(lista.imagenes.length, 1);

    const variante = await fetch(`${url}/${imagen.huella.slice(7)}/${imagen.variantes[0]!.ancho}`);
    assert.equal(variante.status, 200);
    assert.equal(variante.headers.get('content-type'), 'image/webp');
    assert.deepEqual(metadatosDe(new Uint8Array(await variante.arrayBuffer())), { exif: false, gps: false, xmp: false }, 'lo que se sirve no trae GPS');

    quien = CIRO;
    assert.equal((await fetch(url)).status, 404, 'otro negocio: como si no existiera');
    assert.equal((await fetch(`${url}/${imagen.huella.slice(7)}/${imagen.variantes[0]!.ancho}`)).status, 404);
    assert.equal((await sube(foto, 'ninguna')).status, 404);
  } finally { await new Promise<void>((ok) => { srv.close(() => { ok(); }); }); }
});

test('en el editor: la foto se pone y el lienzo la sirve; un agente la pone pero no confirma su alternativo', async () => {
  const almacen = almacenArchivo(temporal());
  const s = await especificacion(NEGOCIO, 'restaurantes', 'descubre');
  const l = await almacen.crea({ inquilino: NEGOCIO, titulo: 'Restaurantes', origen: 'trio:img1', especificacion: s, autor: 'trío', cuando: CUANDO });
  const imagenes = creaImagenes({ almacen, existe: (slug) => inquilinos.has(slug), reloj: () => new Date(CUANDO) });
  const editor = creaEditor({ almacen, negocios: inquilinos, repo: REPO, reloj: () => new Date(CUANDO) });
  let quien: Quien = ANA;
  const srv = createServer((req, res) => {
    const ruta = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    void (async () => { if (!(await imagenes.atiende(req, res, ruta, quien))) await editor.atiende(req, res, ruta, quien); })();
  });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  const raiz = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  const base = `${raiz}/api/landings/${NEGOCIO}/${l.id}`;
  const guarda = (version: number, parche: unknown) => fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ base: version, accion: { tipo: 'parche', parche } }) });
  try {
    const subida = await fetch(`${raiz}/api/imagenes/${NEGOCIO}`, { method: 'POST', body: new Blob([(await fotoConGps()).slice()]), headers: { 'x-plano-personas': 'ninguna' } });
    const { imagen } = (await subida.json()) as { imagen: { huella: string } };
    quien = AGENTE;
    const puesta = await guarda(1, { op: 'imagen', bloque: 0, huella: imagen.huella });
    assert.equal(puesta.status, 200, await puesta.clone().text());
    const v = (await puesta.json()) as VistaEditor;
    const hero = v.especificacion.bloques[0]!;
    assert.ok(hero.tipo === 'hero' && hero.imagen && !hero.imagen.altConfirmado);
    if (hero.tipo !== 'hero' || !hero.imagen) return;
    assert.equal((await guarda(2, { op: 'confirma-alt', ruta: 'bloques.0.imagen.alt' })).status, 403, 'un agente no confirma el alternativo');
    assert.equal((await guarda(2, { op: 'texto', ruta: 'bloques.0.imagen.alt', texto: 'Una mesa' })).status, 403, 'ni lo escribe');
    quien = ANA;
    assert.equal((await guarda(2, { op: 'confirma-alt', ruta: 'bloques.0.imagen.alt' })).status, 200);

    const html = await (await fetch(`${base}/lienzo/index.html`)).text();
    const archivo = archivoDeImagen(hero.imagen);
    assert.ok(html.includes(`src="${archivo}"`), 'el lienzo es el render con la foto');
    const bytes = await fetch(`${base}/lienzo/${archivo}`);
    assert.equal(bytes.status, 200);
    assert.equal(bytes.headers.get('content-type'), 'image/webp');
    assert.deepEqual(new Uint8Array(await bytes.arrayBuffer()), await almacen.imagenes(NEGOCIO).bytes(hero.imagen.huella, hero.imagen.ancho));
    assert.equal((await guarda(3, { op: 'imagen', bloque: 0, huella: `sha256:${'e'.repeat(64)}` })).status, 422, 'una imagen que el negocio no tiene');
  } finally { await new Promise<void>((ok) => { srv.close(() => { ok(); }); }); }
});
