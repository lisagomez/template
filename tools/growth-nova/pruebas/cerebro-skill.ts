/**
 * PRP-025, fase 4: la skill A2A de propuestas, de solo lectura y en 127.0.0.1.
 *  - el mismo resultado por A2A que proponiendo con las lecturas armadas a mano, con el catálogo del repo; la entrega
 *    queda en el registro con la huella del catálogo, sus lotes y sus órdenes; el supervisor juzga antes de responder;
 *  - la entrada son solo referencias a lotes, uno por tipo, con el semanal siempre;
 *  - dos clínicas ficticias de la misma agencia no se ven, por A2A ni en la base; un inquilino real no abre las propuestas;
 *  - lo que ya tiene una orden abierta se sigue y no se vuelve a proponer; una vencida o anulada, no; el agente no
 *    escribe decisiones ni órdenes, nadie edita una decisión ni por columna, y la base cuida las reglas de unas y otras;
 *  - el agente lee con su rol de análisis: sin los permisos de lectura de la carga responde igual, y sin los suyos, no;
 *  - `verifica` reproduce la entrega, y otro catálogo, una orden vaciada o un lote borrado dan «no coincide»;
 *  - el canario (nombres, una base escrita, un gasto, lo cobrado y un conteo de pacientes) no sale en el
 *    artefacto, el registro ni la traza, y el árbol de la traza está entero con la lista cerrada de claves; tampoco van
 *    en la traza ni en el registro los ids del export ni los tipos de las propuestas (la estrategia de la clínica), ni
 *    sale el detalle de un error, en la respuesta o en la traza (S14 y S34 del revisor de la fase 8).
 */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { AlmacenDeAnuncios, aplicaMigracion, ROL_ANALISIS, ROL_CARGA } from '../dist/pglite/index.js';
import {
  CLAVES_ANUNCIOS, huella, preparaLote, registroConReales, salidaDelLote, salidaValidada, SKILL_PROPUESTAS, SKILLS_ANUNCIOS, SPANS_ANUNCIOS, TIPO_SPAN, type Ambito,
} from '../dist/index.js';
import {
  cargaCatalogo, conUmbrales, cuadraConRegistro, huellaDelCatalogo, leeClinica, leeContactosDeMeta, leeEmbudo, leeLecturaClinica, leeSemanasDeAnuncio,
  ordenDe, propone, supervisaPropuestas,
} from '../dist/cerebro/index.js';
import { leeRegistro } from '../dist/creativos/conciliacion.js';
import { manejadorConAnuncios, manejadorPropuestas } from '../dist/a2a/index.js';
import { levantaA2A } from '../dist/laboratorio/index.js';
import { levantaTrazas } from '../dist/laboratorio/trazas-locales.js';
import { ACCION_LEAD, ACCION_MENSAJE, ACCION_PLANTADA, clinicaPlantada, entradasDeClinica, MARGEN_CLINICA, META_ASISTENCIA_CLINICA, ventasPlantadas } from '../dist/sinteticos/index.js';
import { enInquilino } from '../../trio/dist/pglite/index.js';
import { CANARIO, COBRADO_CANARIO, conCanario, GASTO_CANARIO, PACIENTES_CANARIOS } from './_clinica.ts';
import { leeSpans, type Guardado } from '../../plataforma/dist/obs/index.js';

const AHORA = new Date('2026-12-07T12:00:00.000Z');
const DIA = 864e5;
const CAT = cargaCatalogo();
const ficticio = JSON.parse(readFileSync(new URL('../datos/inquilinos/agencia-lumbre.json', import.meta.url), 'utf8')) as Record<string, unknown>;
const clinica = (id: string, esFicticia: boolean) => ({ ...ficticio, id, agencia: 'agencia-dos', ficticio: esFicticia, cliente: { id: `cl-${id}`, nombre: 'Clínica sintética', ficticio: esFicticia } });
const inquilinos = registroConReales([ficticio, clinica('ws-clinica-norte', true), clinica('ws-clinica-sur', true)], [clinica('ws-clinica-real', false)]);
const A: Ambito = { agencia: 'agencia-dos', espacio: 'ws-clinica-norte' };
const B: Ambito = { agencia: 'agencia-dos', espacio: 'ws-clinica-sur' };
const R: Ambito = { agencia: 'agencia-dos', espacio: 'ws-clinica-real' };
const ajustes = (a: Ambito) => ({ 'app.agencia': a.agencia, 'app.espacio': a.espacio });

