/**
 * El estatus ante el SAT, la lista del art. 49 Bis y los avisos, en lo puro (spec 015, enmienda del 2026-11-28, fase
 * 8b: TAR-27, TAR-29 a TAR-31). Parte del gate `prueba:buzon`.
 *
 * Todo es SINTÉTICO: folios, RFC y oficios inventados con la forma de los reales; ningún contribuyente real.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { casa, emitidoDe, leeArchivoDeEstatus, leeCsvMinimo, leeMetadatos, loQueSeVe, normalizaEstatus, ultimoEstatus } from '../../src/features/buzon-cfdi/services/estatus.ts';
import { alcance, altaDePublicacion, bandera49Bis, rfcsDelTexto } from '../../src/features/buzon-cfdi/services/lista-49bis.ts';
import { avisosDe49Bis, avisosDeEstatus } from '../../src/features/buzon-cfdi/services/avisos.ts';

const F1 = 'A1B2C3D4-0000-4000-8000-000000000001';
const F2 = 'A1B2C3D4-0000-4000-8000-000000000002';
const F3 = 'A1B2C3D4-0000-4000-8000-000000000003';
const HOY = '2026-11-28';
const DOCS = [{ id: 'd1', uuid: F1, emitido: '2026-10-01' }, { id: 'd2', uuid: F2, emitido: '2026-10-15' }];
const CSV = ['folio_fiscal,estatus,fecha_consulta', `${F1.toLowerCase()},Vigente,2026-11-20`, `${F2},Cancelado,2026-11-21`].join('\n');
/** Las palabras que convertirían un estatus o una bandera en veredicto, o en un plazo calculado. */
const VEREDICTO = /válid|deducible|apócrif|fraud|ilegal|fecha límite|vence el|a más tardar/i;

// --- Leer ---------------------------------------------------------------------------------------------------------

test('el vocabulario del verificador se normaliza; lo desconocido no se adivina', () => {
  assert.equal(normalizaEstatus('Vigente'), 'vigente');
  assert.equal(normalizaEstatus(' CANCELADO '), 'cancelado');
  assert.equal(normalizaEstatus('No Encontrado'), 'no_encontrado');
  assert.equal(normalizaEstatus('no_encontrado'), 'no_encontrado');
  assert.equal(normalizaEstatus('1'), 'vigente', 'el Estatus de los metadatos');
  assert.equal(normalizaEstatus('0'), 'cancelado');
  assert.equal(normalizaEstatus('activo'), null, 'vocabulario de terceros, no del SAT');
  assert.equal(normalizaEstatus('En proceso'), null);
  assert.equal(normalizaEstatus('válido'), null);
});

test('el CSV mínimo: folio en mayúsculas, estatus normalizado y descartes contados con su motivo', () => {
  const leido = leeCsvMinimo(['\uFEFF' + 'folio_fiscal,estatus,fecha_consulta', `${F1},vigente,2026-11-20`, 'no-es-folio,vigente,2026-11-20',
    `${F2},raro,2026-11-20`, `${F3},cancelado,20/11/2026`, ',,'].join('\r\n'));
  assert.deepEqual(leido.filas.map((f) => [f.folio, f.estatus, f.consultadoEl]), [[F1, 'vigente', '2026-11-20']]);
  assert.deepEqual(leido.descartadas.map((d) => d.fila), [3, 4, 5]);
  assert.throws(() => leeCsvMinimo('uuid;estatus\n'), /faltan las columnas/);
});

/** Metadatos SINTÉTICOS con la forma medida en TAR-25: `~`, CRLF, y un salto de línea suelto dentro de un nombre. */
const CABECERA = 'Uuid~RfcEmisor~NombreEmisor~RfcReceptor~NombreReceptor~RfcPac~FechaEmision~FechaCertificacionSat~Monto~EfectoComprobante~Estatus~FechaCancelacion';
const META = [CABECERA,
  `${F1.toLowerCase()}~EJE010101AB1~EMISOR "SINTETICO"\nSEGUNDA LINEA~ABC010203XY9~PYME~PAC010101AB1~2026-10-01 10:00:00~2026-10-01 10:01:00~1160.00~I~1~`,
  `${F2}~EJE010101AB1~OTRO~ABC010203XY9~PYME~PAC010101AB1~2026-10-15 10:00:00~2026-10-15 10:01:00~50.00~I~0~2026-11-02 09:00:00`,
  `${F3}~EJE010101AB1~RARO~ABC010203XY9~PYME~PAC010101AB1~2026-10-15 10:00:00~2026-10-15 10:01:00~50.00~I~2~`, ''].join('\r\n');

