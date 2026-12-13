/**
 * PRP-024, fase 1: el almacén del análisis de anuncios por workspace, con RLS forzada en dos niveles (agencia y
 * workspace), la carga de lotes con los lectores que ya existen, el registro de inquilinos reales fuera del repo y la
 * carpeta `GROWTH_NOVA_HOME` que no puede vivir dentro del repo. Cada control con su sabotaje en rojo (RNF-6).
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { AlmacenDeAnuncios, aplicaMigracion, ROL_ANALISIS, ROL_CARGA } from '../dist/pglite/index.js';
import { ambitoDe, hogarDe, leeInquilinosReales, LoteRechazado, preparaHogar, preparaLote, registroConReales, type Ambito } from '../dist/index.js';
import { ACCION_PLANTADA, respuestaDePruebaAB, respuestaDeTitulos, ventasPlantadas } from '../dist/sinteticos/index.js';
import { enInquilino } from '../../trio/dist/pglite/index.js';

const REPO = fileURLToPath(new URL('../../../', import.meta.url));
const bytes = (x: unknown) => new TextEncoder().encode(JSON.stringify(x));
const AHORA = new Date('2026-12-05T12:00:00.000Z');

const A: Ambito = { agencia: 'agencia-uno', espacio: 'ws-cafe-norte' };
const B: Ambito = { agencia: 'agencia-uno', espacio: 'ws-cafe-sur' }; // misma agencia: el competidor
const C: Ambito = { agencia: 'agencia-dos', espacio: 'ws-cafe-norte' }; // otra agencia con el mismo id de workspace

async function base() {
  const db = new PGlite();
  await aplicaMigracion(db);
  await aplicaMigracion(db);
  return { db, almacen: new AlmacenDeAnuncios(db) };
}

function loteDeConciliacion(semilla: number, margen = '0.4') {
  const v = ventasPlantadas({ semilla });
  return preparaLote({
    lectura: { tipo: 'conciliacion', accion: ACCION_PLANTADA }, export: bytes(v.insights), registro: bytes(v.registro),
    margen, baseMargen: 'sin IVA ni envío', plazoDias: 30, cargadoPor: 'laboratorio', ahora: AHORA,
  });
}

const como = <T>(db: PGlite, a: Partial<Record<'app.agencia' | 'app.espacio', string>>, rol: string, sql: string, p: unknown[] = []) =>
  enInquilino(db, a as Record<string, string>, rol, async (tx) => (await tx.query<T>(sql, p)).rows);

test('la migración se aplica dos veces y las siete tablas llevan RLS forzada (las del cerebro, desde el PRP-025; las conexiones con Meta, desde el PRP-026)', async () => {
  const { db } = await base();
  const r = await db.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(
    `select relname, relrowsecurity, relforcerowsecurity from pg_class where relname like 'gn\\_%' and relkind = 'r' order by relname`,
  );
  assert.deepEqual(r.rows.map((t) => t.relname), ['gn_conexiones', 'gn_constancias', 'gn_decisiones', 'gn_entregas', 'gn_lotes', 'gn_ordenes', 'gn_prorrogas']);
  for (const t of r.rows) assert.ok(t.relrowsecurity && t.relforcerowsecurity, t.relname);
});

test('los dos roles: sin bypass, sin DELETE ni TRUNCATE; el agente solo lee lotes, decisiones y órdenes y agrega entregas; nadie edita una entrega', async () => {
  const { db } = await base();
  const roles = await db.query<{ rolname: string; rolbypassrls: boolean; rolsuper: boolean }>(
    `select rolname, rolbypassrls, rolsuper from pg_roles where rolname in ($1, $2) order by rolname`, [ROL_ANALISIS, ROL_CARGA]);
  assert.equal(roles.rows.length, 2);
  for (const r of roles.rows) assert.deepEqual([r.rolbypassrls, r.rolsuper], [false, false], r.rolname);
  const g = await db.query<{ grantee: string; table_name: string; privilege_type: string }>(
    `select grantee, table_name, privilege_type from information_schema.role_table_grants where grantee in ($1, $2)`, [ROL_ANALISIS, ROL_CARGA]);
  const de = (rol: string) => g.rows.filter((x) => x.grantee === rol).map((x) => `${x.table_name}:${x.privilege_type}`).sort();
  assert.ok(!g.rows.some((x) => x.privilege_type === 'DELETE' || x.privilege_type === 'TRUNCATE'));
  // El agente no decide: lee las decisiones y las órdenes, y no escribe ninguna (PRP-025, O6).
  assert.deepEqual(de(ROL_ANALISIS), ['gn_decisiones:SELECT', 'gn_entregas:INSERT', 'gn_lotes:SELECT', 'gn_ordenes:SELECT']);
  assert.ok(!g.rows.some((x) => x.table_name === 'gn_entregas' && x.privilege_type === 'UPDATE'), 'una entrega no se edita');
  assert.ok(!g.rows.some((x) => x.table_name === 'gn_decisiones' && x.privilege_type === 'UPDATE'), 'una decisión no se edita');
  assert.ok(!g.rows.some((x) => x.table_name === 'gn_prorrogas' && x.privilege_type === 'UPDATE'), 'una prórroga no se edita');
  const col = await db.query<{ column_name: string }>(
    `select column_name from information_schema.column_privileges where grantee = $1 and table_name = 'gn_lotes' and privilege_type = 'UPDATE' order by column_name`, [ROL_CARGA]);
  // `vence_en` solo cambia con su prórroga en la misma transacción: lo exige el disparador (`anuncios-plazos.ts`).
  assert.deepEqual(col.rows.map((x) => x.column_name), ['base_margen', 'borrado_en', 'filas', 'llave', 'margen', 'registro', 'vence_en']);
  const orden = await db.query<{ column_name: string }>(
    `select column_name from information_schema.column_privileges where grantee = $1 and table_name = 'gn_ordenes' and privilege_type = 'UPDATE' order by column_name`, [ROL_CARGA]);
  assert.deepEqual(orden.rows.map((x) => x.column_name), ['borrado_en', 'contenido'], 'de una orden solo se vacía el contenido');
});

test('carga y lectura: el agente lee lo que devolvieron los lectores, nunca la llave; las huellas son las de los bytes', async () => {
  const { almacen } = await base();
  const v = ventasPlantadas({ semilla: 1 });
  const l = loteDeConciliacion(1);
  await almacen.carga(A, l);
  const leido = await almacen.lee(A, l.lote);
  assert.ok(leido);
  assert.deepEqual(leido.datos, JSON.parse(JSON.stringify(l.datos)));
  assert.equal(leido.margen, '0.4');
  assert.ok(!('llave' in leido));
  assert.equal(l.huellaExport, `sha256:${createHash('sha256').update(bytes(v.insights)).digest('hex')}`);
  assert.equal(l.huellaRegistro, `sha256:${createHash('sha256').update(bytes(v.registro)).digest('hex')}`);
  const otra = loteDeConciliacion(1);
  assert.equal(otra.huellaExport, l.huellaExport);
  assert.notEqual(otra.lote, l.lote, 'el id del lote es opaco, no se deriva del contenido');
  assert.notEqual(otra.huellaMargen, l.huellaMargen, 'el mismo margen con otra llave da otra huella');
  assert.equal(l.venceEn, '2027-01-04T12:00:00.000Z');
});

/** Lo que un workspace ve de otro. Vacío es lo correcto. */
async function fugas(almacen: AlmacenDeAnuncios, db: PGlite): Promise<string[]> {
  const lotes = { A: loteDeConciliacion(1), B: loteDeConciliacion(2), C: loteDeConciliacion(3) };
  await almacen.carga(A, lotes.A);
  await almacen.carga(B, lotes.B);
  await almacen.carga(C, lotes.C);
  const f: string[] = [];
  if (!(await almacen.lee(A, lotes.A.lote))) f.push('A no lee lo suyo');
  if (await almacen.lee(B, lotes.A.lote)) f.push('B (misma agencia) lee el lote de A');
  if (await almacen.lee(A, lotes.B.lote)) f.push('A lee el lote de B (misma agencia)');
  if (await almacen.lee(C, lotes.A.lote)) f.push('C (otra agencia, mismo id de workspace) lee el lote de A');
  for (const [nombre, a] of [['A', A], ['B', B], ['C', C]] as const) {
    const vistos = await como<{ huella_export: string }>(db, { 'app.agencia': a.agencia, 'app.espacio': a.espacio }, ROL_ANALISIS, 'select huella_export from gn_lotes');
    if (vistos.length !== 1) f.push(`${nombre} ve ${vistos.length} lotes`);
  }
  return f;
}

