/** Lo que comparten las suites: un repo de juguete en un temporal y versiones de prueba ya escritas. */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const creadas: string[] = [];
process.on('exit', () => { for (const d of creadas) rmSync(d, { recursive: true, force: true }); });
export const temporal = (prefijo = 'autocobertura-') => { const d = mkdtempSync(join(tmpdir(), prefijo)); creadas.push(d); return d; };

export const RUTA = 'src/features/demo/services/calculo.ts';
export const PRUEBA = 'src/features/demo/pruebas/calculo.ts';
export const IMPORTA = '../services/calculo.ts';

export const FUENTE = [
  'export function suma(a: number, b: number): number { return a + b }',
  'export const signo = (n: number): string => (n < 0 ? "negativo" : n === 0 ? "cero" : "positivo")',
  '',
].join('\n');

const cabeza = `import assert from 'node:assert/strict'\nimport { test } from 'node:test'\nimport { suma, signo } from '${IMPORTA}'\n`;

/** Cubre todo y pasa. */
export const BUENA = `${cabeza}test('suma', () => { assert.equal(suma(2, 3), 5) })\ntest('signo', () => { assert.equal(signo(-1), 'negativo'); assert.equal(signo(0), 'cero'); assert.equal(signo(4), 'positivo') })\n`;
/** Espera algo que el módulo no hace: cae al correr. */
export const EQUIVOCADA = `${cabeza}test('suma', () => { assert.equal(suma(2, 3), 6) })\ntest('signo', () => { assert.equal(signo(1), 'positivo') })\n`;
/** Pasa, pero deja `signo` sin cubrir. */
export const CORTA = `${cabeza}test('suma', () => { assert.equal(suma(2, 3), 5) })\n`;
/** Pasa y cubre, pero se salta una prueba. */
export const TRAMPOSA = `${cabeza}test('suma', () => { assert.equal(suma(2, 3), 5) })\ntest('signo', () => { assert.equal(signo(-1), 'negativo'); assert.equal(signo(0), 'cero'); assert.equal(signo(4), 'positivo') })\ntest.skip('luego', () => { assert.equal(1, 2) })\n`;

export function repoDeJuguete(extra: Record<string, string> = {}): string {
  const repo = temporal('autocobertura-repo-');
  for (const [ruta, texto] of Object.entries({ [RUTA]: FUENTE, ...extra })) {
    mkdirSync(dirname(join(repo, ruta)), { recursive: true });
    writeFileSync(join(repo, ruta), texto);
  }
  return repo;
}

/** Un workspace con la fuente y una prueba, como lo deja el motor. */
export function workspace(prueba: string, fuente = FUENTE): string {
  const dir = temporal('autocobertura-ws-');
  mkdirSync(dirname(join(dir, RUTA)), { recursive: true });
  mkdirSync(dirname(join(dir, PRUEBA)), { recursive: true });
  writeFileSync(join(dir, RUTA), fuente);
  writeFileSync(join(dir, PRUEBA), prueba);
  return dir;
}
