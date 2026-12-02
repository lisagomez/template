/**
 * El estatus ante el SAT y la lista del art. 49 Bis, en la base (spec 015, enmienda del 2026-11-28, fase 8b: TAR-26 y
 * TAR-28). Parte del gate `prueba:buzon`.
 *
 * Lo que la pantalla y la app ya cuidan, la base lo vuelve a exigir aunque alguien llame a la API a mano: el bloqueo
 * del RF-39, la consulta imposible (RF-35), la marca de revisado que pone la base y una sola vez, el todo o nada de
 * la importación, el RLS y el borrado del retiro y del cierre. Cada regla trae su siembra: sin ella, la conducta
 * cambia, o la prueba no mide nada.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { despacho, HUELLA, nuevaPyme, consiente, cuenta, vigenteDe } from './despacho-pglite.mjs';

const ESTATUS = '20261128100000_buzon_estatus_49bis.sql';
const FOLIO = 'A1B2C3D4-0000-4000-8000-000000000001';
const EMITIDO = '2026-10-01';
const dia = (desplazamiento) => new Date(Date.now() + desplazamiento * 86_400_000).toISOString().slice(0, 10);
const campo = (clave, valor) => ({ clave, valor, confianza: 1, procedencia: 'xml', evidencia: 'exacto', revisionHumana: false });
const CAMPOS = [campo('uuid', FOLIO), campo('rfc_emisor', 'EJE010101AB1'), campo('rfc_receptor', 'ABC010203XY9'), campo('fecha', EMITIDO), campo('total', '1160.00')];

async function conDocumento(siembra) {
  const d = await despacho(siembra);
  await d.comoMiembro();
  const pyme = await nuevaPyme(d.db);
  await consiente(d.db, pyme.id);
  const doc = (await d.db.query(
    `insert into public.buzon_documentos (pyme_id, nombre_archivo, huella, tipo, uuid, campos)
     values ($1, 'cfdi-1.xml', $2, 'xml', $3, $4::jsonb) returning id`,
    [pyme.id, HUELLA(300), FOLIO, JSON.stringify(CAMPOS)],
  )).rows[0].id;
  let n = 0;
  const importa = (filas, { sinAsignar = 0 } = {}) => {
    n += 1;
    return d.db.query('select public.buzon_importa_estatus($1, false, $2, $3, $4::jsonb) as id',
      [`archivo sintético ${n}`, HUELLA(400 + n), sinAsignar, JSON.stringify(filas)]);
  };
  const estatus = (valor, consultado = dia(-1)) => importa([{ documento_id: doc, estatus: valor, consultado_el: consultado }]);
  const confirma = () => d.db.query("update public.buzon_documentos set estado = 'confirmado' where id = $1", [doc]);
  const revisaUltimo = () => d.db.query(
    `update public.buzon_estatus set revisado_en = now() where id = (
       select e.id from public.buzon_estatus e join public.buzon_importaciones_estatus i on i.id = e.importacion_id
       where e.documento_id = $1 order by e.consultado_el desc, i.importada_en desc limit 1)`, [doc]);
  return { ...d, pyme, doc, importa, estatus, confirma, revisaUltimo };
}

// --- RF-38, RF-39, RF-41: qué deja confirmar ---------------------------------------------------------------------

test('RF-38: sin estatus importado, el CFDI se confirma igual', async () => {
  const { db, confirma } = await conDocumento();
  await confirma();
  await db.close();
});

test('RF-39: con el último estatus «cancelado» no se confirma; marcado como revisado, sí', async () => {
  const { db, estatus, confirma, revisaUltimo } = await conDocumento();
  await estatus('cancelado');
  await assert.rejects(confirma(), /dice «cancelado» o «no encontrado»/);
  await revisaUltimo();
  await confirma();
  await db.close();
});

test('RF-39: «no encontrado» también bloquea; «vigente» no', async () => {
  const a = await conDocumento();
  await a.estatus('no_encontrado');
  await assert.rejects(a.confirma(), /no encontrado/);
  await a.db.close();
  const b = await conDocumento();
  await b.estatus('vigente');
  await b.confirma();
  await b.db.close();
});

test('RF-41: manda la consulta más reciente, no la última importada', async () => {
  const a = await conDocumento();
  await a.estatus('cancelado', dia(-1));
  await a.estatus('vigente', dia(-5));
  await assert.rejects(a.confirma(), /cancelado/, 'una consulta más vieja no tapa a la más reciente');
  await a.db.close();
  const b = await conDocumento();
  await b.estatus('cancelado', dia(-5));
  await b.estatus('vigente', dia(-1));
  await b.confirma();
  await b.db.close();
});

test('siembra: sin el bloqueo del RF-39, un CFDI «cancelado» se confirmaría (la prueba lo mide de verdad)', async () => {
  const { db, estatus, confirma } = await conDocumento([
    "      where ultimo.estatus in ('cancelado', 'no_encontrado') and ultimo.revisado_en is null",
    '      where false',
    vigenteDe('buzon_regla_de_confirmacion'),
  ]);
  await estatus('cancelado');
  await confirma();
  await db.close();
});

// --- RF-35 y la marca de revisado ----------------------------------------------------------------------------------

test('RF-35: una consulta anterior a la emisión no se asigna, ni una del futuro', async () => {
  const { db, estatus } = await conDocumento();
  await assert.rejects(estatus('vigente', '2026-09-30'), /anterior a la emisión/);
  await assert.rejects(estatus('vigente', dia(2)), /del futuro/);
  await estatus('vigente', EMITIDO);
  await db.close();
});

test('siembra: sin la regla de la emisión, se asignaría una consulta de antes de que el CFDI existiera', async () => {
  const { db, estatus } = await conDocumento([
    "    if emitido ~ '^\\d{4}-\\d{2}-\\d{2}$' and new.consultado_el < emitido::date then",
    '    if false then',
    ESTATUS,
  ]);
  await estatus('vigente', '2026-09-30');
  await db.close();
});

test('la marca de revisado la pone la base, una sola vez, y el estatus no se reescribe', async () => {
  const { db, doc, estatus, revisaUltimo } = await conDocumento();
  await estatus('cancelado');
  await db.query("update public.buzon_estatus set revisado_en = '2020-01-01 00:00:00+00'");
  const { revisado_en } = (await db.query('select revisado_en from public.buzon_estatus')).rows[0];
  assert.ok(revisado_en.getUTCFullYear() >= 2026, 'la fecha de la marca la pone la base, no quien llama');
  await assert.rejects(revisaUltimo(), /ya se revisó/);
  await assert.rejects(db.query("update public.buzon_estatus set estatus = 'vigente' where documento_id = $1", [doc]), /permission denied/);
  await db.close();
});

test('un estatus no entra ya revisado', async () => {
  const { db, doc } = await conDocumento();
  const imp = (await db.query("insert into public.buzon_importaciones_estatus (fuente, fecha_declarada, huella, asignados, sin_asignar) values ('x', false, $1, 1, 0) returning id", [HUELLA(500)])).rows[0].id;
  await assert.rejects(db.query("insert into public.buzon_estatus (documento_id, importacion_id, estatus, consultado_el, revisado_en) values ($1, $2, 'cancelado', $3, now())", [doc, imp, dia(-1)]), /entra sin revisar/);
  await db.close();
});

// --- La importación: todo o nada, y el RLS --------------------------------------------------------------------------

test('importar es todo o nada: una fila mala y no queda ni la importación', async () => {
  const { db, doc, importa } = await conDocumento();
  await assert.rejects(importa([
    { documento_id: doc, estatus: 'vigente', consultado_el: dia(-1) },
    { documento_id: doc, estatus: 'válido', consultado_el: dia(-1) },
  ]));
  assert.equal(await cuenta(db, 'buzon_importaciones_estatus'), 0);
  assert.equal(await cuenta(db, 'buzon_estatus'), 0);
  await db.close();
});

test('el mismo archivo no se importa dos veces (la huella es única)', async () => {
  const { db, doc } = await conDocumento();
  const fila = JSON.stringify([{ documento_id: doc, estatus: 'vigente', consultado_el: dia(-1) }]);
  await db.query("select public.buzon_importa_estatus('x', false, $1, 0, $2::jsonb)", [HUELLA(600), fila]);
  await assert.rejects(db.query("select public.buzon_importa_estatus('x', false, $1, 0, $2::jsonb)", [HUELLA(600), fila]), /duplicate key/);
  await db.close();
});

test('RLS: alguien de fuera no ve ni importa estatus ni publicaciones; un anónimo, nada', async () => {
  const { db, estatus, comoAjena, comoAnon, doc } = await conDocumento();
  await estatus('vigente');
  await db.query("insert into public.buzon_publicaciones_49bis (oficio, publicada_el, fuente, rfc) values ('500-05-sintético', '2026-07-10', 'DOF sintético', 'EJE010101AB1')");
  await comoAjena();
  assert.equal(await cuenta(db, 'buzon_estatus'), 0);
  assert.equal(await cuenta(db, 'buzon_publicaciones_49bis'), 0);
  await assert.rejects(db.query("select public.buzon_importa_estatus('x', false, $1, 0, $2::jsonb)",
    [HUELLA(700), JSON.stringify([{ documento_id: doc, estatus: 'vigente', consultado_el: dia(-1) }])]), /row-level security/);
  await assert.rejects(db.query("insert into public.buzon_publicaciones_49bis (oficio, publicada_el, fuente, rfc) values ('o', '2026-07-10', 'f', 'EJE010101AB1')"), /row-level security/);
  await comoAnon();
  await assert.rejects(db.query('select count(*) from public.buzon_estatus'), /permission denied/);
  await db.close();
});

// --- La lista del art. 49 Bis ---------------------------------------------------------------------------------------

test('art. 49 Bis: RFC con formato, fecha desde 2026 y no del futuro, y un oficio por RFC una vez', async () => {
  const { db } = await conDocumento();
  const alta = (oficio, fecha, rfc) => db.query('insert into public.buzon_publicaciones_49bis (oficio, publicada_el, fuente, rfc) values ($1, $2, $3, $4)', [oficio, fecha, 'DOF sintético', rfc]);
  await alta('500-05-sintético-1', '2026-07-10', 'EJE010101AB1');
  await assert.rejects(alta('500-05-sintético-2', '2026-07-10', 'NO-ES-RFC'), /check constraint/);
  await assert.rejects(alta('500-05-sintético-3', '2025-12-31', 'EJE010101AB1'), /check constraint/);
  await assert.rejects(alta('500-05-sintético-4', dia(2), 'EJE010101AB1'), /del futuro/);
  await assert.rejects(alta('500-05-sintético-1', '2026-07-10', 'EJE010101AB1'), /duplicate key/);
  await db.close();
});

// --- El tiempo de estatus -------------------------------------------------------------------------------------------

test('RF-51: el tiempo de estatus va aparte, puede ir vacío y no es negativo', async () => {
  const { db, pyme } = await conDocumento();
  await db.query("insert into public.buzon_horas (pyme_id, mes, fase, horas, cfdi_recibidos) values ($1, '2026-09-01', 'previo', 10, 30)", [pyme.id]);
  assert.equal((await db.query('select horas_estatus from public.buzon_horas')).rows[0].horas_estatus, null, 'vacío no es cero');
  await db.query('update public.buzon_horas set horas_estatus = 1.5');
  await assert.rejects(db.query('update public.buzon_horas set horas_estatus = -1'), /check constraint/);
  await db.close();
});

// --- Retiro y cierre -----------------------------------------------------------------------------------------------

test('RF-4, RF-29: revocar borra los estatus de la pyme y la constancia los cuenta', async () => {
  const { db, estatus } = await conDocumento();
  await estatus('vigente');
  await db.query('update public.buzon_consentimientos set revocado_en = now()');
  assert.equal(await cuenta(db, 'buzon_estatus'), 0);
  const { estatus_borrados } = (await db.query("select estatus_borrados from public.buzon_constancias where motivo = 'retiro_de_consentimiento'")).rows[0];
  assert.equal(estatus_borrados, 1);
  await db.close();
});

test('RF-27, RF-29: el cierre borra importaciones, estatus y publicaciones, y la constancia los cuenta', async () => {
  const { db, estatus } = await conDocumento();
  await estatus('vigente');
  await db.query("insert into public.buzon_publicaciones_49bis (oficio, publicada_el, fuente, rfc) values ('500-05-sintético', '2026-07-10', 'DOF sintético', 'EJE010101AB1')");
  await db.query("update public.buzon_piloto set estado = 'parado'");
  await db.query("update public.buzon_piloto set estado = 'cerrado'");
  for (const t of ['buzon_estatus', 'buzon_importaciones_estatus', 'buzon_publicaciones_49bis']) assert.equal(await cuenta(db, t), 0, t);
  const c = (await db.query("select estatus_borrados, publicaciones_49bis_borradas from public.buzon_constancias where motivo = 'cierre_del_piloto'")).rows[0];
  assert.deepEqual([c.estatus_borrados, c.publicaciones_49bis_borradas], [1, 1]);
  await db.close();
});

test('siembra: si el cierre no borrara las publicaciones del art. 49 Bis, quedarían vivas', async () => {
  const { db } = await conDocumento([
    '  delete from public.buzon_publicaciones_49bis where true;\n',
    '  perform 1; -- sembrado: no borra las publicaciones\n',
    vigenteDe('buzon_cierra_el_piloto'),
  ]);
  await db.query("insert into public.buzon_publicaciones_49bis (oficio, publicada_el, fuente, rfc) values ('500-05-sintético', '2026-07-10', 'DOF sintético', 'EJE010101AB1')");
  await db.query("update public.buzon_piloto set estado = 'parado'");
  await db.query("update public.buzon_piloto set estado = 'cerrado'");
  assert.equal(await cuenta(db, 'buzon_publicaciones_49bis'), 1);
  await db.close();
});
