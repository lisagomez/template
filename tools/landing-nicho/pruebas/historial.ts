/**
 * Historial, comparación, conflicto y comentarios (spec 016, fase 2 del PRP-015), en la galería con un servidor HTTP de
 * verdad en proceso y dos personas sobre el mismo almacén: lo que guarda la primera no lo pisa la segunda, que recibe
 * qué cambió; volver a una versión no borra las de en medio; editar lo aprobado pide aprobar otra vez; un comentario lo
 * ven las dos y solo una persona lo cierra.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { almacenArchivo, type PuertoAlmacen } from '../dist/almacen/index.js';
import { comparaVersiones, edita, historialDe, ranurasDe, versionInicial, type Comparacion, type VistaEditor } from '../dist/editor/index.js';
import { creaEditor } from '../servicios/editor.ts';
import type { Quien } from '../servicios/quien.ts';
import { REPO, especificacion, inquilinos, quienCon, temporal } from './_ayuda.ts';

const CUANDO = '2026-11-12T10:00:00.000Z';
const ANA = quienCon('ana', ['aprueba']);
const BETO = quienCon('beto', []);

async function landing(almacen: PuertoAlmacen) {
  const s = await especificacion('turno-25', 'despachos-contables', 'descubre');
  return almacen.crea({ inquilino: 'turno-25', titulo: 'Despachos contables', origen: 'trio:h1', especificacion: s, autor: 'trío', cuando: CUANDO });
}

/** Una galería por persona sobre el mismo almacén: dos pestañas de dos personas. */
async function galeria(almacen: PuertoAlmacen, id: string, quien: Quien) {
  const editor = creaEditor({ almacen, negocios: inquilinos, repo: REPO, reloj: () => new Date(CUANDO) });
  const srv = createServer((req, res) => { void editor.atiende(req, res, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname), quien); });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/api/landings/turno-25/${id}`;
  const post = (ruta: string, cuerpo: unknown) => fetch(`${base}${ruta}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
  return { base, post, cierra: () => new Promise<void>((ok) => { srv.close(() => { ok(); }); }) };
}

const vista = async (r: Response) => { assert.equal(r.status, 200, await r.clone().text()); return (await r.json()) as VistaEditor; };
const titular = (v: VistaEditor) => v.ranuras.find((r) => r.bloque === 0 && r.campo === 'titular')!;
const cambiaTitular = (base: number, ruta: string, texto: string) => ({ base, accion: { tipo: 'parche', parche: { op: 'texto', ruta, texto } } });

test('comparar dos versiones dice qué secciones y qué textos cambiaron, con sus nombres (RF-25)', async () => {
  const s = await especificacion('turno-25', 'despachos-contables', 'compara');
  const ctx = { inquilino: inquilinos.get('turno-25')!, autor: 'ana' };
  const v1 = versionInicial(s, 'trío', CUANDO);
  const ruta = ranurasDe(s).find((r) => r.bloque === 0 && r.campo === 'titular')!.ruta;
  const antes = ranurasDe(s).find((r) => r.ruta === ruta)!.valor;
  const r2 = edita([v1], ctx, { op: 'texto', ruta, texto: 'Tu despacho, con todo a la vista' }, CUANDO);
  assert.ok(r2.ok, r2.ok ? '' : r2.motivo);
  const r3 = edita([v1, r2.version], ctx, { op: 'mueve-bloque', desde: 1, hasta: 2 }, CUANDO);
  assert.ok(r3.ok, r3.ok ? '' : r3.motivo);
  const h = [v1, r2.version, r3.version];
  const c = comparaVersiones(h, 1, 3)!;
  assert.deepEqual(c.textos.find((t) => t.campo === 'titular'), { seccion: 'Primera pantalla (sección 1)', campo: 'titular', antes, despues: 'Tu despacho, con todo a la vista' });
  assert.ok(c.secciones && c.secciones.antes.join() !== c.secciones.despues.join(), 'el orden de las secciones cambió');
  assert.equal(comparaVersiones(h, 1, 1)!.iguales, true);
  assert.equal(comparaVersiones(h, 1, 9), null);
  const hist = historialDe(h, [{ version: 2, huella: null, reglasHuella: null, veredicto: 'rechazado', gates: 1, pasados: 0, hallazgos: [], cuando: CUANDO }]);
  assert.deepEqual(hist.map((x) => [x.numero, x.autor, x.veredicto, x.aprobada]), [[3, 'ana', null, false], [2, 'ana', 'rechazado', false], [1, 'trío', null, false]], 'RF-24: todas, la última primero');
});