test('aislamiento en dos niveles: ningún workspace ve el de otro, tampoco el de su misma agencia (contraprueba: una política solo por agencia se detecta)', async () => {
  const sana = await base();
  assert.deepEqual(await fugas(sana.almacen, sana.db), []);
  const rota = await base();
  await rota.db.exec(`drop policy gn_lotes_analisis on gn_lotes;
    create policy gn_lotes_analisis on gn_lotes for select to growth_nova_analisis using (agencia = current_setting('app.agencia', true))`);
  const detectadas = await fugas(rota.almacen, rota.db);
  assert.ok(detectadas.some((x) => /misma agencia/.test(x)), `la política solo por agencia pasó: ${detectadas.join(' | ')}`);
});

test('sabotaje: sin app.agencia o sin app.espacio la conexión no ve nada', async () => {
  const { db, almacen } = await base();
  await almacen.carga(A, loteDeConciliacion(1));
  for (const rol of [ROL_ANALISIS, ROL_CARGA]) {
    assert.equal((await como(db, {}, rol, 'select 1 from gn_lotes')).length, 0, `${rol} sin ámbito`);
    assert.equal((await como(db, { 'app.agencia': A.agencia }, rol, 'select 1 from gn_lotes')).length, 0, `${rol} sin workspace`);
    assert.equal((await como(db, { 'app.espacio': A.espacio }, rol, 'select 1 from gn_lotes')).length, 0, `${rol} sin agencia`);
  }
});