test('los metadatos de la descarga masiva: `~`, CRLF, saltos sueltos en los nombres, 1 y 0, sin fecha de consulta', () => {
  const leido = leeMetadatos(META);
  assert.deepEqual(leido.filas.map((f) => [f.folio, f.estatus, f.consultadoEl]), [[F1, 'vigente', null], [F2, 'cancelado', null]]);
  assert.deepEqual(leido.descartadas, [{ fila: 4, motivo: 'estatus desconocido: «2»' }]);
  assert.equal(casa(leido, DOCS, HOY).asignadas.length, 0, 'sin fecha declarada no se asigna nada');
  assert.equal(casa(leido, DOCS, HOY, '2026-11-25').fechaDeclarada, true);
});

test('el lector se elige por el contenido: metadatos si empiezan como tales; si no, el CSV mínimo', () => {
  assert.equal(leeArchivoDeEstatus('\uFEFF' + META).filas.length, 2);
  assert.equal(leeArchivoDeEstatus(CSV).filas.length, 2);
  assert.throws(() => leeMetadatos('Uuid~RfcEmisor~NombreEmisor\r\n'), /faltan las columnas/);
});

// --- Casar (RF-33 a RF-35) ----------------------------------------------------------------------------------------

test('RF-33: casa solo por folio exacto, sin importar mayúsculas', () => {
  const c = casa(leeCsvMinimo(CSV), DOCS, HOY);
  assert.deepEqual(c.asignadas, [
    { documento_id: 'd1', estatus: 'vigente', consultado_el: '2026-11-20' },
    { documento_id: 'd2', estatus: 'cancelado', consultado_el: '2026-11-21' },
  ]);
  assert.equal(c.fechaDeclarada, false);
});

test('RF-33: el mismo folio en el buzón de dos pymes recibe el estatus en los dos (el estatus es del CFDI)', () => {
  const docs = [...DOCS, { id: 'd1-otra-pyme', uuid: F1, emitido: '2026-10-01' }];
  const c = casa(leeCsvMinimo(CSV), docs, HOY);
  assert.deepEqual(c.asignadas.filter((a) => a.estatus === 'vigente').map((a) => a.documento_id), ['d1', 'd1-otra-pyme']);
});

test('RF-34, RF-35: lo que no casa, lo anterior a la emisión y lo del futuro no se asigna y se cuenta', () => {
  const csv = ['folio_fiscal,estatus,fecha_consulta', `${F3},vigente,2026-11-20`, `${F2},vigente,2026-10-14`, `${F1},vigente,2026-12-01`].join('\n');
  const c = casa(leeCsvMinimo(csv), DOCS, HOY);
  assert.equal(c.asignadas.length, 0);
  assert.deepEqual(c.sinAsignar.map((s) => s.motivo), ['el folio no está en el buzón', 'la consulta es anterior a la emisión del CFDI', 'la fecha de consulta es del futuro']);
});

test('sin fecha en el archivo: la declara quien importa y se marca como declarada; sin ninguna, no se asigna', () => {
  const sinFecha = leeCsvMinimo(['folio_fiscal,estatus', `${F1},vigente`].join('\n'));
  assert.equal(casa(sinFecha, DOCS, HOY).asignadas.length, 0);
  const c = casa(sinFecha, DOCS, HOY, '2026-11-25');
  assert.deepEqual(c.asignadas, [{ documento_id: 'd1', estatus: 'vigente', consultado_el: '2026-11-25' }]);
  assert.equal(c.fechaDeclarada, true);
});

test('un folio con dos estatus distintos en el mismo archivo no se asigna; repetido igual, una vez', () => {
  const csv = ['folio_fiscal,estatus,fecha_consulta', `${F1},vigente,2026-11-20`, `${F1},cancelado,2026-11-20`, `${F2},cancelado,2026-11-21`, `${F2},cancelado,2026-11-21`].join('\n');
  const c = casa(leeCsvMinimo(csv), DOCS, HOY);
  assert.deepEqual(c.asignadas.map((a) => a.documento_id), ['d2']);
  assert.match(c.sinAsignar[0].motivo, /dos estatus distintos/);
});

