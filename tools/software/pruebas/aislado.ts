import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { argumentosBwrap, bwrapDisponible, ejecutaAislado } from '../dist/aislado.js';
import { abreArbol, gitDelArbol } from '../dist/arbol.js';
import { repoDeJuguete, temporal } from './_ayuda.ts';

test('los argumentos: sin red ni espacios compartidos, sin la carpeta personal, entorno vacío, escribe solo en su árbol', () => {
  const a = argumentosBwrap(['node', 'x.js'], { cwd: '/arboles/t', timeoutMs: 1000, lecturas: ['/repo/node_modules'] }, '/home/alguien', '/opt/node');
  const par = (f: string, v: string) => a.some((x, i) => x === f && a[i + 1] === v);
  assert.ok(a.includes('--unshare-all') && a.includes('--clearenv') && a.includes('--die-with-parent') && a.includes('--new-session'));
  assert.ok(par('--tmpfs', '/home/alguien') && par('--tmpfs', '/tmp'));
  assert.ok(par('--bind', '/arboles/t') && par('--ro-bind', '/repo/node_modules') && par('--ro-bind', '/opt/node'));
  assert.ok(!a.includes('--share-net'));
  assert.deepEqual(a.slice(a.indexOf('--') + 1), ['node', 'x.js'], 'el comando va al final, tal cual');
  // El árbol se monta después de esconder la carpeta personal: si vive dentro de ella, igual se ve.
  assert.ok(a.indexOf('/arboles/t') > a.indexOf('/home/alguien'));
});

test('aislado de verdad: la prueba no ve la carpeta personal ni el entorno, no sale a la red y escribe solo en su árbol', { skip: bwrapDisponible() ? false : 'sin bwrap en esta máquina' }, async () => {
  const arbol = temporal('software-aislado-');
  const fuera = temporal('software-fuera-');
  process.env.SOFTWARE_SECRETO_DE_PRUEBA = 'no-debe-verse';
  writeFileSync(join(arbol, 'p.mjs'), [
    "import { existsSync, writeFileSync } from 'node:fs';",
    `const r = { casa: existsSync(${JSON.stringify(homedir())} + '/.bashrc') || existsSync(${JSON.stringify(join(homedir(), '.ssh'))}), env: process.env.SOFTWARE_SECRETO_DE_PRUEBA ?? null };`,
    "try { await fetch('https://example.com', { signal: AbortSignal.timeout(3000) }); r.red = true; } catch { r.red = false; }",
    `try { writeFileSync(${JSON.stringify(join(fuera, 'x'))}, 'x'); r.fuera = true; } catch { r.fuera = false; }`,
    "writeFileSync('dentro.txt', 'x');",
    'console.log(JSON.stringify(r));',
  ].join('\n'));
  const c = await ejecutaAislado()([process.execPath, 'p.mjs'], { cwd: arbol, timeoutMs: 30_000, lecturas: [] });
  delete process.env.SOFTWARE_SECRETO_DE_PRUEBA;
  assert.equal(c.codigo, 0, c.salida);
  assert.deepEqual(JSON.parse(c.salida.trim().split('\n').at(-1)!), { casa: false, env: null, red: false, fuera: false });
  assert.ok(existsSync(join(arbol, 'dentro.txt')), 'en su árbol sí escribe');
  assert.ok(!existsSync(join(fuera, 'x')));
});

test('un proceso que no termina se corta en su plazo y se dice vencido', { skip: bwrapDisponible() ? false : 'sin bwrap en esta máquina' }, async () => {
  const arbol = temporal('software-aislado-');
  const c = await ejecutaAislado()([process.execPath, '-e', 'setInterval(() => {}, 1000)'], { cwd: arbol, timeoutMs: 500, lecturas: [] });
  assert.equal(c.vencida, true);
  assert.equal(c.codigo, null);
});

test('git funciona dentro del aislamiento con el .git del repo de solo lectura (una prueba de plataforma lo pide)', { skip: bwrapDisponible() ? false : 'sin bwrap en esta máquina' }, async () => {
  const { repo, base } = repoDeJuguete();
  const arbol = join(temporal('software-git-'), 'arbol');
  abreArbol(repo, arbol, base);
  const g = gitDelArbol(arbol)!;
  assert.ok(g.comun.endsWith('/.git') && g.registro.startsWith(g.comun));
  const correr = (o: { lecturas: string[] }) => ejecutaAislado()(['/usr/bin/git', 'status', '--porcelain', '--', 'tools/'], { cwd: arbol, timeoutMs: 30_000, ...o });
  const sin = await correr({ lecturas: [] });
  assert.notEqual(sin.codigo, 0, 'sin el .git, git no encuentra su repo');
  const con = await correr({ lecturas: [g.comun] });
  assert.equal(con.codigo, 0, con.salida);
});