test('sabotaje: la base rechaza una fila con la agencia o el workspace cambiados', async () => {
  const { db } = await base();
  const fila = (a: Ambito) => `insert into gn_lotes (agencia, espacio, lote, tipo, lectura, huella_export, cargado_en, cargado_por, vence_en)
    values ('${a.agencia}', '${a.espacio}', 'x', 'componentes', '{}', 'sha256:x', now(), 'p', now())`;
  const ambito = { 'app.agencia': A.agencia, 'app.espacio': A.espacio };
  await assert.rejects(como(db, ambito, ROL_CARGA, fila(C)), /row-level security/);
  await assert.rejects(como(db, ambito, ROL_CARGA, fila(B)), /row-level security/);
  assert.equal((await como(db, ambito, ROL_CARGA, fila(A))).length, 0);
});

test('sabotaje: nadie borra, el agente no escribe lotes y nadie edita una entrega', async () => {
  const { db, almacen } = await base();
  const l = loteDeConciliacion(1);
  await almacen.carga(A, l);
  const ambito = { 'app.agencia': A.agencia, 'app.espacio': A.espacio };
  const entrega = `insert into gn_entregas (agencia, espacio, entrega, skill, lote, huella_export, version, huella_codigo, huella_glosario, node, semilla, muestras, huella_resultado, cuando)
    values ('${A.agencia}', '${A.espacio}', 'e1', 'conciliacion', '${l.lote}', 'h', '0.1.0', 'h', 'h', 'v24', 1, 4000, 'h', now())`;
  await como(db, ambito, ROL_ANALISIS, entrega);
  await assert.rejects(como(db, { 'app.agencia': B.agencia, 'app.espacio': B.espacio }, ROL_ANALISIS, entrega), /row-level security/);
  for (const [rol, sql] of [
    [ROL_CARGA, 'delete from gn_lotes'], [ROL_CARGA, 'truncate gn_entregas'], [ROL_ANALISIS, 'delete from gn_lotes'],
    [ROL_ANALISIS, `update gn_lotes set margen = '0.9'`],
    [ROL_ANALISIS, `insert into gn_lotes (agencia, espacio, lote, tipo, lectura, huella_export, cargado_en, cargado_por, vence_en)
      values ('${A.agencia}', '${A.espacio}', 'y', 'componentes', '{}', 'h', now(), 'p', now())`],
    [ROL_CARGA, `update gn_entregas set huella_resultado = 'otra'`], [ROL_CARGA, `update gn_lotes set huella_export = 'otra'`], [ROL_CARGA, 'delete from gn_constancias'],
    [ROL_CARGA, `update gn_prorrogas set persona = 'otra'`], [ROL_CARGA, 'delete from gn_prorrogas'], [ROL_ANALISIS, 'select * from gn_prorrogas'],
  ] as const) {
    await assert.rejects(como(db, ambito, rol, sql), /permission denied/, `${rol}: ${sql.slice(0, 40)}`);
  }
});

