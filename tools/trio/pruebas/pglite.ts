/** C7 cerrado desde el diseño: conducta y estructura. Hacen falta las dos. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { AlmacenPglite, enInquilino } from '../dist/pglite/index.js';
import { creaOrquestador, validarResultado, validarTarea, type FilaTarea } from '../dist/index.js';
import { TAREA, departamentoDemo, motorQueCorrige, trioEnProceso } from './_ayuda.ts';

const SQL = readFileSync(new URL('../migraciones/propuesta-trio.sql', import.meta.url), 'utf8');

async function base() {
  const db = new PGlite();
  await db.exec(SQL);
  await db.exec(SQL);
  return { db, almacen: new AlmacenPglite(db) };
}

const fila = (inquilino: string, task_id: string): FilaTarea => ({
  task_id, inquilino, solicitud_id: null, departamento: 'demo', estado: 'recibida', intentos: 0,
  tarea: validarTarea({ ...TAREA, task_id, inquilino }), resultado: null, veredicto: null, huella: null, motivo: null,
});

test('la migración se aplica dos veces y todas las tablas llevan RLS forzada', async () => {
  const { db } = await base();
  const r = await db.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(
    `select relname, relrowsecurity, relforcerowsecurity from pg_class where relname like 'trio\\_%' and relkind = 'r' order by relname`,
  );
  assert.equal(r.rows.length, 4);
  for (const t of r.rows) assert.ok(t.relrowsecurity && t.relforcerowsecurity, t.relname);
});

test('el rol del Orquestador no tiene bypass, ni es dueño, ni borra', async () => {
  const { db } = await base();
  const rol = await db.query<{ rolbypassrls: boolean; rolsuper: boolean }>(`select rolbypassrls, rolsuper from pg_roles where rolname = 'trio_orquestador'`);
  assert.deepEqual(rol.rows[0], { rolbypassrls: false, rolsuper: false });
  const g = await db.query<{ privilege_type: string; table_name: string }>(`select privilege_type, table_name from information_schema.role_table_grants where grantee = 'trio_orquestador'`);
  assert.ok(!g.rows.some((x) => x.privilege_type === 'DELETE' || x.privilege_type === 'TRUNCATE'));
  assert.ok(!g.rows.some((x) => x.table_name === 'trio_aprobaciones' && x.privilege_type === 'UPDATE'), 'una aprobación no se edita');
  assert.ok(!g.rows.some((x) => x.table_name === 'trio_eventos' && x.privilege_type === 'UPDATE'), 'un evento no se edita');
});

test('un inquilino no lee ni cambia lo de otro', async () => {
  const { almacen } = await base();
  await almacen.creaTarea(fila('acme', 't1'));
  assert.equal((await almacen.leeTarea('acme', 't1'))?.task_id, 't1');
  assert.equal(await almacen.leeTarea('otro', 't1'), null);
  await almacen.cambiaTarea('otro', 't1', { estado: 'cancelada' });
  assert.equal((await almacen.leeTarea('acme', 't1'))?.estado, 'recibida');
  assert.deepEqual(await almacen.eventos('otro', 't1'), []);
});

test('sabotaje: sin fijar el inquilino la conexión no ve nada', async () => {
  const { db, almacen } = await base();
  await almacen.creaTarea(fila('acme', 't1'));
  const n = await db.transaction(async (tx) => {
    await tx.exec('set local role trio_orquestador');
    return (await tx.query<{ n: number }>('select count(*)::int as n from trio_tareas')).rows[0]?.n;
  });
  assert.equal(n, 0);
});

test('sabotaje: la base rechaza escribir una fila de otro inquilino', async () => {
  const { db } = await base();
  await assert.rejects(db.transaction(async (tx) => {
    await tx.query(`select set_config('app.inquilino', 'acme', true)`);
    await tx.exec('set local role trio_orquestador');
    await tx.query(`insert into trio_tareas (inquilino, task_id, departamento, estado, tarea) values ('otro', 'x', 'demo', 'recibida', '{}')`);
  }), /row-level security/);
});

test('sabotaje: una fila no se puede borrar ni una aprobación editar', async () => {
  const { db, almacen } = await base();
  await almacen.creaTarea(fila('acme', 't1'));
  await almacen.guardaAprobacion('acme', { task_id: 't1', huella: 'h', persona: 'p', cuando: '2026-11-05T12:00:00.000Z' });
  await assert.rejects(db.transaction(async (tx) => {
    await tx.query(`select set_config('app.inquilino', 'acme', true)`);
    await tx.exec('set local role trio_orquestador');
    await tx.exec('delete from trio_tareas');
  }), /permission denied/);
  await assert.rejects(db.transaction(async (tx) => {
    await tx.query(`select set_config('app.inquilino', 'acme', true)`);
    await tx.exec('set local role trio_orquestador');
    await tx.exec(`update trio_aprobaciones set persona = 'otra'`);
  }), /permission denied/);
});

test('enInquilino: fija los ajustes y el rol solo en su transacción, y rechaza un nombre que no es identificador', async () => {
  const { db, almacen } = await base();
  await almacen.creaTarea(fila('acme', 't1'));
  const dentro = await enInquilino(db, { 'app.inquilino': 'acme' }, 'trio_orquestador', async (tx) =>
    (await tx.query<{ n: number; rol: string }>('select count(*)::int as n, current_user as rol from trio_tareas')).rows[0]);
  assert.deepEqual(dentro, { n: 1, rol: 'trio_orquestador' });
  const fuera = await db.query<{ ajuste: string | null; rol: string }>(`select current_setting('app.inquilino', true) as ajuste, current_user as rol`);
  assert.notEqual(fuera.rows[0]?.rol, 'trio_orquestador');
  assert.ok(!fuera.rows[0]?.ajuste);
  for (const [ajustes, rol] of [[{ 'app.inquilino': 'acme' }, 'trio_orquestador; drop table trio_tareas'], [{ "app.x'": 'acme' }, 'trio_orquestador'], [{}, 'app.rol']] as const) {
    await assert.rejects(enInquilino(db, ajustes, rol, async () => 0), /inválido/);
  }
  assert.equal((await almacen.leeTarea('acme', 't1'))?.task_id, 't1');
});

test('el trío corre entero sobre PGlite', async () => {
  const { almacen } = await base();
  const { puertoE, puertoS } = trioEnProceso(motorQueCorrige);
  const orq = creaOrquestador({ almacen, ejecutor: puertoE, supervisor: puertoS, departamentos: [departamentoDemo], pausaMs: 1, dormir: async () => {} });
  const v = await orq.pide('acme', 'demo', { objetivo: 'saluda' });
  await orq.quietas();
  const fin = await orq.vista('acme', v.id);
  assert.equal(fin?.tareas[0]?.estado, 'aprobada');
  const id = fin!.tareas[0]!.task_id;
  const huella = fin!.tareas[0]!.huella!;
  assert.equal((await orq.aprueba('acme', id, huella, 'el laboratorio')).ok, true);
  assert.equal(await orq.vigencia('acme', id), 'vigente');
  assert.ok((await orq.traza('acme', id)).length > 8);
  assert.deepEqual(await orq.recuperaHuerfanas(['acme', 'otro']), []);
});

test('cambiaTarea: una clave fuera de la lista blanca de columnas se ignora, nada se ejecuta con ella', async () => {
  const { almacen } = await base();
  await almacen.creaTarea(fila('acme', 't1'));
  const sabotaje = { "estado = 'cancelada'; drop table trio_tareas; --": 'x' } as unknown as Parameters<typeof almacen.cambiaTarea>[2];
  await almacen.cambiaTarea('acme', 't1', sabotaje);
  assert.equal((await almacen.leeTarea('acme', 't1'))?.estado, 'recibida');
});

test('cambiaTarea: cambia varias columnas a la vez, cada una con su propia consulta fija', async () => {
  const { almacen } = await base();
  await almacen.creaTarea(fila('acme', 't1'));
  const resultado = validarResultado({ task_id: 't1', departamento: 'demo', inquilino: 'acme', worktree: 'acme/t1/intento-1' });
  await almacen.cambiaTarea('acme', 't1', { estado: 'en_ejecucion', intentos: 2, resultado });
  const f = await almacen.leeTarea('acme', 't1');
  assert.equal(f?.estado, 'en_ejecucion');
  assert.equal(f?.intentos, 2);
  assert.deepEqual(f?.resultado, resultado);
});

test('la huérfana se recupera inquilino por inquilino, sin lectura que cruce', async () => {
  const { almacen } = await base();
  await almacen.creaTarea({ ...fila('acme', 't1'), estado: 'en_revision' });
  await almacen.creaTarea({ ...fila('otro', 't2'), estado: 'en_ejecucion' });
  assert.deepEqual((await almacen.enVuelo('acme')).map((f) => f.task_id), ['t1']);
  assert.deepEqual((await almacen.enVuelo('otro')).map((f) => f.task_id), ['t2']);
});