function lotesDe(semilla: number, canario = false) {
  const c = clinicaPlantada({ semilla });
  const e = entradasDeClinica(canario ? conCanario(c) : c, { ahora: AHORA, ...(canario ? { baseMargen: `base ${CANARIO}`, metaAsistencia: { valor: 0.75, base: `acuerdo ${CANARIO}` } } : {}) });
  return { semanas: preparaLote(e.semanas), clinica: preparaLote(e.clinica), embudo: preparaLote(e.embudo) };
}
type Lotes = ReturnType<typeof lotesDe>;
const ids = (l: Lotes) => [l.semanas.lote, l.clinica.lote, l.embudo.lote];

/** Las lecturas armadas a mano desde la clínica, sin pasar por lotes: la contraprueba de `lecturasDeLotes`. */
function lecturasAMano(semilla: number) {
  const c = clinicaPlantada({ semilla });
  const acciones = [ACCION_LEAD, ACCION_MENSAJE];
  const registro = leeRegistro(c.registro);
  const lectura = leeLecturaClinica({ tipo: 'clinica', acciones, etapaMeta: 'contacto', etapaRegistro: 'paciente_nuevo', ausenteEsCero: true });
  const embudo = leeEmbudo({ ...c.embudo, metaAsistencia: META_ASISTENCIA_CLINICA });
  return {
    hasta: '2026-11-23', semanas: leeSemanasDeAnuncio(c.semanal, acciones, { ausenteEsCero: true }),
    clinica: leeClinica(leeContactosDeMeta(c.diario, acciones, { ausenteEsCero: true }), registro, lectura, { margen: MARGEN_CLINICA }),
    embudo, embudoCuadra: cuadraConRegistro(embudo, registro).cuadra, componentes: null, pruebaAB: null,
  };
}

const sinLectores = { casos: async () => null, estrategia: async () => null, decision: async () => null };

async function laboratorio(o: { canario?: boolean; obs?: Parameters<typeof levantaA2A>[3]; f?: typeof fetch; falla?: string } = {}) {
  const db = new PGlite();
  await aplicaMigracion(db);
  const almacen = new AlmacenDeAnuncios(db);
  const la = lotesDe(1, o.canario), lb = lotesDe(2), lr = lotesDe(1);
  for (const l of Object.values(la)) await almacen.carga(A, l);
  for (const l of Object.values(lb)) await almacen.carga(B, l);
  for (const l of Object.values(lr)) await almacen.carga(R, l);
  // Con `falla`, leer las órdenes abiertas revienta con ese mensaje: el camino de error de la skill.
  const propuestas = o.falla ? Object.assign(Object.create(almacen) as AlmacenDeAnuncios, { ordenesAbiertas: async () => { throw new Error(o.falla); } }) : almacen;
  const lab = await levantaA2A([], sinLectores, { lotes: almacen, inquilinos, propuestas, opcionesDePropuestas: { ahora: () => AHORA }, solo: true }, o.obs);
  const c = lab.cliente([...SKILLS_ANUNCIOS, SKILL_PROPUESTAS], o.f);
  const pide = (quien: string, datos: Record<string, unknown>) => c.envia(quien, SKILL_PROPUESTAS, datos);
  return { db, almacen, lab, la, lb, lr, pide };
}

type Propuesta = ReturnType<typeof propone>['propuestas'][number];
const propuestasDe = (v: { artefactos: Record<string, unknown> }) => v.artefactos.propuestas as ReturnType<typeof propone>;
/** Lo mismo, de la respuesta del manejador sin el servicio: ahí los artefactos van en lista. */
const propuestasDeRespuesta = (r: { artefactos?: readonly { nombre: string; datos: unknown }[] }) => r.artefactos?.find((x) => x.nombre === 'propuestas')?.datos as ReturnType<typeof propone>;

/** La decisión de aprobar y su orden, como las escribirá el CLI (fase 5): con el rol de carga, en una transacción. */
async function apruebaConOrden(db: PGlite, a: Ambito, p: Propuesta, lote: string, venceEn = new Date(AHORA.getTime() + 30 * DIA)) {
  const o = ordenDe(p);
  const contenido = JSON.stringify(o);
  await enInquilino(db, ajustes(a), ROL_CARGA, async (tx) => {
    await tx.query(`insert into gn_decisiones (agencia, espacio, propuesta, entrega, tipo, accion, huella_escrito, persona, confirmada_por, cuando)
      values ($1,$2,$3,'entrega-x',$4,'aprueba',$5,'dra-norte','laboratorio',$6)`, [a.agencia, a.espacio, p.huella, p.tipo, huella('apruebo'), AHORA]);
    await tx.query(`insert into gn_ordenes (agencia, espacio, orden, propuesta, lote, contenido, huella_contenido, emitida_en, vence_en)
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`, [a.agencia, a.espacio, o.orden, p.huella, lote, contenido, huella(contenido), AHORA, venceEn]);
  });
  return o;
}

