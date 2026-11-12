/**
 * Quién puede qué en el laboratorio (spec 016, fase 1 del PRP-015), sin base: el almacén de archivo con las mismas
 * reglas que la migración, la firma con que la app le dice a la galería quién es la persona, y la galería entera
 * respondiendo 401 sin firma, 404 a lo de otro negocio y 403 sin el permiso. Nada de esto toca una base real ni la red.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { almacenArchivo, archivoDeAcceso, reclamaLaboratorio, type PuertoAlmacen } from '../dist/almacen/index.js';
import { CABECERA_PERSONA, VIDA_MS, firmaPersona, llaveDeGaleria, verificaPersona } from '../dist/sesion/index.js';
import type { ClienteA2A } from '../../trio/dist/a2a/index.js';
import { creaPanel } from '../servicios/panel.ts';
import { A, ANA, B, BETO, CIRO, CUANDO, LAB, escenarioDeAcceso, escenarioDeRevision } from './_acceso.ts';
import { temporal } from './_ayuda.ts';

function sembrado(raiz: string): void {
  archivoDeAcceso(raiz).cambia(() => ({
    laboratorio: [LAB],
    miembros: [
      { inquilino: A, usuario: LAB, rol: 'dueno', creado: CUANDO }, { inquilino: B, usuario: LAB, rol: 'dueno', creado: CUANDO },
      { inquilino: A, usuario: ANA, rol: 'dueno', creado: CUANDO }, { inquilino: A, usuario: BETO, rol: 'editor', creado: CUANDO },
      { inquilino: B, usuario: CIRO, rol: 'dueno', creado: CUANDO },
    ],
    permisos: [], bitacora: [],
  }));
}

test('el archivo del laboratorio cumple las mismas reglas que la base para dar y quitar permisos', async () => {
  const raiz = temporal();
  sembrado(raiz);
  const almacen = almacenArchivo(raiz);
  await escenarioDeAcceso(() => almacen);
  assert.equal(statSync(join(raiz, '.acceso.json')).mode & 0o777, 0o600, 'solo lo lee el usuario de la galería');
});

test('la revisión se guarda en archivo y la lee igual la galería reiniciada (RF-6)', async () => {
  const raiz = temporal();
  sembrado(raiz);
  await escenarioDeRevision(() => almacenArchivo(raiz), () => almacenArchivo(raiz));
});

test('el laboratorio vacío lo reclama la primera persona con sesión, una sola vez, sin ver contactos', () => {
  const raiz = temporal();
  const a = archivoDeAcceso(raiz);
  assert.equal(reclamaLaboratorio(a, LAB, [A, B], CUANDO), true);
  assert.equal(reclamaLaboratorio(a, ANA, [A, B], CUANDO), false, 'la segunda ya no');
  const e = a.lee();
  assert.deepEqual(e.laboratorio, [LAB]);
  assert.deepEqual(e.permisos.map((p) => `${p.inquilino}:${p.permiso}`).sort(), [`${A}:aprueba`, `${A}:publica`, `${B}:aprueba`, `${B}:publica`]);
  assert.equal(e.bitacora.length, 4, 'queda en la bitácora');
});

test('la firma de la persona vale solo para su método, su ruta y un minuto', () => {
  const llave = 'k'.repeat(40);
  const t = firmaPersona(llave, ANA, 'post', '/api/landings/x/y/aprobacion', 1_000);
  assert.deepEqual(verificaPersona(llave, t, 'POST', '/api/landings/x/y/aprobacion', 1_500), { usuario: ANA });
  assert.equal(verificaPersona(llave, t, 'GET', '/api/landings/x/y/aprobacion', 1_500), null, 'otro método');
  assert.equal(verificaPersona(llave, t, 'POST', '/api/landings/x/y/revision', 1_500), null, 'otra ruta');
  assert.equal(verificaPersona(llave, t, 'POST', '/api/landings/x/y/aprobacion', 1_000 + VIDA_MS), null, 'vencida');
  assert.equal(verificaPersona('o'.repeat(40), t, 'POST', '/api/landings/x/y/aprobacion', 1_500), null, 'otra llave');
  const [cuerpo, sello] = t.split('.');
  const otro = Buffer.from(JSON.stringify({ u: LAB, m: 'POST', r: '/api/landings/x/y/aprobacion', e: 2_000 })).toString('base64url');
  assert.equal(verificaPersona(llave, `${otro}.${sello}`, 'POST', '/api/landings/x/y/aprobacion', 1_500), null, 'cambiar la persona rompe el sello');
  assert.equal(verificaPersona(llave, `${cuerpo}.${sello}.x`, 'POST', '/api/landings/x/y/aprobacion', 1_500), null);
  assert.equal(verificaPersona(llave, undefined, 'POST', '/', 1_500), null);
  assert.throws(() => firmaPersona('corta', ANA, 'GET', '/'), /32/);
});

test('la llave de la galería: la del entorno, o la que crea el laboratorio en su archivo', () => {
  const dir = temporal();
  const archivo = join(dir, 'llave-galeria');
  assert.equal(llaveDeGaleria({}, archivo, false), null, 'sin crearla no aparece');
  const creada = llaveDeGaleria({}, archivo, true)!;
  assert.ok(creada.length >= 32 && existsSync(archivo));
  assert.equal(statSync(archivo).mode & 0o777, 0o600);
  assert.equal(llaveDeGaleria({}, archivo, false), creada, 'la app lee la misma');
  assert.equal(llaveDeGaleria({ LANDING_GALERIA_LLAVE: 'e'.repeat(40) }, archivo, true), 'e'.repeat(40), 'manda el entorno');
  assert.equal(llaveDeGaleria({}, null, true), null, 'sin archivo ni entorno, nada (producción)');
});

const clienteMudo = { envia: async () => { throw new Error('el trío no se usa aquí'); }, lee: async () => { throw new Error('el trío no se usa aquí'); } } as unknown as ClienteA2A;

/** La galería entera sobre un laboratorio sembrado. `pide` firma como la app, salvo que se diga otra cosa. */
async function galeria(datos: string, almacen?: PuertoAlmacen) {
  const llave = 'g'.repeat(40);
  let base = '';
  const panel = creaPanel({ cliente: clienteMudo, redactor: 'plantillas', galeria: 'http://127.0.0.1:1', datos, llave, ...(almacen ? { almacen } : {}) });
  const srv = createServer((req: IncomingMessage, res) => {
    req.headers.host = '127.0.0.1:1';
    const ruta = new URL(req.url ?? '/', 'http://x').pathname;
    void panel.atiende(req, res, ruta, () => ({ filas: [], solicitudes: [] }) as never);
  });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  const pide = (usuario: string | null, metodo: string, ruta: string, cuerpo?: unknown) => fetch(`${base}${ruta}`, {
    method: metodo,
    headers: { 'content-type': 'application/json', ...(usuario ? { [CABECERA_PERSONA]: firmaPersona(llave, usuario, metodo, ruta) } : {}) },
    ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
  });
  return { pide, cierra: () => new Promise<void>((ok) => { srv.close(() => { ok(); }); }) };
}

