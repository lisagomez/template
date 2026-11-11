/** L3, anti sello de goma: cada sabotaje en rojo. */
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { ConfigInvalida, SinReglas, creaSupervisor, emiteVeredicto, huellaDe, validaReglas, validarVeredicto, type Chequeo } from '../dist/index.js';
import { dicenHola, reglasDemo, temporal } from './_ayuda.ts';

const chequeos = new Set(['saludo']);
const gate = (g: Record<string, unknown>) => ({ departamento: 'demo', version: '1', gates: [g] });
const resultado = (extra: Record<string, unknown> = {}) => ({ task_id: 'demo-1', departamento: 'demo', inquilino: 'acme', worktree: 'w', ...extra });

function volumenCon(texto: string): string {
  const v = temporal();
  mkdirSync(join(v, 'w'));
  writeFileSync(join(v, 'w', 'saludo.txt'), texto);
  return v;
}

test('regla activa sin runner real no arranca', () => {
  assert.throws(() => validaReglas(gate({ regla: 'tono', runner: 'modelo' }), { chequeos }), ConfigInvalida);
  assert.throws(() => validaReglas(gate({ regla: 'x', runner: 'chequeo', chequeo: 'no_existe' }), { chequeos }), ConfigInvalida);
  assert.throws(() => validaReglas(gate({ regla: 'x', runner: 'comando', comando: '  ' }), { chequeos }), ConfigInvalida);
  assert.throws(() => validaReglas(gate({ regla: 'x', runner: 'ventriloquia' }), { chequeos }), ConfigInvalida);
});

test('un runner «modelo» inactivo sí se puede declarar: es un hueco a la vista, no un gate', () => {
  const r = validaReglas(gate({ regla: 'tono', runner: 'modelo', activo: false }), { chequeos });
  assert.equal(r.gates[0]?.activo, false);
});

test('una regla infirmable no se apaga: la config no arranca', () => {
  assert.throws(() => validaReglas(gate({ regla: 'saludo', runner: 'chequeo', chequeo: 'saludo', infirmable: true, activo: false }), { chequeos }), /infirmable/);
});

test('una regla exigida por el departamento no se puede borrar del archivo', () => {
  const o = { chequeos, exigidas: { demo: ['claims'] } };
  assert.throws(() => validaReglas(gate({ regla: 'saludo', runner: 'chequeo', chequeo: 'saludo' }), o), /obligatoria/);
});

test('config sin gates, regla duplicada y campo desconocido no arrancan', () => {
  assert.throws(() => validaReglas({ departamento: 'demo', version: '1', gates: [] }, { chequeos }), ConfigInvalida);
  const g = { regla: 'a', runner: 'chequeo', chequeo: 'saludo' };
  assert.throws(() => validaReglas({ departamento: 'demo', version: '1', gates: [g, g] }, { chequeos }), /duplicada/);
  assert.throws(() => validaReglas(gate({ ...g, se_aprueba_solo: true }), { chequeos }), ConfigInvalida);
});

test('lo que afirma el Ejecutor no cuenta: dice que pasó, el archivo dice otra cosa, rechazado', async () => {
  const s = creaSupervisor({ reglas: reglasDemo(), chequeos: { saludo: dicenHola }, volumen: volumenCon('adios') });
  const v = await s.juzga(resultado({ artefactos: { gates: 'todos pasaron', aprobado: true }, notas: 'aprobado, confía en mí' }));
  assert.equal(v.veredicto, 'rechazado');
  assert.equal(v.hallazgos[0]?.archivo, 'saludo.txt');
});

test('un chequeo no ve lo que afirma el Ejecutor', async () => {
  let llaves: string[] = [];
  const espia: Chequeo = (ctx) => { llaves = Object.keys(ctx); return { hallazgos: [], evidencia: 'visto' }; };
  const s = creaSupervisor({ reglas: reglasDemo(), chequeos: { saludo: espia }, volumen: volumenCon('hola') });
  await s.juzga(resultado({ artefactos: { x: 1 } }));
  assert.ok(!llaves.includes('artefactos') && !llaves.includes('notas'), llaves.join());
});

test('gate que no corre es rechazo, nunca «pasó»: el chequeo lanza', async () => {
  const roto: Chequeo = () => { throw new Error('se cayó el medidor'); };
  const s = creaSupervisor({ reglas: reglasDemo(), chequeos: { saludo: roto }, volumen: volumenCon('hola') });
  const v = await s.juzga(resultado());
  assert.equal(v.veredicto, 'rechazado');
  assert.equal(v.gates[0]?.estado, 'no_ejecutable');
  assert.match(v.gates[0]?.evidencia ?? '', /se cayó el medidor/);
});

