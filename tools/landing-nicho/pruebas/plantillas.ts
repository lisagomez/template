/**
 * Plantillas (PRP-014 fase 7): crear desde etapa + diseño da la anatomía de la etapa con los textos POR CONFIRMAR, una
 * especificación válida que el Supervisor juzga entera; escrita por una persona, la aprueba. Duplicar copia la versión
 * actual tal cual, sin la aprobación y solo dentro del mismo negocio. Y las rutas de la galería que lo hacen.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { randomUUID } from 'node:crypto';
import { DISENOS, POR_CONFIRMAR, leeRecursos, renderiza, type Especificacion } from '../dist/index.js';
import { ETAPAS_DE_PLANTILLA, PENDIENTE_TEXTOS, aplicaParche, especificacionDePlantilla, ranura, ranurasDe, type EtapaDePlantilla, type VistaEditor } from '../dist/editor/index.js';
import { almacenArchivo } from '../dist/almacen/index.js';
import { creaEditor } from '../servicios/editor.ts';
import { creaPlantillas } from '../servicios/plantillas.ts';
import type { Revisor } from '../servicios/revision.ts';
import { REPO, escenaDe, especificacion, inquilinos, juzga, marcaDe, temporal, laboratorio } from './_ayuda.ts';

/** Cada clase de página de un negocio: la madre y cada nicho en cada etapa. */
const clasesDe = (slug: string): { nicho: string | null; etapa: EtapaDePlantilla }[] => [
  { nicho: null, etapa: 'descubre' },
  ...inquilinos.get(slug)!.nichos.flatMap((n) => ETAPAS_DE_PLANTILLA.map((etapa) => ({ nicho: n.slug, etapa }))),
];

function plantilla(slug: string, nicho: string | null, etapa: EtapaDePlantilla, diseno: (typeof DISENOS)[number]): Especificacion {
  const i = inquilinos.get(slug)!;
  const s = especificacionDePlantilla({ inquilino: i, marca: marcaDe(i), nicho, etapa, diseno });
  if ('motivo' in s) throw new Error(s.motivo);
  return s;
}

/**
 * Lo que escribe una persona: todo menos las promesas, el titular que en compara y decide es la promesa principal, y el
 * de la madre cuando la marca tiene lema (dato del negocio: la plantilla lo deja).
 */
const porEscribir = (s: Especificacion) => {
  const delNegocio = new Set([...inquilinos.get(s.inquilino)!.claims.map((c) => c.texto), ...(s.marca.lema ? [s.marca.lema] : [])]);
  return ranurasDe(s).filter((r) => r.clase === 'libre' || (r.clase === 'libre-o-promesa' && !delNegocio.has(r.valor ?? '')));
};

test('cada etapa y diseño de cada negocio da una especificación válida, con la anatomía del trío y los textos POR CONFIRMAR', async () => {
  let n = 0;
  for (const slug of inquilinos.keys()) {
    for (const { nicho, etapa } of clasesDe(slug)) {
      for (const diseno of DISENOS) {
        const s = plantilla(slug, nicho, etapa, diseno);
        const trio = await especificacion(slug, nicho, etapa, {}, diseno);
        const donde = `${slug} ${nicho ?? 'madre'} ${etapa} ${diseno}`;
        assert.deepEqual(s.bloques.map((b) => b.tipo), trio.bloques.map((b) => b.tipo), donde);
        assert.equal(s.diseno, diseno, donde);
        assert.equal(s.url.ruta, trio.url.ruta, donde);
        assert.deepEqual(s.accion, trio.accion, donde);
        const escribir = porEscribir(s);
        assert.ok(escribir.length > 0, donde);
        assert.ok(escribir.every((r) => r.valor === POR_CONFIRMAR), `${donde}: ${escribir.filter((r) => r.valor !== POR_CONFIRMAR).map((r) => r.ruta).join(', ')}`);
        assert.ok(!s.procedencia.some((x) => x.tipo === 'libre'), `${donde}: nadie escribió nada todavía`);
        assert.ok(s.pendientes.includes(PENDIENTE_TEXTOS), donde);
        // Las promesas son las de la lista, en el mismo lugar que en la página del trío.
        assert.deepEqual(ranurasDe(s).filter((r) => r.clase === 'promesa').map((r) => r.valor), ranurasDe(trio).filter((r) => r.clase === 'promesa').map((r) => r.valor), donde);
        const html = renderiza(s, leeRecursos(s, REPO)).get('sitio/index.html');
        assert.ok(typeof html === 'string' && html.includes(POR_CONFIRMAR), donde);
        n += 1;
      }
    }
  }
  assert.equal(n, [...inquilinos.keys()].reduce((t, slug) => t + clasesDe(slug).length * DISENOS.length, 0));
});