test('mismo resultado por A2A que con las lecturas a mano; la entrega queda con la huella del catálogo, sus lotes y sus órdenes', async () => {
  const { almacen, lab, la, pide } = await laboratorio();
  try {
    const v = await pide(A.espacio, { lotes: ids(la) });
    assert.equal(v.estado, 'completada', v.motivo ?? undefined);
    const p = propuestasDe(v);
    const aMano = lecturasAMano(1);
    assert.equal(huella(p), huella(propone(aMano, CAT)), 'los lotes no dan las mismas lecturas que la clínica leída a mano');
    assert.ok(supervisaPropuestas(p, aMano, CAT).ok);
    assert.ok(p.propuestas.some((x) => x.semaforo === 'actuar'), 'la prueba sería ciega: nada para aprobar');
    const e = (await almacen.entregas(A)).at(-1)!;
    assert.deepEqual(v.artefactos.entrega, { entrega: e.entrega, huellaResultado: huella(p), huellaCatalogo: huellaDelCatalogo(CAT) });
    assert.equal(e.skill, SKILL_PROPUESTAS);
    assert.equal(e.lote, la.semanas.lote, 'el lote ancla es el semanal');
    assert.deepEqual(e.lotes?.map((x) => [x.tipo, x.lote, x.huellaExport]), [['semanas', la.semanas.lote, la.semanas.huellaExport], ['clinica', la.clinica.lote, la.clinica.huellaExport], ['embudo', la.embudo.lote, la.embudo.huellaExport]]);
    assert.deepEqual(e.ordenes, []);
    // El análisis no anota catálogo: sus filas no cambian de forma (PRP-024).
    assert.deepEqual((await almacen.entregasDelLote(A, la.clinica.lote)), [e.entrega], 'la entrega de propuestas cuenta como del lote de la clínica al borrarlo');
  } finally { await lab.cierra(); }
});

test('la entrada son solo referencias a lotes, uno por tipo y con el semanal; uno ajeno, borrado o del análisis es como uno que no existe', async () => {
  const { db, almacen, lab, la, pide } = await laboratorio();
  try {
    const motivo = async (datos: Record<string, unknown>) => { const v = await pide(A.espacio, datos); return v.estado === 'completada' ? 'completada' : (v.motivo ?? ''); };
    for (const datos of [{ lotes: ids(la), catalogo: 'otro' }, { lotes: ids(la), semilla: 7 }, { lotes: [la.semanas.lote, la.semanas.lote] }, { lotes: [] }, { lotes: ['lote-no-es-uuid'] }, { lote: la.semanas.lote }]) {
      assert.match(await motivo(datos), /^entrada inválida/, JSON.stringify(datos));
    }
    assert.match(await motivo({ lotes: [la.clinica.lote, la.embudo.lote] }), /falta el lote semanal/);
    const otroSemanal = preparaLote(entradasDeClinica(clinicaPlantada({ semilla: 3 }), { ahora: AHORA }).semanas);
    await almacen.carga(A, otroSemanal);
    assert.match(await motivo({ lotes: [la.semanas.lote, otroSemanal.lote] }), /un lote por tipo/);
    const v = ventasPlantadas({ semilla: 1 });
    const b = (x: unknown) => new TextEncoder().encode(JSON.stringify(x));
    const conciliacion = preparaLote({ plazoDias: 30, cargadoPor: 'laboratorio', ahora: AHORA, lectura: { tipo: 'conciliacion', accion: ACCION_PLANTADA }, export: b(v.insights), registro: b(v.registro), margen: '0.4', baseMargen: 'sin IVA' });
    await almacen.carga(A, conciliacion);
    assert.equal(await motivo({ lotes: [la.semanas.lote, conciliacion.lote] }), 'no existe para este inquilino');
    assert.equal(await motivo({ lotes: [la.semanas.lote, 'lote-00000000-0000-4000-8000-000000000000'] }), 'no existe para este inquilino');
    assert.equal(await motivo({ lotes: [la.semanas.lote] }), 'completada', 'con el semanal solo, propone lo que puede');
    // El análisis no lee un lote del cerebro: para él es de otro tipo, y no tiene salida propia.
    const c = lab.cliente([...SKILLS_ANUNCIOS]);
    assert.equal((await c.envia(A.espacio, SKILLS_ANUNCIOS[2], { lote: la.clinica.lote })).motivo, 'no existe para este inquilino');
    for (const l of Object.values(la)) {
      assert.equal(salidaValidada(l), null, l.tipo);
      assert.throws(() => salidaDelLote(l), /es del cerebro/, l.tipo);
    }
    await enInquilino(db, ajustes(A), ROL_CARGA, (tx) => tx.query('update gn_lotes set filas = null, registro = null, margen = null, base_margen = null, llave = null, borrado_en = $2 where lote = $1', [la.clinica.lote, AHORA]));
    assert.equal(await motivo({ lotes: ids(la) }), 'no existe para este inquilino', 'un lote borrado');
  } finally { await lab.cierra(); }
});