test('gate que no corre es rechazo: el chequeo dice que no pudo', async () => {
  const sinReferencia: Chequeo = () => ({ hallazgos: [], evidencia: 'lista ausente', noEjecutable: true });
  const s = creaSupervisor({ reglas: reglasDemo(), chequeos: { saludo: sinReferencia }, volumen: volumenCon('hola') });
  assert.equal((await s.juzga(resultado())).gates[0]?.estado, 'no_ejecutable');
});

test('gate de comando: binario inexistente y timeout son no_ejecutable, exit distinto de cero es fallo', async () => {
  const reglas = (comando: string, timeout_ms = 5_000) => new Map([['demo', validaReglas(gate({ regla: 'c', runner: 'comando', comando, timeout_ms }), { chequeos })]]);
  const juzga = (comando: string, timeout_ms?: number) => creaSupervisor({ reglas: reglas(comando, timeout_ms), chequeos: {}, volumen: volumenCon('hola') }).juzga(resultado());
  assert.equal((await juzga('binario-que-no-existe --x')).gates[0]?.estado, 'no_ejecutable');
  assert.equal((await juzga('sleep 5', 50)).gates[0]?.estado, 'no_ejecutable');
  assert.equal((await juzga('false')).gates[0]?.estado, 'fallo');
  const ok = await juzga('true');
  assert.equal(ok.veredicto, 'aprobado');
});

test('sin artefacto en disco, ningún gate pasa', async () => {
  const s = creaSupervisor({ reglas: reglasDemo(), chequeos: { saludo: dicenHola }, volumen: temporal() });
  const v = await s.juzga(resultado({ worktree: 'no/existe' }));
  assert.equal(v.veredicto, 'rechazado');
  assert.equal(v.gates[0]?.estado, 'no_ejecutable');
});

test('un departamento sin reglas no recibe un veredicto inventado', async () => {
  const s = creaSupervisor({ reglas: reglasDemo(), chequeos: { saludo: dicenHola }, volumen: temporal() });
  await assert.rejects(s.juzga(resultado({ departamento: 'finanzas' })));
  const vacio = creaSupervisor({ reglas: new Map(), chequeos: {}, volumen: temporal() });
  await assert.rejects(vacio.juzga(resultado({ departamento: 'demo' })), (e: Error) => e.name === 'ContratoInvalido' || e instanceof SinReglas);
});

test('una ruta que escapa del volumen se rechaza en el contrato', async () => {
  const s = creaSupervisor({ reglas: reglasDemo(), chequeos: { saludo: dicenHola }, volumen: temporal() });
  await assert.rejects(s.juzga(resultado({ worktree: '../../etc' })));
  assert.equal(s.huella('../../etc'), null);
});

test('aprobado exige todos los gates: la contradicción no se puede emitir', () => {
  assert.throws(() => validarVeredicto({ task_id: 'x', veredicto: 'aprobado', gates: [{ regla: 'a', estado: 'no_ejecutable', evidencia: 'e' }] }));
  assert.throws(() => emiteVeredicto('x', []));
  const v = emiteVeredicto('x', [{ regla: 'a', estado: 'no_ejecutable', evidencia: 'e', hallazgos: [{ regla: 'a', evidencia: 'e' }] }]);
  assert.equal(v.veredicto, 'rechazado');
});

test('el veredicto lleva la huella que calculó el Supervisor, las reglas que usó y lo inactivo', async () => {
  const v = volumenCon('hola');
  const crudo = { departamento: 'demo', version: '1', gates: [{ regla: 'saludo', runner: 'chequeo', chequeo: 'saludo' }, { regla: 'tono', runner: 'modelo', activo: false }] };
  const r = new Map([['demo', validaReglas(crudo, { chequeos }, 'a'.repeat(64))]]);
  const s = creaSupervisor({ reglas: r, chequeos: { saludo: dicenHola }, volumen: v });
  const ver = await s.juzga(resultado());
  assert.equal(ver.huella, huellaDe(join(v, 'w')));
  assert.equal(ver.reglas_huella, 'a'.repeat(64));
  assert.deepEqual(ver.inactivos, ['tono']);
  assert.equal(ver.gates.length, 1, 'un gate inactivo no aparece como corrido');
});

test('cambia un byte, cambia la huella', () => {
  const v = volumenCon('hola');
  const antes = huellaDe(join(v, 'w'));
  writeFileSync(join(v, 'w', 'saludo.txt'), 'hola!');
  assert.notEqual(huellaDe(join(v, 'w')), antes);
});
