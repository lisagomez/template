/**
 * La publicación (PRP-014, fase 9, tras la revisión 2 del C3 y la AISIA de la publicación, firmadas el 2026-11-10), sin
 * Caddy ni red: cada motivo por el que NO se publica, el sitio de un dominio armado en una foto que se cambia de un golpe,
 * el registro de dominios y publicaciones, y la galería por HTTP real con un Supervisor que calcula la huella como el de
 * verdad. Caddy con certificados de prueba lo recorre `evidencia/publicacion-caddy.ts`; la base, `publicacion-base.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { existsSync, lstatSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { huellaDe } from '../../trio/dist/index.js';
import { escribePaquete, leeRecursos, renderiza, type Archivos, type Especificacion } from '../dist/index.js';
import { almacenArchivo, archivoDeAcceso, type Aprobacion } from '../dist/almacen/index.js';
import {
  ErrorPublicacion, activaFoto, armaSitio, promesasDe, publicacionArchivo, revisaPublicacion, valorTxt, nombreTxt,
  type Candidata, type Dominio,
} from '../dist/publicacion/index.js';
import { creaPublicacion } from '../servicios/publicacion.ts';
import type { Revisor } from '../servicios/revision.ts';
import { REPO, especificacion, inquilinos, temporal, laboratorio, quienCon } from './_ayuda.ts';

const CUANDO = '2026-11-10T12:00:00.000Z';
const archivosDe = (s: Especificacion) => renderiza(s, leeRecursos(s, REPO));
function huellaDelPaquete(a: Archivos): string {
  const dir = mkdtempSync(join(tmpdir(), 'huella-'));
  try { escribePaquete(dir, a); return huellaDe(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}
const dominio = (hostname: string, inquilino: string, verificado = true): Dominio => ({ hostname, inquilino, verificado, token: 'a'.repeat(32), creado: CUANDO, verificadoEn: verificado ? CUANDO : null });

async function base(slug = 'nogal-y-sal', nicho = 'comedores-de-oficina', etapa: 'descubre' | 'compara' | 'decide' = 'compara'): Promise<Candidata> {
  const spec = await especificacion(slug, nicho, etapa);
  const archivos = archivosDe(spec);
  const huella = huellaDelPaquete(archivos);
  const aprobacion: Aprobacion = { landing: '00000000-0000-4000-8000-000000000001', version: 1, huella, reglasHuella: 'r', gates: 27, autor: 'ana', cuando: CUANDO };
  return {
    landing: aprobacion.landing, version: 1, spec, archivos, inquilino: inquilinos.get(slug)!, dominio: dominio(new URL(spec.url.canonica).hostname, slug), aprobacion,
    prueba: { landing: aprobacion.landing, version: 1, huella, por: 'el laboratorio', cuando: CUANDO },
    revision: { veredicto: 'aprobado', huella, hallazgos: 0 }, promesasConfirmadas: promesasDe(archivos), activa: null, reemplaza: false,
  };
}
const ctx = { env: {} };
const motivo = (c: Candidata, re: RegExp, e = ctx) => {
  const m = revisaPublicacion(c, e);
  assert.ok(m.some((x) => re.test(x)), `esperaba ${re}: ${JSON.stringify(m)}`);
};

test('se publica lo aprobado, juzgado otra vez, con sus promesas confirmadas y en el dominio que la página declara', async () => {
  const c = await base();
  assert.ok(c.promesasConfirmadas.length > 0, 'la página tiene promesas de la lista');
  assert.deepEqual(revisaPublicacion(c, ctx), []);
});

test('cada motivo por el que NO se publica (C3 T-18 a T-25)', async () => {
  const c = await base();
  motivo({ ...c, dominio: null }, /no está dado de alta/);
  motivo({ ...c, dominio: { ...c.dominio!, inquilino: 'turno-25' } }, /no está dado de alta/);
  motivo({ ...c, dominio: { ...c.dominio!, verificado: false } }, /no está verificado/);
  motivo({ ...c, dominio: dominio('nogal-y-sal.mx', 'nogal-y-sal') }, /marca ficticia/);
  motivo({ ...c, dominio: dominio('nogal-y-sal.mx', 'nogal-y-sal') }, /Publicar en internet espera/);
  motivo({ ...c, dominio: dominio('otra.test', 'nogal-y-sal') }, /declara su dirección en nogal-y-sal\.test/);
  motivo({ ...c, aprobacion: null }, /no está aprobada/);
  motivo({ ...c, aprobacion: { ...c.aprobacion!, version: 2 } }, /no está aprobada/);
  motivo({ ...c, revision: { veredicto: 'rechazado', huella: c.revision.huella, hallazgos: 2 } }, /la rechazó.*2 hallazgo/);
  motivo({ ...c, revision: { ...c.revision, huella: 'f'.repeat(64) } }, /la huella cambió/);
  // RF-68: sin la prueba del laboratorio de esa versión y esa huella, no se publica (la regla del 2026-11-10).
  motivo({ ...c, prueba: null }, /Falta que el laboratorio la pruebe/);
  motivo({ ...c, prueba: { ...c.prueba!, huella: 'f'.repeat(64) } }, /Falta que el laboratorio la pruebe/);
  motivo({ ...c, prueba: { ...c.prueba!, version: 2 } }, /Falta que el laboratorio la pruebe/);
  motivo({ ...c, promesasConfirmadas: c.promesasConfirmadas.slice(1) }, /Confirma las promesas/);
  const activa = { id: '00000000-0000-4000-8000-0000000000b1', inquilino: 'nogal-y-sal', dominio: 'nogal-y-sal.test', ruta: c.spec.url.ruta, landing: c.landing, version: 1, huella: c.revision.huella!, promesas: [], autor: 'ana', cuando: CUANDO, retiro: null };
  motivo({ ...c, activa }, /ya está publicada/);
  motivo({ ...c, activa: { ...activa, landing: '00000000-0000-4000-8000-000000000009' } }, /di que la reemplazas/);
  assert.deepEqual(revisaPublicacion({ ...c, activa: { ...activa, landing: '00000000-0000-4000-8000-000000000009' }, reemplaza: true }, ctx), []);
  const faro = await base('faro-textil', 'restaurantes', 'compara');
  motivo(faro, /POR CONFIRMAR/);
  motivo(faro, /formulario y el aviso de privacidad todavía no está vigente/);
  const turno = await base('turno-25', 'despachos-contables', 'decide');
  motivo({ ...turno, dominio: dominio('turno25.test', 'turno-25') }, /formulario/);
  motivo({ ...turno, dominio: dominio('turno25.test', 'turno-25') }, /declara su dirección en dominio-por-confirmar\.invalid/);
});

test('el sitio de un dominio: cada página en su ruta, robots y sitemap del dominio, y nada fuera de su carpeta', async () => {
  const c = await base();
  const madre = await especificacion('nogal-y-sal', null, 'descubre');
  const archivos = armaSitio('nogal-y-sal.test', [{ ruta: c.spec.url.ruta, canonica: c.spec.url.canonica, archivos: c.archivos }, { ruta: madre.url.ruta, canonica: madre.url.canonica, archivos: archivosDe(madre) }]);
  const rutas = archivos.map((a) => a.ruta);
  assert.ok(rutas.includes('index.html') && rutas.includes(`${c.spec.url.ruta.slice(1)}index.html`) && rutas.includes(`${c.spec.url.ruta.slice(1)}estilos.css`));
  assert.equal(rutas.filter((r) => r.endsWith('robots.txt')).length, 1, 'un solo robots, el del dominio');
  const mapa = String(archivos.find((a) => a.ruta === 'sitemap.xml')!.contenido);
  assert.ok(mapa.includes(c.spec.url.canonica) && mapa.includes(madre.url.canonica));
  assert.throws(() => armaSitio('nogal-y-sal.test', [{ ruta: '/../fuera/', canonica: 'x', archivos: c.archivos }]), ErrorPublicacion);
  assert.throws(() => armaSitio('nogal-y-sal.test', [{ ruta: '/a/', canonica: 'x', archivos: new Map([['sitio/../../fuera.html', 'x']]) }]), ErrorPublicacion);
  assert.throws(() => armaSitio('../fuera', []), ErrorPublicacion);
  const raiz = temporal();
  const primera = activaFoto(raiz, 'nogal-y-sal.test', archivos);
  assert.equal(readlinkSync(join(raiz, 'nogal-y-sal.test', 'actual')), join('fotos', primera));
  for (let i = 0; i < 4; i += 1) activaFoto(raiz, 'nogal-y-sal.test', armaSitio('nogal-y-sal.test', []));
  assert.equal(readdirSync(join(raiz, 'nogal-y-sal.test', 'fotos')).length, 3, 'se guardan las últimas tres fotos');
  assert.ok(lstatSync(join(raiz, 'nogal-y-sal.test', 'actual')).isSymbolicLink());
  assert.ok(!existsSync(join(raiz, 'nogal-y-sal.test', 'actual', 'index.html')), 'despublicar todo deja el dominio sin páginas');
});

test('el registro: dominios de un solo negocio y sin verificar al nacer; una ruta, una publicación activa', async () => {
  const p = publicacionArchivo(temporal());
  const d = await p.dominios('nogal-y-sal').registra('nogal-y-sal.test', 'ana', CUANDO);
  assert.equal(d.verificado, false);
  assert.equal(await p.permitido('nogal-y-sal.test'), false, 'sin verificar no hay certificado');
  await assert.rejects(p.dominios('turno-25').registra('nogal-y-sal.test', 'beto', CUANDO), (e: unknown) => e instanceof ErrorPublicacion && e.codigo === 'ocupado');
  const nueva = { inquilino: 'nogal-y-sal', dominio: 'nogal-y-sal.test', ruta: '/comedores/', landing: '00000000-0000-4000-8000-000000000001', version: 1, huella: 'a'.repeat(64), promesas: ['x'], autor: 'ana', cuando: CUANDO, reemplaza: false };
  await assert.rejects(p.registra(nueva), (e: unknown) => e instanceof ErrorPublicacion && e.codigo === 'sin-verificar');
  await p.verifica('nogal-y-sal.test', CUANDO);
  assert.equal(await p.permitido('nogal-y-sal.test'), true);
  assert.equal(await p.permitido('ajeno.test'), false);
  const uno = await p.registra(nueva);
  await assert.rejects(p.registra({ ...nueva, version: 2 }), (e: unknown) => e instanceof ErrorPublicacion && e.codigo === 'ruta-ocupada');
  const dos = await p.registra({ ...nueva, version: 2, reemplaza: true, cuando: '2026-11-10T13:00:00.000Z' });
  const historia = await p.publicaciones('nogal-y-sal');
  assert.deepEqual(historia.map((x) => [x.version, x.retiro?.motivo ?? null]), [[2, null], [1, 'reemplazada']]);
  assert.deepEqual((await p.activas('nogal-y-sal.test')).map((x) => x.id), [dos.id]);
  assert.equal((await p.retira('nogal-y-sal', dos.id, 'ana', CUANDO))?.retiro?.motivo, 'despublicada');
  assert.equal(await p.retira('nogal-y-sal', dos.id, 'ana', CUANDO), null);
  assert.equal(await p.retira('turno-25', uno.id, 'beto', CUANDO), null, 'otro negocio no retira nada');
  assert.deepEqual(await p.activas('nogal-y-sal.test'), []);
});

interface Respuesta { status: number; cuerpo: Record<string, unknown> }
function pide(puerto: number, metodo: string, ruta: string, cuerpo?: unknown): Promise<Respuesta> {
  return new Promise((ok, mal) => {
    const r = request({ host: '127.0.0.1', port: puerto, method: metodo, path: ruta, headers: { 'content-type': 'application/json' } }, (res) => {
      const partes: Buffer[] = [];
      res.on('data', (p: Buffer) => partes.push(p));
      res.on('end', () => { const t = Buffer.concat(partes).toString('utf8'); ok({ status: res.statusCode ?? 0, cuerpo: t ? (JSON.parse(t) as Record<string, unknown>) : {} }); });
    });
    r.on('error', mal);
    r.end(cuerpo === undefined ? undefined : JSON.stringify(cuerpo));
  });
}

/** Juzga como el de verdad en lo que importa aquí: la huella es la del paquete renderizado de esa versión. */
const revisorDePrueba = (veredicto = 'aprobado'): Revisor => ({
  huella: () => null,
  revisa: async (_l, version, spec) => ({ version, huella: huellaDelPaquete(archivosDe(spec)), reglasHuella: 'r', veredicto: veredicto as 'aprobado', gates: 27, pasados: 27, hallazgos: [], cuando: CUANDO }),
});

