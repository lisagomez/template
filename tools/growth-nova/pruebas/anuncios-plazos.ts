/**
 * PRP-024, fase 7: el plazo de un lote después de cargarlo. La prórroga va en seco salvo --aplicar --confirmada-por,
 * solo alarga, solo antes de vencer, y deja constancia con la huella de la petición escrita (nunca su texto). El aviso
 * de lotes vencidos sale al final de cada comando del workspace y en `anuncios-vencidos`, cada workspace en su propio
 * ámbito: otro de la misma agencia no ve los lotes de este. El reloj lo pasa la prueba.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Ambito } from '../dist/index.js';
import { PGlite } from '@electric-sql/pglite';
import { abreBase, aplicaMigracion } from '../dist/pglite/index.js';
import { ejecutaAnuncios } from '../dist/laboratorio/anuncios-cli.js';
import { ACCION_PLANTADA } from '../dist/sinteticos/index.js';
import { A, AHORA, CANARIO, cargaDos, conInquilino, limpia, loteDe, MARGEN, mundo, REPO } from './_anuncios.ts';

const DIA = 86_400_000;
const B: Ambito = { agencia: A.agencia, espacio: 'ws-cafe-sur' }; // misma agencia: el competidor
const en = (m: ReturnType<typeof mundo>, dias: number) => async (...args: string[]) =>
  (await ejecutaAnuncios(args, { home: m.home, repo: REPO, ahora: () => new Date(AHORA.getTime() + dias * DIA) }))!;
const fecha = (dias: number) => new Date(AHORA.getTime() + dias * DIA).toISOString();

/** La petición escrita del cliente, con un canario: su texto no puede salir en pantalla ni en la base. */
function peticion() {
  const dir = mkdtempSync(join(tmpdir(), 'gn-peticion-'));
  const texto = `Pedimos guardar el lote 60 días más. ${CANARIO}`;
  writeFileSync(join(dir, 'peticion.txt'), texto);
  return { ruta: join(dir, 'peticion.txt'), huella: `sha256:${createHash('sha256').update(texto).digest('hex')}`, limpia: () => rmSync(dir, { recursive: true, force: true }) };
}

test('la prórroga: en seco no cambia nada; aplicada alarga el plazo con la huella de la petición y deja constancia; no pasa de 90 días desde la carga (D-3)', async () => {
  const m = mundo();
  const pet = peticion();
  try {
    await conInquilino(m);
    const l = await cargaDos(m);
    const hoy = en(m, 0);
    const prorroga = (dias: number, ...extra: string[]) => hoy('anuncios-prorroga', '--inquilino', A.espacio, '--lote', l.componentes, '--dias', String(dias), '--peticion', pet.ruta, '--persona', 'laboratorio', ...extra);
    const salidas: string[] = [];
    const corre = async (r: Promise<{ codigo: number; salida: string }>) => { const x = await r; salidas.push(x.salida); return x; };

    const seco = await corre(prorroga(60));
    assert.equal(seco.codigo, 0, seco.salida);
    assert.match(seco.salida, new RegExp(`^EN SECO: .* vence ${fecha(30)} → ${fecha(90)}\\. Petición: ${pet.huella}`));
    assert.match((await corre(prorroga(60, '--aplicar'))).salida, /^EN SECO/, 'sin --confirmada-por sigue en seco');
    assert.match((await corre(hoy('anuncios-vencidos', '--inquilino', A.espacio, '--dias', '40'))).salida, new RegExp(`${l.componentes} +componentes +vence en 30 días`), 'en seco no cambió el plazo');

    const aplica = await corre(prorroga(60, '--aplicar', '--confirmada-por', 'duena'));
    assert.equal(aplica.codigo, 0, aplica.salida);
    assert.match(aplica.salida, new RegExp(`^Prórroga con constancia: ${l.componentes} vence ahora ${fecha(90)} \\(antes ${fecha(30)}\\)`));
    const vencen = (await corre(hoy('anuncios-vencidos', '--inquilino', A.espacio, '--dias', '40'))).salida;
    assert.doesNotMatch(vencen, new RegExp(l.componentes), 'el prorrogado ya no vence en 40 días');
    assert.match(vencen, new RegExp(`${l.conciliacion} +conciliacion +vence en 30 días`), 'el otro lote sigue igual');
    for (const extra of [[], ['--aplicar', '--confirmada-por', 'duena']]) {
      const pasa = await corre(prorroga(1, ...extra));
      assert.equal(pasa.codigo, 1, `90 días justos desde la carga es el máximo (D-3): ${pasa.salida}`);
      assert.match(pasa.salida, new RegExp(`vencería el ${fecha(91)}, y un lote vive como mucho 90 días desde su carga \\(D-3\\)`));
    }
    assert.deepEqual([...new Set(salidas.map((s) => (s.includes(CANARIO) || !limpia(s) ? 'sucia' : 'limpia')))], ['limpia'], 'el texto de la petición no sale en pantalla');

    const b = await abreBase(m.h.base);
    try {
      const p = await b.almacen.prorrogas(A);
      assert.deepEqual(p.map((x) => [x.lote, x.venceAntes, x.venceDespues, x.huellaPeticion, x.confirmadaPor]), [
        [l.componentes, fecha(30), fecha(90), pet.huella, 'duena'],
      ], 'la que pasaba del máximo no dejó fila');
      assert.equal(await b.almacen.prorroga(A, l.componentes, { dias: 1, huellaPeticion: pet.huella, persona: 'p', confirmadaPor: 'duena', ahora: AHORA }), 'pasa-del-maximo', 'el almacén también lo exige');
    } finally { await b.cierra(); }
  } finally { pet.limpia(); m.limpia(); }
});

