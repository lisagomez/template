/**
 * Las estaciones del video sin modelo ni voz de verdad (spec 016, fase 7): hechos, guion con respaldo, guion ↔ crítico
 * fresco, láminas que salen del guion, la cola de entrega y la voz del guion dentro del proyecto.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ACCION, avisoSintetico, colaDe, compila, criticoModelo, criticoReglas, escribeProyecto, esquemaGuion, guionCriticado, guionDePlantilla, guionistaPlantillas, hechosDe,
  laminasDe, MAXIMO_DESCRIPCION, MAXIMO_TITULO, promptsCritica, promptsGuion, revisaGuion, revisaProyecto, wavMono16, type Guion, type Guionista, type Hecho,
} from '../dist/index.js';
import type { Medidor } from '../../trio/dist/index.js';
import { HUELLA_FOTO, material, temporal } from './_ayuda.ts';

const medidor = (): Medidor & { llamadas: number } => { const m = { llamadas: 0, antes() {}, anota() { m.llamadas += 1; } }; return m; };
const m = material();
const hechos = (): Hecho[] => hechosDe({ marca: m.marca, textos: m.textos, accion: m.accion, brief: [{ id: 'clientes', texto: 'Atendemos a 1,200 pacientes al mes' }] });
const guion = (frases: Guion['frases']): Guion => esquemaGuion.parse({ version: 1, tratamiento: { idea: 'Una idea de prueba para el guion.', motivo: 'prueba', descartadas: [] }, frases });
/** El filtro de la marca, como lo inyecta la galería: aquí, solo «garantizado» y «el mejor», y «barato» como prohibida. */
const revisa = (t: string) => [
  ...(/garantizad[oa]/i.exec(t) ? [{ tipo: 'garantia', fragmento: /garantizad[oa]/i.exec(t)![0] }] : []),
  ...(/el mejor/i.exec(t) ? [{ tipo: 'superlativo', fragmento: 'el mejor' }] : []),
  ...(/barato/i.exec(t) ? [{ tipo: 'prohibido', fragmento: 'barato' }] : []),
];

test('los hechos son solo la versión, la acción y el brief confirmado, cada uno con su id', () => {
  const h = hechos();
  assert.deepEqual(h.map((x) => x.id), ['v:bloques.0.titular', 'v:bloques.0.bajada', 'v:seo.titulo', ACCION, 'v:marca', 'b:clientes']);
  assert.ok(h.every((x) => x.texto && (x.fuente === 'version' || x.fuente === 'brief')));
});

test('el guion de plantilla lee lo que la página ya dice y pasa su propia revisión', () => {
  const g = guionDePlantilla(hechos());
  assert.deepEqual(g.frases.map((f) => f.texto), ['Tu recepción, sin filas', 'Agenda en línea <b>para</b> tu equipo & tus pacientes', 'Agenda una llamada']);
  assert.equal(g.frases.at(-1)!.pantalla, null);
  assert.deepEqual(revisaGuion(g, hechos(), revisa), []);
});

test('el respaldo: hecho inexistente, pantalla sin citar, cifra sin hecho, promesa sin hecho y lo prohibido no pasan', () => {
  const casos: [Guion['frases'][number], RegExp][] = [
    [{ texto: 'Tu recepción, sin filas', hechos: ['v:no.existe'], pantalla: null }, /cita un hecho que no existe/],
    [{ texto: 'Tu recepción, sin filas', hechos: ['v:bloques.0.titular'], pantalla: 'bloques.0.bajada' }, /en pantalla solo sale un texto de la versión que la frase 1 cita/],
    [{ texto: 'Ya atendemos a 3,000 pacientes', hechos: ['b:clientes'], pantalla: null }, /dice «3000» y ningún hecho/],
    [{ texto: 'Resultado garantizado en tu recepción', hechos: ['v:bloques.0.titular'], pantalla: null }, /«garantizado» \(garantia\)/],
    [{ texto: 'El mejor sistema de agenda', hechos: ['v:bloques.0.bajada'], pantalla: null }, /«el mejor» \(superlativo\)/],
    [{ texto: 'Agenda barato y sin filas', hechos: ['v:bloques.0.titular'], pantalla: null }, /«barato», que la marca no usa/],
  ];
  for (const [frase, motivo] of casos) {
    const obs = revisaGuion(guion([frase, { texto: 'Agenda una llamada', hechos: [ACCION], pantalla: null }]), hechos(), revisa);
    assert.ok(obs.some((o) => motivo.test(o.detalle)), `${frase.texto}: ${JSON.stringify(obs)}`);
  }
  // Con respaldo, la misma cifra sí pasa (con o sin separador de miles).
  const bien = guion([{ texto: 'Atendemos a 1200 pacientes al mes', hechos: ['b:clientes'], pantalla: null }, { texto: 'Agenda una llamada', hechos: [ACCION], pantalla: null }]);
  assert.deepEqual(revisaGuion(bien, hechos(), revisa), []);
});