test('RF-41 en un mismo archivo: con fechas distintas manda la más reciente, y la vieja se cuenta con su motivo', () => {
  const csv = ['folio_fiscal,estatus,fecha_consulta', `${F1},cancelado,2026-11-25`, `${F1},vigente,2026-11-20`, `${F2},cancelado,2026-12-30`, `${F2},vigente,2026-11-21`].join('\n');
  const c = casa(leeCsvMinimo(csv), DOCS, HOY);
  assert.deepEqual(c.asignadas, [
    { documento_id: 'd1', estatus: 'cancelado', consultado_el: '2026-11-25' },
    { documento_id: 'd2', estatus: 'vigente', consultado_el: '2026-11-21' },
  ], 'la del futuro no cuenta como la más reciente: se descarta y manda la válida');
  assert.deepEqual(c.sinAsignar.map((s) => [s.fila, s.motivo]), [
    [3, 'en el mismo archivo hay una consulta más reciente de este folio: manda la del 2026-11-25'],
    [4, 'la fecha de consulta es del futuro'],
  ]);
});

test('la fecha de emisión sale del campo «fecha» que lee el extractor', () => {
  assert.equal(emitidoDe([{ clave: 'fecha', valor: '2026-10-01' + 'T' + '09:30:00' }]), '2026-10-01');
  assert.equal(emitidoDe([{ clave: 'total', valor: '1' }]), null);
});

// --- Lo que se ve (RF-36 a RF-41) ---------------------------------------------------------------------------------

const est = (estatus, consultado_el, extra = {}) => ({ id: consultado_el, estatus, consultado_el, revisado_en: null, fuente: 'verificador del SAT', fecha_declarada: false, importada_en: `${consultado_el} 12:00`, ...extra });

test('RF-37, RF-38: sin estatus se dice «estatus no consultado» y no queda nada por revisar', () => {
  const v = loQueSeVe([]);
  assert.match(v.texto, /^Estatus no consultado/);
  assert.equal(v.porRevisar, false);
});

test('RF-36, RF-40: el estatus va con su fecha y su fuente, y nunca como veredicto', () => {
  for (const e of ['vigente', 'cancelado', 'no_encontrado']) {
    const v = loQueSeVe([est(e, '2026-11-20')]);
    assert.match(v.texto, /según verificador del SAT, consulta del 2026-11-20/);
    assert.match(v.texto, /No es un veredicto/);
    assert.doesNotMatch(v.texto, VEREDICTO);
  }
  assert.match(loQueSeVe([est('vigente', '2026-11-20', { fecha_declarada: true })]).texto, /fecha declarada por quien importó/);
});

test('RF-39: «cancelado» y «no encontrado» quedan por revisar hasta la marca; «vigente», no', () => {
  assert.equal(loQueSeVe([est('cancelado', '2026-11-20')]).porRevisar, true);
  assert.equal(loQueSeVe([est('no_encontrado', '2026-11-20')]).porRevisar, true);
  assert.equal(loQueSeVe([est('cancelado', '2026-11-20', { revisado_en: '2026-11-21' })]).porRevisar, false);
  assert.equal(loQueSeVe([est('vigente', '2026-11-20')]).porRevisar, false);
});

test('RF-41: manda la consulta más reciente, a igual fecha la última importada, y la discrepancia se dice', () => {
  const lista = [est('cancelado', '2026-11-10'), est('vigente', '2026-11-20')];
  assert.equal(ultimoEstatus(lista).estatus, 'vigente');
  assert.match(loQueSeVe(lista).discrepancia, /estatus distintos/);
  const empate = [est('vigente', '2026-11-20', { importada_en: '2026-11-20 09:00' }), est('cancelado', '2026-11-20', { importada_en: '2026-11-20 10:00' })];
  assert.equal(ultimoEstatus(empate).estatus, 'cancelado');
  assert.equal(loQueSeVe([est('vigente', '2026-11-20')]).discrepancia, null);
});

// --- La lista del art. 49 Bis (RF-44 a RF-49) ---------------------------------------------------------------------

const PUB = { oficio: '500-05-00-00-00-2026-90001', publicada_el: '2026-07-10', fuente: 'DOF del 2026-07-10 (sintético)' };