test('el Supervisor juzga la plantilla entera; escrita por una persona, la aprueba y ya no queda nada por escribir', async () => {
  const casos = clasesDe('turno-25').filter((c) => c.nicho === null || c.nicho === inquilinos.get('turno-25')!.nichos[0]!.slug);
  for (const [k, { nicho, etapa }] of casos.entries()) {
    const diseno = DISENOS[k % DISENOS.length]!;
    const donde = `${nicho ?? 'madre'} ${etapa} ${diseno}`;
    const vacia = plantilla('turno-25', nicho, etapa, diseno);
    const v1 = await juzga(escenaDe(vacia));
    assert.equal(v1.gates.filter((g) => g.estado === 'no_ejecutable').length, 0, `${donde}: ${JSON.stringify(v1.gates.filter((g) => g.estado === 'no_ejecutable'))}`);
    assert.ok(v1.gates.length >= 27, donde);
    // Una persona escribe cada texto (aquí, el de la página del trío en la misma ranura) por el editor, con su filtro.
    const trio = await especificacion('turno-25', nicho, etapa, {}, diseno);
    const ctx = { inquilino: inquilinos.get('turno-25')!, autor: 'prueba' };
    let s = vacia;
    for (const r of porEscribir(vacia)) {
      const texto = ranura(trio, r.ruta)?.valor;
      assert.ok(texto && texto !== POR_CONFIRMAR, `${donde}: ${r.ruta}`);
      const p = aplicaParche(s, ctx, { op: 'texto', ruta: r.ruta, texto });
      assert.ok(p.ok, `${donde}: ${r.ruta} ${p.ok ? '' : p.motivo}`);
      s = p.spec;
    }
    assert.ok(!s.pendientes.includes(PENDIENTE_TEXTOS), donde);
    assert.equal(porEscribir(s).filter((r) => r.valor === POR_CONFIRMAR).length, 0, donde);
    const v2 = await juzga(escenaDe(s));
    assert.equal(v2.veredicto, 'aprobado', `${donde}: ${JSON.stringify(v2.hallazgos.slice(0, 3))}`);
  }
});

test('lo que no se arma: un nicho de otro negocio, la madre fuera de Descubre y una marca sin confirmar', () => {
  const t25 = inquilinos.get('turno-25')!;
  const otro = inquilinos.get('faro-textil')!.nichos[0]!.slug;
  const motivo = (x: Especificacion | { motivo: string }) => ('motivo' in x ? x.motivo : null);
  assert.match(motivo(especificacionDePlantilla({ inquilino: t25, marca: marcaDe(t25), nicho: otro, etapa: 'descubre', diseno: 'mosaico' })) ?? '', /no tiene ese nicho/);
  assert.match(motivo(especificacionDePlantilla({ inquilino: t25, marca: marcaDe(t25), nicho: null, etapa: 'compara', diseno: 'mosaico' })) ?? '', /madre/);
  assert.match(motivo(especificacionDePlantilla({ inquilino: t25, marca: { ...marcaDe(t25), confirmada: false }, nicho: null, etapa: 'descubre', diseno: 'mosaico' })) ?? '', /no está confirmada/);
});