test('aislamiento: dos clínicas ficticias de la misma agencia no se ven, por A2A ni en la base', async () => {
  const { db, lab, la, lb, pide } = await laboratorio();
  try {
    assert.equal((await pide(B.espacio, { lotes: ids(lb) })).estado, 'completada');
    for (const [quien, lotes] of [[B.espacio, ids(la)], [B.espacio, [lb.semanas.lote, la.clinica.lote]], ['agencia-lumbre', ids(la)]] as const) {
      const v = await pide(quien, { lotes });
      assert.deepEqual([v.estado, v.motivo], ['rechazada', 'no existe para este inquilino'], `${quien}: ${lotes.join(',')}`);
    }
    const p = propuestasDe(await pide(A.espacio, { lotes: ids(la) })).propuestas.find((x) => x.semaforo === 'actuar')!;
    await apruebaConOrden(db, A, p, la.semanas.lote);
    const cuenta = (a: Ambito, rol: string, tabla: string) => enInquilino(db, ajustes(a), rol, async (tx) => (await tx.query<{ n: number }>(`select count(*)::int as n from ${tabla}`)).rows[0]!.n);
    for (const tabla of ['gn_decisiones', 'gn_ordenes']) {
      assert.equal(await cuenta(A, ROL_ANALISIS, tabla), 1, `A ve su ${tabla}`);
      for (const rol of [ROL_ANALISIS, ROL_CARGA]) assert.equal(await cuenta(B, rol, tabla), 0, `B ve ${tabla} de A con ${rol}`);
    }
    await assert.rejects(enInquilino(db, ajustes(B), ROL_CARGA, (tx) => tx.query(`insert into gn_decisiones (agencia, espacio, propuesta, entrega, tipo, accion, motivo, huella_escrito, persona, confirmada_por, cuando)
      values ($1,$2,$3,'entrega-x','pausar_anuncio','rechaza','no_es_prioridad',$4,'x','y',$5)`, [A.agencia, A.espacio, p.huella, huella('x'), AHORA])), /row-level security/);
  } finally { await lab.cierra(); }
});

test('un inquilino real no abre las propuestas, ni por el manejador ni por el servicio (contraprueba: la ficticia con los mismos datos sí)', async () => {
  const { almacen, lab, la, lr, pide } = await laboratorio();
  try {
    assert.deepEqual([(await pide(R.espacio, { lotes: ids(lr) })).motivo], ['no existe para este inquilino']);
    const directo = manejadorPropuestas(almacen, inquilinos, undefined, { ahora: () => AHORA });
    const pideDirecto = (inquilino: string, lotes: string[]) => directo({ inquilino, skill: SKILL_PROPUESTAS, datos: { lotes }, taskId: 't', contextId: 'c', persona: false });
    assert.equal((await pideDirecto(R.espacio, ids(lr))).motivo, 'no existe para este inquilino');
    assert.equal((await pideDirecto(A.espacio, ids(la))).estado, 'completada');
    const base = { atiende: async () => ({ estado: 'completada' as const, motivo: 'base' }), vista: async () => null };
    // El servicio cuida por su cuenta: con un manejador de propuestas que siempre contesta, el real sigue sin entrar.
    const siempre = async () => ({ estado: 'completada' as const, motivo: 'propuestas' });
    const m = manejadorConAnuncios(base, async () => ({ estado: 'completada' as const }), inquilinos, siempre);
    const alServicio = (inquilino: string, lotes: string[]) => m.atiende({ inquilino, skill: SKILL_PROPUESTAS, datos: { lotes }, taskId: 't', contextId: 'c', persona: false });
    assert.equal((await alServicio(R.espacio, ids(lr))).motivo, 'no existe para este inquilino');
    assert.equal((await alServicio(A.espacio, ids(la))).motivo, 'propuestas', 'contraprueba: la ficticia llega al manejador');
    const sinPropuestas = manejadorConAnuncios(base, async () => ({ estado: 'completada' as const }), inquilinos);
    assert.equal((await sinPropuestas.atiende({ inquilino: A.espacio, skill: SKILL_PROPUESTAS, datos: { lotes: ids(la) }, taskId: 't', contextId: 'c', persona: false })).motivo, 'no existe para este inquilino', 'sin su manejador, no existe');
  } finally { await lab.cierra(); }
});

