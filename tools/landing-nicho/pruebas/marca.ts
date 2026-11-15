/**
 * La marca completa (spec 016, fase 3 del PRP-015): qué fondos deja leer cada marca y que el editor ofrezca solo esos
 * (a una persona o a un agente, por el mismo parche); la escala de espacios propia, que sin declararse deja la hoja
 * igual byte por byte; y cómo compara `lo_prohibido` las palabras, con sus variantes y sin cazar de más.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Landing } from '../dist/almacen/index.js';
import { catalogoPara, edita, revisaAjustes, versionInicial, vistaEditor } from '../dist/editor/index.js';
import { cssDeEspacios, hojaDeEstilo, legibilidad, type MarcaResuelta } from '../dist/index.js';
import { vetadasEn } from '../dist/chequeos/index.js';
import { especificacion, inquilinos, marcaDe } from './_ayuda.ts';

const faro = () => marcaDe(inquilinos.get('faro-textil')!);

test('cada marca dice qué fondos dejan leer su texto; el sutil de Faro Textil no llega a 4,5:1 (RF-32)', () => {
  const l = legibilidad(faro());
  assert.deepEqual(l.map((x) => [x.fondo, x.legible]), [['base', true], ['superficie', true], ['sutil', false], ['inverso', true]]);
  assert.ok(l.find((x) => x.fondo === 'sutil')!.contraste < 4.5);
  for (const slug of ['turno-25', 'nogal-y-sal', 'sonrisa-norte']) assert.ok(legibilidad(marcaDe(inquilinos.get(slug)!)).every((x) => x.legible), slug);
});

test('el editor no ofrece ni acepta un fondo ilegible, venga de una persona o de un agente (RF-30)', async () => {
  assert.deepEqual(catalogoPara('casos', faro()).fondo, ['base', 'superficie', 'inverso']);
  assert.deepEqual(catalogoPara('casos').fondo, ['base', 'superficie', 'sutil', 'inverso'], 'sin marca, el catálogo entero');
  assert.deepEqual(catalogoPara('hero', faro()), catalogoPara('hero'), 'un bloque sin fondo no cambia');
  const r = revisaAjustes('casos', { fondo: 'sutil' }, faro());
  assert.ok(!r.ok && /Faro Textil.*«sutil».*4\.31:1.*4\.5:1/.test(r.errores[0]!), JSON.stringify(r));
  assert.ok(revisaAjustes('casos', { fondo: 'superficie' }, faro()).ok);

  const s = await especificacion('faro-textil', 'restaurantes', 'descubre');
  const ctx = { inquilino: inquilinos.get('faro-textil')!, autor: 'agente-1' };
  const i = s.bloques.findIndex((b) => b.tipo === 'casos' || b.tipo === 'respaldo' || b.tipo === 'objeciones');
  assert.ok(i > 0, 'la página tiene una sección con fondo');
  const v1 = versionInicial(s, 'trío', '2026-11-12T10:00:00.000Z');
  const mal = edita([v1], ctx, { op: 'ajustes', bloque: i, ajustes: { fondo: 'sutil' } }, '2026-11-12T10:00:00.000Z');
  assert.ok(!mal.ok && /no deja leer/.test(mal.motivo), 'el parche lo rechaza igual para quien sea');
  const vista = vistaEditor({ id: 'x', inquilino: 'faro-textil' } as unknown as Landing, [v1], inquilinos.get('faro-textil')!);
  assert.ok(!vista.bloques[i]!.catalogo.fondo!.includes('sutil'), 'y la pantalla no lo ofrece');
});

test('la escala de espacios de la marca pinta el alto de las secciones; sin ella, la hoja de siempre (RF-29)', async () => {
  const s = await especificacion('turno-25', 'despachos-contables', 'descubre');
  const conEscala: MarcaResuelta = { ...s.marca, espacios: { s: { movil: 24, escritorio: 32 }, m: { movil: 40, escritorio: 64 }, l: { movil: 64, escritorio: 96 } } };
  assert.equal(cssDeEspacios(s.marca), '');
  assert.equal(hojaDeEstilo(s.marca, s.diseno, s.bloques), hojaDeEstilo({ ...s.marca }, s.diseno, s.bloques), 'sin escala, nada cambia');
  const hoja = hojaDeEstilo(conEscala, s.diseno, s.bloques);
  assert.match(hoja, /\.seccion\{padding-block:40px\}@media \(min-width:48rem\)\{\.seccion\{padding-block:64px\}\}/);
  assert.match(hoja, /\.seccion\.e-l\{padding-block:64px\}/);
  assert.ok(!/\.hero[^{]*\{padding-block:40px/.test(hoja), 'la primera pantalla conserva el suyo');
});

test('lo_prohibido compara sin mayúsculas, acentos ni plural, palabra por palabra, y no caza de más (RF-33)', () => {
  const casos: readonly [string, readonly string[], readonly string[]][] = [
    ['Soluciones para tu despacho', ['solución'], ['solución']],
    ['Una SOLUCIÓN a la medida', ['soluciones'], ['soluciones']],
    ['Somos disruptivas', ['disruptivo'], ['disruptivo']],
    ['Hecho con clientes reales', ['cliente'], ['cliente']],
    ['Tecnología de punta', ['de punta'], ['de punta']],
    ['Para potenciar tu negocio', ['potencia'], []],
    ['Llega al punto', ['de punta'], []],
    ['Resoluciones del día', ['soluciones'], []],
    ['Experiencia gastronómica', ['experiencia gastronomica'], ['experiencia gastronomica']],
    ['La experiencia y lo gastronómico', ['experiencia gastronómica'], []],
  ];
  for (const [texto, lista, esperado] of casos) assert.deepEqual(vetadasEn(texto, lista), esperado, texto);
});
