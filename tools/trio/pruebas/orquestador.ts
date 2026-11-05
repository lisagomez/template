/** L5, reintento con tope: al llegar, escala; un timeout nunca se lee como «caído». */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { SIN_ESTADO_CONFIRMADO, SinEstadoConfirmado, TopeAlcanzado, type Chequeo, type Motor, type PuertoEjecutor } from '../dist/index.js';
import { TAREA, motorQueCorrige, trioEnProceso } from './_ayuda.ts';

const nueva = { objetivo: TAREA.objetivo, criterios_aceptacion: TAREA.criterios_aceptacion, departamento: 'demo', limites: { intentos_max: 3 } };

test('rechazo, corrección, aprobación y espera a la persona', async () => {
  const { orq } = trioEnProceso(motorQueCorrige);
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  const fin = await orq.lee('acme', f.task_id);
  assert.equal(fin?.estado, 'aprobada');
  assert.equal(fin?.intentos, 2);
  assert.ok(fin?.huella);
  const tipos = (await orq.traza('acme', f.task_id)).map((e) => (e.tipo === 'veredicto' ? `veredicto:${String(e.detalle.veredicto)}` : e.tipo)).filter((t) => t !== 'estado');
  assert.deepEqual(tipos, ['recibida', 'tarea', 'resultado', 'veredicto:rechazado', 'tarea', 'resultado', 'veredicto:aprobado', 'espera_persona']);
});

test('nada se concreta sin la persona: aprobado no es concretado', async () => {
  const { orq } = trioEnProceso(motorQueCorrige);
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  assert.equal((await orq.lee('acme', f.task_id))?.estado, 'aprobada');
  assert.equal(await orq.vigencia('acme', f.task_id), 'sin_aprobar');
});

test('al tope de intentos escala, y no se queda en bucle', async () => {
  let corridas = 0;
  const terco: Motor = { nombre: 'terco', async corre({ dir }) { corridas += 1; writeFileSync(join(dir, 'saludo.txt'), 'adios'); return {}; } };
  const { orq } = trioEnProceso(terco);
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  const fin = await orq.lee('acme', f.task_id);
  assert.equal(fin?.estado, 'escalada');
  assert.equal(corridas, 3);
  assert.match(fin?.motivo ?? '', /3 intentos/);
});

test('un hallazgo que pide a una persona escala sin gastar más intentos', async () => {
  let corridas = 0;
  const motor: Motor = { nombre: 'm', async corre({ dir }) { corridas += 1; writeFileSync(join(dir, 'saludo.txt'), 'hola'); return {}; } };
  const enDuda: Chequeo = () => ({ hallazgos: [{ regla: 'saludo', evidencia: 'sin regla aplicable', escalar: true }], evidencia: 'sin veredicto' });
  const { orq } = trioEnProceso(motor, {}, { saludo: enDuda });
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  assert.equal(corridas, 1);
  const fin = await orq.lee('acme', f.task_id);
  assert.equal(fin?.estado, 'escalada');
  assert.match(fin?.motivo ?? '', /sin veredicto/);
});

test('un timeout no se lee como caído: dice que no hay estado confirmado y escala', async () => {
  const mudo: PuertoEjecutor = { async encarga() {}, async estado() { throw new SinEstadoConfirmado('timeout del cliente'); } };
  const { orq } = trioEnProceso(motorQueCorrige, { ejecutor: mudo, sinEstadoMax: 2 });
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  const fin = await orq.lee('acme', f.task_id);
  assert.equal(fin?.estado, 'escalada');
  assert.match(fin?.motivo ?? '', new RegExp(SIN_ESTADO_CONFIRMADO));
  assert.doesNotMatch(fin?.motivo ?? '', /caíd|no está levantado/);
  assert.equal(fin?.intentos, 1, 'no consumió otro intento');
});

test('el plazo agotado tampoco es «caído»', async () => {
  let t = 0;
  const lento: PuertoEjecutor = { async encarga() {}, async estado() { return { estado: 'trabajando' }; } };
  const { orq } = trioEnProceso(motorQueCorrige, { ejecutor: lento, plazoMs: 10, reloj: () => { t += 5; return t; } });
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  assert.match((await orq.lee('acme', f.task_id))?.motivo ?? '', new RegExp(SIN_ESTADO_CONFIRMADO));
});

test('el Supervisor que no responde no se le cobra a la tarea', async () => {
  const b = trioEnProceso(motorQueCorrige);
  const { orq } = trioEnProceso(motorQueCorrige, {
    ejecutor: b.puertoE, sinEstadoMax: 1,
    supervisor: { async juzga() { throw new SinEstadoConfirmado('timeout'); }, async huella() { return null; } },
  });
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  const fin = await orq.lee('acme', f.task_id);
  assert.equal(fin?.estado, 'escalada');
  assert.match(fin?.motivo ?? '', new RegExp(SIN_ESTADO_CONFIRMADO));
});

