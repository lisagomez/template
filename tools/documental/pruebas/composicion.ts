/** Escaleta y composición: lo que se ve sale de un hecho, nada se queda quieto y cada corte suena. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { colocaFrases, componer, midaRubrica, saneaEscaleta, srt, capitulosDeYoutube, revisaPaquete, descripcion, verificaEscaleta } from '../dist/index.js';
import { duraciones, escaleta, expediente, guion } from './_datos.ts';

const reglas = (h: ReadonlyArray<{ regla: string }>) => h.map((x) => x.regla);

test('una escaleta bien hecha verifica (salvo la variedad de una prueba corta)', () => {
  assert.deepEqual(reglas(verificaEscaleta(escaleta(), guion(), expediente())), []);
});

test('SABOTAJE cifra en pantalla sin respaldo y cita no literal: se rechazan', () => {
  const es = escaleta();
  const malo = { ...es, planos: [...es.planos, { frase: 'f3', tipo: 'cifra' as const, lamina: 'carbon' as const, hechos: ['h1'], datos: { valor: 9000, etiqueta: 'inventada' } }, { frase: 'f4', tipo: 'cita' as const, lamina: 'papel' as const, hechos: ['h4'], datos: { texto: 'they were doomed from the start' } }] };
  const r = reglas(verificaEscaleta(malo, guion(), expediente()));
  assert.ok(r.includes('cifra-en-pantalla-sin-respaldo') && r.includes('cita-no-literal'));
});

test('SABOTAJE imagen que nombra a una entidad o pide un logo o un rostro: se rechaza', () => {
  const es = escaleta();
  const x = expediente();
  const conMarca = { ...x, hechos: [...x.hechos, { id: 'h5', texto: 'Kjeld dirigió la Compañía.', respaldos: x.hechos[0]!.respaldos, sensible: false }] };
  const malo = { ...es, imagenes: { img01: 'portrait of kjeld smiling', img02: 'the company logo on a box' } };
  const r = reglas(verificaEscaleta(malo, guion(), conMarca));
  assert.ok(r.includes('imagen-nombra-entidad') && r.includes('imagen-pide-marca-o-rostro'));
});

test('el saneador cambia lo que no verifica por la ficha de su hecho, y una imagen sin archivo también', () => {
  const es = escaleta();
  const malo = { ...es, planos: [...es.planos, { frase: 'f3', tipo: 'cifra' as const, lamina: 'carbon' as const, hechos: ['h1'], datos: { valor: 9000, etiqueta: 'x' } }] };
  const limpio = saneaEscaleta(malo, guion(), expediente(), new Set());
  assert.deepEqual(reglas(verificaEscaleta(limpio, guion(), expediente())).filter((r) => r !== 'poca-variedad'), []);
  assert.equal(limpio.planos.filter((p) => p.tipo === 'imagen').length, 0, 'sin archivo aprobado, la imagen no entra');
});

test('la composición cubre todo el tiempo, ningún plano pasa de 7,5 s y cada corte tiene su golpe', () => {
  const g = guion();
  const col = colocaFrases(g, duraciones(g, 9));
  const c = componer({ guion: g, expediente: expediente(), escaleta: escaleta(), colocacion: col, palabras: [], imagenes: { img01: 'sha256:x' } });
  assert.equal(c.escenas[0]!.inicio, 0);
  c.escenas.slice(1).forEach((s, i) => assert.ok(Math.abs(s.inicio - c.escenas[i]!.fin) < 1e-6, `hueco antes de ${s.id}`));
  assert.ok(Math.abs(c.escenas[c.escenas.length - 1]!.fin - c.duracion) < 1e-6);
  assert.ok(c.escenas.every((s) => s.fin - s.inicio <= 7.5 + 1e-6));
  const golpes = new Set(c.golpes.map((x) => x.t.toFixed(3)));
  for (const s of c.escenas.slice(1)) assert.ok(golpes.has(s.inicio.toFixed(3)), `corte sin golpe en ${s.id}`);
  assert.equal(c.capitulos[0]!.inicio, 0);
  assert.ok(midaRubrica(g, c).tiposDePlano >= 6);
});

test('el paquete: capítulos con tiempos reales, todas las fuentes y la declaración de IA', () => {
  const g = guion();
  const col = colocaFrases(g, duraciones(g, 9));
  const c = componer({ guion: g, expediente: expediente(), escaleta: escaleta(), colocacion: col, palabras: [], imagenes: {} });
  const caps = capitulosDeYoutube(c);
  assert.match(caps[0]!, /^00:00 /);
  const d = descripcion(g, expediente(), c, 'Resumen.', { voz: 'piper', guion: 'm', imagenes: 'img', musica: 'síntesis' });
  assert.deepEqual(revisaPaquete('Título', d, g, expediente(), c).filter((h) => h.regla !== 'capitulo-corto'), []);
  assert.ok(reglas(revisaPaquete('Título', d.replace(/Hecho con IA:[^\n]*/, ''), g, expediente(), c)).includes('sin-declaracion-ia'));
  assert.ok(reglas(revisaPaquete('Título', d.replace('https://theguardian.com/x', ''), g, expediente(), c)).includes('fuente-ausente'));
  assert.match(srt(g, col.frases), /^1\n00:00:00,600 --> /);
});

test('la escaleta sin modelo verifica por construcción y usa la variedad del catálogo', async () => {
  const { escaletaSinModelo } = await import('../dist/index.js');
  const g = guion();
  const es = escaletaSinModelo(g, expediente(), () => 2);
  assert.deepEqual(reglas(verificaEscaleta(es, g, expediente())).filter((r) => r !== 'poca-variedad'), []);
  assert.ok(new Set(es.planos.map((p) => p.tipo)).size >= 4);
});
