/** L8, el enjambre: un plan corre por dependencias, con tope de concurrencia, presupuesto y política ante un fallo. */
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  AlmacenMemoria, LibroDeGasto, creaEjecutor, creaOrquestador, creaSupervisor, gastoDeTareas, grupoDeEjecutores,
  type Departamento, type Motor, type PlanPedido, type PuertoSupervisor, type ResumenEnjambre, type SubTareaNueva,
} from '../dist/index.js';
import { TOPES, dicenHola, motorQueCorrige, reglasDemo, temporal } from './_ayuda.ts';

const dormir = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });

const sub = (task_id: string, depende_de: string[] = [], intentos_max = 3): SubTareaNueva => ({
  task_id, depende_de, objetivo: `hacer ${task_id}`, criterios_aceptacion: ['dice hola'], limites: { intentos_max, clase: 'busqueda-y-exploracion' },
});

/** Un departamento que pide un plan y, al cerrarse, queda `lista` o `escalada` con el resumen que recibió. */
function deptoConPlan(plan: Partial<PlanPedido>, datos: Record<string, unknown> = { pregunta: 'x' }) {
  const vistos: Record<string, unknown>[] = [];
  const d: Departamento = {
    nombre: 'demo',
    async avanza(_s, entrada) {
      vistos.push(entrada);
      if (vistos.length === 1) return { tipo: 'plan', fase: 'repartiendo', datos, plan: { presupuesto_usd: 5, sub_tareas: [], ...plan } as PlanPedido };
      const e = entrada.enjambre as ResumenEnjambre | undefined;
      return { tipo: 'pregunta', fase: e?.estado === 'completo' ? 'lista' : 'escalada', pregunta: 'listo', datos: { pregunta: 'x' } };
    },
  };
  return { d, vistos };
}

/** Un motor que escribe «hola», salvo para los ids de `falla`, y anota en qué orden arrancó cada tarea. */
function motorQueAnota(falla: Set<string> = new Set()) {
  const arranques: string[] = [];
  const contextos = new Map<string, Record<string, unknown>>();
  const motor: Motor = {
    nombre: 'anota',
    async corre({ tarea, dir }) {
      arranques.push(tarea.task_id);
      contextos.set(tarea.task_id, tarea.contexto);
      writeFileSync(join(dir, 'saludo.txt'), falla.has(tarea.task_id) ? 'adios' : 'hola');
      return {};
    },
  };
  return { motor, arranques, contextos, falla };
}

interface Opciones {
  readonly ejecutores?: number;
  /** `null`: el Orquestador sin lector de gasto. */
  readonly gasto?: ((inq: string, ids: readonly string[]) => Promise<number>) | null;
}

/** Un trío en proceso con varios Ejecutores tras un puerto y el lector del presupuesto sobre su libro. */
function trioPlan(motor: Motor, d: Departamento, o: Opciones = {}) {
  const raiz = temporal();
  const volumen = join(raiz, 'volumen');
  mkdirSync(volumen);
  const libro = new LibroDeGasto(join(raiz, 'gasto.jsonl'));
  const ejecutores = Array.from({ length: o.ejecutores ?? 1 }, (_, i) => creaEjecutor({ motor, volumen, datos: join(raiz, `e${i}`), libro, topes: TOPES, dormir: async () => {} }));
  const supervisor = creaSupervisor({ reglas: reglasDemo(), chequeos: { saludo: dicenHola }, volumen });
  const puertoS: PuertoSupervisor = { async juzga(_i, r) { return supervisor.juzga(r); }, async huella(_i, w) { return supervisor.huella(w); } };
  const gasto = o.gasto === null ? {} : { gasto: o.gasto ?? gastoDeTareas(libro, TOPES.supuestoSinDatoUsd) };
  const orq = creaOrquestador({ almacen: new AlmacenMemoria(), ejecutor: grupoDeEjecutores(ejecutores), supervisor: puertoS, departamentos: [d], pausaMs: 1, dormir, ...gasto });
  return { orq, libro };
}