async function levanta(marcas: ReadonlySet<string> = new Set(inquilinos.keys())) {
  const almacen = almacenArchivo(temporal());
  const reloj = () => new Date('2026-11-09T12:00:00.000Z');
  const plantillas = creaPlantillas({ almacen, negocios: inquilinos, reloj, marcaDe: (slug) => (marcas.has(slug) ? marcaDe(inquilinos.get(slug)!) : null) });
  /** Un Supervisor que aprueba todo, como el real aprueba una plantilla con sus textos POR CONFIRMAR. */
  const revisor: Revisor = {
    revisa: async (_l, version) => ({ version, huella: 'b'.repeat(64), reglasHuella: null, veredicto: 'aprobado', gates: 27, pasados: 27, hallazgos: [], cuando: reloj().toISOString() }),
    huella: () => 'b'.repeat(64),
  };
  const editor = creaEditor({ almacen, negocios: inquilinos, repo: REPO, reloj, revisor });
  const s: Server = createServer((req, res) => {
    const ruta = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    void (async () => {
      if (await plantillas.atiende(req, res, ruta, laboratorio)) return;
      if (!(await editor.atiende(req, res, ruta, laboratorio))) { res.statusCode = 418; res.end(); }
    })();
  });
  await new Promise<void>((ok) => { s.listen(0, '127.0.0.1', ok); });
  const base = `http://127.0.0.1:${(s.address() as AddressInfo).port}/api/landings`;
  return { base, almacen, plantillas, cierra: () => new Promise<void>((ok) => { s.close(() => { ok(); }); }) };
}

const envia = (url: string, cuerpo: unknown) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
const creada = async (r: Response) => { assert.equal(r.status, 201, await r.clone().text()); return (await r.json()) as { inquilino: string; id: string; titulo: string }; };

test('la galería crea desde plantilla: el mismo pedido cae en la misma landing, y el editor la abre con lo que falta por escribir', async () => {
  const g = await levanta();
  try {
    const nicho = inquilinos.get('turno-25')!.nichos[0]!;
    const pedido = { inquilino: 'turno-25', nicho: nicho.slug, etapa: 'compara', diseno: 'portada', pedido: randomUUID() };
    const a = await creada(await envia(`${g.base}/plantilla`, pedido));
    const b = await creada(await envia(`${g.base}/plantilla`, pedido));
    assert.equal(a.id, b.id);
    assert.equal(a.titulo, nicho.nombre);
    const v = (await (await fetch(`${g.base}/turno-25/${a.id}`)).json()) as VistaEditor;
    assert.equal(v.version.numero, 1);
    assert.equal(v.especificacion.diseno, 'portada');
    assert.equal(v.especificacion.etapa, 'compara');
    assert.ok(v.porConfirmar.ranuras.length > 0);
    assert.ok(v.porConfirmar.pendientes.includes(PENDIENTE_TEXTOS));
    assert.equal(v.aprobacion, null);
    const otra = await creada(await envia(`${g.base}/plantilla`, { ...pedido, pedido: randomUUID() }));
    assert.notEqual(otra.id, a.id);
    const propias = await g.plantillas.propias([...inquilinos.keys()]);
    assert.deepEqual(propias.map((p) => p.origen), ['plantilla', 'plantilla']);
  } finally { await g.cierra(); }
});

test('la galería no crea lo que no debe: forma inválida, negocio desconocido, nicho ajeno, madre fuera de Descubre y marca sin confirmar', async () => {
  const g = await levanta(new Set(['turno-25']));
  try {
    const bien = { inquilino: 'turno-25', nicho: null, etapa: 'descubre', diseno: 'mosaico', pedido: randomUUID() };
    const estado = async (cuerpo: unknown) => (await envia(`${g.base}/plantilla`, cuerpo)).status;
    assert.equal(await estado({ ...bien, pedido: 'uno' }), 422);
    assert.equal(await estado({ ...bien, diseno: 'otro' }), 422);
    assert.equal(await estado({ ...bien, etapa: 'retoma' }), 422);
    assert.equal(await estado({ ...bien, inquilino: 'nadie' }), 404);
    assert.equal(await estado({ ...bien, nicho: inquilinos.get('faro-textil')!.nichos[0]!.slug }), 422);
    assert.equal(await estado({ ...bien, etapa: 'decide' }), 422);
    assert.equal(await estado({ ...bien, inquilino: 'faro-textil' }), 409);
    assert.equal((await fetch(`${g.base}/plantilla`)).status, 405);
    assert.deepEqual(await g.plantillas.propias([...inquilinos.keys()]), []);
  } finally { await g.cierra(); }
});

