/**
 * El Supervisor de video sin video de verdad (spec 016, fase 7): el detector de destellos calibrado con series de valor
 * conocido, las reglas que cargan con su lista de exigidas, y una siembra por cada chequeo que se juzga sin FFmpeg ni
 * transcriptor (respaldo, lo prohibido, textos de la versión, logo, texto quieto, marca de borrador, cola). Los que miden
 * el video y lo oyen se siembran en `evidencia/supervisor-navegador.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cargaReglas } from '../../trio/dist/index.js';
import {
  ACCION, CHEQUEOS_VIDEO, cuentaDestellos, EXIGIDAS_VIDEO, ExpedienteVideo, guionDePlantilla, hechosDe, INFIRMABLES_VIDEO, laminasDe, lineal, ROTULO_BORRADOR,
  transiciones, esc, type VerdadDelVideo,
} from '../dist/index.js';
import type { Chequeo } from '../../trio/dist/index.js';
import { HUELLA_FOTO, LOGO, material, temporal } from './_ayuda.ts';

const RAIZ = join(import.meta.dirname, '..');

test('destellos: una serie quieta o con fundidos no destella; cuatro destellos en un segundo, sí, y se dice dónde', () => {
  const fps = 30;
  const quieta = Array.from({ length: 90 }, () => 0.2);
  assert.equal(cuentaDestellos({ entera: quieta }, fps).maximo, 0);
  const fundido = Array.from({ length: 90 }, (_, i) => 0.05 + (0.6 * Math.min(i, 15)) / 15);
  assert.equal(transiciones(fundido).length, 1, 'un fundido lento es una sola transición');
  // Cuatro destellos: alterna oscuro y claro cada 3 cuadros (5 Hz) durante un segundo, en el cuarto de arriba a la izquierda.
  const cuatro = Array.from({ length: 60 }, (_, i) => (i >= 30 && i < 54 ? (Math.floor((i - 30) / 3) % 2 ? 0.7 : 0.05) : 0.05));
  const d = cuentaDestellos({ entera: quieta, arribaIzquierda: cuatro }, fps);
  assert.ok(d.maximo >= 4 && d.segundo === 1 && d.region === 'arribaIzquierda', JSON.stringify(d));
  // Dos destellos por segundo: pasa.
  const dos = Array.from({ length: 90 }, (_, i) => (Math.floor(i / 8) % 2 ? 0.7 : 0.05));
  assert.ok(cuentaDestellos({ entera: dos }, fps).maximo <= 2);
  // Un cambio grande entre dos claros (los dos sobre 0,80) no cuenta.
  const claros = Array.from({ length: 60 }, (_, i) => (i % 2 ? 0.95 : 0.82));
  assert.equal(cuentaDestellos({ entera: claros }, fps).maximo, 0);
  assert.ok(Math.abs(lineal(255) - 1) < 1e-9 && lineal(0) === 0 && Math.abs(lineal(128) - 0.2158) < 1e-3);
});

test('las reglas de video cargan con sus chequeos, y las exigidas no se pueden quitar', () => {
  const reglas = cargaReglas(join(RAIZ, 'reglas'), { chequeos: new Set(Object.keys(CHEQUEOS_VIDEO)), exigidas: EXIGIDAS_VIDEO });
  const video = reglas.get('video');
  assert.ok(video);
  assert.deepEqual(video.gates.map((g) => g.regla).sort(), Object.keys(CHEQUEOS_VIDEO).sort());
  for (const r of INFIRMABLES_VIDEO) assert.ok(video.gates.find((g) => g.regla === r)?.infirmable, `${r} es infirmable`);
});

// Un paquete sintético, como lo deja el motor, y su verdad en el expediente.
const m = material();
function paquete(cambia: { guion?: unknown; composicion?: unknown; logo?: Uint8Array | null; borrador?: boolean; cola?: unknown } = {}) {
  const raiz = temporal('plano-video-paquete-');
  const hechos = hechosDe({ marca: m.marca, textos: m.textos, accion: m.accion });
  const g = guionDePlantilla(hechos);
  const l = laminasDe(g, [1.8, 3, 1.2], m);
  if (!l.ok) throw new Error(l.motivo);
  writeFileSync(join(raiz, 'guion.json'), JSON.stringify(cambia.guion ?? g));
  writeFileSync(join(raiz, 'composicion.json'), JSON.stringify(cambia.composicion ?? l.composicion));
  writeFileSync(join(raiz, 'cola.json'), JSON.stringify(cambia.cola ?? { titulo: 'Tu recepción, sin filas · Marca de Prueba', descripcion: 'Agenda una llamada', segundoMiniatura: 1 }));
  writeFileSync(join(raiz, 'miniatura-borrador.png'), 'png');
  for (const p of ['9x16', '16x9']) {
    const proyecto = join(raiz, p, 'proyecto');
    mkdirSync(join(proyecto, 'assets'), { recursive: true });
    writeFileSync(join(proyecto, 'index.html'), cambia.borrador === false ? '<div id="root"></div>' : `<div id="root"><div id="borrador" class="clip borrador">${esc(ROTULO_BORRADOR)}</div></div>`);
    if (cambia.logo !== null) writeFileSync(join(proyecto, 'assets', 'logo.png'), cambia.logo ?? LOGO);
  }
  const expediente = new ExpedienteVideo(temporal('plano-video-expediente-'));
  const verdad: VerdadDelVideo = {
    hechos, textos: [...m.textos.keys()], logo: `sha256:${createHash('sha256').update(LOGO).digest('hex')}`, imagenes: [HUELLA_FOTO], prohibidas: ['barato'],
    huellaVersion: `sha256:${'c'.repeat(64)}`, proporciones: ['9:16', '16:9'],
  };
  expediente.guarda('negocio', 'video-1', verdad);
  // Como `revisaLibre` de las landings: promesas, y lo vetado sin plural ni género («barato» caza «barata»).
  const revisa = (t: string, vetadas: readonly string[]) => [
    ...(/garantizad/i.test(t) ? [{ tipo: 'garantia', fragmento: 'garantizado' }] : []),
    ...vetadas.filter((v) => new RegExp(`\\b${v.slice(0, -1)}[oa]s?\\b`, 'i').test(t)).map((v) => ({ tipo: 'prohibido', fragmento: v })),
  ];
  const ctx = { raiz, inquilino: 'negocio', taskId: 'video-1', departamento: 'video', archivos: [], referencia: { expediente, voz: () => { throw new Error('sin voz en esta prueba'); }, revisa } };
  return { ctx, g, l };
}
const corre = async (nombre: string, ctx: Parameters<Chequeo>[0]) => CHEQUEOS_VIDEO[nombre]!(ctx);

test('sin expediente no hay contra qué juzgar: el chequeo no es ejecutable, nunca pasado', async () => {
  const { ctx } = paquete();
  for (const nombre of ['video_respaldo', 'video_logo', 'video_imagenes', 'video_avatar', 'video_textos_de_la_version', 'video_borrador', 'video_destellos']) {
    const r = await corre(nombre, { ...ctx, taskId: 'otra-tarea' });
    assert.equal(r.noEjecutable, true, nombre);
  }
});

test('el paquete bien hecho pasa los chequeos que no miden el video', async () => {
  const { ctx } = paquete();
  for (const nombre of ['video_respaldo', 'video_textos_de_la_version', 'video_logo', 'video_imagenes', 'video_avatar', 'video_texto_quieto', 'video_borrador', 'video_cola']) {
    const r = await corre(nombre, ctx);
    assert.deepEqual(r.hallazgos, [], `${nombre}: ${r.evidencia}`);
    assert.ok(!r.noEjecutable, nombre);
  }
});

test('una siembra por regla: cada una cae con su regla señalada', async () => {
  const { g, l } = paquete();
  const frases = (f: object) => ({ ...g, frases: [{ ...g.frases[0], ...f }, ...g.frases.slice(1)] });
  const casos: [string, Parameters<typeof paquete>[0], RegExp][] = [
    ['video_respaldo', { guion: frases({ texto: 'Resultado garantizado en tu recepción' }) }, /garantizado/],
    ['video_respaldo', { guion: frases({ texto: 'Tu recepción, barata y sin filas' }) }, /barat|que la marca no usa/],
    ['video_respaldo', { guion: frases({ hechos: ['v:no.existe'] }) }, /no existe/],
    ['video_textos_de_la_version', { composicion: { ...l.composicion, escenas: [{ ...l.composicion.escenas[0], elementos: [{ tipo: 'texto', ruta: 'otra.version.titular', estilo: 'titular', entrada: 'sube', retraso: 0 }] }, ...l.composicion.escenas.slice(1)] } }, /no es un texto de la versión/],
    ['video_logo', { logo: Uint8Array.from(LOGO, (b, i) => (i === 10 ? b ^ 1 : b)) }, /byte por byte/],
    ['video_imagenes', { composicion: { ...l.composicion, escenas: l.composicion.escenas.map((e) => ({ ...e, elementos: e.elementos.map((x) => (x.tipo === 'imagen' ? { ...x, huella: `sha256:${'e'.repeat(64)}` } : x)) })) } }, /no es una foto del negocio ni una imagen generada/],
    ['video_texto_quieto', { composicion: { ...l.composicion, escenas: [{ ...l.composicion.escenas[0], duracion: 1.4, elementos: [{ tipo: 'texto', ruta: 'bloques.0.titular', estilo: 'titular', entrada: 'sube', retraso: 0.2 }] }, ...l.composicion.escenas.slice(1)] } }, /quieto menos de 1 s/],
    ['video_borrador', { borrador: false }, /no lleva su marca/],
    ['video_cola', { cola: { titulo: 'x'.repeat(101), descripcion: '' } }, /título/],
  ];
  for (const [nombre, cambio, motivo] of casos) {
    const r = await corre(nombre, paquete(cambio).ctx);
    assert.ok(r.hallazgos.length > 0, `${nombre} con ${JSON.stringify(cambio).slice(0, 80)}: no cayó (${r.evidencia})`);
    assert.match(r.hallazgos.map((x) => x.evidencia).join(' '), motivo, nombre);
    assert.ok(r.hallazgos.every((x) => x.regla.startsWith('video_')), nombre);
  }
  assert.ok(ACCION);
});
