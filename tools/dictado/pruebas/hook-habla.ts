/**
 * El hook `Stop` de punta a punta, sin arnes (RF-42, RF-43): `scripts/habla-respuesta.sh` con el
 * JSON del arnes por stdin. Sin dictado sale 0 en menos de 100 ms y sin escribir nada; con un
 * dictado escuchando manda el primer parrafo y NO espera a que suene; apagado o desde un
 * subagente, no manda nada. El servidor es `escuchaConversacion` con un puerto libre.
 */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { escuchaConversacion } from '../dist/node/index.js';

const script = join(dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'habla-respuesta.sh');

/**
 * Sin dictado, el hook sale en su linea 8 sin leer stdin (RF-43: es lo correcto). Si ya cerro la tuberia cuando le
 * escribimos, la escritura da EPIPE: es del arnes de prueba, no del hook, y sin oyente tumbaba la suite (1 de 169 en el
 * CI de #361). Solo se tolera ese; cualquier otro error de escritura rechaza. Se resuelve cuando el hijo salio Y su
 * stdin cerro, para que el error, si llega, caiga en la prueba que lo provoco. `trasSalir` escribe cuando el hijo ya
 * salio pero node aun no lo recogio: la carrera del CI, sin azar (escribir tras `'exit'` no la da: node ya destruyo el
 * stdin y la escritura nunca llega a la tuberia).
 */
function corre(puerto: number, entrada: unknown, env: Record<string, string> = {}, trasSalir = false): Promise<{ codigo: number | null; stdout: string; ms: number }> {
  return new Promise((resuelve, rechaza) => {
    const t0 = performance.now();
    let fin: { codigo: number | null; stdout: string; ms: number } | undefined;
    let cerrado = false;
    const listo = () => { if (fin && cerrado) resuelve(fin); };
    const hijo = execFile('bash', [script], { env: { ...process.env, DICTADO_CONVERSACION_PUERTO: String(puerto), ...env } }, (_e, stdout) => { fin = { codigo: hijo.exitCode, stdout, ms: performance.now() - t0 }; listo(); });
    cerrado = !hijo.stdin;
    hijo.stdin?.on('error', (e: NodeJS.ErrnoException) => { if (e.code !== 'EPIPE') rechaza(e); });
    hijo.stdin?.on('close', () => { cerrado = true; listo(); });
    const escribe = () => hijo.stdin?.end(typeof entrada === 'string' ? entrada : JSON.stringify(entrada));
    if (trasSalir) esperaZombi(hijo.pid);
    escribe();
  });
}

/**
 * Bloquea el hilo hasta que el hijo es zombi: salio (su extremo de la tuberia ya cerro) y node, con el bucle parado, aun
 * no lo recoge. Es la ventana en la que un runner cargado deja la escritura del CI. Lee `/proc`: solo Linux.
 */
function esperaZombi(pid: number | undefined): void {
  const limite = Date.now() + 2000;
  while (Date.now() < limite) {
    const stat = readFileSync(`/proc/${pid}/stat`, 'utf8');
    if (stat.slice(stat.lastIndexOf(')') + 2).startsWith('Z')) return;
  }
  throw new Error(`el hook (pid ${pid}) no salio en 2 s`);
}

const respuesta = { session_id: 'x', hook_event_name: 'Stop', last_assistant_message: 'Listo. **Ya está** medido.\n\n- a\n- b\n\n¿Sigo?' };

/**
 * Que no arranca node se comprueba con un testigo, no con el reloj: un `node` falso primero en el PATH deja una marca si
 * alguien lo llama. El tiempo se mide en la mejor de tres corridas: con la máquina cargada (la batería entera de
 * `validate`), una sola corrida de bash midió 106 ms y puso en rojo una prueba que mide al hook, no a la máquina.
 */
test('hook: sin dictado en el puerto sale 0, sin stdout, no arranca node y en menos de 100 ms', async () => {
  const libre = await escuchaConversacion({ puerto: 0, saludo: () => 'off inactivo', alDi: async () => ({ tipo: 'cortado' }), alCalla: () => undefined });
  const puerto = libre.puerto;
  await libre.cierra();
  const testigo = mkdtempSync(join(tmpdir(), 'hook-habla-'));
  writeFileSync(join(testigo, 'node'), `#!/bin/sh\ntouch '${join(testigo, 'arranco')}'\n`);
  chmodSync(join(testigo, 'node'), 0o755);
  const corridas = [];
  for (let i = 0; i < 3; i++) corridas.push(await corre(puerto, respuesta, { PATH: `${testigo}:${process.env.PATH ?? ''}` }));
  for (const r of corridas) {
    assert.equal(r.codigo, 0);
    assert.equal(r.stdout, '');
  }
  assert.equal(existsSync(join(testigo, 'arranco')), false, 'sin dictado no se arranca node');
  const mejor = Math.min(...corridas.map((r) => r.ms));
  assert.ok(mejor < 100, `la mejor de tres: ${mejor.toFixed(0)} ms`);
});

