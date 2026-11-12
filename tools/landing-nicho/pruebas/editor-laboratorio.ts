/**
 * Las rutas del editor en la galería, con un servidor HTTP de verdad en proceso: abrir, guardar, deshacer, el conflicto
 * de dos pestañas, un texto que promete de más y el lienzo, que tiene que ser el mismo render del paquete con marcas.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { almacenArchivo } from '../dist/almacen/index.js';
import { leeRecursos, renderiza } from '../dist/index.js';
import type { VistaEditor } from '../dist/editor/index.js';
import { creaEditor } from '../servicios/editor.ts';
import { REPO, especificacion, inquilinos, temporal, laboratorio } from './_ayuda.ts';

async function levanta(): Promise<{ base: string; id: string; cierra: () => Promise<void> }> {
  const almacen = almacenArchivo(temporal());
  const spec = await especificacion('turno-25', 'despachos-contables', 'descubre');
  const l = await almacen.crea({ inquilino: 'turno-25', titulo: 'Despachos contables', origen: 'trio:t1', especificacion: spec, autor: 'trío', cuando: '2026-11-09T10:00:00.000Z' });
  const editor = creaEditor({ almacen, negocios: inquilinos, repo: REPO, reloj: () => new Date('2026-11-09T11:00:00.000Z') });
  const s: Server = createServer((req, res) => {
    void editor.atiende(req, res, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname), laboratorio).then((suya) => { if (!suya) { res.statusCode = 418; res.end(); } });
  });
  await new Promise<void>((ok) => { s.listen(0, '127.0.0.1', ok); });
  const base = `http://127.0.0.1:${(s.address() as AddressInfo).port}/api/landings/turno-25/${l.id}`;
  return { base, id: l.id, cierra: () => new Promise((ok) => { s.close(() => { ok(); }); }) };
}

const envia = (url: string, cuerpo: unknown) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
const vista = async (r: Response) => { assert.equal(r.status, 200, await r.clone().text()); return (await r.json()) as VistaEditor; };
const titular = (v: VistaEditor) => v.ranuras.find((r) => r.bloque === 0 && r.campo === 'titular')!;

test('abre la landing con lo que pinta el editor: bloques, ranuras, promesas de la lista y catálogo', async () => {
  const e = await levanta();
  try {
    const v = await vista(await fetch(e.base));
    assert.equal(v.version.numero, 1);
    assert.equal(v.version.puedeDeshacer, false);
    assert.equal(v.negocio, 'Turno 25');
    assert.equal(v.bloques[0]!.tipo, 'hero');
    assert.equal(v.bloques[0]!.fijo, true);
    assert.equal(v.bloques.at(-1)!.tipo, 'cierre');
    assert.ok(v.promesas.length > 0);
    assert.ok(titular(v).valor);
    assert.deepEqual(v.historial.map((h) => h.que), ['Primera versión']);
  } finally { await e.cierra(); }
});

test('guardar crea la versión siguiente y el lienzo la enseña; deshacer regresa al texto de antes', async () => {
  const e = await levanta();
  try {
    const v1 = await vista(await fetch(e.base));
    const antes = titular(v1).valor;
    const v2 = await vista(await envia(e.base, { base: 1, accion: { tipo: 'parche', parche: { op: 'texto', ruta: titular(v1).ruta, texto: 'Tu despacho, sin capturar a mano' } } }));
    assert.equal(v2.version.numero, 2);
    assert.equal(titular(v2).valor, 'Tu despacho, sin capturar a mano');
    assert.equal(v2.version.autor, 'el laboratorio');
    assert.equal(v2.version.puedeDeshacer, true);
    const html = await (await fetch(`${e.base}/lienzo/index.html`)).text();
    assert.match(html, /Tu despacho, sin capturar a mano/);
    assert.match(html, /data-bloque="0"/);
    const v3 = await vista(await envia(e.base, { base: 2, accion: { tipo: 'deshaz' } }));
    assert.equal(titular(v3).valor, antes);
    assert.equal(v3.version.puedeRehacer, true);
    assert.deepEqual(v3.historial.map((h) => h.que), ['Deshizo un cambio', 'Cambió un texto', 'Primera versión']);
  } finally { await e.cierra(); }
});

test('dos pestañas: guardar sobre una versión vieja es conflicto y no pisa nada', async () => {
  const e = await levanta();
  try {
    const v1 = await vista(await fetch(e.base));
    await vista(await envia(e.base, { base: 1, accion: { tipo: 'parche', parche: { op: 'diseno', diseno: 'portada' } } }));
    const r = await envia(e.base, { base: 1, accion: { tipo: 'parche', parche: { op: 'texto', ruta: titular(v1).ruta, texto: 'Otro titular' } } });
    assert.equal(r.status, 409);
    const c = (await r.json()) as { error: string; actual: number };
    assert.equal(c.actual, 2);
    assert.match(c.error, /otra pestaña/);
    const v = await vista(await fetch(e.base));
    assert.equal(v.version.numero, 2);
    assert.equal(v.especificacion.diseno, 'portada');
  } finally { await e.cierra(); }
});

test('un texto que promete de más, un parche ajeno al catálogo o un cuerpo roto se rechazan con el motivo', async () => {
  const e = await levanta();
  try {
    const v1 = await vista(await fetch(e.base));
    const cifra = await envia(e.base, { base: 1, accion: { tipo: 'parche', parche: { op: 'texto', ruta: titular(v1).ruta, texto: 'Ahorra 36 horas al mes' } } });
    assert.equal(cifra.status, 422);
    assert.match(((await cifra.json()) as { error: string }).error, /promete algo que no está en la lista/);
    const ajuste = await envia(e.base, { base: 1, accion: { tipo: 'parche', parche: { op: 'ajustes', bloque: 0, ajustes: { fondo: 'acento' } } } });
    assert.equal(ajuste.status, 422);
    const roto = await fetch(e.base, { method: 'POST', body: '{no es json' });
    assert.equal(roto.status, 422);
    assert.equal((await vista(await fetch(e.base))).version.numero, 1);
  } finally { await e.cierra(); }
});

test('el lienzo es el render del paquete con marcas, con su hoja y sus fuentes; lo ajeno no existe', async () => {
  const e = await levanta();
  try {
    const v = await vista(await fetch(e.base));
    const esperado = renderiza(v.especificacion, leeRecursos(v.especificacion, REPO), { marcas: true });
    const html = await fetch(`${e.base}/lienzo/index.html`);
    assert.equal(html.headers.get('content-type'), 'text/html; charset=utf-8');
    assert.equal(await html.text(), esperado.get('sitio/index.html'));
    const css = await fetch(`${e.base}/lienzo/estilos.css`);
    assert.equal(css.headers.get('content-type'), 'text/css; charset=utf-8');
    assert.equal(await css.text(), esperado.get('sitio/estilos.css'));
    const fuente = v.especificacion.marca.tipografia.archivos[0]!.destino;
    const f = await fetch(`${e.base}/lienzo/${fuente}`);
    assert.equal(f.headers.get('content-type'), 'font/woff2');
    assert.deepEqual(new Uint8Array(await f.arrayBuffer()), esperado.get(`sitio/${fuente}`));
    assert.equal((await fetch(`${e.base}/lienzo/revision/especificacion.json`)).status, 404);
    assert.equal((await fetch(`${e.base}/lienzo/..%2F..%2F..%2Fpackage.json`)).status, 404, 'el lienzo no lee del disco');
    assert.equal((await fetch(e.base.replace('turno-25', 'nogal-y-sal'))).status, 404, 'la landing no se abre desde otro negocio');
    assert.equal((await fetch(e.base.replace(e.id, '10000000-0000-4000-8000-000000000999'))).status, 404);
  } finally { await e.cierra(); }
});

test('la biblioteca: guardar una sección la deja en la vista, lo fijo no se guarda, y lo guardado se inserta como versión', async () => {
  const e = await levanta();
  try {
    const v1 = await vista(await fetch(e.base));
    const i = v1.bloques.findIndex((b) => b.guardable);
    assert.ok(i > 0);
    const conBloque = await vista(await envia(`${e.base}/biblioteca`, { bloque: i, nombre: 'Casos de despachos' }));
    assert.deepEqual(conBloque.biblioteca.map((b) => b.nombre), ['Casos de despachos']);
    assert.equal(conBloque.version.numero, 1, 'guardar en la biblioteca no cambia la landing');
    const fija = await envia(`${e.base}/biblioteca`, { bloque: 0, nombre: 'Portada' });
    assert.equal(fija.status, 422);
    assert.match(((await fija.json()) as { error: string }).error, /no van a la biblioteca/);
    assert.equal((await envia(`${e.base}/biblioteca`, { bloque: i, nombre: '' })).status, 422);
    const v2 = await vista(await envia(e.base, { base: 1, accion: { tipo: 'parche', parche: { op: 'inserta-bloque', posicion: 1, bloque: conBloque.biblioteca[0]!.bloque } } }));
    assert.equal(v2.version.numero, 2);
    assert.equal(v2.bloques[1]!.tipo, conBloque.biblioteca[0]!.bloque.tipo);
    assert.deepEqual(v2.historial[0]!.que, 'Insertó un bloque de la biblioteca');
  } finally { await e.cierra(); }
});
