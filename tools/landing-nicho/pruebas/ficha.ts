/**
 * La ficha de la marca (spec 016, fase 3 del PRP-015): lo que el negocio agrega a lo que su marca no usa. El mismo
 * contrato en archivo y en la base (con su RLS actuando como cada rol), la ruta de la galería, y lo que importa: después
 * de guardar una palabra en la ficha, el Supervisor rechaza la página que la dice y dice qué encontró.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { almacenArchivo, type PuertoAlmacen } from '../dist/almacen/index.js';
import { conFicha, type Medicion, type Medir, type ReglaDura } from '../dist/index.js';
import { creaMarca, revisorConFicha } from '../servicios/marca.ts';
import { creaRevisor } from '../servicios/revision.ts';
import { A, ANA, BETO, CIRO } from './_acceso.ts';
import { REPO, especificacion, inquilinos, marcaDe, medicionSana, quienCon, temporal } from './_ayuda.ts';
import { almacenDe, base, comoRol, falla, migracion } from './_base.ts';

const CUANDO = '2026-11-12T10:00:00.000Z';

async function escenarioDeFicha(como: (usuario: string) => PuertoAlmacen): Promise<void> {
  assert.equal(await como(ANA).ficha(A).lee(), null);
  const f = await como(ANA).ficha(A).guarda(['menú del día', 'Buffet'], ANA, CUANDO);
  assert.deepEqual(f.nuncaUsa, ['menú del día', 'Buffet']);
  assert.equal(f.autor, ANA);
  assert.deepEqual((await como(BETO).ficha(A).lee())?.nuncaUsa, ['menú del día', 'Buffet'], 'la ve otro del negocio');
  await como(BETO).ficha(A).guarda(['Buffet'], BETO, CUANDO);
  assert.deepEqual({ l: (await como(ANA).ficha(A).lee())?.nuncaUsa, autor: (await como(ANA).ficha(A).lee())?.autor }, { l: ['Buffet'], autor: BETO });
  await assert.rejects(como(ANA).ficha(A).guarda(['Buffet', 'buffet'], ANA, CUANDO), 'sin repetir');
  await assert.rejects(como(ANA).ficha(A).guarda(['x'.repeat(81)], ANA, CUANDO), 'hasta 80');
  await assert.rejects(como(ANA).ficha(A).guarda(Array.from({ length: 101 }, (_, i) => `p${i}`), ANA, CUANDO), 'hasta 100');
}

test('la ficha en archivo: guardar, leer y sus límites', async () => {
  const almacen = almacenArchivo(temporal());
  await escenarioDeFicha(() => almacen);
});

test('la ficha en la base: la ven y la editan los del negocio, no otro; la base firma quién la cambió', async () => {
  const db = await base();
  const como = almacenDe(db);
  await escenarioDeFicha(como);
  assert.equal(await como(CIRO).ficha(A).lee(), null, 'otro negocio no la ve');
  assert.notEqual(await falla(como(CIRO).ficha(A).guarda(['intruso'], CIRO, CUANDO)), 'paso', 'ni la cambia');
  assert.notEqual(await falla(db.query(`update lp_ficha set nunca_usa = '[1]' where inquilino = '${A}'`)), 'paso', 'una entrada que no es texto');
  assert.equal(await falla(comoRol(db, 'anon', null, (tx) => tx.query(`select public.lp_lee_ficha('${A}')`))), '42501');
});

test('siembra: con la política de la ficha abierta, otro negocio la vería', async () => {
  const real = migracion('20261112300000_lp_plano_ficha.sql');
  const original = 'for select to authenticated using (lp_privado.lp_es_miembro(inquilino));';
  assert.ok(real.includes(original));
  const db = await base({ '20261112300000_lp_plano_ficha.sql': real.replace(original, 'for select to authenticated using (true);') });
  await almacenDe(db)(ANA).ficha(A).guarda(['Buffet'], ANA, CUANDO);
  assert.notEqual(await almacenDe(db)(CIRO).ficha(A).lee(), null, 'la siembra abre lo que la migración cierra');
});

const medir: Medir = async (_raiz: string, reglas: readonly ReglaDura[]) => {
  const p = Object.fromEntries(reglas.filter((r) => r.tipo === 'proporcion-color').map((r) => [r.texto, 5]));
  return medicionSana({ reglasDuras: reglas } as never, { movil: { ancho: 360, alto: 640, desborde: false, ctaFondoPx: 340, objetivosChicos: [], bajoContraste: [], cubreContenido: [], proporciones: p, pantallas: 4 } } as Partial<Medicion>);
};

test('una palabra que se agrega en la ficha la caza el Supervisor en la siguiente revisión, y dice qué encontró (RF-33)', async () => {
  const almacen = almacenArchivo(temporal());
  const negocios = new Map(inquilinos);
  const revisor = revisorConFicha(creaRevisor({ repo: REPO, carpeta: temporal(), negocios, medir }), almacen, inquilinos, negocios);
  const s = await especificacion('turno-25', 'despachos-contables', 'descubre');
  const palabra = s.seo.titulo.split(/\s+/).find((w) => w.length > 6)!;
  const antes = await revisor.revisa('10000000-0000-4000-8000-000000000001', 1, s);
  assert.equal(antes.veredicto, 'aprobado', JSON.stringify(antes.hallazgos.slice(0, 3)));

  const marca = creaMarca({ almacen, corpus: inquilinos, negocios, marcaDe: (slug) => marcaDe(inquilinos.get(slug)!), reloj: () => new Date(CUANDO) });
  const srv = createServer((req, res) => { void marca.atiende(req, res, new URL(req.url ?? '/', 'http://x').pathname, quienCon('ana', [])); });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  const url = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/api/marca/turno-25`;
  try {
    const leida = (await (await fetch(url)).json()) as { nuncaUsa: { delCorpus: string[]; deLaFicha: string[] }; marca: { legibilidad: unknown[] } };
    assert.ok(leida.nuncaUsa.delCorpus.includes('soluciones') && leida.nuncaUsa.deLaFicha.length === 0 && leida.marca.legibilidad.length === 4);
    const mal = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nuncaUsa: ['a', 'A'] }) });
    assert.equal(mal.status, 422);
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nuncaUsa: [` ${palabra} `, ''] }) });
    assert.deepEqual(((await r.json()) as { nuncaUsa: { deLaFicha: string[] } }).nuncaUsa.deLaFicha, [palabra]);
    assert.equal((await fetch(url.replace('turno-25', 'no-existe'))).status, 404);
  } finally { await new Promise<void>((ok) => { srv.close(() => { ok(); }); }); }

  const despues = await revisor.revisa('10000000-0000-4000-8000-000000000001', 1, s);
  assert.equal(despues.veredicto, 'rechazado');
  const h = despues.hallazgos.find((x) => x.regla === 'lo_prohibido');
  assert.ok(h && h.evidencia.includes(`«${palabra}»`), JSON.stringify(despues.hallazgos.map((x) => x.regla)));
  assert.deepEqual(conFicha(inquilinos.get('turno-25')!, { nuncaUsa: ['Soluciones'] }).voz.nuncaUsa, inquilinos.get('turno-25')!.voz.nuncaUsa, 'lo que ya está en el corpus no se repite');
});