test('el plan corre por dependencias, cierra completo y el departamento decide el paso siguiente', async () => {
  const { d, vistos } = deptoConPlan({ sub_tareas: [sub('c', ['a', 'b']), sub('a'), sub('b')] });
  const { orq } = trioPlan(motorQueCorrige, d);
  const v0 = await orq.pide('acme', 'demo', {});
  assert.equal(v0.fase, 'repartiendo');
  assert.deepEqual(v0.enjambre?.orden, ['a', 'b', 'c']);
  await orq.quietas();
  const v = await orq.vista('acme', v0.id);
  assert.equal(v?.fase, 'lista');
  assert.deepEqual(v?.tareas.map((x) => [x.task_id, x.estado, x.intentos]), [['a', 'aprobada', 2], ['b', 'aprobada', 2], ['c', 'aprobada', 2]]);
  const cierre = vistos[1]?.enjambre as ResumenEnjambre;
  assert.equal(cierre.estado, 'completo');
  assert.deepEqual(cierre.aprobadas, ['a', 'b', 'c']);
  assert.equal(vistos.length, 2, 'el departamento avanzó al pedir y al cerrar, nada más');
});

test('una dependiente nunca arranca antes que sus dependencias, y recibe dónde quedó lo aprobado', async () => {
  const { d } = deptoConPlan({ sub_tareas: [sub('c', ['a', 'b']), sub('a'), sub('b')] });
  const m = motorQueAnota();
  const { orq } = trioPlan(m.motor, d, { ejecutores: 3 });
  await orq.pide('acme', 'demo', {});
  await orq.quietas();
  assert.equal(m.arranques.at(-1), 'c');
  assert.deepEqual(m.contextos.get('c')?.dependencias, {
    a: { estado: 'aprobada', worktree: 'acme/a/intento-1' }, b: { estado: 'aprobada', worktree: 'acme/b/intento-1' },
  });
  assert.equal(m.contextos.get('a')?.dependencias, undefined, 'sin dependencias no hay clave');
});

function motorLento() {
  let actual = 0;
  let maximo = 0;
  const motor: Motor = {
    nombre: 'lento',
    async corre({ dir }) {
      actual += 1;
      maximo = Math.max(maximo, actual);
      await dormir(15);
      writeFileSync(join(dir, 'saludo.txt'), 'hola');
      actual -= 1;
      return {};
    },
  };
  return { motor, maximo: () => maximo };
}

test('fan_out_max acota cuántas sub-tareas vuelan a la vez, aunque haya Ejecutores libres', async () => {
  for (const [fan, esperado] of [[2, 2], [4, 4]] as const) {
    const m = motorLento();
    const { d } = deptoConPlan({ fan_out_max: fan, sub_tareas: ['a', 'b', 'c', 'd', 'e'].map((x) => sub(x)) });
    const { orq } = trioPlan(m.motor, d, { ejecutores: 4 });
    const v = await orq.pide('acme', 'demo', {});
    await orq.quietas();
    assert.equal(m.maximo(), esperado, `fan_out_max ${fan}`);
    assert.equal((await orq.vista('acme', v.id))?.fase, 'lista');
  }
});

test('detiene: una sub-tarea que no pasa cierra el plan escalado y no lanza las que dependen de ella', async () => {
  const { d, vistos } = deptoConPlan({ sub_tareas: [sub('a', [], 1), sub('b'), sub('c', ['a'])] });
  const m = motorQueAnota(new Set(['a']));
  const { orq } = trioPlan(m.motor, d, { ejecutores: 2 });
  const v0 = await orq.pide('acme', 'demo', {});
  await orq.quietas();
  const v = await orq.vista('acme', v0.id);
  assert.equal(v?.fase, 'escalada');
  assert.ok(!m.arranques.includes('c'), 'c nunca arrancó');
  assert.deepEqual(v?.tareas.map((x) => x.task_id).sort(), ['a', 'b']);
  const cierre = vistos[1]?.enjambre as ResumenEnjambre;
  assert.equal(cierre.estado, 'escalado');
  assert.match(cierre.motivo ?? '', /sin pasar el Supervisor: a/);
  assert.deepEqual(cierre.pendientes, ['c']);
});