test('lo que tiene una orden abierta se sigue y no se vuelve a proponer; vencida o anulada, vuelve', async () => {
  const { db, almacen, lab, la, pide } = await laboratorio();
  try {
    const antes = propuestasDe(await pide(A.espacio, { lotes: ids(la) }));
    const p = antes.propuestas.find((x) => x.semaforo === 'actuar')!;
    const o = await apruebaConOrden(db, A, p, la.semanas.lote);
    const despues = propuestasDe(await pide(A.espacio, { lotes: ids(la) }));
    assert.deepEqual(despues.seguimiento.map((x) => ({ tipo: x.tipo, objeto: x.objeto, propuesta: x.propuesta, orden: x.orden })), [{ tipo: p.tipo, objeto: p.objeto.id, propuesta: p.huella, orden: o.orden }]);
    assert.equal(despues.seguimiento[0]!.resultado, 'pendiente', 'con los mismos lotes, su regla espera la semana siguiente');
    assert.ok(!despues.propuestas.some((x) => x.tipo === p.tipo && x.objeto.id === p.objeto.id), 'se volvió a proponer lo que ya se sigue');
    assert.deepEqual((await almacen.entregas(A)).at(-1)!.ordenes, [o.orden], 'la entrega anota la orden que leyó');
    // Vencida: con el reloj después de su vencimiento, ya no es abierta.
    const tarde = manejadorPropuestas(almacen, inquilinos, undefined, { ahora: () => new Date(AHORA.getTime() + 31 * DIA) });
    const v = await tarde({ inquilino: A.espacio, skill: SKILL_PROPUESTAS, datos: { lotes: ids(la) }, taskId: 't', contextId: 'c', persona: false });
    assert.ok(propuestasDeRespuesta(v).propuestas.some((x) => x.huella === p.huella), 'una orden vencida sigue tapando su propuesta');
    // Anulada: la propuesta vuelve, con la misma huella (mismos lotes, mismo catálogo).
    await enInquilino(db, ajustes(A), ROL_CARGA, (tx) => tx.query(`insert into gn_decisiones (agencia, espacio, propuesta, entrega, tipo, accion, motivo, huella_escrito, persona, confirmada_por, cuando)
      values ($1,$2,$3,'entrega-x',$4,'anula','cambio_de_planes',$5,'dra-norte','laboratorio',$6)`, [A.agencia, A.espacio, p.huella, p.tipo, huella('anulo'), AHORA]));
    const anulada = propuestasDe(await pide(A.espacio, { lotes: ids(la) }));
    assert.deepEqual(anulada.seguimiento, []);
    assert.ok(anulada.propuestas.some((x) => x.huella === p.huella));
  } finally { await lab.cierra(); }
});