test('un lote vaciado deja de existir para el agente, y no se puede marcar borrado sin vaciarlo', async () => {
  const { db, almacen } = await base();
  const l = loteDeConciliacion(1);
  await almacen.carga(A, l);
  const ambito = { 'app.agencia': A.agencia, 'app.espacio': A.espacio };
  await assert.rejects(como(db, ambito, ROL_CARGA, `update gn_lotes set borrado_en = now() where lote = $1`, [l.lote]), /gn_lotes_borrado_vacio/);
  await como(db, ambito, ROL_CARGA, `update gn_lotes set filas = null, registro = null, margen = null, base_margen = null, llave = null, borrado_en = now() where lote = $1`, [l.lote]);
  assert.equal(await almacen.lee(A, l.lote), null);
});

test('la carga se detiene con su código: RF-102, RF-104, margen (D-4), plazo (D-3), control y archivos; el mensaje no lleva datos', () => {
  const v = ventasPlantadas({ semilla: 1 });
  const base = { lectura: { tipo: 'conciliacion', accion: ACCION_PLANTADA }, export: bytes(v.insights), registro: bytes(v.registro), margen: '0.4', baseMargen: 'sin IVA', plazoDias: 30, cargadoPor: 'p', ahora: AHORA };
  const rechazo = (cambios: Record<string, unknown>, codigo: string) => assert.throws(() => preparaLote({ ...base, ...cambios } as Parameters<typeof preparaLote>[0]),
    (e: unknown) => e instanceof LoteRechazado && e.codigo === codigo && e.message === `lote rechazado: ${codigo}`, codigo);
  const mezcla = { data: v.insights.data.map((f: Record<string, unknown>, i: number) => ({ ...f, attribution_setting: i % 2 ? 'A' : 'B' })) };
  rechazo({ export: bytes(mezcla) }, 'atribucion-mezclada');
  const conNombre = { ...v.registro, ventas: v.registro.ventas.map((x: object) => ({ ...x, nombre: 'Persona Sintética' })) };
  rechazo({ registro: bytes(conNombre) }, 'registro-invalido');
  for (const margen of ['0', '1.5', '40%', '.4', undefined]) rechazo({ margen }, 'margen-invalido');
  rechazo({ baseMargen: ' ' }, 'margen-invalido');
  for (const plazoDias of [0, 2.5, undefined, 91]) rechazo({ plazoDias }, 'plazo-invalido');
  assert.equal(Date.parse(preparaLote({ ...base, plazoDias: 90 }).venceEn) - AHORA.getTime(), 90 * 86_400_000, 'contraprueba: 90 días, el máximo de D-3, sí');
  rechazo({ registro: undefined }, 'falta-archivo');
  rechazo({ export: new TextEncoder().encode('{no es json') }, 'json-invalido');
  rechazo({ lectura: { tipo: 'conciliacion', accion: ACCION_PLANTADA, margen: '0.9' } }, 'lectura-invalida');
  const ab = respuestaDePruebaAB({ semilla: 1 });
  rechazo({ lectura: { tipo: 'prueba_ab', accion: ACCION_PLANTADA, control: 'no-existe' }, export: bytes(ab), registro: undefined, margen: undefined }, 'control-inexistente');
  rechazo({ lectura: { tipo: 'componentes', dimension: 'title_asset', accion: ACCION_PLANTADA }, export: bytes(respuestaDeTitulos({ semilla: 1, entrega: 'al-azar' })), margen: undefined }, 'falta-archivo');
  try { preparaLote({ ...base, registro: bytes({ ...v.registro, hasta: v.registro.desde }) }); assert.fail('debió rechazar'); } catch (e) {
    assert.ok(e instanceof LoteRechazado && !/\d{4}-\d{2}-\d{2}/.test(e.message) && /\d{4}-\d{2}-\d{2}/.test(e.detalle), 'la fecha va en el detalle, no en el mensaje');
  }
});