test('la galería publica, sirve la foto del dominio, responde a Caddy y despublica', async () => {
  const almacenRaiz = temporal();
  const almacen = almacenArchivo(almacenRaiz);
  const sitios = temporal();
  const spec = await especificacion('nogal-y-sal', 'comedores-de-oficina', 'compara');
  // El laboratorio de esta prueba: «el laboratorio» (con quien atiende la galería) y ana, del negocio.
  archivoDeAcceso(almacenRaiz).cambia(() => ({
    laboratorio: ['el laboratorio'],
    miembros: [{ inquilino: 'nogal-y-sal', usuario: 'el laboratorio', rol: 'dueno', creado: CUANDO }, { inquilino: 'nogal-y-sal', usuario: 'ana', rol: 'dueno', creado: CUANDO }],
    permisos: [], bitacora: [],
  }));
  const l = await almacen.crea({ inquilino: 'nogal-y-sal', titulo: 'Comedores', origen: 'prueba:publica', especificacion: spec, autor: 'ana', cuando: CUANDO });
  await almacen.aprobaciones('nogal-y-sal').aprueba(l.id, { version: 1, huella: huellaDelPaquete(archivosDe(spec)), reglasHuella: 'r', gates: 27, autor: 'ana', cuando: CUANDO });
  const txt: string[][] = [];
  const g = creaPublicacion({ almacen, negocios: inquilinos, repo: REPO, puerto: publicacionArchivo(temporal()), sitios, revisor: revisorDePrueba(), env: {}, resuelveTxt: async () => txt });
  const srv = createServer((req, res) => {
    const ruta = new URL(req.url ?? '/', 'http://x').pathname;
    void (async () => { if (await g.pregunta(req, res, ruta)) return; if (await g.atiende(req, res, ruta, laboratorio)) return; res.statusCode = 404; res.end(); })();
  });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  const puerto = (srv.address() as { port: number }).port;
  try {
    assert.equal((await pide(puerto, 'POST', '/api/publicacion/nogal-y-sal/dominios', { hostname: 'Nogal-y-Sal.test' })).status, 201);
    assert.equal((await pide(puerto, 'GET', '/caddy/permitido?domain=nogal-y-sal.test')).status, 404, 'sin verificar, Caddy no emite');
    assert.equal((await pide(puerto, 'POST', '/api/publicacion/nogal-y-sal/dominios/nogal-y-sal.test/verifica')).status, 200);
    assert.equal((await pide(puerto, 'GET', '/caddy/permitido?domain=nogal-y-sal.test')).status, 200);
    assert.equal((await pide(puerto, 'GET', '/caddy/permitido?domain=ajeno.example')).status, 404);
    const antes = await pide(puerto, 'GET', `/api/publicacion/nogal-y-sal/${l.id}/previa`);
    assert.deepEqual((antes.cuerpo.dominios as { motivos: string[] }[])[0]!.motivos.map((m) => /Falta que el laboratorio la pruebe/.test(m)), [true], 'RF-68: sin la prueba, no');
    assert.deepEqual((antes.cuerpo.laboratorio as { probada: unknown }).probada, null);
    const sinProbar = await pide(puerto, 'POST', `/api/publicacion/nogal-y-sal/${l.id}`, { dominio: 'nogal-y-sal.test', version: 1, promesas: antes.cuerpo.promesas });
    assert.deepEqual([sinProbar.status, (sinProbar.cuerpo.motivos as string[]).some((m) => /laboratorio la pruebe/.test(m))], [422, true]);
    assert.equal((await pide(puerto, 'POST', `/api/publicacion/nogal-y-sal/${l.id}/prueba`, { version: 2 })).status, 409, 'solo la versión que sirve la vista');
    const probada = await pide(puerto, 'POST', `/api/publicacion/nogal-y-sal/${l.id}/prueba`, { version: 1 });
    assert.equal(probada.status, 201, JSON.stringify(probada.cuerpo));
    assert.deepEqual([(probada.cuerpo.prueba as { por: string }).por, (probada.cuerpo.prueba as { huella: string }).huella], ['el laboratorio', huellaDelPaquete(archivosDe(spec))]);
    const previa = await pide(puerto, 'GET', `/api/publicacion/nogal-y-sal/${l.id}/previa`);
    const promesas = previa.cuerpo.promesas as string[];
    assert.deepEqual((previa.cuerpo.dominios as { motivos: string[] }[])[0]!.motivos, []);
    assert.equal((previa.cuerpo.laboratorio as { probada: { por: string } }).probada.por, 'el laboratorio');
    assert.equal((await pide(puerto, 'POST', `/api/publicacion/nogal-y-sal/${l.id}`, { dominio: 'nogal-y-sal.test', version: 1, promesas: promesas.slice(1) })).status, 422, 'sin confirmar todas las promesas no se publica');
    const r = await pide(puerto, 'POST', `/api/publicacion/nogal-y-sal/${l.id}`, { dominio: 'nogal-y-sal.test', version: 1, promesas });
    assert.equal(r.status, 201, JSON.stringify(r.cuerpo));
    const pagina = join(sitios, 'nogal-y-sal.test', 'actual', spec.url.ruta.slice(1), 'index.html');
    assert.equal(readFileSync(pagina, 'utf8'), archivosDe(spec).get('sitio/index.html'), 'se sirve byte por byte el paquete aprobado');
    assert.match(readFileSync(join(sitios, 'nogal-y-sal.test', 'actual', 'sitemap.xml'), 'utf8'), new RegExp(spec.url.canonica.replace(/[.]/g, '\\.')));
    const otra = await pide(puerto, 'POST', `/api/publicacion/nogal-y-sal/${l.id}`, { dominio: 'nogal-y-sal.test', version: 1, promesas });
    assert.deepEqual([otra.status, (otra.cuerpo.motivos as string[]).some((m) => /ya está publicada/.test(m))], [422, true]);
    const id = (r.cuerpo.publicacion as { id: string }).id;
    const madre = await especificacion('nogal-y-sal', null, 'descubre');
    const lm = await almacen.crea({ inquilino: 'nogal-y-sal', titulo: 'Madre', origen: 'prueba:madre', especificacion: madre, autor: 'ana', cuando: CUANDO });
    await almacen.aprobaciones('nogal-y-sal').aprueba(lm.id, { version: 1, huella: huellaDelPaquete(archivosDe(madre)), reglasHuella: 'r', gates: 27, autor: 'ana', cuando: CUANDO });
    assert.equal((await pide(puerto, 'POST', `/api/publicacion/nogal-y-sal/${lm.id}/prueba`, { version: 1 })).status, 201);
    const pm = await pide(puerto, 'POST', `/api/publicacion/nogal-y-sal/${lm.id}`, { dominio: 'nogal-y-sal.test', version: 1, promesas: promesasDe(archivosDe(madre)) });
    assert.equal(pm.status, 201, JSON.stringify(pm.cuerpo));
    rmSync(join(almacenRaiz, 'nogal-y-sal', lm.id), { recursive: true, force: true });
    const conHueco = await pide(puerto, 'DELETE', `/api/publicacion/nogal-y-sal/${id}`);
    assert.equal(conHueco.status, 200, 'una página sin su versión no traba el dominio');
    assert.ok((conHueco.cuerpo.avisos as string[]).some((a) => a.includes('no se sirve')), JSON.stringify(conHueco.cuerpo));
    assert.ok(!existsSync(join(sitios, 'nogal-y-sal.test', 'actual', 'index.html')), 'la que ya no da su huella no se sirve');
    const pid = (pm.cuerpo.publicacion as { id: string }).id;
    assert.equal((await pide(puerto, 'DELETE', `/api/publicacion/nogal-y-sal/${pid}`)).status, 200);
    assert.ok(!existsSync(pagina), 'despublicar la retira del sitio');
    assert.equal((await pide(puerto, 'POST', '/api/publicacion/nogal-y-sal/dominios', { hostname: 'nogalysal.mx' })).status, 201);
    assert.equal((await pide(puerto, 'POST', '/api/publicacion/nogal-y-sal/dominios/nogalysal.mx/verifica')).status, 422, 'un dominio real se verifica por su TXT');
    const token = ((await pide(puerto, 'GET', '/api/publicacion/nogal-y-sal')).cuerpo.dominios as { hostname: string; token: string; txt: { nombre: string } }[]).find((d) => d.hostname === 'nogalysal.mx')!;
    assert.equal(token.txt.nombre, nombreTxt('nogalysal.mx'));
    txt.push([valorTxt(token.token)]);
    assert.equal((await pide(puerto, 'POST', '/api/publicacion/nogal-y-sal/dominios/nogalysal.mx/verifica')).status, 200, 'con el TXT, verificado');
    assert.equal((await pide(puerto, 'POST', '/api/publicacion/turno-25/dominios', { hostname: 'nogalysal.mx' })).status, 409, 'el dominio de otro negocio');
  } finally {
    srv.close();
  }
});