test('dos personas sobre la misma versión: se guarda la primera y la segunda recibe qué cambió (RF-21)', async () => {
  const almacen = almacenArchivo(temporal());
  const l = await landing(almacen);
  const ana = await galeria(almacen, l.id, ANA);
  const beto = await galeria(almacen, l.id, BETO);
  try {
    const ruta = titular(await vista(await fetch(ana.base))).ruta;
    await vista(await ana.post('', cambiaTitular(1, ruta, 'Lo de Ana va primero')));
    const r = await beto.post('', cambiaTitular(1, ruta, 'Lo de Beto pisaría lo de Ana'));
    assert.equal(r.status, 409);
    const cuerpo = (await r.json()) as { actual: number; cambios: Comparacion };
    assert.equal(cuerpo.actual, 2);
    assert.deepEqual({ autor: cuerpo.cambios.b.autor, despues: cuerpo.cambios.textos[0]?.despues }, { autor: 'ana', despues: 'Lo de Ana va primero' }, 'Beto ve quién cambió qué');
    const v = await vista(await fetch(beto.base));
    assert.equal(titular(v).valor, 'Lo de Ana va primero', 'lo de Ana no se pisó');
    const despues = await vista(await beto.post('', cambiaTitular(v.version.numero, ruta, 'Lo de Beto, ya visto lo de Ana')));
    assert.deepEqual(despues.historial.slice(0, 2).map((x) => x.autor), ['beto', 'ana'], 'y luego guarda el suyo encima');
  } finally { await ana.cierra(); await beto.cierra(); }
});

test('volver a una versión crea otra igual sin borrar las de en medio; editar lo aprobado pide aprobar otra vez (RF-26, RF-22)', async () => {
  const almacen = almacenArchivo(temporal());
  const l = await landing(almacen);
  const ana = await galeria(almacen, l.id, ANA);
  try {
    const v1 = await vista(await fetch(ana.base));
    const ruta = titular(v1).ruta;
    await vista(await ana.post('', cambiaTitular(1, ruta, 'Segunda')));
    await vista(await ana.post('', cambiaTitular(2, ruta, 'Tercera')));
    const vuelta = await vista(await ana.post('', { base: 3, accion: { tipo: 'vuelve', a: 1 } }));
    assert.equal(vuelta.version.numero, 4);
    assert.equal(titular(vuelta).valor, titular(v1).valor);
    assert.deepEqual(vuelta.historial.map((x) => x.numero), [4, 3, 2, 1], 'las de en medio siguen');
    assert.equal(comparaVersiones(await almacen.versiones('turno-25').lee(l.id), 1, 4)!.iguales, true);
    const comparacion = (await (await fetch(`${ana.base}/compara/2/3`)).json()) as Comparacion;
    assert.deepEqual(comparacion.textos.map((t) => [t.antes, t.despues]), [['Segunda', 'Tercera']]);
    assert.equal((await fetch(`${ana.base}/compara/2/99`)).status, 404);

    await almacen.revisiones('turno-25').guarda(l.id, { version: 4, huella: 'f'.repeat(64), reglasHuella: null, veredicto: 'aprobado', gates: 28, pasados: 28, hallazgos: [], cuando: CUANDO });
    await almacen.aprobaciones('turno-25').aprueba(l.id, { version: 4, huella: 'f'.repeat(64), reglasHuella: null, gates: 28, autor: 'ana', cuando: CUANDO });
    const editada = await vista(await ana.post('', cambiaTitular(4, ruta, 'Después de aprobar')));
    assert.deepEqual({ v: editada.aprobacion?.version, vigente: editada.aprobacion?.vigente }, { v: 4, vigente: false }, 'RF-22: queda revocada');
    assert.deepEqual(editada.historial.slice(0, 2).map((x) => [x.numero, x.veredicto, x.aprobada]), [[5, null, false], [4, 'aprobado', true]]);
  } finally { await ana.cierra(); }
});

