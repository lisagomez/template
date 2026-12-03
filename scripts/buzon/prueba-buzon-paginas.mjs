/**
 * El buzón con más de 1000 documentos (revisión del 2026-11-29). PostgREST corta cada respuesta en 1000 filas sin
 * avisar y rechaza una URL demasiado larga; PGlite no hace ninguna de las dos cosas, así que estas pruebas corren las
 * funciones del servidor, por el mismo camino que las páginas y las rutas, contra `postgrest-falso.mjs`, que sí las hace.
 * Parte del gate `prueba:buzon`.
 *
 * Antes del arreglo, cada lectura traía las primeras 1000 filas: el «cancelado» de un folio de más allá no se asignaba
 * (RF-39) y lo que volvía a captura manual al parar salía corto (RF-26). Las dos primeras pruebas comprueban que el
 * falso de verdad corta; si no cortara, lo demás pasaría en falso.
 *
 * Todo es SINTÉTICO: folios, RFC y nombres inventados con la forma de los reales.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { postgrestFalso } from './postgrest-falso.mjs';
import { alcanceDe49Bis, avisosDelDespacho, estatusDe, importaEstatus } from '../../src/features/buzon-cfdi/services/servidor/estatus.ts';
import { banderasDe, cifrasDelDespacho, documentosDe, pendientesDeCaptura } from '../../src/features/buzon-cfdi/services/servidor/buzon.ts';

const N = 1500;
const n4 = (i) => String(i).padStart(4, '0');
/** Ids con la forma y el largo de un uuid: el largo de la URL depende de él. */
const idDe = (i) => `00000000-0000-4000-8000-00000000${n4(i)}`;
const folio = (i) => `A1B2C3D4-0000-4000-8000-00000000${n4(i)}`;
const EMISOR = 'EJE010101AB1';
const doc = (i, extra = {}) => ({
  id: idDe(i), pyme_id: i % 2 ? 'pyme-a' : 'pyme-b', nombre_archivo: `cfdi-${n4(i)}.xml`, tipo: 'xml', ruta: null, uuid: folio(i),
  rfc_receptor: 'ABC010203XY9', campos: [{ clave: 'fecha', valor: '2026-11-02' }, { clave: 'rfc_emisor', valor: EMISOR }],
  discrepancias: [], estado: 'en_revision', recibido_en: new Date(Date.UTC(2026, 10, 3) + i * 60_000).toISOString(), confirmado_en: null,
  ...extra,
});
const DOCS = Array.from({ length: N }, (_, i) => doc(i));
const PYMES = [{ id: 'pyme-a', nombre: 'Pyme A', seudonimo: 'pyme-1' }, { id: 'pyme-b', nombre: 'Pyme B', seudonimo: 'pyme-2' }];
const csv = (...filas) => new TextEncoder().encode(['folio_fiscal,estatus,fecha_consulta', ...filas].join('\n'));

// --- El falso mide de verdad --------------------------------------------------------------------------------------

test('el falso corta como el despacho: sin paginar, una lectura de 1500 documentos trae 1000 y no da error', async () => {
  const { data, error } = await postgrestFalso({ buzon_documentos: DOCS }).from('buzon_documentos').select('id');
  assert.equal(error, null);
  assert.equal(data.length, 1000);
});

test('el falso rechaza la URL larga: seiscientos ids en un solo `in` dan error', async () => {
  const { data, error } = await postgrestFalso({ buzon_estatus: [] }).from('buzon_estatus').select('id').in('documento_id', DOCS.slice(0, 600).map((d) => d.id));
  assert.equal(data, null);
  assert.match(error.message, /URI Too Long/);
});

// --- El estatus (RF-39, RF-41, RF-42) -----------------------------------------------------------------------------

test('RF-39 con más de 1000 CFDI: el «cancelado» de un folio de más allá de la fila 1000 se asigna', async () => {
  const db = postgrestFalso({ buzon_documentos: DOCS });
  const r = await importaEstatus(db, { bytes: csv(`${folio(1400)},cancelado,2026-11-20`, `${folio(3)},vigente,2026-11-20`), fuente: 'verificador del SAT', fechaDeclarada: null });
  assert.equal(r.ok, true, r.aviso);
  assert.deepEqual(r.datos.sinAsignar, []);
  const [{ funcion, argumentos }] = db.llamadas;
  assert.equal(funcion, 'buzon_importa_estatus');
  assert.deepEqual(argumentos.filas.map((f) => [f.documento_id, f.estatus]).sort(), [[idDe(1400), 'cancelado'], [idDe(3), 'vigente']].sort());
});

test('si la base no deja leer los CFDI, no se importa nada: un error no es «el folio no está en el buzón»', async () => {
  const db = postgrestFalso({ buzon_documentos: DOCS }, { largoMaximo: 10 });
  const r = await importaEstatus(db, { bytes: csv(`${folio(3)},cancelado,2026-11-20`), fuente: 'verificador del SAT', fechaDeclarada: null });
  assert.equal(r.ok, false);
  assert.equal(r.estado, 500);
  assert.equal(db.llamadas.length, 0);
});

