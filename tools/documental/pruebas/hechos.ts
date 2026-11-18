/** Hechos, cifras y guion: lo que no tiene fuente no entra (y cada sabotaje se pone rojo). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cifrasDe, textoParaVoz, verificaEstructura, verificaExpediente, verificaGuion, dominioRaiz } from '../dist/index.js';
import { expediente, guion } from './_datos.ts';

const reglas = (h: ReadonlyArray<{ regla: string }>) => h.map((x) => x.regla);

test('las cifras valen lo mismo entre idiomas y formas', () => {
  assert.deepEqual(cifrasDe('DKK 1.4 billion', 'en'), ['1400000000']);
  assert.deepEqual(cifrasDe('1400 millones de coronas', 'es'), ['1400000000']);
  assert.deepEqual(cifrasDe('1,4 mil millones', 'es'), ['1400000000']);
  assert.deepEqual(cifrasDe('1.400 empleados', 'es'), ['1400']);
  assert.deepEqual(cifrasDe('35 percent in 2004', 'en'), ['35', '2004']);
  assert.equal(textoParaVoz('perdió 1.400 millones'), 'perdió 1400 millones');
});

test('un expediente bien hecho verifica sin hallazgos', () => {
  assert.deepEqual(verificaExpediente(expediente()), []);
  assert.deepEqual(verificaGuion(guion(), expediente()), []);
});

test('SABOTAJE hecho sin fuente: se rechaza', () => {
  const x = expediente();
  const malo = { ...x, hechos: [...x.hechos, { id: 'h9', texto: 'Algo pasó en 1999.', respaldos: [], sensible: false }] };
  assert.ok(reglas(verificaExpediente(malo)).includes('hecho-sin-fuente'));
});

test('SABOTAJE fragmento que no está tal cual en la fuente: se rechaza', () => {
  const x = expediente();
  const malo = { ...x, hechos: [{ ...x.hechos[0]!, respaldos: [{ fuente: 'wiki-en', fragmento: 'In 2003 the company lost DKK 2 billion' }] }] };
  const r = reglas(verificaExpediente(malo));
  assert.ok(r.includes('fragmento-no-literal'));
  assert.ok(r.includes('cifra-sin-respaldo'), 'la cifra del hecho ya no está en su fragmento');
});

test('SABOTAJE cifra cambiada en el guion: se rechaza', () => {
  const g = guion();
  const malo = { ...g, frases: g.frases.map((f) => (f.id === 'f3' ? { ...f, texto: 'La caída fue de 1500 millones en un año.' } : f)) };
  assert.deepEqual(reglas(verificaGuion(malo, expediente())), ['cifra-sin-respaldo']);
});

test('SABOTAJE frase sin hecho y hecho inexistente', () => {
  const g = guion();
  const malo = { ...g, frases: [...g.frases, { id: 'f9', capitulo: 'c4', texto: 'Fue la mejor empresa del mundo.', hechos: [] }, { id: 'f10', capitulo: 'c4', texto: 'Y lo sabían.', hechos: ['h77'] }] };
  const r = reglas(verificaGuion(malo, expediente()));
  assert.ok(r.includes('frase-sin-hecho') && r.includes('hecho-inexistente'));
});

test('SABOTAJE lo sensible exige dos fuentes independientes y atribución', () => {
  const x = expediente();
  const dosWikis = { ...x, hechos: [{ ...x.hechos[3]!, respaldos: [x.hechos[3]!.respaldos[0]!, { fuente: 'wiki-en', fragmento: 'Sales fell 30 percent in 2004' }] }] };
  assert.equal(dominioRaiz('es.wikipedia.org'), dominioRaiz('en.wikipedia.org'));
  assert.ok(reglas(verificaExpediente(dosWikis)).includes('sensible-una-fuente'), 'dos Wikipedias no son dos fuentes');
  const g = guion();
  const sinAtribuir = { ...g, frases: g.frases.map((f) => (f.id === 'f4' ? { ...f, texto: 'La expansión mal gestionada la llevó al borde en 2004.' } : f)) };
  assert.deepEqual(reglas(verificaGuion(sinAtribuir, x)), ['sensible-sin-atribucion']);
});

test('estructura del género: prólogo, contrapunto, cierre y actos', () => {
  const g = guion();
  const r = reglas(verificaEstructura(g, [10, 400]));
  assert.ok(r.includes('actos-fuera-de-rango'), 'dos actos no alcanzan');
  const sinContra = { ...g, capitulos: g.capitulos.filter((c) => c.tipo !== 'contrapunto'), frases: g.frases.filter((f) => f.capitulo !== 'c3') };
  assert.ok(reglas(verificaEstructura(sinContra, [10, 400])).includes('sin-contrapunto'));
});

test('SABOTAJE una cifra del resumen o del título sin hecho: se rechaza', async () => {
  const { verificaTextosLibres } = await import('../dist/index.js');
  const g = guion();
  assert.deepEqual(verificaTextosLibres(g, expediente()), []);
  const malo = { ...g, resumen: 'Perdía 1000000 cada 24 horas.' };
  assert.ok(verificaTextosLibres(malo, expediente()).some((h) => h.donde === 'resumen' && h.regla === 'cifra-sin-respaldo'));
  const enPalabras = { ...g, resumen: 'Perdía un millón de dólares al día.' };
  assert.ok(verificaTextosLibres(enPalabras, expediente()).some((h) => h.regla === 'cifra-en-palabras'), 'en palabras tampoco pasa');
});

test('la reparación cita el hecho que sí tiene la cifra, y quita del resumen la oración sin respaldo', async () => {
  const { reparaGuion, verificaGuion, verificaTextosLibres } = await import('../dist/index.js');
  const g = guion();
  const conHueco = { ...g, resumen: 'Una historia de ladrillos. Ganó 9999 millones.', frases: g.frases.map((f) => (f.id === 'f2' ? { ...f, texto: 'Todo empezó en un taller en 1932 y en 2003 perdió 1400 millones.', hechos: ['h3'] } : f)) };
  assert.ok(verificaGuion(conHueco, expediente()).length > 0);
  const r = reparaGuion(conHueco, expediente());
  assert.deepEqual(verificaGuion(r, expediente()), []);
  assert.ok(r.frases.find((f) => f.id === 'f2')!.hechos.includes('h1'), 'cita el hecho que tiene 1400 millones');
  assert.equal(r.resumen, 'Una historia de ladrillos.');
  assert.deepEqual(verificaTextosLibres(r, expediente()), []);
});