test('hook: sin dictado no lee stdin, y escribirle cuando ya salio no tumba la prueba (el EPIPE del CI de #361)', { skip: process.platform !== 'linux' && 'necesita /proc' }, async () => {
  const libre = await escuchaConversacion({ puerto: 0, saludo: () => 'off inactivo', alDi: async () => ({ tipo: 'cortado' }), alCalla: () => undefined });
  const puerto = libre.puerto;
  await libre.cierra();
  const r = await corre(puerto, respuesta, {}, true);
  assert.equal(r.codigo, 0);
  assert.equal(r.stdout, '');
});

test('hook: con el dictado escuchando manda el primer parrafo mas la pregunta y sale antes de que termine de sonar', async () => {
  const dichos: string[] = [];
  let resuelveVoz: () => void = () => undefined;
  const s = await escuchaConversacion({
    puerto: 0,
    saludo: () => 'on escuchando',
    alDi: (t) => { dichos.push(t); return new Promise((r) => { resuelveVoz = () => r({ tipo: 'hecho', msPrimerAudio: 50, msTotal: 3000 }); }); },
    alCalla: () => undefined,
  });
  const r = await corre(s.puerto, respuesta);
  assert.equal(r.codigo, 0);
  assert.equal(r.stdout, '');
  assert.deepEqual(dichos, ['Listo. Ya está medido. ¿Sigo?']);
  assert.ok(r.ms < 1500, `salio en ${r.ms.toFixed(0)} ms sin esperar a la voz`);
  resuelveVoz();
  await s.cierra();
});

test('hook: con la conversacion apagada (o el dictado inactivo) sale en < 100 ms sin arrancar node; sin prosa o desde un subagente no manda nada; a media frase si manda', async () => {
  const dichos: string[] = [];
  const apagado = await escuchaConversacion({ puerto: 0, saludo: () => 'off escuchando', alDi: async (t) => { dichos.push(t); return { tipo: 'cortado' }; }, alCalla: () => undefined });
  const rApagado = await corre(apagado.puerto, respuesta);
  assert.equal(rApagado.codigo, 0);
  assert.ok(rApagado.ms < 100, `apagado: ${rApagado.ms.toFixed(0)} ms`);
  await apagado.cierra();
  const inactivo = await escuchaConversacion({ puerto: 0, saludo: () => 'on inactivo', alDi: async (t) => { dichos.push(t); return { tipo: 'cortado' }; }, alCalla: () => undefined });
  const rInactivo = await corre(inactivo.puerto, respuesta);
  assert.equal(rInactivo.codigo, 0);
  assert.ok(rInactivo.ms < 100, `inactivo: ${rInactivo.ms.toFixed(0)} ms`);
  await inactivo.cierra();
  const aMediaFrase = await escuchaConversacion({ puerto: 0, saludo: () => 'on transcribiendo', alDi: async (t) => { dichos.push(t); return { tipo: 'cortado' }; }, alCalla: () => undefined });
  assert.equal((await corre(aMediaFrase.puerto, respuesta)).codigo, 0);
  await aMediaFrase.cierra();
  assert.deepEqual(dichos, ['Listo. Ya está medido. ¿Sigo?'], 'transcribiendo sigue escuchando: el texto llega y RF-40 espera al cierre del turno');
  dichos.length = 0;
  const encendido = await escuchaConversacion({ puerto: 0, saludo: () => 'on escuchando', alDi: async (t) => { dichos.push(t); return { tipo: 'cortado' }; }, alCalla: () => undefined });
  assert.equal((await corre(encendido.puerto, { ...respuesta, last_assistant_message: '```\nsolo codigo\n```' })).codigo, 0);
  assert.equal((await corre(encendido.puerto, { ...respuesta, agent_id: 'sub-1' })).codigo, 0);
  assert.equal((await corre(encendido.puerto, 'esto no es json')).codigo, 0);
  await encendido.cierra();
  assert.deepEqual(dichos, []);
});