test('guion ↔ crítico: se corrige con las objeciones y, tras tres rondas, pasa a una persona con lo que se dijo', async () => {
  const pedidos: string[][] = [];
  const terco: Guionista = { nombre: 'terco', async escribe(p) { pedidos.push([...p.objeciones]); return guion([{ texto: 'Resultado garantizado', hechos: ['v:bloques.0.titular'], pantalla: null }, { texto: 'Agenda una llamada', hechos: [ACCION], pantalla: null }]); } };
  const r = await guionCriticado({ marca: m.marca, voz: { trato: 'tu', nuncaUsa: [] }, hechos: hechos(), objeciones: [] }, terco, criticoReglas(revisa), medidor(), revisa);
  assert.equal(r.ok, false);
  assert.equal(r.rondas.length, 3);
  assert.deepEqual(pedidos[0], [], 'la primera vez no hay objeciones');
  assert.ok(pedidos[1]!.some((o) => /garantizado/.test(o)), 'la segunda vez llegan las objeciones de la primera');
  if (!r.ok) assert.match(r.motivo, /tras 3 rondas/);
  const bueno = await guionCriticado({ marca: m.marca, voz: { trato: 'tu', nuncaUsa: [] }, hechos: hechos(), objeciones: [] }, guionistaPlantillas, criticoReglas(revisa), medidor(), revisa);
  assert.ok(bueno.ok && bueno.rondas.length === 1);
});

test('el crítico fresco no ve el tratamiento ni las rondas anteriores, y un «aprobado» con objeciones es rechazo', async () => {
  const g = guion([{ texto: 'Tu recepción, sin filas', hechos: ['v:bloques.0.titular'], pantalla: 'bloques.0.titular' }, { texto: 'Agenda una llamada', hechos: [ACCION], pantalla: null }]);
  const p = promptsCritica(hechos(), g.frases);
  assert.ok(!p.usuario.includes(g.tratamiento.idea) && !p.sistema.includes(g.tratamiento.idea), 'el tratamiento no llega al crítico');
  assert.ok(p.usuario.includes('cita: v:bloques.0.titular'));
  let cuerpo = '';
  const falso = (async (_u: unknown, init?: { body?: unknown }) => {
    cuerpo = String(init?.body);
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"veredicto":"aprobado","objeciones":[{"frase":1,"motivo":"exagera lo que dice el hecho"}]}' } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }), { status: 200 });
  }) as typeof fetch;
  const med = medidor();
  const c = await criticoModelo({ url: 'https://x.invalid', llave: 'k', modelo: 'prov/modelo', clase: 'critica-de-guion', costea: () => 0.001, fetch: falso }).critica(hechos(), g.frases, med);
  assert.equal(c.veredicto, 'rechazado');
  assert.equal(med.llamadas, 1, 'el gasto se anota');
  assert.ok(cuerpo.includes('critica') || cuerpo.includes('crítico'));
  const pg = promptsGuion({ marca: m.marca, voz: { trato: 'usted', nuncaUsa: ['barato'] }, hechos: hechos(), objeciones: ['frase 1: exagera'] });
  assert.match(pg.sistema, /Trato de usted\. Nunca uses: barato\./);
  assert.match(pg.usuario, /frase 1: exagera/);
});

test('las láminas salen del guion: una escena por frase, del largo de su voz más un respiro, en cuadros enteros', () => {
  const g = guionDePlantilla(hechos());
  const l = laminasDe(g, [1.84, 3.1, 1.2], m);
  assert.ok(l.ok, l.ok ? '' : l.motivo);
  if (!l.ok) return;
  const [a, b, c] = l.composicion.escenas;
  assert.deepEqual(l.composicion.escenas.map((e) => e.duracion), [74 / 30, 111 / 30, 1.8]);
  assert.deepEqual(l.inicios, [0, 74 / 30, 185 / 30]);
  assert.deepEqual(a!.elementos.map((e) => e.tipo), ['logo', 'texto'], 'la primera lleva el logo y el titular');
  assert.deepEqual(b!.elementos.map((e) => e.tipo), ['imagen', 'texto'], 'la segunda, la foto con su texto');
  assert.deepEqual(c!.elementos.map((e) => e.tipo), ['accion']);
  assert.equal(c!.fondo, 'acento');
  const larga = laminasDe(g, [9.8, 3, 1], m);
  assert.ok(!larga.ok && /frase 1 dura 9.8 s/.test(larga.motivo));
  const total = laminasDe(guion(Array.from({ length: 5 }, () => ({ texto: 'Tu recepción, sin filas', hechos: ['v:bloques.0.titular'], pantalla: 'bloques.0.titular' }))), [6, 6, 6, 6, 6], m);
  assert.ok(!total.ok && /el video dura a lo más 30 s/.test(total.motivo));
});

