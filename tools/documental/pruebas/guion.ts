/** El guion en dos tiempos, con un modelo falso: qué se le pide y qué se conserva al corregir. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CALIBRACION_DE_LARGO, escribeGuion, palabrasPorCapitulo, type Contexto } from '../dist/node/index.js';
import type { Encargo, Gasto } from '../dist/index.js';
import { expediente, guion } from './_datos.ts';

const PROMPTS = join(dirname(fileURLToPath(import.meta.url)), '..', 'prompts');
const ENCARGO: Encargo = { tema: 'prueba', idioma: 'es', minutos: 10, topeUsd: 5 };
const ESQUELETO = {
  titulo: 'Prueba', tesis: 'Un ladrillo puede romperse y volver a encajar.', resumen: 'r', miniatura: 'm', acento: '#C8402F',
  capitulos: guion().capitulos.map((c) => ({ ...c, idea: `idea de ${c.id}`, hechos: ['h1'] })),
};
type Previo = NonNullable<Parameters<typeof escribeGuion>[3]>;

/** Un modelo falso que anota cada petición y contesta según lo que se le pide. */
async function contexto(esqueleto: unknown = { ...ESQUELETO, capitulos: [{ id: 'z9', titulo: 'Otro', tipo: 'acto', idea: 'otra', hechos: ['h2'] }] }): Promise<{ ctx: Contexto; pedidos: string[] }> {
  const pedidos: string[] = [];
  const falso = (async (_url: unknown, init?: { body?: unknown }) => {
    const cuerpo = JSON.parse(String(init?.body)) as { messages: Array<{ content: string }> };
    const usuario = cuerpo.messages[1]!.content;
    pedidos.push(usuario);
    const contenido = usuario.includes('CORRIGE SOLO')
      ? { titulo: 'Prueba corregida', tesis: 'Tesis corregida', resumen: 'Resumen corregido', miniatura: 'Nueva' }
      : usuario.includes('ESCRIBE EL CAPÍTULO')
        ? { frases: [{ texto: 'En 2003 la empresa perdió 1400 millones de coronas.', hechos: ['h1'] }] }
        : esqueleto;
    return new Response(JSON.stringify({ usage: { cost: 0.001 }, choices: [{ message: { content: JSON.stringify(contenido) } }] }));
  }) as typeof fetch;
  const m = { clase: 'guion-de-video', modelo: 'm', precio: { entrada: 1, salida: 1 } };
  const gastos: Gasto[] = [];
  const ctx: Contexto = {
    llm: { llave: 'k', cache: await mkdtemp(join(tmpdir(), 'doc-guion-')), topeUsd: 5, gastos, fetch: falso },
    modelos: { investigacion: m, guion: m, critica: m, escaleta: m, revisionImagen: m, supervisor: m, imagen: m },
    prompts: PROMPTS, log: () => {},
  };
  return { ctx, pedidos };
}

test('SABOTAJE un hallazgo en la tesis corrige la cabecera y conserva los capítulos (no rehace el guion)', async () => {
  const { ctx, pedidos } = await contexto();
  const previo: Previo = { guion: guion(), esqueleto: ESQUELETO, hallazgos: [{ regla: 'critico', donde: 'tesis', detalle: 'no está en ningún hecho', bloquea: true }] };
  const g = await escribeGuion(ENCARGO, expediente(), ctx, previo);
  assert.equal(pedidos.length, 1, 'una sola llamada: la cabecera');
  assert.match(pedidos[0]!, /CORRIGE SOLO titulo, tesis, resumen y miniatura/);
  assert.equal(g.tesis, 'Tesis corregida');
  assert.deepEqual(g.capitulos.map((c) => c.id), guion().capitulos.map((c) => c.id), 'mismos capítulos');
  assert.deepEqual(g.frases.map((f) => f.texto), guion().frases.map((f) => f.texto), 'mismas frases');
});

test('SABOTAJE un hallazgo estructural sí rehace el esqueleto entero', async () => {
  const { ctx, pedidos } = await contexto();
  const previo: Previo = { guion: guion(), esqueleto: ESQUELETO, hallazgos: [{ regla: 'sin-contrapunto', donde: 'guion', detalle: 'falta', bloquea: true }] };
  const g = await escribeGuion(ENCARGO, expediente(), ctx, previo);
  assert.deepEqual(g.capitulos.map((c) => c.id), ['z9']);
  assert.ok(!pedidos.some((p) => p.includes('CORRIGE SOLO')));
});

test('SABOTAJE de cero se pide el largo calibrado; al corregir, el justo y cuántas palabras tenía', async () => {
  const base = palabrasPorCapitulo(ESQUELETO, Math.round(ENCARGO.minutos * 60 * 2.3)).get('c0')!;
  const deCero = await contexto(ESQUELETO);
  const previo: Previo = { guion: guion(), esqueleto: ESQUELETO, hallazgos: [{ regla: 'largo-fuera-de-rango', donde: 'guion', detalle: '842 palabras', bloquea: true }] };
  await escribeGuion(ENCARGO, expediente(), deCero.ctx, { ...previo, esqueleto: undefined });
  const prologo = deCero.pedidos.find((p) => p.includes('ESCRIBE EL CAPÍTULO c0'))!;
  const pedido = Number(/Largo: unas (\d+) palabras/.exec(prologo)![1]);
  // Medido: escribe ≈ 0,63 de lo pedido. Para llegar a 1104 de 1380 hay que pedir al menos 1104 / (1380 × 0,63) ≈ 1,27 veces.
  assert.ok(pedido >= base * 1.27, `de cero pide ${pedido} y la base es ${base}: sin calibrar, el guion sale corto`);
  assert.equal(pedido, Math.round(base * CALIBRACION_DE_LARGO));
  const corrige = await contexto();
  await escribeGuion(ENCARGO, expediente(), corrige.ctx, previo);
  const p0 = corrige.pedidos.find((p) => p.includes('ESCRIBE EL CAPÍTULO c0'))!;
  assert.match(p0, new RegExp(`Largo: unas ${base} palabras`));
  assert.match(p0, new RegExp(`tu versión anterior tiene 9 palabras y este capítulo pide unas ${base}: añade unas ${base - 9}`));
});