test('la galería: sin firma 401; cada quien ve sus negocios; contactos y publicar piden su permiso', async () => {
  const datos = temporal();
  const raiz = join(datos, 'landings');
  sembrado(raiz);
  const g = await galeria(datos);
  try {
    assert.equal((await g.pide(null, 'GET', '/api/panel')).status, 401, 'RF-1: sin persona no se ve nada');
    const yo = (await (await g.pide(ANA, 'GET', '/api/acceso')).json()) as { negocios: { slug: string }[]; hayLaboratorio: boolean };
    assert.deepEqual({ negocios: yo.negocios.map((n) => n.slug), hay: yo.hayLaboratorio }, { negocios: [A], hay: true });
    const panel = (await (await g.pide(ANA, 'GET', '/api/panel')).json()) as { negocios: { slug: string }[] };
    assert.deepEqual(panel.negocios.map((n) => n.slug), [A], 'RF-2: solo los suyos en el panel');

    assert.equal((await g.pide(CIRO, 'GET', `/api/contactos/${A}`)).status, 404, 'RF-3: el de otro negocio no existe');
    const sinPermiso = await g.pide(BETO, 'GET', `/api/contactos/${A}`);
    assert.deepEqual([sinPermiso.status, ((await sinPermiso.json()) as { falta: string }).falta], [403, 've_contactos'], 'RF-67');
    assert.equal((await g.pide(BETO, 'POST', `/api/contactos/${A}/exporta`)).status, 403);
    assert.equal((await g.pide(BETO, 'POST', `/api/publicacion/${A}/dominios`, { hostname: 'nogal.test' })).status, 403, 'RF-5');
    assert.equal((await g.pide(BETO, 'GET', `/api/publicacion/${A}`)).status, 200, 'ver lo publicado, cualquier miembro');

    // El laboratorio da a ANA ver contactos; ANA se lo da al laboratorio; queda en la bitácora.
    assert.equal((await g.pide(LAB, 'POST', `/api/acceso/${A}`, { accion: 'otorga', usuario: ANA, permiso: 've_contactos' })).status, 200);
    assert.equal((await g.pide(LAB, 'POST', `/api/acceso/${A}`, { accion: 'otorga', usuario: LAB, permiso: 've_contactos' })).status, 403);
    assert.equal((await g.pide(ANA, 'GET', `/api/contactos/${A}`)).status, 200);
    const despues = (await (await g.pide(ANA, 'POST', `/api/acceso/${A}`, { accion: 'otorga', usuario: LAB, permiso: 've_contactos' })).json()) as { bitacora: { por: string }[] };
    assert.deepEqual(despues.bitacora.map((b) => b.por), [ANA, LAB]);
    assert.equal((await g.pide(CIRO, 'GET', `/api/acceso/${A}`)).status, 404);
    assert.equal((await g.pide(LAB, 'POST', '/api/acceso/reclama')).status, 409, 'con laboratorio ya no se reclama');
  } finally { await g.cierra(); }
});

test('la galería con el laboratorio vacío: la primera persona lo reclama y ya ve los negocios', async () => {
  const datos = temporal();
  const g = await galeria(datos);
  try {
    const antes = (await (await g.pide(ANA, 'GET', '/api/acceso')).json()) as { negocios: unknown[]; hayLaboratorio: boolean };
    assert.deepEqual([antes.negocios.length, antes.hayLaboratorio], [0, false]);
    const r = (await (await g.pide(ANA, 'POST', '/api/acceso/reclama')).json()) as { laboratorio: boolean; negocios: unknown[] };
    assert.equal(r.laboratorio, true);
    assert.ok(r.negocios.length >= 4, 'queda en todos los negocios del corpus');
    assert.equal((await g.pide(BETO, 'POST', '/api/acceso/reclama')).status, 409);
    assert.equal((await g.pide(BETO, 'GET', '/api/panel')).status, 200);
    assert.deepEqual(((await (await g.pide(BETO, 'GET', '/api/panel')).json()) as { negocios: unknown[] }).negocios, [], 'quien no es miembro no ve ninguno');
  } finally { await g.cierra(); }
});