test('el agente no escribe decisiones ni órdenes, y la base cuida sus reglas aunque escriba el laboratorio', async () => {
  const { db, lab, la, pide } = await laboratorio();
  try {
    const [p, q] = propuestasDe(await pide(A.espacio, { lotes: ids(la) })).propuestas.filter((x) => x.semaforo === 'actuar');
    assert.ok(p && q, 'hacen falta dos propuestas para aprobar');
    const como = (rol: string, sql: string, params: unknown[] = []) => enInquilino(db, ajustes(A), rol, (tx) => tx.query(sql, params));
    const decide = (rol: string, propuesta: string, accion: string, motivo: string | null) => como(rol,
      `insert into gn_decisiones (agencia, espacio, propuesta, entrega, tipo, accion, motivo, huella_escrito, persona, confirmada_por, cuando)
       values ($1,$2,$3,'entrega-x','pausar_anuncio',$4,$5,$6,'dra-norte','laboratorio',$7)`, [A.agencia, A.espacio, propuesta, accion, motivo, huella('escrito'), AHORA]);
    await assert.rejects(decide(ROL_ANALISIS, p.huella, 'aprueba', null), /permission denied/, 'el agente aprobó');
    await assert.rejects(como(ROL_ANALISIS, `insert into gn_ordenes (agencia, espacio, orden, propuesta, lote, contenido, huella_contenido, emitida_en, vence_en) values ($1,$2,'O-000000000000',$3,'l','{}','h',$4,$4)`, [A.agencia, A.espacio, p.huella, AHORA]), /permission denied/, 'el agente escribió una orden');
    const o = await apruebaConOrden(db, A, p, la.semanas.lote);
    await assert.rejects(como(ROL_ANALISIS, 'update gn_ordenes set contenido = null'), /permission denied/);
    await assert.rejects(decide(ROL_CARGA, p.huella, 'rechaza', 'no_es_prioridad'), /duplicate key|unique/, 'se decidió dos veces');
    await assert.rejects(decide(ROL_CARGA, q.huella, 'rechaza', null), /gn_decisiones_motivo/, 'rechazar sin motivo');
    await assert.rejects(decide(ROL_CARGA, q.huella, 'aprueba', 'por_que_si'), /gn_decisiones_motivo/, 'aprobar con motivo');
    await assert.rejects(decide(ROL_CARGA, q.huella, 'anula', 'cambio_de_planes'), /no tiene una orden vigente/, 'anular sin orden');
    const sinAprobar = ordenDe(q);
    await assert.rejects(como(ROL_CARGA, `insert into gn_ordenes (agencia, espacio, orden, propuesta, lote, contenido, huella_contenido, emitida_en, vence_en) values ($1,$2,$3,$4,$5,'{}','h',$6,$6)`,
      [A.agencia, A.espacio, sinAprobar.orden, q.huella, la.semanas.lote, AHORA]), /no tiene la aprobación/, 'una orden sin aprobar');
    await assert.rejects(como(ROL_CARGA, `update gn_ordenes set contenido = '{"otra":1}' where orden = $1`, [o.orden]), /solo se vacía/);
    await como(ROL_CARGA, 'update gn_ordenes set contenido = null, borrado_en = $2 where orden = $1', [o.orden, AHORA]);
    await assert.rejects(como(ROL_CARGA, 'update gn_ordenes set borrado_en = null where orden = $1', [o.orden]), /no vuelve/);
    for (const rol of [ROL_ANALISIS, ROL_CARGA]) {
      for (const tabla of ['gn_decisiones', 'gn_ordenes']) await assert.rejects(como(rol, `delete from ${tabla}`), /permission denied/, `${rol} borró en ${tabla}`);
    }
    // Nadie edita una decisión, tampoco por columna; en las órdenes, la carga solo puede vaciar (contenido y borrado_en).
    const columnas = async (tabla: string) => (await db.query<{ c: string }>('select column_name as c from information_schema.columns where table_name = $1', [tabla])).rows.map((x) => x.c);
    const puede = async (rol: string, tabla: string, c: string) => (await db.query<{ x: boolean }>(`select has_column_privilege($1, $2, $3, 'UPDATE') as x`, [rol, tabla, c])).rows[0]!.x;
    for (const rol of [ROL_ANALISIS, ROL_CARGA]) {
      for (const c of await columnas('gn_decisiones')) assert.equal(await puede(rol, 'gn_decisiones', c), false, `${rol} puede editar gn_decisiones.${c}`);
      for (const c of await columnas('gn_ordenes')) assert.equal(await puede(rol, 'gn_ordenes', c), rol === ROL_CARGA && ['contenido', 'borrado_en'].includes(c), `${rol} y gn_ordenes.${c}`);
    }
  } finally { await lab.cierra(); }
});

test('el agente lee con su rol de análisis: sin los permisos de lectura de la carga responde igual, y sin los suyos, no', async () => {
  const { db, lab, la, pide } = await laboratorio();
  try {
    const p = propuestasDe(await pide(A.espacio, { lotes: ids(la) })).propuestas.find((x) => x.semaforo === 'actuar')!;
    await apruebaConOrden(db, A, p, la.semanas.lote);
    const conTodo = propuestasDe(await pide(A.espacio, { lotes: ids(la) }));
    assert.deepEqual(conTodo.seguimiento.map((x) => x.propuesta), [p.huella], 'la orden no se siguió: la prueba no distingue');
    const TABLAS = 'gn_lotes, gn_decisiones, gn_ordenes';
    await db.exec(`revoke select on ${TABLAS} from ${ROL_CARGA}`);
    const sinCarga = await pide(A.espacio, { lotes: ids(la) });
    assert.equal(sinCarga.estado, 'completada', 'el agente lee con el rol de la carga');
    assert.deepEqual(propuestasDe(sinCarga), conTodo);
    await db.exec(`grant select on ${TABLAS} to ${ROL_CARGA}; revoke select on gn_decisiones, gn_ordenes from ${ROL_ANALISIS}`);
    assert.equal((await pide(A.espacio, { lotes: ids(la) })).estado, 'fallida', 'contraprueba: sin sus permisos, el agente igual leyó');
  } finally { await lab.cierra(); }
});