test('RF-123: un campo que el lector no declara rechaza el export entero, en los tres tipos (contraprueba: sin él, carga)', () => {
  const comunes = { plazoDias: 30, cargadoPor: 'p', ahora: AHORA };
  const v = ventasPlantadas({ semilla: 1 });
  const ab = respuestaDePruebaAB({ semilla: 1 });
  const titulos = respuestaDeTitulos({ semilla: 1, entrega: 'al-azar' });
  const conReach = <T extends { data: Record<string, unknown>[] }>(r: T): T => ({ ...r, data: r.data.map((f, i) => (i === 2 ? { ...f, reach: '1234' } : f)) });
  const casos: [string, Parameters<typeof preparaLote>[0], string][] = [
    ['componentes', { ...comunes, lectura: { tipo: 'componentes', dimension: 'title_asset', accion: ACCION_PLANTADA }, export: bytes(conReach(titulos)) }, 'reach'],
    ['conciliacion', { ...comunes, lectura: { tipo: 'conciliacion', accion: ACCION_PLANTADA }, export: bytes(conReach(v.insights)), registro: bytes(v.registro), margen: '0.4', baseMargen: 'sin IVA' }, 'reach'],
    ['prueba_ab: insights', { ...comunes, lectura: { tipo: 'prueba_ab', accion: ACCION_PLANTADA }, export: bytes({ ...ab, insights: conReach(ab.insights) }) }, 'insights.reach'],
    ['prueba_ab: celdas', { ...comunes, lectura: { tipo: 'prueba_ab', accion: ACCION_PLANTADA }, export: bytes({ ...ab, celdas: { data: ab.celdas.data.map((c) => ({ ...c, status: 'ACTIVE' })) } }) }, 'celdas.status'],
    ['prueba_ab: raíz', { ...comunes, lectura: { tipo: 'prueba_ab', accion: ACCION_PLANTADA }, export: bytes({ ...ab, objetivos: [] }) }, 'objetivos'],
  ];
  for (const [que, entrada, campo] of casos) {
    assert.throws(() => preparaLote(entrada), (e: unknown) => e instanceof LoteRechazado && e.codigo === 'campo-no-declarado' && e.message === 'lote rechazado: campo-no-declarado' && e.detalle.includes(campo), que);
  }
  assert.equal(preparaLote({ ...comunes, lectura: { tipo: 'componentes', dimension: 'title_asset', accion: ACCION_PLANTADA }, export: bytes(titulos) }).datos.tipo, 'componentes', 'sin el campo de más, carga');
  assert.equal(preparaLote({ ...comunes, lectura: { tipo: 'prueba_ab', accion: ACCION_PLANTADA }, export: bytes(ab) }).datos.tipo, 'prueba_ab');
});

test('los tres tipos cargan con los lectores que ya existen', () => {
  const comunes = { plazoDias: 30, cargadoPor: 'p', ahora: AHORA };
  const t = preparaLote({ ...comunes, lectura: { tipo: 'componentes', dimension: 'title_asset', accion: ACCION_PLANTADA, ausenteEsCero: true }, export: bytes(respuestaDeTitulos({ semilla: 1, entrega: 'al-azar' })) });
  assert.equal(t.datos.tipo, 'componentes');
  const ab = preparaLote({ ...comunes, lectura: { tipo: 'prueba_ab', accion: ACCION_PLANTADA }, export: bytes(respuestaDePruebaAB({ semilla: 1 })) });
  assert.ok(ab.datos.tipo === 'prueba_ab' && Object.keys(ab.datos.porcentajes).length >= 2);
  assert.equal(ab.margen, null);
  assert.equal(loteDeConciliacion(1).datos.tipo, 'conciliacion');
});