test('un comentario en una sección lo ven las dos personas; lo cierra una persona, nunca un agente (RF-27, RF-28)', async () => {
  const almacen = almacenArchivo(temporal());
  const l = await landing(almacen);
  const ana = await galeria(almacen, l.id, ANA);
  const beto = await galeria(almacen, l.id, BETO);
  const agente = await galeria(almacen, l.id, quienCon('agente-1', [], () => true, true));
  const ajena = await galeria(almacen, l.id, quienCon('ciro', [], (i) => i === 'nogal-y-sal'));
  try {
    const conComentario = await vista(await ana.post('/comentarios', { bloque: 1, texto: 'Aquí falta un caso de una empresa grande.' }));
    const c = conComentario.comentarios[0]!;
    assert.deepEqual({ autor: c.autor, agente: c.agente, numero: c.numero, bloque: c.bloque, cerrado: c.cerrado }, { autor: 'ana', agente: null, numero: 1, bloque: 1, cerrado: null });
    assert.equal(c.seccion, conComentario.bloques[1]!.nombre);
    assert.deepEqual((await vista(await fetch(beto.base))).comentarios.map((x) => x.texto), ['Aquí falta un caso de una empresa grande.'], 'Beto lo ve');
    assert.equal((await fetch(ajena.base)).status, 404, 'otro negocio no lo ve');
    assert.equal((await ajena.post(`/comentarios/${c.id}/cierre`, {})).status, 404);
    assert.equal((await ana.post('/comentarios', { bloque: 40, texto: 'no existe' })).status, 422);
    assert.equal((await ana.post('/comentarios', { bloque: null, texto: ' ' })).status, 422);

    const r = await agente.post(`/comentarios/${c.id}/cierre`, {});
    assert.equal(r.status, 403, 'un agente no cierra');
    assert.match(((await r.json()) as { error: string }).error, /persona/);
    await assert.rejects(almacen.comentarios('turno-25').cierra(l.id, c.id, null, CUANDO), /persona/, 'tampoco por el almacén');
    const delAgente = await vista(await agente.post('/comentarios', { bloque: null, texto: 'Propongo un titular más corto.' }));
    assert.deepEqual(delAgente.comentarios.find((x) => x.agente)!.autor, null, 'un agente sí deja comentarios, a su nombre de agente');

    const cerrado = await vista(await beto.post(`/comentarios/${c.id}/cierre`, {}));
    assert.deepEqual(cerrado.comentarios.find((x) => x.id === c.id)!.cerrado, { por: 'beto', cuando: CUANDO });
    assert.equal(cerrado.comentarios.at(-1)!.id, c.id, 'los cerrados al final');
    assert.deepEqual((await vista(await ana.post(`/comentarios/${c.id}/cierre`, {}))).comentarios.find((x) => x.id === c.id)!.cerrado?.por, 'beto', 'cerrar otra vez no cambia quién cerró');
    assert.equal((await ana.post(`/comentarios/${'0'.repeat(8)}-0000-4000-8000-${'0'.repeat(12)}/cierre`, {})).status, 404);
  } finally { await ana.cierra(); await beto.cierra(); await agente.cierra(); await ajena.cierra(); }
});