test('verifica reproduce una entrega de propuestas; otro catálogo, una orden vaciada o un lote borrado dan «no coincide»', async () => {
  const { db, almacen, lab, la, pide } = await laboratorio();
  try {
    const v = await pide(A.espacio, { lotes: ids(la) });
    const entrega = (v.artefactos.entrega as { entrega: string }).entrega;
    assert.deepEqual(await almacen.verifica(A, entrega), { coincide: true, diferencias: [], avisos: [] });
    const otro = conUmbrales(CAT, { pausar_anuncio: { probMejor: 0.95 } }, '0.2.0-otro');
    const conOtro = await almacen.verifica(A, entrega, undefined, otro);
    assert.equal(conOtro?.coincide, false);
    assert.ok(conOtro?.diferencias.includes('catalogo'), JSON.stringify(conOtro));
    // Con una orden abierta, la entrega la anota y verifica la vuelve a leer; vaciada, ya no se reproduce.
    const p = propuestasDe(v).propuestas.find((x) => x.semaforo === 'actuar')!;
    const o = await apruebaConOrden(db, A, p, la.semanas.lote);
    const conOrden = ((await pide(A.espacio, { lotes: ids(la) })).artefactos.entrega as { entrega: string }).entrega;
    assert.equal((await almacen.verifica(A, conOrden))?.coincide, true);
    await enInquilino(db, ajustes(A), ROL_CARGA, (tx) => tx.query('update gn_ordenes set contenido = null, borrado_en = $2 where orden = $1', [o.orden, AHORA]));
    assert.deepEqual((await almacen.verifica(A, conOrden))?.diferencias, ['ordenes']);
    // Un lote borrado: el de la clínica deja «lote»; el semanal (el ancla), nada que verificar, como en el análisis.
    const vacia = (lote: string) => enInquilino(db, ajustes(A), ROL_CARGA, (tx) => tx.query('update gn_lotes set filas = null, registro = null, margen = null, base_margen = null, llave = null, borrado_en = $2 where lote = $1', [lote, AHORA]));
    await vacia(la.clinica.lote);
    assert.deepEqual((await almacen.verifica(A, entrega))?.diferencias, ['lote']);
    await vacia(la.semanas.lote);
    assert.equal(await almacen.verifica(A, entrega), null);
    assert.equal(await almacen.verifica(B, conOrden), null, 'B no verifica una entrega de A');
  } finally { await lab.cierra(); }
});

test('el supervisor juzga antes de responder: una entrega que no pasa no sale ni se anota (contraprueba: con el de verdad, sí)', async () => {
  const { almacen, lab, la } = await laboratorio();
  try {
    const pideCon = (supervisa?: NonNullable<Parameters<typeof manejadorPropuestas>[3]>['supervisa']) =>
      manejadorPropuestas(almacen, inquilinos, undefined, { ahora: () => AHORA, supervisa })({ inquilino: A.espacio, skill: SKILL_PROPUESTAS, datos: { lotes: ids(la) }, taskId: 't', contextId: 'c', persona: false });
    const antes = (await almacen.entregas(A)).length;
    const roto = await pideCon(() => ({ ok: false, hallazgos: [{ regla: 'promesa', propuesta: null, evidencia: 'sembrado' }] }));
    assert.deepEqual([roto.estado, roto.motivo], ['fallida', 'la entrega no pasa al supervisor: no sale']);
    assert.equal((await almacen.entregas(A)).length, antes, 'se anotó una entrega que no salió');
    assert.equal((await pideCon()).estado, 'completada');
    assert.equal((await almacen.entregas(A)).length, antes + 1);
  } finally { await lab.cierra(); }
});

const valor = (s: Guardado, k: string): unknown => { const v = s.attributes.find((a) => a.key === k)?.value; return v ? Object.values(v)[0] : undefined; };