test('duplicar copia la versión actual tal cual, sin su aprobación y solo dentro del mismo negocio', async () => {
  const g = await levanta();
  try {
    const spec = await especificacion('turno-25', inquilinos.get('turno-25')!.nichos[0]!.slug, 'descubre');
    const original = await g.almacen.crea({ inquilino: 'turno-25', titulo: 'Original', origen: 'trio:t1', especificacion: spec, autor: 'trío', cuando: '2026-11-09T10:00:00.000Z' });
    const titular = ranurasDe(spec).find((r) => r.bloque === 0 && r.campo === 'titular')!;
    const v2 = await envia(`${g.base}/turno-25/${original.id}`, { base: 1, accion: { tipo: 'parche', parche: { op: 'texto', ruta: titular.ruta, texto: 'Tu despacho, en orden' } } });
    assert.equal(v2.status, 200);
    await g.almacen.aprobaciones('turno-25').aprueba(original.id, { version: 2, huella: 'a'.repeat(64), reglasHuella: null, gates: 27, autor: 'prueba', cuando: '2026-11-09T11:00:00.000Z' });
    const pedido = randomUUID();
    const c = await creada(await envia(`${g.base}/turno-25/${original.id}/copia`, { pedido }));
    assert.equal((await creada(await envia(`${g.base}/turno-25/${original.id}/copia`, { pedido }))).id, c.id);
    assert.equal(c.titulo, 'Copia de Original');
    const h = await g.almacen.versiones('turno-25').lee(c.id);
    assert.equal(h.length, 1);
    const actual = (await g.almacen.versiones('turno-25').lee(original.id)).at(-1)!;
    assert.deepEqual(h[0]!.especificacion, actual.especificacion);
    assert.equal(renderiza(h[0]!.especificacion, leeRecursos(spec, REPO)).get('sitio/index.html'), renderiza(actual.especificacion, leeRecursos(spec, REPO)).get('sitio/index.html'));
    assert.deepEqual(await g.almacen.aprobaciones('turno-25').lee(c.id), []);
    assert.equal((await envia(`${g.base}/faro-textil/${original.id}/copia`, { pedido: randomUUID() })).status, 404);
    assert.equal((await envia(`${g.base}/turno-25/${randomUUID()}/copia`, { pedido: randomUUID() })).status, 404);
    assert.equal((await envia(`${g.base}/turno-25/${original.id}/copia`, {})).status, 422);
    const propias = await g.plantillas.propias([...inquilinos.keys()]);
    assert.deepEqual(propias.map((p) => [p.origen, p.titulo, p.aprobada]), [['copia', 'Copia de Original', false]]);
  } finally { await g.cierra(); }
});

test('una plantilla no se aprueba con textos POR CONFIRMAR aunque el Supervisor la apruebe; escrita, sí', async () => {
  const g = await levanta();
  try {
    const a = await creada(await envia(`${g.base}/plantilla`, { inquilino: 'turno-25', nicho: null, etapa: 'descubre', diseno: 'mosaico', pedido: randomUUID() }));
    const url = `${g.base}/turno-25/${a.id}`;
    let v = (await (await envia(`${url}/revision`, {})).json()) as VistaEditor;
    assert.equal(v.revision?.veredicto, 'aprobado');
    const faltan = v.porConfirmar.ranuras.length;
    const r = await envia(`${url}/aprobacion`, { version: v.version.numero });
    assert.equal(r.status, 422);
    assert.match(((await r.json()) as { error: string }).error, new RegExp(`Faltan ${faltan} texto`));
    const trio = await especificacion('turno-25', null, 'descubre');
    for (const x of v.porConfirmar.ranuras) {
      const texto = ranura(trio, x.ruta)!.valor!;
      const w = await envia(url, { base: v.version.numero, accion: { tipo: 'parche', parche: { op: 'texto', ruta: x.ruta, texto } } });
      assert.equal(w.status, 200, await w.clone().text());
      v = (await w.json()) as VistaEditor;
    }
    assert.equal(v.porConfirmar.ranuras.length, 0);
    v = (await (await envia(`${url}/revision`, {})).json()) as VistaEditor;
    const ok = await envia(`${url}/aprobacion`, { version: v.version.numero });
    assert.equal(ok.status, 200, await ok.clone().text());
    assert.equal(((await ok.json()) as VistaEditor).aprobacion?.vigente, true);
  } finally { await g.cierra(); }
});