test('Turno 25 no se publica: lleva formulario sin aviso vigente y su dominio está por confirmar', async () => {
  const almacen = almacenArchivo(temporal());
  const spec = await especificacion('turno-25', 'despachos-contables', 'decide');
  const l = await almacen.crea({ inquilino: 'turno-25', titulo: 'Despachos', origen: 'prueba:t25', especificacion: spec, autor: 'ana', cuando: CUANDO });
  await almacen.aprobaciones('turno-25').aprueba(l.id, { version: 1, huella: huellaDelPaquete(archivosDe(spec)), reglasHuella: 'r', gates: 27, autor: 'ana', cuando: CUANDO });
  const puerto = publicacionArchivo(temporal());
  await puerto.dominios('turno-25').registra('turno25.test', 'ana', CUANDO);
  await puerto.verifica('turno25.test', CUANDO);
  let juzgado = false;
  const revisor: Revisor = { ...revisorDePrueba(), revisa: async (...a) => { juzgado = true; return revisorDePrueba().revisa(...a); } };
  const g = creaPublicacion({ almacen, negocios: inquilinos, repo: REPO, puerto, sitios: temporal(), revisor, env: {} });
  const srv = createServer((req, res) => { void g.atiende(req, res, new URL(req.url ?? '/', 'http://x').pathname, laboratorio); });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  try {
    const r = await pide((srv.address() as { port: number }).port, 'POST', `/api/publicacion/turno-25/${l.id}`, { dominio: 'turno25.test', version: 1, promesas: promesasDe(archivosDe(spec)) });
    assert.equal(r.status, 422);
    const m = r.cuerpo.motivos as string[];
    assert.ok(m.some((x) => /formulario/.test(x)) && m.some((x) => /declara su dirección/.test(x)), JSON.stringify(m));
    assert.equal(juzgado, false, 'lo bloqueado no gasta un juicio del Supervisor');
  } finally {
    srv.close();
  }
});