test('el canario no sale en el artefacto, el registro ni la traza; el árbol está entero, con la lista cerrada y 0 descartados', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gn-cerebro-'));
  const trazas = await levantaTrazas(dir);
  let cabeceras: Record<string, string> = {};
  const f: typeof fetch = (e, init) => { const h = new Headers(init?.headers); for (const [k, x] of Object.entries(cabeceras)) h.set(k, x); return fetch(e, { ...init, headers: h }); };
  const { almacen, lab, la, pide } = await laboratorio({ canario: true, obs: trazas.agente, f });
  let traza = '';
  let v: Awaited<ReturnType<typeof pide>> | null = null;
  try {
    const guardado = JSON.stringify(await Promise.all(ids(la).map((l) => almacen.lee(A, l))));
    for (const x of [CANARIO, String(GASTO_CANARIO), String(COBRADO_CANARIO), String(PACIENTES_CANARIOS)]) assert.ok(guardado.includes(x), `el canario ${x} no se plantó: la prueba sería ciega`);
    await trazas.cli.span(SPANS_ANUNCIOS.comando('anuncios-pide'), { 't25.comando': 'anuncios-pide' }, async (c, s) => {
      cabeceras = c;
      traza = s.traceId;
      v = await pide(A.espacio, { lotes: ids(la) });
    }, { tipo: TIPO_SPAN.cliente });
  } finally { await lab.cierra(); await trazas.cierra(); }
  try {
    assert.equal(v!.estado, 'completada', v!.motivo ?? undefined);
    const textos = { artefacto: JSON.stringify(v!.artefactos), registro: JSON.stringify(await almacen.entregas(A)), traza: readFileSync(trazas.archivo, 'utf8') };
    const pacientes = new RegExp(`(?<![0-9a-f])${String(PACIENTES_CANARIOS).replace(/(\d{2})(\d{3})$/, '$1,?$2')}(?![0-9a-f])`);
    for (const [donde, t] of Object.entries(textos)) {
      for (const x of [CANARIO, String(GASTO_CANARIO), String(COBRADO_CANARIO), 'acuerdo CANARIO', 'base CANARIO']) assert.ok(!t.includes(x), `${donde}: salió ${x.slice(0, 12)}`);
      assert.ok(!pacientes.test(t), `${donde}: salió el conteo canario de pacientes`);
    }
    const spans = leeSpans(trazas.archivo).filter((s) => s.traceId === traza);
    const de = (nombre: string) => spans.filter((s) => s.name === nombre);
    const herramienta = de(SPANS_ANUNCIOS.herramienta(SKILL_PROPUESTAS));
    const agente = de(SPANS_ANUNCIOS.agente);
    assert.equal(herramienta.length, 1);
    assert.equal(herramienta[0]!.parentSpanId, agente[0]?.spanId, 'execute_tool no cuelga de invoke_agent');
    for (const n of [SPANS_ANUNCIOS.leeLote, SPANS_ANUNCIOS.leeOrdenes, SPANS_ANUNCIOS.propone, SPANS_ANUNCIOS.supervisa, SPANS_ANUNCIOS.anota]) {
      assert.equal(de(n).length, 1, `${n}: ${de(n).length} en la traza`);
      assert.equal(de(n)[0]!.parentSpanId, herramienta[0]!.spanId, `${n} no cuelga de execute_tool`);
    }
    assert.equal(valor(herramienta[0]!, 't25.estado'), 'completada');
    const fuera = [...new Set(spans.flatMap((s) => s.attributes.map((a) => a.key)))].filter((k) => !(CLAVES_ANUNCIOS as readonly string[]).includes(k));
    assert.deepEqual(fuera, []);
    assert.equal(trazas.descartados(), 0);
    // Ni los ids del export ni los tipos de las propuestas: con eso se lee la estrategia de la clínica (S34).
    const entrega = propuestasDe(v!);
    const objetos = [...new Set(entrega.propuestas.flatMap((x) => [x.objeto.id, ...Object.values(x.objetos).flat()]))].filter((x) => /^\d{6,}$/.test(x));
    assert.ok(objetos.length > 0, 'la entrega no trae ids del export: la prueba sería ciega');
    const tipos = [...new Set(entrega.propuestas.map((x) => x.tipo))];
    for (const donde of ['registro', 'traza'] as const) {
      for (const x of [...objetos, ...tipos]) assert.ok(!textos[donde].includes(x), `${donde}: salió ${x}`);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('el camino de error no lleva el detalle: ni la respuesta ni la traza dicen qué falló', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gn-cerebro-'));
  const trazas = await levantaTrazas(dir);
  const { lab, la, pide } = await laboratorio({ obs: trazas.agente, falla: `no se leyó la orden de ${CANARIO}` });
  let v: Awaited<ReturnType<typeof pide>> | null = null;
  try { v = await pide(A.espacio, { lotes: ids(la) }); } finally { await lab.cierra(); await trazas.cierra(); }
  try {
    assert.equal(v!.estado, 'fallida');
    assert.ok(!JSON.stringify(v).includes(CANARIO), 'la respuesta lleva el detalle del error');
    const spans = leeSpans(trazas.archivo);
    assert.ok(spans.some((s) => valor(s, 't25.estado') === 'fallida'), 'la traza no registró la falla: la prueba sería ciega');
    assert.ok(!readFileSync(trazas.archivo, 'utf8').includes(CANARIO), 'la traza lleva el detalle del error');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
