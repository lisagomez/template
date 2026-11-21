/** Lo determinista que se adelanta al crítico: lapsos que no cuadran y reglas de estilo inyectadas. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lapsoEnAnios, lapsosQueNoCuadran, revisaEstilo, type Expediente, type RevisorDeEstilo } from '../dist/index.js';
import { revisaGuionEnCodigo } from '../dist/node/index.js';
import { expediente, guion } from './_datos.ts';

const conAnios = (): Expediente => {
  const x = expediente();
  const r = x.hechos[0]!.respaldos;
  const h = (id: string, anio: string, texto: string) => ({ id, texto, respaldos: r, anio, sensible: false });
  return { ...x, hechos: [...x.hechos, h('h32', '1932', 'El taller abrió en 1932.'), h('h49', '1949', 'En 1949 llegó el plástico.'), h('h58', '1958', 'En 1958 murió el fundador.'),
    h('h04', '2004', 'En 2004 perdió 174 millones.'), h('h09', '2009', 'En 2009 ganó 99 millones.'), h('h34', '1934', 'En 1934 adoptó el nombre.')] };
};
const f = (id: string, capitulo: string, texto: string, hechos: string[]) => ({ id, capitulo, texto, hechos });

test('lapsos escritos: número, palabra o década; lo aproximado no se cuenta', () => {
  assert.equal(lapsoEnAnios('Quince años después de aquellas huchas, llega otro salto.'), 15);
  assert.equal(lapsoEnAnios('Dos años antes, en 1960, un incendio.'), 2);
  assert.equal(lapsoEnAnios('La empresa que perdía dinero una década antes.'), 10);
  assert.equal(lapsoEnAnios('Casi diez años después volvió a crecer.'), null);
  assert.equal(lapsoEnAnios('En 2004 perdió 174 millones.'), null);
});

test('SABOTAJE los lapsos que el crítico bloqueó no cuadran; el que está bien, sí', () => {
  const x = conAnios();
  const hs = lapsosQueNoCuadran({ frases: [
    f('f1', 'c1', 'Todo empezó en un taller.', ['h32']), f('f2', 'c1', 'Quince años después llegó el plástico.', ['h49']),
    f('f3', 'c2', 'En 1958 murió el fundador.', ['h58']), f('f4', 'c2', 'Dos años antes, en 1960, un incendio lo cambió todo.', []),
    f('f5', 'c3', 'La empresa ganó 99 millones, ella que perdía dinero una década antes.', ['h09', 'h04']),
    f('f6', 'c4', 'Todo empezó en un taller.', ['h32']), f('f7', 'c4', 'Dos años después, en 1934, cambió de nombre.', ['h34']),
  ] }, x);
  assert.deepEqual(hs.map((h) => h.donde), ['f2', 'f4', 'f5']);
  assert.ok(hs.every((h) => h.regla === 'lapso-que-no-cuadra' && h.bloquea));
  const solo = lapsosQueNoCuadran({ frases: [f('f1', 'c9', 'Dos años después, en 1934, cambió de nombre.', ['h34'])] }, x);
  assert.deepEqual(solo, [], 'sin un año de referencia no hay cuenta que comprobar');
});

test('SABOTAJE el estilo se juzga con lo que dicen los hechos de cada frase; la cabecera, con todos', () => {
  const vistos: Array<[string, string]> = [];
  const revisor: RevisorDeEstilo = (t, a) => { vistos.push([t, a]); return /peor/.test(t) && !/peor/.test(a) ? { regla: 'Superlativo', palabras: ['peor'] } : null; };
  const g = { ...guion(), titulo: 'El peor año', frases: [...guion().frases, f('f9', 'c2', 'Fue el peor año de la empresa.', ['h1'])] };
  const hs = revisaEstilo(g, expediente(), revisor);
  assert.deepEqual(hs.map((h) => h.donde), ['titulo', 'f9']);
  assert.match(hs[1]!.detalle, /Superlativo: «peor» y ningún hecho citado lo dice/);
  assert.equal(vistos.find(([t]) => t.startsWith('Fue el peor'))![1], expediente().hechos[0]!.texto, 'la frase, con el texto de sus hechos');
  const conApoyo = revisaEstilo(g, { ...expediente(), hechos: expediente().hechos.map((h) => (h.id === 'h1' ? { ...h, texto: `${h.texto} Fue el peor año.` } : h)) }, revisor);
  assert.ok(!conApoyo.some((h) => h.donde === 'f9'), 'si su hecho lo dice, no se marca');
});

test('SABOTAJE el ciclo revisa los lapsos en su revisión de código (el camino que usa, no la función suelta)', () => {
  const g = { ...guion(), frases: [...guion().frases, f('f8', 'c4', 'Quince años después llegó el plástico.', ['h49']), f('f7', 'c4', 'Todo empezó en un taller.', ['h32'])] };
  const orden = { ...g, frases: [...g.frases.filter((x) => x.id !== 'f8' && x.id !== 'f7'), g.frases.find((x) => x.id === 'f7')!, g.frases.find((x) => x.id === 'f8')!] };
  assert.ok(revisaGuionEnCodigo(orden, conAnios(), 10).some((h) => h.regla === 'lapso-que-no-cuadra' && h.donde === 'f8'));
});
