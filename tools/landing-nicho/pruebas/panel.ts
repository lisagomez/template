/** El puente del panel: lo que se manda al Orquestador y quién puede pedir. El recorrido con los tres procesos va en navegador. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FilaGaleria } from '../servicios/galeria.ts';
import { disenoDeHtml, entradaDe, esquemaPedido, nombreCaptura, permitida, respuestaDe, tipoDeHtml, type PedidoNuevo } from '../servicios/panel.ts';

const GALERIA = 'http://127.0.0.1:4780';
const vacio = { origen: '', conversion: '', objeciones: [] };
const pedido = (p: Partial<PedidoNuevo> = {}): PedidoNuevo => ({ inquilino: 'turno-25', etapas: ['descubre'], madre: true, diseno: 'mosaico', contexto: vacio, ...p });

test('sin nada del funnel y solo descubre va sin contexto: la página neutra dice qué le faltó', () => {
  assert.deepEqual(entradaDe(pedido()), { madre: true, diseno: 'mosaico' });
});

test('el diseño viaja siempre, con contexto o sin él; sin elegirlo es mosaico, y uno ajeno no entra', () => {
  assert.equal(entradaDe(pedido({ diseno: 'video-central' })).diseno, 'video-central');
  assert.equal(entradaDe(pedido({ diseno: 'portada', etapas: ['decide'] })).diseno, 'portada');
  const { diseno: _, ...sinDiseno } = pedido();
  assert.equal(esquemaPedido.parse(sinDiseno).diseno, 'mosaico');
  assert.equal(esquemaPedido.safeParse({ ...pedido(), diseno: 'neon' }).success, false);
});

test('otra etapa sin datos se declara: sin contexto el Orquestador solo haría descubre', () => {
  const e = entradaDe(pedido({ etapas: ['decide'] }));
  assert.deepEqual(e.etapas, ['decide']);
  assert.deepEqual(e.contextos, { decide: { tipo: 'declarado', etapa: 'decide', objeciones: [] } });
});

test('lo declarado viaja en cada etapa elegida y lo vacío no se manda', () => {
  const e = entradaDe(pedido({ etapas: ['descubre', 'compara'], contexto: { origen: 'referidos', conversion: '', objeciones: ['¿cuánto cuesta?'] } }));
  const contextos = e.contextos as Record<string, Record<string, unknown>>;
  assert.deepEqual(Object.keys(contextos), ['descubre', 'compara']);
  assert.equal(contextos.compara?.origen, 'referidos');
  assert.equal('conversion' in contextos.compara!, false);
});

test('el esquema rechaza una etapa ajena, un campo de más y un pedido sin etapas', () => {
  assert.equal(esquemaPedido.safeParse({ ...pedido(), etapas: ['retoma'] }).success, false);
  assert.equal(esquemaPedido.safeParse({ ...pedido(), etapas: [] }).success, false);
  assert.equal(esquemaPedido.safeParse({ ...pedido(), redactor: 'modelo' }).success, false);
  assert.equal(esquemaPedido.safeParse(pedido()).success, true);
});

test('sin marca, una liga va como liga y lo demás como frase; después todo es respuesta', () => {
  assert.deepEqual(respuestaDe('espera_marca', 'https://ejemplo.invalid'), { liga: 'https://ejemplo.invalid' });
  assert.deepEqual(respuestaDe('espera_marca', 'verde bosque y crema'), { frase: 'verde bosque y crema' });
  assert.deepEqual(respuestaDe('espera_mapa', 'sí'), { respuesta: 'sí' });
  assert.deepEqual(respuestaDe('espera_si_marca', 'mejor azul'), { respuesta: 'mejor azul' });
});

test('solo pide la app: otra página del navegador o un host ajeno se quedan fuera', () => {
  assert.equal(permitida({ host: '127.0.0.1:4780' }, GALERIA), true);
  assert.equal(permitida({ host: '127.0.0.1:4780', origin: 'https://ajena.invalid' }, GALERIA), false);
  assert.equal(permitida({ host: 'ajena.invalid:4780' }, GALERIA), false);
});

test('el tipo sale de lo que la página hace: con formulario deja datos, sin él lleva a otro lado', () => {
  assert.equal(tipoDeHtml('<main><form class="formulario" method="post"></form></main>'), 'opt-in');
  assert.equal(tipoDeHtml('<main><a href="#conversion">Agenda</a></main>'), 'sales');
  assert.equal(tipoDeHtml('<p>Llena tu &lt;form&gt; aquí, un formulario largo</p>'), 'sales');
});

test('una página pedida aquí no pisa la captura de una de la matriz con el mismo nicho y etapa', () => {
  const matriz = { inquilino: 'nogal-y-sal', task_id: 'lp-1', nicho: 'comedores', etapa: 'decide', sinContexto: false } as FilaGaleria;
  assert.equal(nombreCaptura(matriz), 'nogal-y-sal--comedores--decide');
  assert.equal(nombreCaptura({ ...matriz, lote: 'nogal-y-sal-1b029fc1' }), 'nogal-y-sal-1b029fc1--lp-1');
  assert.equal(nombreCaptura({ ...matriz, nicho: null, etapa: 'descubre', sinContexto: true }), 'nogal-y-sal--madre--descubre--sin-contexto');
});

test('el diseño se lee de la clase del cuerpo, y una página de antes es mosaico', () => {
  assert.equal(disenoDeHtml('<html><body class="d-video-central oscuro"><main></main></body></html>'), 'video-central');
  assert.equal(disenoDeHtml('<html><body><main></main></body></html>'), 'mosaico');
  assert.equal(disenoDeHtml('<html><body class="d-neon"></body></html>'), 'mosaico');
});
