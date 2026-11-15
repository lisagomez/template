/**
 * El tope de un gate corta al gate ENTERO (`lib/corre-gate.mjs`). Lo pide el CI del PR #305 (2026-11-15): con
 * `spawnSync` el tope mataba solo al `sh` de fuera, y lo que este habia lanzado seguia corriendo y le comia la CPU al
 * gate siguiente. Cada prueba deja anotado el pid de un nieto y comprueba que, al volver el runner, ya no existe.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { correGate } from './lib/corre-gate.mjs';

const existe = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const carpeta = () => mkdtempSync(join(tmpdir(), 'corre-gate-'));
const pidDe = (f) => Number(readFileSync(f, 'utf8').trim());
const callado = { stdio: 'ignore', gracia: 300 };

test('al vencer el tope, el nieto que seguia corriendo tambien se corta', async () => {
  const d = carpeta();
  const f = join(d, 'nieto');
  const t0 = Date.now();
  const r = await correGate({ comando: `sh -c 'sleep 60 & echo $! > "${f}"; wait'`, timeout_s: 1 }, { cwd: d, ...callado });
  assert.equal(r.estado, 'no_ejecutable');
  assert.match(r.evidencia, /^timeout tras 1s/);
  assert.equal(existe(pidDe(f)), false, 'el nieto sobrevivio al tope');
  assert.ok(Date.now() - t0 < 10_000);
  rmSync(d, { recursive: true, force: true });
});

test('un nieto que ignora SIGTERM se corta con SIGKILL pasada la gracia', async () => {
  const d = carpeta();
  const f = join(d, 'nieto');
  const r = await correGate({ comando: `sh -c "trap '' TERM; sleep 60 & echo \\$! > '${f}'; wait"`, timeout_s: 1 }, { cwd: d, ...callado });
  assert.equal(r.estado, 'no_ejecutable');
  assert.equal(existe(pidDe(f)), false, 'el nieto que ignora SIGTERM sobrevivio');
  rmSync(d, { recursive: true, force: true });
});

test('un sh que ignora SIGTERM tampoco deja colgado al runner', async () => {
  const d = carpeta();
  const t0 = Date.now();
  const r = await correGate({ comando: `trap '' TERM; sleep 60; sleep 60`, timeout_s: 1 }, { cwd: d, ...callado });
  assert.equal(r.estado, 'no_ejecutable');
  assert.ok(Date.now() - t0 < 10_000, 'el runner espero al sh que ignora SIGTERM');
  rmSync(d, { recursive: true, force: true });
});

test('lo que un gate deja vivo al terminar se corta, y se dice; el estado sigue siendo el de su salida', async () => {
  const d = carpeta();
  const f = join(d, 'nieto');
  const r = await correGate({ comando: `sleep 60 & echo $! > "${f}"; exit 0`, timeout_s: 30 }, { cwd: d, ...callado });
  assert.equal(r.estado, 'paso');
  assert.match(r.evidencia, /dejo procesos vivos y se cortaron/);
  assert.equal(existe(pidDe(f)), false);
  rmSync(d, { recursive: true, force: true });
});

test('los tres estados de siempre: exit 0 pasa, exit distinto de 0 falla, una señal no se cuenta como fallo comun', async () => {
  const d = carpeta();
  assert.deepEqual(await correGate({ comando: 'exit 0', timeout_s: 30 }, { cwd: d, ...callado }), { estado: 'paso', evidencia: 'exit 0' });
  assert.deepEqual(await correGate({ comando: 'exit 3', timeout_s: 30 }, { cwd: d, ...callado }), { estado: 'fallo', evidencia: 'exit 3' });
  const s = await correGate({ comando: 'kill -KILL $$', timeout_s: 30 }, { cwd: d, ...callado });
  assert.equal(s.estado, 'no_ejecutable');
  assert.match(s.evidencia, /cortado por SIGKILL/);
  rmSync(d, { recursive: true, force: true });
});
