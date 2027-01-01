import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { huellaDe } from '../../trio/dist/index.js';
import { abreArbol, cierraArbol, git, juntaParches, leeParche, parcheDe } from '../dist/arbol.js';
import { concreta } from '../dist/concreta.js';
import { escribe, parcheCon, repoDeJuguete, temporal } from './_ayuda.ts';

test('leeParche: nuevo, modificado, borrado y binario, con las líneas que agrega; una ruta con espacio se lee entera', () => {
  const { repo, base } = repoDeJuguete();
  const p = parcheCon(repo, base, {
    'tools/demo/src/a.ts': 'export const a = (x: number): number => x + 2;\n',
    'tools/demo/src/b.ts': 'export const b = 1;\nexport const c = 2;\n',
    'tools/otra/src/x.ts': null,
    'tools/demo/logo.bin': '\u0000\u0001\u0002binario',
    'tools/demo/con espacio.md': 'hola\n',
  });
  const c = new Map(leeParche(p).map((x) => [x.ruta, x]));
  assert.equal(c.get('tools/demo/src/a.ts')?.estado, 'modificado');
  assert.deepEqual(c.get('tools/demo/src/a.ts')?.agregadas, ['export const a = (x: number): number => x + 2;']);
  assert.equal(c.get('tools/demo/src/b.ts')?.estado, 'nuevo');
  assert.equal(c.get('tools/demo/src/b.ts')?.agregadas.length, 2);
  assert.equal(c.get('tools/otra/src/x.ts')?.estado, 'borrado');
  assert.equal(c.get('tools/demo/logo.bin')?.binario, true);
  assert.ok(c.has('tools/demo/con espacio.md'), [...c.keys()].join(' | '));
});

test('el cambio se mide contra la base, no contra HEAD: un commit en el árbol no lo esconde (el hueco de Hermes)', () => {
  const { repo, base } = repoDeJuguete();
  const dir = join(temporal(), 'arbol');
  abreArbol(repo, dir, base);
  escribe(dir, { 'tools/demo/src/b.ts': 'export const b = 1;\n' });
  git(dir, ['add', '-A']);
  git(dir, ['commit', '--quiet', '-m', 'el modelo hizo commit']);
  const p = parcheDe(dir, base);
  cierraArbol(repo, dir);
  assert.deepEqual(leeParche(p).map((x) => x.ruta), ['tools/demo/src/b.ts']);
  assert.ok(!existsSync(dir), 'el árbol se quita');
});

test('juntaParches: dos ramas que traen la misma dependencia se juntan limpio; un choque de verdad lanza y lo nombra', () => {
  const { repo, base } = repoDeJuguete();
  const dep = { 'tools/demo/src/a.ts': 'export const a = (x: number): number => x + 10;\n' };
  const b = parcheCon(repo, base, { ...dep, 'tools/demo/src/b.ts': 'export const b = 1;\n' });
  const c = parcheCon(repo, base, { ...dep, 'tools/demo/src/c.ts': 'export const c = 1;\n' });
  const dir = join(temporal(), 'arbol');
  abreArbol(repo, dir, base);
  juntaParches(dir, [{ de: 'b', parche: b }, { de: 'c', parche: c }]);
  assert.deepEqual(leeParche(parcheDe(dir, base)).map((x) => x.ruta).sort(), ['tools/demo/src/a.ts', 'tools/demo/src/b.ts', 'tools/demo/src/c.ts']);
  cierraArbol(repo, dir);
  const choca = parcheCon(repo, base, { 'tools/demo/src/a.ts': 'export const a = (x: number): number => x * 3;\n' });
  const otro = join(temporal(), 'arbol');
  abreArbol(repo, otro, base);
  assert.throws(() => juntaParches(otro, [{ de: 'b', parche: b }, { de: 'choca', parche: choca }]), /conflicto al juntar choca/);
  cierraArbol(repo, otro);
});

function paquete(repo: string, base: string, archivos: Readonly<Record<string, string | null>>) {
  const dir = temporal('software-paq-');
  writeFileSync(join(dir, 'base'), `${base}\n`);
  writeFileSync(join(dir, 'cambio.patch'), parcheCon(repo, base, archivos));
  writeFileSync(join(dir, 'resumen.json'), '{}\n');
  return dir;
}

test('concreta: con la huella aprobada crea la rama con ese parche y nada más; no toca la rama actual ni hace push', () => {
  const { repo, base } = repoDeJuguete();
  const dir = paquete(repo, base, { 'tools/demo/src/b.ts': 'export const b = 1;\n', 'tools/demo/pruebas/b.ts': 'void 0;\n' });
  const h = huellaDe(dir);
  const r = concreta({ repo, paquete: dir, huella: h.slice(0, 12), juzgada: h, rama: 'software/demo-b', mensaje: 'demo: b' });
  assert.equal(git(repo, ['rev-parse', 'software/demo-b']).trim(), r.commit);
  assert.equal(git(repo, ['rev-parse', `${r.commit}^`]).trim(), base);
  assert.deepEqual(git(repo, ['diff', '--name-only', base, r.commit]).trim().split('\n').sort(), ['tools/demo/pruebas/b.ts', 'tools/demo/src/b.ts']);
  assert.equal(git(repo, ['rev-parse', 'HEAD']).trim(), base, 'la rama actual sigue donde estaba');
  assert.equal(git(repo, ['branch', '--show-current']).trim(), 'main');
  assert.equal(git(repo, ['worktree', 'list']).trim().split('\n').length, 1, 'el árbol temporal se quitó');
});

test('concreta se niega: huella que no es la juzgada, paquete que cambió, prefijo corto, rama que existe o fuera de software/', () => {
  const { repo, base } = repoDeJuguete();
  const dir = paquete(repo, base, { 'tools/demo/src/b.ts': 'export const b = 1;\n' });
  const h = huellaDe(dir);
  const pide = (x: Partial<Parameters<typeof concreta>[0]>) => () => concreta({ repo, paquete: dir, huella: h, juzgada: h, rama: 'software/x', mensaje: 'x', ...x });
  assert.throws(pide({ huella: 'a'.repeat(64) }), /no es la que juzgó/);
  assert.throws(pide({ huella: h.slice(0, 8) }), /no es la que juzgó/);
  assert.throws(pide({ rama: 'main' }), /rama no aceptada/);
  git(repo, ['branch', 'software/ya']);
  assert.throws(pide({ rama: 'software/ya' }), /ya existe/);
  writeFileSync(join(dir, 'cambio.patch'), `${readFileSync(join(dir, 'cambio.patch'), 'utf8')}\n`);
  assert.throws(pide({}), /cambió después de juzgarse/);
  assert.equal(git(repo, ['branch', '--list', 'software/x']).trim(), '', 'ninguna rama a medias');
});