test('GROWTH_NOVA_HOME: fuera del repo con permisos 700; dentro del repo, por enlace o sin definir, se rechaza', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'gn-hogar-'));
  try {
    const h = hogarDe(join(tmp, 'home'), REPO);
    preparaHogar(h);
    for (const d of [h.raiz, h.base, h.inquilinos, h.trazas, h.workspaces]) assert.equal(statSync(d).mode & 0o777, 0o700, d);
    assert.throws(() => hogarDe(join(REPO, 'tools', 'growth-nova', 'datos-cliente'), REPO), /dentro del repo/);
    assert.throws(() => hogarDe(REPO, REPO), /dentro del repo/);
    symlinkSync(join(REPO, 'tools'), join(tmp, 'enlace'));
    assert.throws(() => hogarDe(join(tmp, 'enlace', 'home'), REPO), /dentro del repo/);
    assert.throws(() => hogarDe(undefined, REPO), /sin definir/);
    assert.throws(() => hogarDe('  ', REPO), /sin definir/);
    // Otro repo git que no es REPO (el checkout principal visto desde un worktree): tampoco (revisor fresco).
    mkdirSync(join(tmp, 'otro-repo', '.git'), { recursive: true });
    assert.throws(() => hogarDe(join(tmp, 'otro-repo', 'datos-cliente'), REPO), /dentro de un repo git/);
    mkdirSync(join(tmp, 'wt'), { recursive: true }); // un worktree lleva `.git` como archivo
    writeFileSync(join(tmp, 'wt', '.git'), 'gitdir: /en/otra/parte\n');
    assert.throws(() => hogarDe(join(tmp, 'wt', 'home'), REPO), /dentro de un repo git/);
    assert.doesNotThrow(() => hogarDe(join(tmp, 'sin-repo', 'home'), REPO), 'fuera de todo repo, sí');
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('inquilinos reales: viven en la carpeta, nunca en el repo; un workspace no aparece con dos agencias', () => {
  const ficticio = JSON.parse(readFileSync(new URL('../datos/inquilinos/agencia-lumbre.json', import.meta.url), 'utf8')) as Record<string, unknown>;
  const real = { ...ficticio, id: 'ws-7f3a', agencia: 'ag-91c2', ficticio: false, cliente: { id: 'cl-5d0e', nombre: 'Cliente de prueba', ficticio: false } };
  const tmp = mkdtempSync(join(tmpdir(), 'gn-inq-'));
  try {
    const h = hogarDe(join(tmp, 'home'), REPO);
    preparaHogar(h);
    writeFileSync(join(h.inquilinos, 'ws-7f3a.json'), JSON.stringify(real));
    const registro = registroConReales([ficticio], leeInquilinosReales(h));
    assert.deepEqual(ambitoDe(registro.de('ws-7f3a')), { agencia: 'ag-91c2', espacio: 'ws-7f3a' });
    assert.deepEqual(ambitoDe(registro.de('agencia-lumbre')), { agencia: 'agencia-lumbre', espacio: 'agencia-lumbre' });
    assert.throws(() => registroConReales([ficticio, real], []), /real dentro del repo/);
    assert.throws(() => registroConReales([ficticio], [{ ...real, id: 'agencia-lumbre', agencia: 'otra' }]), /repetido/);
    assert.throws(() => registroConReales([ficticio], [{ ...real, agencia: undefined }]));
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('el plazo solo se alarga con su prórroga: la base rechaza cambiarlo sin constancia, acortarlo o tocar un lote borrado (fase 7)', async () => {
  const { db, almacen } = await base();
  const l = loteDeConciliacion(1);
  await almacen.carga(A, l);
  const ambito = { 'app.agencia': A.agencia, 'app.espacio': A.espacio };
  const alarga = `update gn_lotes set vence_en = vence_en + interval '30 days' where lote = $1`;
  await assert.rejects(como(db, ambito, ROL_CARGA, alarga, [l.lote]), /solo cambia con su prórroga/, 'el rol de carga, sin constancia');
  await assert.rejects(db.query(alarga, [l.lote]), /solo cambia con su prórroga/, 'el dueño de la base, tampoco');
  await assert.rejects(como(db, ambito, ROL_CARGA, `insert into gn_prorrogas (agencia, espacio, lote, vence_antes, vence_despues, huella_peticion, persona, confirmada_por, en)
    values ($1, $2, $3, $4, $5, 'sha256:x', 'p', 'q', now())`, [A.agencia, A.espacio, l.lote, l.venceEn, AHORA.toISOString()]), /gn_prorrogas_alarga/, 'una prórroga que acorta');

  const peticion = `sha256:${'a'.repeat(64)}`;
  const p = await almacen.prorroga(A, l.lote, { dias: 10, huellaPeticion: peticion, persona: 'laboratorio', confirmadaPor: 'duena', ahora: AHORA });
  assert.ok(p && p !== 'vencido' && p !== 'pasa-del-maximo');
  assert.equal(Date.parse(p.venceDespues) - Date.parse(l.venceEn), 10 * 86_400_000);
  assert.deepEqual((await almacen.vencimientos(A)).map((v) => v.venceEn), [p.venceDespues]);
  assert.deepEqual((await almacen.prorrogas(A)).map((x) => [x.venceAntes, x.venceDespues, x.huellaPeticion]), [[l.venceEn, p.venceDespues, peticion]]);
  assert.equal(await almacen.prorroga(B, l.lote, { dias: 10, huellaPeticion: peticion, persona: 'p', confirmadaPor: 'q', ahora: AHORA }), null, 'otro workspace de la agencia no lo ve');
  assert.deepEqual(await almacen.prorrogas(B), []);
  assert.equal(await almacen.prorroga(A, l.lote, { dias: 10, huellaPeticion: peticion, persona: 'p', confirmadaPor: 'q', ahora: new Date(p.venceDespues) }), 'vencido');
  // Con una prórroga válida en la tabla, el plazo solo va a la fecha que ella dice (revisor fresco, S07).
  await assert.rejects(como(db, ambito, ROL_CARGA, `update gn_lotes set vence_en = vence_en + interval '1000 days' where lote = $1`, [l.lote]), /solo cambia con su prórroga/);
  // Una prórroga fechada después del vencimiento no alarga nada: el lote ya tocaba borrarlo.
  const tarde = new Date(Date.parse(p.venceDespues) + 86_400_000).toISOString();
  const otra = new Date(Date.parse(p.venceDespues) + 30 * 86_400_000).toISOString();
  await como(db, ambito, ROL_CARGA, `insert into gn_prorrogas (agencia, espacio, lote, vence_antes, vence_despues, huella_peticion, persona, confirmada_por, en)
    values ($1, $2, $3, $4, $5, 'sha256:x', 'p', 'q', $6)`, [A.agencia, A.espacio, l.lote, p.venceDespues, otra, tarde]);
  await assert.rejects(como(db, ambito, ROL_CARGA, `update gn_lotes set vence_en = $2 where lote = $1`, [l.lote, otra]), /venció antes de su prórroga/);
  // El contenido de un lote vivo no se reescribe: solo se vacía.
  await assert.rejects(como(db, ambito, ROL_CARGA, `update gn_lotes set margen = '0.99' where lote = $1`, [l.lote]), /solo se vacía/);

  await como(db, ambito, ROL_CARGA, `update gn_lotes set filas = null, registro = null, margen = null, base_margen = null, llave = null, borrado_en = now() where lote = $1`, [l.lote]);
  assert.equal(await almacen.prorroga(A, l.lote, { dias: 10, huellaPeticion: peticion, persona: 'p', confirmadaPor: 'q', ahora: AHORA }), null);
  const despues = new Date(Date.parse(p.venceDespues) + 86_400_000).toISOString();
  await db.query(`insert into gn_prorrogas (agencia, espacio, lote, vence_antes, vence_despues, huella_peticion, persona, confirmada_por, en) values ($1, $2, $3, $4, $5, 'sha256:x', 'p', 'q', now())`,
    [A.agencia, A.espacio, l.lote, p.venceDespues, despues]);
  await assert.rejects(db.query(`update gn_lotes set vence_en = $2 where lote = $1`, [l.lote, despues]), /ya se borró/, 'ni con su prórroga, un lote borrado');
  // Un lote borrado no vuelve: ni borrado_en a null ni contenido nuevo (revisor fresco: se podía «resucitar»).
  await assert.rejects(como(db, ambito, ROL_CARGA, `update gn_lotes set borrado_en = null where lote = $1`, [l.lote]), /ya se borró: no vuelve/);
  await assert.rejects(como(db, ambito, ROL_CARGA, `update gn_lotes set filas = '[]' where lote = $1`, [l.lote]), /solo se vacía/);
});
