/**
 * Modo agencia, RF-156 con las palabras de quien escribe: un tema frenado se reconoce dicho de otra forma. Dos capas,
 * una prueba por camino: las formas de nombrar el tema (palabra por palabra, sin acentos ni plural) y lo que el bot
 * iba a contestar (la pregunta frecuente, los productos o el texto del modelo), que se mira antes de mandarlo.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modeloSimulado, temaQueToca, type ModeloLenguaje } from '../dist/index.js';
import { agenciaConLaboratorio } from './_ayuda.ts';

type Agencia = Awaited<ReturnType<typeof agenciaConLaboratorio>>;

async function pregunta(x: Agencia, pyme: 'restaurante' | 'tienda', waId: string, texto: string) {
  const cl = await x.escribe(pyme, waId, 'Persona', texto);
  return cl.recibidos.map((r) => r.resumen).join(' | ');
}

const casosDe = async (x: Agencia, pyme: 'restaurante' | 'tienda') => (await x.c.almacen.de(x[pyme].id).lista('casos')).map((c) => [c.motivo, c.detalle]);

test('RF-156: el tema se reconoce sin acentos, en plural o singular, conjugado y en cualquier orden', () => {
  const envios = [{ tema: 'envíos', formas: ['mandar', 'paquetería', 'llevar a domicilio'] }];
  for (const t of ['¿Hacen ENVIO?', '¿me lo mandan a Coatepec?', 'lo pueden llevar a mi domicilio', '¿a domicilio lo llevan?', '¿Qué paqueterías usan?']) {
    assert.equal(temaQueToca(t, envios)?.tema, 'envíos', t);
  }
  for (const t of ['¿lo pueden llevar?', '¿Qué tienen?', 'quiero dos tacos']) assert.equal(temaQueToca(t, envios), undefined, t);
  const boda = [{ tema: 'pastel de boda', formas: [] }];
  assert.ok(temaQueToca('¿Hacen pasteles para bodas?', boda), 'una forma de varias palabras, en cualquier orden');
  assert.equal(temaQueToca('un pastel de cumpleaños', boda), undefined, 'pide todas sus palabras');
});

test('RF-156: frenar con otras formas de nombrarlo atrapa lo que se pregunta con esas palabras, y frenar otra vez suma formas', async () => {
  const x = await agenciaConLaboratorio();
  assert.ok((await x.aprobacion.frenaTema('ana', x.tienda.id, 'envíos', ['mandar'])).ok);
  assert.match(await pregunta(x, 'tienda', '5222800080001', '¿Me lo mandan a Coatepec?'), /te atiende Martha/);
  assert.deepEqual(await casosDe(x, 'tienda'), [['tema_frenado', 'tema frenado: envíos']]);
  const otra = await x.aprobacion.frenaTema('beto', x.tienda.id, 'Envios', ['paquetería', 'MANDAR']);
  assert.ok(otra.ok);
  assert.deepEqual(otra.valor.temas, [{ tema: 'envíos', formas: ['mandar', 'paquetería'] }], 'suma la nueva y no repite la que ya estaba');
  for (const vacia of ['de la', 'para las']) {
    const mal = await x.aprobacion.frenaTema('ana', x.tienda.id, 'envíos', [vacia]);
    assert.ok(!mal.ok && /tres letras/.test(mal.error), `«${vacia}»: una forma sin palabras con contenido frenaría todo o nada`);
  }
  const muchas = await x.aprobacion.frenaTema('ana', x.tienda.id, 'cambios', Array.from({ length: 11 }, (_, k) => `forma${k}`));
  assert.ok(!muchas.ok && /hasta 10 formas/.test(muchas.error));
});

test('RF-156: el freno mira la pregunta frecuente que el bot iba a mandar, aunque la persona no nombrara el tema', async () => {
  const x = await agenciaConLaboratorio();
  assert.ok((await x.aprobacion.frenaTema('ana', x.restaurante.id, 'envíos')).ok);
  const dice = await pregunta(x, 'restaurante', '5222900080101', '¿Llevan a domicilio?');
  assert.match(dice, /te atiende Doña Chela/);
  assert.doesNotMatch(dice, /Llevamos a Centro/, 'la respuesta del tema frenado no sale');
  assert.deepEqual(await casosDe(x, 'restaurante'), [['tema_frenado', 'tema frenado: envíos']]);
});

test('RF-156: el freno mira los productos que el bot iba a ofrecer', async () => {
  const x = await agenciaConLaboratorio();
  assert.ok((await x.aprobacion.frenaTema('ana', x.restaurante.id, 'tacos al pastor')).ok);
  const dice = await pregunta(x, 'restaurante', '5222900080102', 'quiero tacos');
  assert.match(dice, /te atiende Doña Chela/);
  assert.doesNotMatch(dice, /\$95/, 'el precio del producto frenado no sale');
  assert.doesNotMatch(await pregunta(x, 'restaurante', '5222900080103', 'quiero un café'), /te atiende/, 'lo demás lo sigue atendiendo el bot');
});

/** Un modelo que contesta del tema sin nombrarlo como la agencia: con su texto («casa») o con la herramienta («rancho»). */
function modeloQueContesta(): ModeloLenguaje {
  const base = modeloSimulado();
  return {
    ...base,
    async decide(p) {
      const u = p.mensajes[p.mensajes.length - 1];
      const con = (texto: string, llamadas: Array<{ herramienta: string; argumentos: Record<string, unknown> }> = []) =>
        ({ ok: true as const, respuesta: { texto, llamadas, entendido: true, uso: { entrada: 10, salida: 10 } } });
      if (u?.rol === 'cliente' && /casa/.test(u.texto)) return con('Sí, hacemos envíos hasta tu casa.');
      if (u?.rol === 'cliente' && /rancho/.test(u.texto)) return con('', [{ herramienta: 'responder_politica', argumentos: { pregunta: 'domicilio' } }]);
      return base.decide(p);
    },
  };
}

test('RF-156: el freno mira lo que el modelo iba a contestar', async () => {
  const x = await agenciaConLaboratorio({ modelo: modeloQueContesta() });
  assert.match(await pregunta(x, 'restaurante', '5222900080104', '¿Me lo pueden llevar hasta mi casa?'), /hacemos envíos/, 'sin freno, el modelo contesta');
  assert.ok((await x.aprobacion.frenaTema('ana', x.restaurante.id, 'envíos')).ok);
  const dice = await pregunta(x, 'restaurante', '5222900080105', '¿Me lo pueden llevar hasta mi casa?');
  assert.match(dice, /te atiende Doña Chela/);
  assert.doesNotMatch(dice, /hacemos envíos/);
});

test('RF-156: el freno mira lo que las herramientas le dieron al modelo, aunque su respuesta no nombre el tema', async () => {
  const x = await agenciaConLaboratorio({ modelo: modeloQueContesta() });
  assert.match(await pregunta(x, 'restaurante', '5222900080106', '¿Llegan hasta el rancho?'), /Llevamos a Centro/, 'sin freno, contesta con la pregunta frecuente');
  assert.ok((await x.aprobacion.frenaTema('ana', x.restaurante.id, 'envíos')).ok);
  const dice = await pregunta(x, 'restaurante', '5222900080107', '¿Llegan hasta el rancho?');
  assert.match(dice, /te atiende Doña Chela/);
  assert.doesNotMatch(dice, /Llevamos a Centro/);
});