test('el aviso: un lote vencido sale al final de cada comando de su workspace y en anuncios-vencidos; el competidor no lo ve', async () => {
  const m = mundo();
  const pet = peticion();
  try {
    await conInquilino(m);
    await conInquilino(m, B, 'cl-2');
    const l = await cargaDos(m);
    const cargaB = await m.corre('anuncios-carga', '--inquilino', B.espacio, '--tipo', 'conciliacion', '--insights', m.f.insights, '--registro', m.f.registro,
      '--accion', ACCION_PLANTADA, '--ausente-es-cero', '--margen', MARGEN, '--base', 'sin IVA', '--plazo-dias', '40', '--persona', 'laboratorio');
    const deB = loteDe(cargaB!.salida);
    const salidas: string[] = [];
    const corre = async (r: Promise<{ codigo: number; salida: string }>) => { const x = await r; salidas.push(x.salida); return x; };

    assert.doesNotMatch((await corre(en(m, 0)('anuncios-verifica', '--inquilino', A.espacio, '--entrega', 'x'))).salida, /aviso/, 'nada vencido, nada que avisar');
    assert.match((await corre(en(m, 0)('anuncios-vencidos', '--dias', '0'))).salida, /^Ningún lote vencido ni por vencer en 0 días/);
    assert.match((await corre(en(m, 25)('anuncios-vencidos', '--inquilino', A.espacio))).salida, new RegExp(`${l.componentes} +componentes +vence en 5 días`));

    const tarde = en(m, 31);
    const v = await corre(tarde('anuncios-verifica', '--inquilino', A.espacio, '--entrega', 'x'));
    assert.match(v.salida, new RegExp(`\\naviso: 2 lote\\(s\\) vencido\\(s\\) en ${A.espacio}: `));
    assert.ok(v.salida.includes(l.componentes) && v.salida.includes(l.conciliacion) && !v.salida.includes(deB), 'el aviso de A lista los de A y no el de B');
    assert.equal(v.codigo, 1, 'el aviso no cambia el código del comando');
    const todos = (await corre(tarde('anuncios-vencidos', '--dias', '10'))).salida;
    assert.match(todos, new RegExp(`^${A.espacio} +${l.componentes} +componentes +VENCIDO hace 1 días`, 'm'));
    assert.match(todos, new RegExp(`^${A.espacio} +${l.conciliacion} +conciliacion +VENCIDO hace 1 días`, 'm'));
    assert.match(todos, new RegExp(`^${B.espacio} +${deB} +conciliacion +vence en 9 días`, 'm'), 'cada workspace en su línea, en su ámbito');
    const soloB = (await corre(tarde('anuncios-vencidos', '--inquilino', B.espacio, '--dias', '10'))).salida;
    assert.ok(soloB.includes(deB) && !soloB.includes(l.componentes), 'B no ve los lotes de A');
    assert.doesNotMatch((await corre(tarde('anuncios-verifica', '--inquilino', B.espacio, '--entrega', 'x'))).salida, /aviso/, 'B no tiene nada vencido');

    const prorroga = await corre(tarde('anuncios-prorroga', '--inquilino', A.espacio, '--lote', l.componentes, '--dias', '30', '--peticion', pet.ruta, '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena'));
    assert.equal(prorroga.codigo, 1);
    assert.match(prorroga.salida, new RegExp(`^${l.componentes}: venció el ${fecha(30)}\\. Un lote vencido se borra`));
    const borra = await corre(tarde('anuncios-borra', '--inquilino', A.espacio, '--lote', l.componentes, '--motivo', 'plazo', '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena'));
    assert.equal(borra.codigo, 0, borra.salida);
    assert.match(borra.salida, new RegExp(`\\naviso: 1 lote\\(s\\) vencido\\(s\\) en ${A.espacio}: ${l.conciliacion}\\.`), 'el borrado sale del aviso');
    assert.ok(salidas.every(limpia), 'ninguna salida lleva un dato del cliente');
  } finally { pet.limpia(); m.limpia(); }
});

