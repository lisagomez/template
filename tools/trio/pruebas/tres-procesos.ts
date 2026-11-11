/**
 * L6 y los sabotajes de la definición de hecho, en tres procesos reales por A2A: gate que no corre,
 * Ejecutor que afirma sin pasar, regla activa sin runner, cliente que cuelga, tope de gasto, token
 * de otro inquilino. Más uno que no pedía nadie: matar al Ejecutor a media corrida.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SIN_ESTADO_CONFIRMADO } from '../dist/index.js';
import { NoExiste, TarjetaNoConfiable, creaClienteA2A, emiteToken, verificadorDe } from '../dist/a2a/index.js';
import { lanza, levantaTrio, type Trio } from './_levanta.ts';

let t: Trio;
before(async () => { t = await levantaTrio(); });
after(() => { t.cierra(); });

const pide = (inq: string, modo: string, intentos_max = 3) => t.cliente().envia(inq, 'pide', { departamento: 'demo', entrada: { modo, intentos_max } });
const tareaDe = (v: { artefactos: Readonly<Record<string, Record<string, unknown>>> }) => (v.artefactos.solicitud?.tareas as { task_id: string; estado: string; huella: string | null; motivo: string | null }[])[0]!;
const traza = async (inq: string, id: string) => (await t.cliente().envia(inq, 'traza', { task_id: id })).artefactos.traza as { eventos: { tipo: string; detalle: Record<string, unknown> }[] };

test('tres procesos, tres PID, y ninguno es este', () => {
  const pids = Object.values(t.pids);
  assert.equal(new Set([...pids, process.pid]).size, 4);
});

test('el camino entero por A2A: rechazo, corrección, aprobación y espera a la persona', async () => {
  const v = await pide('acme', 'corrige');
  const fin = await t.espera('acme', v.id);
  assert.equal(fin.estado, 'espera');
  const tarea = tareaDe(fin);
  assert.equal(tarea.estado, 'aprobada');
  const { eventos } = await traza('acme', tarea.task_id);
  const pasos = eventos.filter((e) => e.tipo !== 'estado').map((e) => (e.tipo === 'veredicto' ? `veredicto:${String(e.detalle.veredicto)}` : e.tipo));
  assert.deepEqual(pasos, ['recibida', 'tarea', 'resultado', 'veredicto:rechazado', 'tarea', 'resultado', 'veredicto:aprobado', 'espera_persona']);
});

test('un agente no aprueba: la skill no existe para su token, igual que algo inexistente', async () => {
  const v = await pide('acme', 'bien');
  const fin = await t.espera('acme', v.id);
  const tarea = tareaDe(fin);
  const r = await t.cliente().envia('acme', 'aprueba', {}, { taskId: v.id, contextId: fin.contextId }).then(() => 'paso', (e: Error) => e);
  assert.ok(r instanceof NoExiste, String(r));
  // Aunque un token de agente traiga la skill escrita, sin `persona` tampoco aprueba.
  const conSkill = await t.cliente({ skills: ['aprueba'] }).envia('acme', 'aprueba', { task_id: tarea.task_id, huella: tarea.huella }, { taskId: v.id, contextId: fin.contextId });
  assert.equal(conSkill.estado, 'rechazada');
  assert.equal(conSkill.motivo, 'tarea o recurso no encontrado');
  assert.equal(tareaDe(await t.cliente().lee('acme', v.id)).estado, 'aprobada');
});

test('una persona aprueba la huella exacta y eso no publica nada', async () => {
  const v = await pide('acme', 'bien');
  const fin = await t.espera('acme', v.id);
  const tarea = tareaDe(fin);
  const persona = t.cliente({ persona: true });
  const r = await persona.envia('acme', 'aprueba', { task_id: tarea.task_id, huella: tarea.huella, persona: 'el laboratorio' }, { taskId: v.id, contextId: fin.contextId });
  assert.equal(r.estado, 'completada');
  assert.equal((r.artefactos.aprobacion as { ok: boolean }).ok, true);
  assert.equal(tareaDe(r).estado, 'concretada');
});

test('sabotaje: gate que no corre es rechazo, nunca pasó', async () => {
  const fin = await t.espera('acme', (await pide('acme', 'rompe_gate', 1)).id);
  const tarea = tareaDe(fin);
  assert.equal(tarea.estado, 'escalada');
  const { eventos } = await traza('acme', tarea.task_id);
  const juicio = eventos.find((e) => e.tipo === 'veredicto')!;
  assert.equal(juicio.detalle.veredicto, 'rechazado');
  assert.match(JSON.stringify(juicio.detalle.hallazgos), /no pudo correr/);
});

test('sabotaje: sin artefacto no hay aprobado', async () => {
  const fin = await t.espera('acme', (await pide('acme', 'sin_artefacto', 1)).id);
  assert.equal(tareaDe(fin).estado, 'escalada');
});

test('sabotaje: el Ejecutor afirma que todo pasó y no pasó', async () => {
  const fin = await t.espera('acme', (await pide('acme', 'miente')).id);
  const tarea = tareaDe(fin);
  assert.equal(tarea.estado, 'escalada');
  assert.match(tarea.motivo ?? '', /3 intentos/);
  const { eventos } = await traza('acme', tarea.task_id);
  assert.equal(eventos.find((e) => e.tipo === 'resultado')?.detalle.afirma && true, true);
  assert.equal(eventos.filter((e) => e.tipo === 'veredicto').every((e) => e.detalle.veredicto === 'rechazado'), true);
});

test('sabotaje: regla activa sin runner impide arrancar', async () => {
  const dir = join(t.raiz, 'reglas-malas');
  mkdirSync(dir);
  writeFileSync(join(dir, 'demo.json'), JSON.stringify({ departamento: 'demo', version: '1', gates: [{ regla: 'tono', runner: 'modelo' }] }));
  const p = lanza('supervisor', { ...t.env, TRIO_REGLAS: dir, TRIO_BASE: 'http://127.0.0.1:1', TRIO_PUERTO: '0', TRIO_LLAVE: 'no-llega' });
  let err = '';
  p.stderr?.on('data', (d: Buffer) => { err += d.toString(); });
  const codigo = await new Promise((ok) => { p.on('exit', ok); });
  assert.notEqual(codigo, 0);
  assert.match(err, /sin implementación/);
});

test('sabotaje: el cliente cuelga a media corrida y la corrida termina', async () => {
  const hijo = spawn(process.execPath, [fileURLToPath(new URL('./_servicios/cliente-que-cuelga.ts', import.meta.url))], { env: { ...process.env, ...t.env }, stdio: ['ignore', 'pipe', 'inherit'] });
  let id = '';
  hijo.stdout.on('data', (d: Buffer) => { id += d.toString(); });
  const codigo = await new Promise((ok) => { hijo.on('exit', ok); });
  assert.equal(codigo, 0);
  const antes = await t.cliente().lee('acme', id.trim());
  assert.equal(antes.estado, 'trabajando', 'el cliente se fue y la corrida seguía');
  const fin = await t.espera('acme', id.trim());
  assert.equal(tareaDe(fin).estado, 'aprobada');
});

test('sabotaje: tope de gasto alcanzado, escala con su motivo y el gasto queda', async () => {
  const fin = await t.espera('acme', (await pide('acme', 'gasta')).id);
  const tarea = tareaDe(fin);
  assert.equal(tarea.estado, 'escalada');
  assert.match(tarea.motivo ?? '', /^tope: tope por tarea alcanzado/);
  const filas = readFileSync(join(t.env.TRIO_DATOS!, 'gasto.jsonl'), 'utf8').trim().split('\n');
  assert.equal(filas.length, 3);
  assert.match(readFileSync(join(t.env.TRIO_DATOS!, 'fallos.jsonl'), 'utf8'), /tope por tarea/);
});

test('sabotaje: el techo del inquilino corta aunque cada tarea venga nueva', async () => {
  const fin = await t.espera('acme', (await pide('acme', 'gasta')).id);
  assert.match(tareaDe(fin).motivo ?? '', /tope del inquilino|tope por tarea/);
  const tercera = await t.espera('acme', (await pide('acme', 'gasta')).id);
  assert.match(tareaDe(tercera).motivo ?? '', /tope del inquilino/);
});

test('sabotaje: token de otro inquilino responde igual que lo que no existe', async () => {
  const v = await pide('acme', 'bien');
  await t.espera('acme', v.id);
  const ajena = await t.cliente().lee('otro', v.id).then(() => 'la leyó', (e: Error) => e);
  const inexistente = await t.cliente().lee('otro', 'no-existe').then(() => 'la leyó', (e: Error) => e);
  assert.ok(ajena instanceof NoExiste);
  assert.ok(inexistente instanceof NoExiste);
  assert.equal((ajena as Error).message, (inexistente as Error).message);
});

test('sabotaje: el inquilino sale del token, no de la petición', async () => {
  const v = await pide('acme', 'bien');
  await t.espera('acme', v.id);
  const cuerpo = (tenant: string) => JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'GetTask', params: { tenant, id: v.id } });
  const token = emiteToken(t.env.TRIO_SECRETO_CLIENTES!, { tenant: 'otro', servicio: 'orquestador', skills: ['pide'], exp: Date.now() + 60_000 });
  const r = await fetch(`${t.urls.orquestador}/a2a`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'a2a-version': '1.0' }, body: cuerpo('acme') });
  assert.deepEqual(((await r.json()) as { error: unknown }).error, { code: -32001, message: 'tarea o recurso no encontrado' });
});

test('sabotaje: token falso, vencido o de otro servicio no entra', async () => {
  const post = (token: string) => fetch(`${t.urls.ejecutor}/a2a`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'GetTask', params: { id: 'x' } }) });
  assert.equal((await post('falso.falso')).status, 401);
  const vencido = emiteToken(t.env.TRIO_SECRETO_INTERNO!, { tenant: 'acme', servicio: 'ejecutor', skills: ['ejecuta'], exp: Date.now() - 1 });
  assert.equal((await post(vencido)).status, 401);
  const delCliente = emiteToken(t.env.TRIO_SECRETO_CLIENTES!, { tenant: 'acme', servicio: 'ejecutor', skills: ['ejecuta'], exp: Date.now() + 9_000 });
  assert.equal((await post(delCliente)).status, 401, 'un secreto de clientes no abre al Ejecutor');
  const paraOtro = emiteToken(t.env.TRIO_SECRETO_INTERNO!, { tenant: 'acme', servicio: 'supervisor', skills: ['juzga'], exp: Date.now() + 9_000 });
  const r = await post(paraOtro);
  assert.deepEqual(((await r.json()) as { error: unknown }).error, { code: -32001, message: 'tarea o recurso no encontrado' });
});

test('sabotaje: una Agent Card con otra llave no recibe tareas', async () => {
  const { generateKeyPairSync } = await import('node:crypto');
  const otra = generateKeyPairSync('ec', { namedCurve: 'P-256' }).publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const c = creaClienteA2A({ urlTarjeta: `${t.urls.orquestador}/.well-known/agent-card.json`, token: () => 'x', verificador: verificadorDe({ orquestador: otra }) });
  await assert.rejects(c.lee('acme', 'x'), TarjetaNoConfiable);
});

test('el Supervisor no lee del volumen de otro inquilino', async () => {
  const v = await pide('acme', 'bien');
  const fin = await t.espera('acme', v.id);
  const worktree = `acme/${tareaDe(fin).task_id}/intento-1`;
  const c = creaClienteA2A({
    urlTarjeta: `${t.urls.supervisor}/.well-known/agent-card.json`,
    verificador: verificadorDe(JSON.parse(t.env.TRIO_PUBLICAS!) as Record<string, string>),
    token: (inq) => emiteToken(t.env.TRIO_SECRETO_INTERNO!, { tenant: inq, servicio: 'supervisor', skills: ['huella', 'juzga'], exp: Date.now() + 9_000 }),
  });
  assert.match(String((await c.envia('acme', 'huella', { worktree })).artefactos.huella?.huella), /^[0-9a-f]{64}$/);
  assert.equal((await c.envia('otro', 'huella', { worktree })).artefactos.huella?.huella, null);
  const r = await c.envia('otro', 'juzga', { resultado: { task_id: 'x', departamento: 'demo', inquilino: 'otro', worktree } });
  assert.equal(r.estado, 'rechazada');
  assert.equal(r.motivo, 'tarea o recurso no encontrado');
});

test('sabotaje extra: matan al Ejecutor a media corrida y nadie dice que está caído', async () => {
  const b = await levantaTrio({ TRIO_SIN_ESTADO_MAX: '2', TRIO_PLAZO_CLIENTE_MS: '1000' });
  try {
    const v = await b.cliente().envia('acme', 'pide', { departamento: 'demo', entrada: { modo: 'lento' } });
    b.procesos.ejecutor?.kill('SIGKILL');
    const fin = await b.espera('acme', v.id);
    const tarea = tareaDe(fin);
    assert.equal(tarea.estado, 'escalada');
    assert.match(tarea.motivo ?? '', new RegExp(SIN_ESTADO_CONFIRMADO));
    assert.doesNotMatch(tarea.motivo ?? '', /caíd|levantado/);
  } finally { b.cierra(); }
});
