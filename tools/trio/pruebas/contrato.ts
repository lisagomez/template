/** L2: los casos válidos e inválidos de contrato.py dan el mismo resultado aquí. Los generó contrato.py. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ESTADOS, GATE_ESTADOS, VEREDICTOS, transicionValida, validarResultado, validarTarea, validarVeredicto } from '../dist/index.js';

interface Caso { funcion: 'tarea' | 'resultado' | 'veredicto'; entrada: unknown; valido: boolean; salida?: Record<string, unknown>; error?: string }
const f = JSON.parse(readFileSync(new URL('./fixtures/paridad-contrato.json', import.meta.url), 'utf8')) as {
  departamentos: string[]; estados: string[]; veredictos: string[]; gate_estados: string[];
  transiciones: { desde: string; hacia: string; valida: boolean }[]; casos: Caso[];
};

const CAMPOS = {
  tarea: ['task_id', 'departamento', 'objetivo', 'contexto', 'criterios_aceptacion', 'limites', 'observaciones', 'clasificacion'],
  resultado: ['task_id', 'departamento', 'worktree', 'diff', 'archivos', 'artefactos', 'notas'],
  veredicto: ['task_id', 'veredicto', 'gates', 'hallazgos'],
};

const opciones = { departamentos: f.departamentos };
const validador = {
  tarea: (d: unknown) => validarTarea(d, opciones) as unknown as Record<string, unknown>,
  resultado: (d: unknown) => validarResultado(d, opciones) as unknown as Record<string, unknown>,
  veredicto: (d: unknown) => validarVeredicto(d) as unknown as Record<string, unknown>,
};

test('el vocabulario es el de contrato.py', () => {
  assert.deepEqual([...ESTADOS], f.estados);
  assert.deepEqual([...VEREDICTOS], f.veredictos);
  assert.deepEqual([...GATE_ESTADOS], f.gate_estados);
});

test('las 64 transiciones dan lo mismo', () => {
  assert.equal(f.transiciones.length, 64);
  for (const t of f.transiciones) assert.equal(transicionValida(t.desde, t.hacia), t.valida, `${t.desde} → ${t.hacia}`);
});

for (const c of f.casos) {
  test(`${c.funcion}: ${c.valido ? 'válido' : `inválido (${c.error?.slice(0, 50)})`} ${JSON.stringify(c.entrada)?.slice(0, 70)}`, () => {
    if (!c.valido) { assert.throws(() => validador[c.funcion](c.entrada)); return; }
    const salida = validador[c.funcion](c.entrada);
    for (const campo of CAMPOS[c.funcion]) assert.deepEqual(salida[campo], c.salida?.[campo], campo);
  });
}

test('sin lista de departamentos vale un slug, y un departamento nuevo no toca el contrato', () => {
  const t = validarTarea({ task_id: 'x', departamento: 'landing', objetivo: 'o', criterios_aceptacion: ['c'] });
  assert.equal(t.departamento, 'landing');
  assert.throws(() => validarTarea({ task_id: 'x', departamento: 'Con Espacios', objetivo: 'o', criterios_aceptacion: ['c'] }));
});

test('lo añadido no cambia lo heredado: inquilino e intento tienen defecto', () => {
  const t = validarTarea({ task_id: 'x', objetivo: 'o', criterios_aceptacion: ['c'] });
  assert.equal(t.inquilino, null);
  assert.equal(t.intento, 1);
  assert.throws(() => validarTarea({ task_id: 'x', objetivo: 'o', criterios_aceptacion: ['c'], inquilino: '../otro' }));
});