test('sigue: la dependiente corre con lo que haya, y el plan cierra completo diciendo qué no pasó', async () => {
  const { d, vistos } = deptoConPlan({ si_falla: 'sigue', sub_tareas: [sub('a', [], 1), sub('b'), sub('c', ['a', 'b'])] });
  const m = motorQueAnota(new Set(['a']));
  const { orq } = trioPlan(m.motor, d);
  await orq.pide('acme', 'demo', {});
  await orq.quietas();
  assert.deepEqual(m.contextos.get('c')?.dependencias, {
    a: { estado: 'escalada', worktree: null }, b: { estado: 'aprobada', worktree: 'acme/b/intento-1' },
  });
  const cierre = vistos[1]?.enjambre as ResumenEnjambre;
  assert.equal(cierre.estado, 'completo');
  assert.deepEqual(cierre.fallidas, ['a']);
  assert.match(cierre.motivo ?? '', /no pasaron.*: a/);
});

test('el presupuesto agotado no lanza nada más, y lo ya gastado cuenta con su supuesto', async () => {
  const { d, vistos } = deptoConPlan({ fan_out_max: 1, presupuesto_usd: 0.5, sub_tareas: [sub('a'), sub('b')] });
  const caro: Motor = {
    nombre: 'caro',
    async corre({ dir, medidor }) {
      medidor.antes();
      medidor.anota({ clase: 'x', modelo: 'm', uso: null, costoUsd: null });
      writeFileSync(join(dir, 'saludo.txt'), 'hola');
      return {};
    },
  };
  const { orq } = trioPlan(caro, d);
  const v0 = await orq.pide('acme', 'demo', {});
  await orq.quietas();
  // Una fila sin costo cuenta 0,05 (el supuesto): a mitad del plan aún hay margen; se cortaría al llegar a 0,5.
  assert.equal((await orq.vista('acme', v0.id))?.fase, 'lista');

  const { d: d2, vistos: v2 } = deptoConPlan({ fan_out_max: 1, presupuesto_usd: 0.01, sub_tareas: [sub('a'), sub('b')] });
  const t2 = trioPlan(caro, d2);
  const w0 = await t2.orq.pide('acme', 'demo', {});
  await t2.orq.quietas();
  const w = await t2.orq.vista('acme', w0.id);
  assert.deepEqual(w?.tareas.map((x) => x.task_id), ['a'], 'b nunca se lanzó');
  const cierre = v2[1]?.enjambre as ResumenEnjambre;
  assert.equal(cierre.estado, 'escalado');
  assert.match(cierre.motivo ?? '', /presupuesto agotado \(US\$0\.0500 de US\$0\.0100\)/);
  assert.equal(vistos.length, 2);
});

test('un gasto que no se puede leer no deja lanzar nada', async () => {
  const { d, vistos } = deptoConPlan({ sub_tareas: [sub('a')] });
  const m = motorQueAnota();
  const { orq } = trioPlan(m.motor, d, { gasto: async () => { throw new Error('el libro no está'); } });
  await orq.pide('acme', 'demo', {});
  await orq.quietas();
  assert.deepEqual(m.arranques, []);
  assert.match((vistos[1]?.enjambre as ResumenEnjambre).motivo ?? '', /no se pudo leer el gasto: el libro no está/);
});

test('un plan sin presupuesto, sin clase, con ciclo o sin lector de gasto no arranca', async () => {
  const sinClase = { ...sub('a'), limites: { intentos_max: 1 } };
  const casos: [Partial<PlanPedido>, Opciones, RegExp][] = [
    [{ presupuesto_usd: 0, sub_tareas: [sub('a')] }, {}, /presupuesto_usd/],
    [{ presupuesto_usd: undefined as unknown as number, sub_tareas: [sub('a')] }, {}, /sin presupuesto no arranca/],
    [{ sub_tareas: [sinClase] }, {}, /no declara limites\.clase/],
    [{ sub_tareas: [sub('a', ['b']), sub('b', ['a'])] }, {}, /ciclo/],
    [{ fan_out_max: 0, sub_tareas: [sub('a')] }, {}, /fan_out_max/],
    [{ si_falla: 'a veces' as 'sigue', sub_tareas: [sub('a')] }, {}, /si_falla/],
    [{ sub_tareas: [sub('a')] }, { gasto: null }, /no sabe leer el gasto/],
  ];
  for (const [plan, o, motivo] of casos) {
    const { d } = deptoConPlan(plan);
    const m = motorQueAnota();
    const { orq } = trioPlan(m.motor, d, o);
    const v = await orq.pide('acme', 'demo', {});
    await orq.quietas();
    assert.equal(v.fase, 'rechazada', String(motivo));
    assert.match(v.rechazo ?? '', motivo);
    assert.deepEqual(m.arranques, []);
  }
});