test('RF-45, RF-47, RF-48: la bandera trae oficio, fecha del DOF, la nota y la regla del plazo, sin veredicto', () => {
  const b = bandera49Bis('EJE010101AB1', [PUB]);
  assert.match(b.texto, /oficio 500-05-00-00-00-2026-90001, publicado en el DOF el 2026-07-10/);
  assert.match(b.texto, /puede no abarcar todos los CFDI/);
  assert.match(b.texto, /treinta días naturales a partir de la publicación en el DOF/);
  assert.match(b.texto, /No es un veredicto/);
  assert.equal(bandera49Bis('EJE010101AB1', []), null);
});

test('RF-49: ninguna bandera del art. 49 Bis calcula ni dice una fecha límite', () => {
  const b = bandera49Bis('EJE010101AB1', [PUB, { ...PUB, oficio: '500-05-00-00-00-2026-90002', publicada_el: '2026-09-01' }]);
  assert.doesNotMatch(b.texto, VEREDICTO);
  assert.doesNotMatch(b.texto, /2026-08-09|2026-08-10|2026-10-01/, 'ninguna fecha que no sea la de publicación');
});

test('la captura: RFC con formato, fecha desde 2026 y no del futuro, sin RFC repetidos', () => {
  const esquema = altaDePublicacion(HOY);
  const ok = esquema.parse({ ...PUB, rfcs: rfcsDelTexto('eje010101ab1, PRU020202CD2\nEJE010101AB1') });
  assert.deepEqual(ok.rfcs, ['EJE010101AB1', 'PRU020202CD2']);
  assert.equal(esquema.safeParse({ ...PUB, rfcs: ['NO-ES-RFC'] }).success, false);
  assert.equal(esquema.safeParse({ ...PUB, publicada_el: '2025-12-31', rfcs: ['EJE010101AB1'] }).success, false);
  assert.equal(esquema.safeParse({ ...PUB, publicada_el: '2026-11-29', rfcs: ['EJE010101AB1'] }).success, false);
});

test('el alcance antes de guardar: cuántos CFDI y de cuántas pymes marcaría', () => {
  const docs = [{ pyme_id: 'p1', rfc_emisor: 'EJE010101AB1' }, { pyme_id: 'p1', rfc_emisor: 'eje010101ab1' }, { pyme_id: 'p2', rfc_emisor: 'EJE010101AB1' }, { pyme_id: 'p2', rfc_emisor: 'OTR030303EF3' }];
  assert.deepEqual(alcance(['EJE010101AB1'], docs), { cfdi: 3, pymes: 2 });
  assert.deepEqual(alcance(['XXX010101AB1'], docs), { cfdi: 0, pymes: 0 });
});

// --- Avisos tras confirmar (RF-42, RF-50) -------------------------------------------------------------------------

const CONF = [
  { id: 'd1', pyme_id: 'p1', uuid: F1, rfc_emisor: 'EJE010101AB1', confirmado_en: '2026-11-10 10:00' },
  { id: 'd2', pyme_id: 'p2', uuid: F2, rfc_emisor: 'OTR030303EF3', confirmado_en: '2026-11-25 10:00' },
];

test('RF-42: avisa del «cancelado» o «no encontrado» que llegó después de confirmar, con folio y fecha', () => {
  const avisos = avisosDeEstatus(CONF, [
    { documento_id: 'd1', estatus: 'cancelado', consultado_el: '2026-11-20', importada_en: '2026-11-20 12:00' },
    { documento_id: 'd2', estatus: 'cancelado', consultado_el: '2026-11-20', importada_en: '2026-11-20 12:00' },
    { documento_id: 'd1', estatus: 'vigente', consultado_el: '2026-11-21', importada_en: '2026-11-21 12:00' },
  ]);
  assert.deepEqual(avisos, [{ pyme_id: 'p1', folio: F1, estatus: 'cancelado', consultado_el: '2026-11-20' }]);
});

test('RF-50: avisa por pyme de los confirmados de un RFC capturado después; lo confirmado después, no', () => {
  const avisos = avisosDe49Bis(CONF, [
    { rfc: 'EJE010101AB1', oficio: PUB.oficio, publicada_el: PUB.publicada_el, capturada_en: '2026-11-15 09:00' },
    { rfc: 'OTR030303EF3', oficio: '500-05-00-00-00-2026-90003', publicada_el: '2026-11-01', capturada_en: '2026-11-15 09:00' },
  ]);
  assert.deepEqual([...avisos.keys()], ['p1']);
  assert.equal(avisos.get('p1')[0].folio, F1);
});