test('la cola de entrega sale de los hechos: título corto, descripción y el segundo de la miniatura', () => {
  const g = guionDePlantilla(hechos());
  const c = colaDe(m.marca, g, hechos(), [0, 2.5, 5.6]);
  assert.equal(c.titulo, 'Tu recepción, sin filas · Marca de Prueba');
  assert.ok(c.titulo.length <= MAXIMO_TITULO);
  assert.equal(c.descripcion, 'Agenda en línea <b>para</b> tu equipo & tus pacientes\n\nAgenda una llamada\n\nLa voz de este video se generó con IA.');
  assert.ok(c.segundoMiniatura > 0 && c.segundoMiniatura <= 1);
});

test('la descripción dice lo que se generó con IA (AISIA, decisión 1 y su revisión 1), y esa línea no se corta aunque el resto sí', () => {
  const g = guionDePlantilla(hechos());
  assert.equal(avisoSintetico({ avatar: false, imagen: false }), 'La voz de este video se generó con IA.');
  assert.equal(avisoSintetico({ avatar: true, imagen: false }), 'La voz y el presentador de este video se generaron con IA.');
  assert.equal(avisoSintetico({ avatar: false, imagen: true }), 'La voz y una imagen de este video se generaron con IA.');
  assert.equal(avisoSintetico({ avatar: true, imagen: true }), 'La voz, el presentador y una imagen de este video se generaron con IA.');
  const sinNada = colaDe(m.marca, g, hechos(), [0, 2.5]).descripcion;
  assert.ok(sinNada.endsWith('Agenda una llamada\n\nLa voz de este video se generó con IA.'), sinNada);
  const conTodo = colaDe(m.marca, g, hechos(), [0, 2.5], { avatar: true, imagen: true }).descripcion;
  assert.ok(conTodo.endsWith('\n\nLa voz, el presentador y una imagen de este video se generaron con IA.'), conTodo);
  const largos = hechos().map((h) => (h.id === ACCION ? h : { ...h, texto: `${h.texto} ${'palabra '.repeat(200)}`.trim() }));
  const larga = colaDe(m.marca, g, largos, [0, 2.5], { avatar: true, imagen: true }).descripcion;
  assert.ok(larga.length <= MAXIMO_DESCRIPCION, `${larga.length}`);
  assert.ok(larga.endsWith('…\n\nLa voz, el presentador y una imagen de este video se generaron con IA.'), larga.slice(-120));
});

test('la voz del guion entra al proyecto por su huella: otra pista, otra etiqueta o un largo distinto no pasan', () => {
  const g = guionDePlantilla(hechos());
  const l = laminasDe(g, [1.84, 3.1, 1.2], m);
  if (!l.ok) throw new Error(l.motivo);
  const segundos = l.composicion.escenas.reduce((n, e) => n + e.duracion, 0);
  const wav = wavMono16(new Float32Array(Math.round(segundos * 22_050)), 22_050);
  const huella = `sha256:${createHash('sha256').update(wav).digest('hex')}`;
  const r = compila(l.composicion, m, { proporcion: '9:16', borrador: true, voz: { wav, huella, segundos } });
  if (!r.ok) throw new Error(r.motivo);
  assert.equal(r.compilado.voz, huella);
  assert.equal((r.compilado.html.match(/<audio /g) ?? []).length, 1);
  const dir = join(temporal(), 'proyecto');
  escribeProyecto(dir, r.compilado);
  assert.equal(revisaProyecto(dir, { voz: huella }), null, 'con su huella, la voz pasa');
  assert.match(revisaProyecto(dir) ?? '', /voz\.wav es audio o video/, 'sin decir cuál es la voz, ningún audio pasa');
  assert.match(revisaProyecto(dir, { voz: `sha256:${'b'.repeat(64)}` }) ?? '', /no es la voz del guion/);
  const html = readFileSync(join(dir, 'index.html'), 'utf8');
  writeFileSync(join(dir, 'index.html'), html.replace('</div></body>', '<audio src="assets/voz.wav"></audio></div></body>'));
  assert.match(revisaProyecto(dir, { voz: huella }) ?? '', /<audio.*voz de su guion/, 'una segunda etiqueta de sonido no pasa');
  writeFileSync(join(dir, 'index.html'), html.replace(/<audio id="voz"[^>]*><\/audio>/, ''));
  assert.match(revisaProyecto(dir, { voz: huella }) ?? '', /la lleva 0/);
  const corta = compila(l.composicion, m, { proporcion: '9:16', borrador: true, voz: { wav, huella, segundos: segundos - 1 } });
  assert.ok(!corta.ok && /la pista va del largo del video/.test(corta.motivo));
  assert.ok(HUELLA_FOTO);
});