test('una sub-tarea cuyo id ya existe en el inquilino no arranca: no pisa la fila de otra', async () => {
  const { d } = deptoConPlan({ sub_tareas: [sub('a')] });
  const m = motorQueAnota();
  const { orq } = trioPlan(m.motor, d);
  await orq.encarga('acme', { task_id: 'a', departamento: 'demo', objetivo: 'otra', criterios_aceptacion: ['dice hola'] });
  await orq.quietas();
  const v = await orq.pide('acme', 'demo', {});
  assert.match(v.rechazo ?? '', /la sub-tarea a ya existe/);
  assert.equal((await orq.lee('acme', 'a'))?.tarea.objetivo, 'otra');
});

test('mientras el plan corre, responder no hace avanzar al departamento; y no puede escribir el enjambre', async () => {
  let suelta: () => void = () => {};
  const puerta = new Promise<void>((r) => { suelta = r; });
  const retenido: Motor = { nombre: 'retenido', async corre({ dir }) { await puerta; writeFileSync(join(dir, 'saludo.txt'), 'hola'); return {}; } };
  const { d, vistos } = deptoConPlan({ sub_tareas: [sub('a')] }, { pregunta: 'x', enjambre: 'falsificado' });
  const { orq } = trioPlan(retenido, d);
  const v0 = await orq.pide('acme', 'demo', {});
  assert.equal(v0.enjambre?.estado, 'corriendo', 'el enjambre es el del Orquestador, no el que escribió el departamento');
  const v1 = await orq.responde('acme', v0.id, { otra: 'cosa' });
  assert.equal(v1?.fase, 'repartiendo');
  assert.equal(vistos.length, 1);
  suelta();
  await orq.quietas();
  assert.equal(vistos.length, 2);
  assert.equal((await orq.vista('acme', v0.id))?.fase, 'lista');
});

test('reanuda: una persona relanza la sub-tarea escalada y el plan sigue hasta el final', async () => {
  const { d } = deptoConPlan({ sub_tareas: [sub('a', [], 1), sub('c', ['a'])] });
  const m = motorQueAnota(new Set(['a']));
  const { orq } = trioPlan(m.motor, d);
  const v0 = await orq.pide('acme', 'demo', {});
  await orq.quietas();
  assert.equal((await orq.vista('acme', v0.id))?.enjambre?.estado, 'escalado');
  m.falla.delete('a');
  assert.equal(await orq.relanza('acme', 'a'), true);
  await orq.reanuda('acme', v0.id);
  await orq.quietas();
  const v = await orq.vista('acme', v0.id);
  assert.equal(v?.enjambre?.estado, 'completo');
  assert.deepEqual(v?.tareas.map((x) => [x.task_id, x.estado]), [['a', 'aprobada'], ['c', 'aprobada']]);
});

test('el lector del gasto solo suma las tareas pedidas del inquilino, y un hueco cuenta con el supuesto', async () => {
  const libro = new LibroDeGasto(join(temporal(), 'gasto.jsonl'));
  const fila = { cuando: new Date(0).toISOString(), intento: 1, clase: 'x', modelo: 'm', uso: null, costoProveedorUsd: null };
  libro.anota({ ...fila, inquilino: 'acme', task_id: 'a', costoUsd: 0.25 });
  libro.anota({ ...fila, inquilino: 'acme', task_id: 'b', costoUsd: null });
  libro.anota({ ...fila, inquilino: 'otra', task_id: 'a', costoUsd: 9 });
  libro.anota({ ...fila, inquilino: 'acme', task_id: 'z', costoUsd: 9 });
  assert.equal(await gastoDeTareas(libro, 0.05)('acme', ['a', 'b']), 0.3);
});