test('el tope de gasto escala con su motivo', async () => {
  const sinDinero: Motor = { nombre: 's', async corre() { throw new TopeAlcanzado('tope del inquilino alcanzado'); } };
  const { orq } = trioEnProceso(sinDinero);
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  const fin = await orq.lee('acme', f.task_id);
  assert.equal(fin?.estado, 'escalada');
  assert.match(fin?.motivo ?? '', /^tope: /);
});

test('aprobación por huella: se concreta con la huella exacta y se revoca si cambia un byte', async () => {
  const { orq, volumen } = trioEnProceso(motorQueCorrige);
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  const fila = (await orq.lee('acme', f.task_id))!;
  assert.deepEqual(await orq.aprueba('acme', f.task_id, 'b'.repeat(64), 'el laboratorio'), { ok: false, motivo: 'la huella no es la que juzgó el Supervisor' });
  const r = await orq.aprueba('acme', f.task_id, fila.huella!, 'el laboratorio');
  assert.equal(r.ok, true);
  assert.equal((await orq.lee('acme', f.task_id))?.estado, 'concretada');
  assert.equal(await orq.vigencia('acme', f.task_id), 'vigente');
  writeFileSync(join(volumen, fila.resultado!.worktree, 'saludo.txt'), 'hola.');
  assert.equal(await orq.vigencia('acme', f.task_id), 'revocada');
});

test('no se aprueba un paquete que cambió después de juzgarse', async () => {
  const { orq, volumen } = trioEnProceso(motorQueCorrige);
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  const fila = (await orq.lee('acme', f.task_id))!;
  writeFileSync(join(volumen, fila.resultado!.worktree, 'extra.txt'), 'colado');
  const r = await orq.aprueba('acme', f.task_id, fila.huella!, 'el laboratorio');
  assert.equal(r.ok, false);
  assert.equal((await orq.lee('acme', f.task_id))?.estado, 'aprobada');
});

test('nadie aprueba lo que no está aprobado por el Supervisor', async () => {
  const terco: Motor = { nombre: 't', async corre({ dir }) { writeFileSync(join(dir, 'saludo.txt'), 'adios'); return {}; } };
  const { orq } = trioEnProceso(terco);
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  const r = await orq.aprueba('acme', f.task_id, 'c'.repeat(64), 'alguien');
  assert.deepEqual(r, { ok: false, motivo: 'la tarea no espera aprobación: está en escalada' });
});

test('un inquilino no ve ni aprueba lo de otro: responde igual que lo que no existe', async () => {
  const { orq } = trioEnProceso(motorQueCorrige);
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  const huella = (await orq.lee('acme', f.task_id))!.huella!;
  assert.equal(await orq.lee('otro', f.task_id), null);
  const ajena = await orq.aprueba('otro', f.task_id, huella, 'alguien');
  const inexistente = await orq.aprueba('otro', 'no-existe', huella, 'alguien');
  assert.deepEqual(ajena, inexistente);
});

test('huérfanas: lo que quedó en vuelo vuelve a la fila, y sin intentos escala', async () => {
  const { orq, almacen } = trioEnProceso(motorQueCorrige);
  const f = await orq.encarga('acme', nueva);
  await orq.quietas();
  await almacen.cambiaTarea('acme', f.task_id, { estado: 'en_revision', intentos: 1 });
  assert.deepEqual(await orq.recuperaHuerfanas(['acme']), [`${f.task_id}→recibida`]);
  await orq.quietas();
  assert.equal((await orq.lee('acme', f.task_id))?.estado, 'aprobada');
  await almacen.cambiaTarea('acme', f.task_id, { estado: 'en_ejecucion', intentos: 3 });
  assert.deepEqual(await orq.recuperaHuerfanas(['acme']), [`${f.task_id}→escalada`]);
});

test('una persona relanza o cancela lo escalado', async () => {
  const terco: Motor = { nombre: 't', async corre({ dir }) { writeFileSync(join(dir, 'saludo.txt'), 'adios'); return {}; } };
  const { orq } = trioEnProceso(terco);
  const f = await orq.encarga('acme', { ...nueva, limites: { intentos_max: 1 } });
  await orq.quietas();
  assert.equal(await orq.cancela('acme', f.task_id), true);
  assert.equal((await orq.lee('acme', f.task_id))?.estado, 'cancelada');
  assert.equal(await orq.relanza('acme', f.task_id), false);
});

test('la solicitud lleva sus tareas y su fase', async () => {
  const { orq } = trioEnProceso(motorQueCorrige);
  const v = await orq.pide('acme', 'demo', { objetivo: 'saluda' });
  await orq.quietas();
  const fin = await orq.vista('acme', v.id);
  assert.equal(fin?.tareas.length, 1);
  assert.equal(fin?.tareas[0]?.estado, 'aprobada');
  await assert.rejects(orq.pide('acme', 'sin-cargar', {}));
});