test('D-3 en la base: ninguna fila que se escriba vence más de 90 días después de su carga, y un lote de antes del tope se borra igual (contraprueba: 90 justos, sí)', async () => {
  const db = new PGlite();
  try {
    await aplicaMigracion(db);
    const HORA = 3_600_000;
    const inserta = (lote: string, horas: number) => db.query(
      `insert into gn_lotes (agencia, espacio, lote, tipo, lectura, huella_export, cargado_en, cargado_por, vence_en)
       values ('agencia-x', 'ws-x', $1, 'componentes', '{}', 'sha256:x', $2, 'p', $3)`, [lote, AHORA, new Date(AHORA.getTime() + horas * HORA)]);
    await inserta('lote-90', 90 * 24);
    await assert.rejects(inserta('lote-91', 90 * 24 + 1), /gn_lotes_plazo_maximo/, 'una hora de más');
    // La prórroga y el cambio de plazo, en su transacción (`tx`, no `db`: PGlite atiende una consulta a la vez).
    const prorrogaA = (lote: string, antes: number, despues: number) => db.transaction(async (tx) => {
      await tx.query(`insert into gn_prorrogas (agencia, espacio, lote, vence_antes, vence_despues, huella_peticion, persona, confirmada_por, en)
        values ('agencia-x', 'ws-x', $1, $2, $3, 'sha256:p', 'p', 'duena', $4)`, [lote, new Date(AHORA.getTime() + antes * HORA), new Date(AHORA.getTime() + despues * HORA), AHORA]);
      await tx.query('update gn_lotes set vence_en = $2 where lote = $1', [lote, new Date(AHORA.getTime() + despues * HORA)]);
    });
    await inserta('lote-30', 30 * 24);
    await assert.rejects(prorrogaA('lote-30', 30 * 24, 91 * 24), /gn_lotes_plazo_maximo/, 'una prórroga que pasa del tope');
    await prorrogaA('lote-30', 30 * 24, 90 * 24);
    // Un lote de antes del tope, como en una base del laboratorio que ya existía: se quita la regla, se carga y se vuelve
    // a correr la migración, que la pone sin revisar lo que ya había.
    await db.query('alter table gn_lotes drop constraint gn_lotes_plazo_maximo');
    await inserta('lote-viejo', 200 * 24);
    await aplicaMigracion(db);
    await assert.rejects(prorrogaA('lote-viejo', 200 * 24, 201 * 24), /gn_lotes_plazo_maximo/, 'el viejo no se alarga');
    await db.query(`update gn_lotes set borrado_en = $2 where lote = $1`, ['lote-viejo', AHORA]);
    assert.equal((await db.query<{ n: number }>('select count(*)::int as n from gn_lotes where borrado_en is not null')).rows[0]!.n, 1, 'pero se borra');
  } finally { await db.close(); }
});
