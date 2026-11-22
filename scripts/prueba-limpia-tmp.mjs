/**
 * `limpia:tmp` borra solo lo suelto. Cada caso es una carpeta que NO debe irse (o la que si) en una base de juguete:
 * en uso como cwd de un proceso vivo, nombrada en el entorno de otro, tocada hace poco, sin forma de mkdtemp,
 * protegida, y un symlink que apunta a una carpeta de fuera. Contraprueba: la suelta se va y el destino del symlink
 * sigue ahi.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { borra, revisa } from './lib/limpia-tmp.mjs';

const base = mkdtempSync(join(tmpdir(), 'prueba-limpia-tmp-'));
const fuera = mkdtempSync(join(tmpdir(), 'prueba-limpia-fuera-'));
const AHORA = Date.now() + 3 * 3600_000; // todo lo creado aqui tiene "3 h" de edad
const hijos = [];

const carpeta = (nombre) => {
  const d = join(base, nombre);
  mkdirSync(d);
  writeFileSync(join(d, 'dato'), 'x'.repeat(5000));
  return d;
};

/** Un proceso que vive hasta que lo matemos y avisa cuando ya arranco (antes, su cwd aun no es el suyo). */
const vivo = (opciones) => new Promise((listo) => {
  const h = spawn(process.execPath, ['-e', 'console.log("ya"); setInterval(() => {}, 1000)'], opciones);
  hijos.push(h);
  h.stdout.once('data', () => listo(h));
});

before(async () => {
  carpeta('landing-Suelt1');
  await vivo({ cwd: carpeta('landing-EnCwd1'), stdio: ['ignore', 'pipe', 'ignore'] });
  const enEntorno = carpeta('etiquetas-EnEnv1');
  await vivo({ env: { ...process.env, ETIQUETAS_DATOS: enEntorno }, stdio: ['ignore', 'pipe', 'ignore'] });
  const reciente = carpeta('trio-Recie1');
  utimesSync(join(reciente, 'dato'), new Date(AHORA - 10 * 60_000), new Date(AHORA - 10 * 60_000));
  carpeta('sin-forma');
  carpeta('claude-Proteg');
  writeFileSync(join(fuera, 'importante'), 'no se borra');
  symlinkSync(fuera, join(base, 'enlace-Simbol'));
});

after(() => {
  for (const h of hijos) h.kill();
  rmSync(base, { recursive: true, force: true });
  rmSync(fuera, { recursive: true, force: true });
});

test('solo la suelta es candidata; lo vivo, lo reciente y lo ajeno se quedan', () => {
  const r = revisa({ base, minutos: 120, ahora: AHORA });
  assert.deepEqual(r.sueltas.map((s) => s.nombre), ['landing-Suelt1']);
  assert.deepEqual(r.enUso.sort(), ['etiquetas-EnEnv1', 'landing-EnCwd1']);
  assert.deepEqual(r.recientes, ['trio-Recie1']);
  assert.equal(r.ajenas, 3, 'sin-forma, claude-Proteg y el symlink');
  assert.ok(r.sueltas[0].bytes >= 5000, 'mide lo que ocupa');
});

test('sin ahora inyectado, lo recien creado es reciente: nada es candidato', () => {
  assert.equal(revisa({ base, minutos: 120 }).sueltas.length, 0);
});

test('borra la suelta y nada mas; el destino del symlink sigue entero', () => {
  const r = revisa({ base, minutos: 120, ahora: AHORA });
  const hecho = borra(base, r.sueltas);
  assert.equal(hecho.carpetas, 1);
  assert.deepEqual(hecho.fallos, []);
  assert.ok(!existsSync(join(base, 'landing-Suelt1')));
  for (const n of ['landing-EnCwd1', 'etiquetas-EnEnv1', 'trio-Recie1', 'sin-forma', 'claude-Proteg']) {
    assert.ok(existsSync(join(base, n)), `${n} tenia que quedarse`);
  }
  assert.ok(existsSync(join(fuera, 'importante')));
});