test('el estatus de cientos de CFDI: los ids van en tandas y llegan todos, también con más de 1000 filas', async () => {
  const imp = { fuente: 'verificador del SAT', fecha_declarada: false, importada_en: '2026-11-20T12:00:00Z' };
  const fila = (d, n, estatus, consultado_el) => ({ id: `${d.id}-${n}`, documento_id: d.id, estatus, consultado_el, revisado_en: null, buzon_importaciones_estatus: imp });
  const db = postgrestFalso({ buzon_estatus: DOCS.flatMap((d) => [fila(d, 1, 'vigente', '2026-11-10'), fila(d, 2, 'cancelado', '2026-11-20')]) });
  const por = await estatusDe(db, DOCS.map((d) => d.id));
  assert.equal(por.size, N);
  assert.ok([...por.values()].every((l) => l.length === 2));
  assert.ok(db.peticiones.every((p) => p.largo <= 8000));
});

test('RF-42 con más de 1000 confirmados: el «cancelado» que llegó después de confirmar el CFDI 1400 se avisa', async () => {
  const confirmados = DOCS.map((d) => ({ ...d, estado: 'confirmado', confirmado_en: '2026-11-15T00:00:00Z' }));
  const imp = { fuente: 'verificador del SAT', fecha_declarada: false, importada_en: '2026-11-20T12:00:00Z' };
  const db = postgrestFalso({
    buzon_pymes: PYMES, buzon_documentos: confirmados, buzon_publicaciones_49bis: [],
    buzon_estatus: [{ id: 'e-1', documento_id: idDe(1400), estatus: 'cancelado', consultado_el: '2026-11-20', revisado_en: null, buzon_importaciones_estatus: imp }],
  });
  const avisos = await avisosDelDespacho(db);
  assert.deepEqual(avisos.estatus.map((a) => [a.folio, a.pyme]), [[folio(1400), 'Pyme B']]);
});

test('el falso rechaza una columna que la tabla no tiene, como el real (42703)', async () => {
  const { error } = await postgrestFalso({ buzon_lista_69b_rfc: [{ lista_id: 'l', rfc: EMISOR, situacion: 'Definitivo' }] }).from('buzon_lista_69b_rfc').select('id, rfc');
  assert.equal(error.code, '42703');
});

// --- Las banderas de las listas del SAT (RF-18, RF-44) -------------------------------------------------------------

test('RF-18 con setecientos emisores: las banderas 69-B llegan todas, en tandas y sin pedir un `id` que la tabla no tiene', async () => {
  const rfcs = Array.from({ length: 700 }, (_, i) => `EJE010101${i.toString(36).toUpperCase().padStart(3, '0')}`);
  const db = postgrestFalso({
    buzon_listas_69b: [{ id: 'lista-1', fuente: 'SAT, listado 69-B', actualizada_al: '2026-11-01', registros: 700, descartados: 0, importada_en: '2026-11-02T00:00:00Z' }],
    // La forma de la tabla real: su llave es lista, RFC y situación; no hay `id`.
    buzon_lista_69b_rfc: rfcs.map((rfc) => ({ lista_id: 'lista-1', rfc, situacion: 'Definitivo' })),
  });
  const banderas = await banderasDe(db, rfcs);
  assert.equal(banderas.size, 700);
  assert.ok(db.peticiones.every((p) => p.largo <= 8000));
});

// --- El art. 49 Bis (TAR-30) --------------------------------------------------------------------------------------

test('el alcance de una captura cuenta todos los CFDI, y la impresa emparejada no cuenta dos veces', async () => {
  const impresa = doc(N, { id: idDe(N), tipo: 'impresa', estado: 'emparejada', uuid: folio(0) });
  const db = postgrestFalso({ buzon_documentos: [...DOCS, impresa] });
  assert.deepEqual(await alcanceDe49Bis(db, [EMISOR]), { cfdi: N, pymes: 2 });
});

// --- Lo que ya estaba en main: parar (RF-26), medir (RF-8) y listar -----------------------------------------------

test('RF-26 con más de 1000 pendientes: al parar, TODOS vuelven a captura manual', async () => {
  const db = postgrestFalso({ buzon_pymes: PYMES, buzon_documentos: DOCS });
  const lista = await pendientesDeCaptura(db);
  assert.equal(lista.length, N);
  assert.ok(lista.some((p) => p.folio === folio(1400)));
});

test('RF-8 con más de 1000 CFDI en el mes: las cifras los cuentan todos', async () => {
  const db = postgrestFalso({
    buzon_pymes: PYMES, buzon_documentos: DOCS,
    buzon_consentimientos: PYMES.map((p) => ({ id: `c-${p.id}`, pyme_id: p.id, revocado_en: null })),
    buzon_horas: PYMES.map((p) => ({ id: `h-${p.id}`, pyme_id: p.id, mes: '2026-11-01', fase: 'piloto', horas: '10.00', cfdi_recibidos: null, horas_estatus: null })),
  });
  const { filas } = await cifrasDelDespacho(db);
  assert.equal(filas.reduce((s, f) => s + f.cfdi_recibidos, 0), N);
  assert.ok(filas.every((f) => !('id' in f)), 'el id de la fila de horas no viaja a las cifras');
});

test('los documentos de una pyme con más de 1000: todos, del más reciente al más viejo', async () => {
  const db = postgrestFalso({ buzon_documentos: DOCS.map((d) => ({ ...d, pyme_id: 'pyme-a' })) });
  const docs = await documentosDe(db, 'pyme-a');
  assert.equal(docs.length, N);
  assert.equal(docs[0].id, idDe(N - 1));
  assert.ok(docs.every((d, i) => i === 0 || docs[i - 1].recibido_en >= d.recibido_en));
});
