import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analiza, exportacionesDe, importacionesDe, rutaDePrueba, rutaValida } from '../dist/index.js';

test('analiza: un módulo sin dependencias es elegible, con su prueba al lado de services/', () => {
  const m = analiza('src/features/auth/services/destino.ts', "export const A = 1\nexport function b() {}\nexport async function c() {}\nexport class D {}\nexport type T = string\nexport interface I {}\n");
  assert.equal(m.elegible, true);
  assert.equal(m.motivo, null);
  assert.deepEqual(m.exportaciones, ['A', 'D', 'b', 'c']);
  assert.equal(m.prueba, 'src/features/auth/pruebas/destino.ts');
  assert.equal(m.importa, '../services/destino.ts');
  assert.match(m.sha256, /^[0-9a-f]{64}$/);
});

test("analiza: 'use server' y los imports ajenos piden dobles y se dice por qué", () => {
  const servidor = analiza('src/features/auth/services/acciones.ts', "'use server';\nimport { z } from 'zod';\nexport async function entrar() {}\n");
  assert.equal(servidor.elegible, false);
  assert.match(servidor.motivo ?? '', /use server/);
  const ajeno = analiza('src/x/services/y.ts', "import { createClient } from '@/lib/supabase/server'\nexport const y = 1\n");
  assert.match(ajeno.motivo ?? '', /@\/lib\/supabase\/server/);
  assert.match(analiza('src/x/services/z.ts', 'const z = 1\n').motivo ?? '', /no exporta/);
});

test('importacionesDe: las de solo tipos no cuentan; node: sí aparece', () => {
  assert.deepEqual(importacionesDe("import type { A } from 'zod'\nimport { join } from 'node:path'\nexport { b } from './b.ts'\n"), ['./b.ts', 'node:path']);
  assert.equal(analiza('src/x/services/w.ts', "import type { A } from 'zod'\nimport { join } from 'node:path'\nexport const w = join\n").elegible, true);
});

test('exportacionesDe: listas con alias, sin los tipos', () => {
  assert.deepEqual(exportacionesDe('const a = 1, b = 2\nexport { a, b as be, type C }\n'), ['a', 'be']);
});

test('rutaValida: relativa, sin «..», con extensión de código', () => {
  for (const r of ['src/a.ts', 'src/(main)/x.mjs', 'tools/x/src/y.js']) assert.equal(rutaValida(r), true, r);
  for (const r of ['/etc/passwd.ts', '../x.ts', 'src/../../x.ts', 'src/a.tsx', 'src/a.json', 'src/a b.ts']) assert.equal(rutaValida(r), false, r);
  assert.throws(() => analiza('../fuera.ts', ''), /ruta inválida/);
});

test('rutaDePrueba: hermana de la carpeta del módulo, mismo nombre', () => {
  assert.equal(rutaDePrueba('src/features/historial/services/busqueda.ts'), 'src/features/historial/pruebas/busqueda.ts');
  assert.equal(rutaDePrueba('lib/util.mjs'), 'pruebas/util.mjs');
});