test('la prueba del laboratorio (RF-68): solo una persona del laboratorio, sobre la huella aprobada, y no se cambia', async () => {
  const raiz = temporal();
  archivoDeAcceso(raiz).cambia(() => ({
    laboratorio: ['lab'],
    miembros: [{ inquilino: 'nogal-y-sal', usuario: 'lab', rol: 'dueno', creado: CUANDO }, { inquilino: 'nogal-y-sal', usuario: 'ana', rol: 'dueno', creado: CUANDO }],
    permisos: [], bitacora: [],
  }));
  const almacen = almacenArchivo(raiz);
  const spec = await especificacion('nogal-y-sal', 'comedores-de-oficina', 'compara');
  const l = await almacen.crea({ inquilino: 'nogal-y-sal', titulo: 'Comedores', origen: 'prueba:prueba', especificacion: spec, autor: 'ana', cuando: CUANDO });
  const huella = huellaDelPaquete(archivosDe(spec));
  const p = almacen.pruebas('nogal-y-sal');
  await assert.rejects(p.registra(l.id, 1, huella, 'lab', CUANDO), /aprobación/, 'sin aprobar no hay qué probar');
  await almacen.aprobaciones('nogal-y-sal').aprueba(l.id, { version: 1, huella, reglasHuella: 'r', gates: 27, autor: 'ana', cuando: CUANDO });
  await assert.rejects(p.registra(l.id, 1, huella, 'ana', CUANDO), /persona del laboratorio/, 'alguien del cliente no la deja');
  await assert.rejects(p.registra(l.id, 1, huella, 'ciro', CUANDO), /no existe/, 'para quien no es del negocio, no existe');
  await assert.rejects(p.registra(l.id, 1, 'f'.repeat(64), 'lab', CUANDO), /aprobación con esa huella/);
  const hecha = await p.registra(l.id, 1, huella, 'lab', CUANDO);
  assert.deepEqual([hecha.por, hecha.version, hecha.huella], ['lab', 1, huella]);
  assert.deepEqual(await p.registra(l.id, 1, huella, 'lab', '2026-11-15T00:00:00.000Z'), hecha, 'repetirla devuelve la primera');
  assert.deepEqual(await p.lee(l.id), [hecha]);

  // Por la galería: un agente recibe 403 (no es una persona) y alguien del cliente, 403 (no es del laboratorio).
  const g = creaPublicacion({ almacen, negocios: inquilinos, repo: REPO, puerto: publicacionArchivo(temporal()), sitios: temporal(), revisor: revisorDePrueba(), env: {} });
  for (const [quien, estado] of [[quienCon('ana', ['aprueba', 'publica']), 403], [quienCon('agente:1', ['publica'], () => true, true), 403]] as const) {
    const srv = createServer((req, res) => { void g.atiende(req, res, new URL(req.url ?? '/', 'http://x').pathname, quien); });
    await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
    try {
      const r = await pide((srv.address() as { port: number }).port, 'POST', `/api/publicacion/nogal-y-sal/${l.id}/prueba`, { version: 1 });
      assert.equal(r.status, estado, `${quien.usuario}: ${JSON.stringify(r.cuerpo)}`);
    } finally { srv.close(); }
  }
});
