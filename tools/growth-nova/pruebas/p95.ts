/**
 * La medida del p95 del análisis de anuncios (PRP-024, fase 6): el percentil de rango más cercano, el desglose por
 * etapa que se niega a leer un árbol roto y los sintéticos del tamaño que fijó el laboratorio, aceptados por el lector
 * de cada lote. La corrida entera vive en `evidencia/p95-anuncios.ts`: aquí va lo que decide qué cifra sale.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { preparaLote, SPANS_ANUNCIOS } from '../dist/index.js';
import { ACCION_PLANTADA } from '../dist/sinteticos/index.js';
import type { SpanOtlp } from '../../plataforma/dist/obs/index.js';
import { ETAPAS_PROPUESTAS, etapasDe, percentil, resume } from '../evidencia/medida.ts';
import { componentesDeTamano, conciliacionDeTamano, pruebaABDeTamano, TAMANOS } from '../evidencia/tamanos.ts';

test('rango más cercano: con n = 40 el p95 es el valor 38, y la cifra es siempre un valor medido', () => {
  const xs = Array.from({ length: 40 }, (_, i) => 40 - i);
  assert.equal(percentil(xs, 95), 38);
  assert.equal(percentil(xs, 50), 20);
  assert.equal(percentil([7], 95), 7);
  assert.equal(percentil([], 95), null);
  // Contraprueba: el método de piso (floor(p·n)), que también vive en tools/, da otra cifra con la misma muestra.
  const piso = [...xs].sort((a, b) => a - b)[Math.min(39, Math.floor(0.95 * 40))];
  assert.equal(piso, 39);
  assert.deepEqual(resume([3.04, 1, 2.26]), { n: 3, p50: 2.3, p95: 3, max: 3 });
  assert.deepEqual(resume([]), { n: 0, p50: null, p95: null, max: null });
});

const T = 'a'.repeat(32);
const span = (name: string, spanId: string, padre: string | null, ms: number): SpanOtlp => ({
  traceId: T, spanId, ...(padre ? { parentSpanId: padre } : {}), name, kind: 1,
  startTimeUnixNano: '1000000000', endTimeUnixNano: String(1_000_000_000 + ms * 1_000_000), attributes: [], status: { code: 0 },
});
const ARBOL = [
  span(SPANS_ANUNCIOS.comando('anuncios-pide'), 'c', null, 50),
  span(SPANS_ANUNCIOS.agente, 'g', 'c', 40),
  span(SPANS_ANUNCIOS.herramienta('growth-nova.anuncios_componentes'), 'h', 'g', 30),
  span(SPANS_ANUNCIOS.leeLote, 'l', 'h', 5),
  span(SPANS_ANUNCIOS.analiza, 'a', 'h', 20),
  span(SPANS_ANUNCIOS.anota, 'n', 'h', 2),
];

const ARBOL_PROPUESTAS = [
  span(SPANS_ANUNCIOS.agente, 'g', null, 40),
  span(SPANS_ANUNCIOS.herramienta('growth-nova.anuncios_propuestas'), 'h', 'g', 35),
  span(SPANS_ANUNCIOS.leeLote, 'l', 'h', 3),
  span(SPANS_ANUNCIOS.leeOrdenes, 'o', 'h', 1),
  span(SPANS_ANUNCIOS.propone, 'p', 'h', 18),
  span(SPANS_ANUNCIOS.supervisa, 's', 'h', 11),
  span(SPANS_ANUNCIOS.anota, 'n', 'h', 2),
];

test('el árbol de las propuestas (PRP-025, fase 4) se lee con sus etapas; con las del análisis, no (contraprueba)', () => {
  assert.deepEqual(etapasDe(ARBOL_PROPUESTAS, T, ETAPAS_PROPUESTAS), { agente: 40, herramienta: 35, leeLote: 3, leeOrdenes: 1, propone: 18, supervisa: 11, anota: 2 });
  assert.throws(() => etapasDe(ARBOL_PROPUESTAS, T), /0 spans de analiza/);
  assert.throws(() => etapasDe(ARBOL_PROPUESTAS.filter((s) => s.spanId !== 's'), T, ETAPAS_PROPUESTAS), /0 spans de supervisa/);
});

test('el desglose por etapa lee el árbol de la fase 5 y se niega a leer uno roto', () => {
  assert.deepEqual(etapasDe(ARBOL, T), { agente: 40, herramienta: 30, leeLote: 5, analiza: 20, anota: 2 });
  assert.throws(() => etapasDe(ARBOL.filter((s) => s.spanId !== 'a'), T), /0 spans de analiza/);
  assert.throws(() => etapasDe([...ARBOL, ARBOL[4]!], T), /2 spans de analiza/);
  assert.throws(() => etapasDe(ARBOL.map((s) => (s.spanId === 'a' ? { ...s, parentSpanId: 'g' } : s)), T), /analiza no cuelga de herramienta/);
  assert.throws(() => etapasDe(ARBOL, 'b'.repeat(32)), /0 spans de agente/);
});

test('los sintéticos: el tamaño es el que fijó el laboratorio, sin filas repetidas, y el lector de cada lote los acepta', () => {
  assert.deepEqual(TAMANOS, { componentes: { anuncios: 30, titulos: 5, dias: 90 }, prueba_ab: { celdas: 3, dias: 14 }, conciliacion: { conjuntos: 20, dias: 90 } });
  // Componentes con la forma del tamaño fijado y menos días: generar las 13 500 filas tarda segundos, y lo corre la evidencia.
  const c = componentesDeTamano({ anuncios: 2, titulos: 5, dias: 3 });
  const titulo = (f: Record<string, unknown>) => (f.title_asset as { id: string }).id;
  assert.equal(c.data.length, 2 * 5 * 3);
  assert.equal(new Set(c.data.map(titulo)).size, 5);
  assert.equal(new Set(c.data.map((f) => f.ad_id)).size, 2);
  assert.equal(new Set(c.data.map((f) => `${String(f.ad_id)}/${titulo(f)}/${String(f.date_start)}`)).size, c.data.length);
  const ab = pruebaABDeTamano(TAMANOS.prueba_ab);
  assert.equal(ab.insights.data.length, 3 * 14);
  const v = conciliacionDeTamano(TAMANOS.conciliacion);
  assert.equal(v.insights.data.length, 20 * 90);
  assert.equal(new Set(v.insights.data.map((f) => f.adset_id)).size, 20);
  assert.equal(new Set(v.insights.data.map((f) => `${String(f.adset_id)}/${String(f.date_start)}`)).size, v.insights.data.length);
  assert.throws(() => conciliacionDeTamano({ conjuntos: 3, dias: 2 }), /de 2 en 2/);

  // El lector de cada lote, como al cargar: RF-123 rechaza un campo que su consulta no pide.
  const b = (x: unknown) => new TextEncoder().encode(JSON.stringify(x));
  const comun = { plazoDias: 30, cargadoPor: 'laboratorio', ahora: new Date('2026-12-06T12:00:00.000Z') };
  const leidas = (l: ReturnType<typeof preparaLote>) => ('meta' in l.datos ? l.datos.meta.dias.length : 'filas' in l.datos ? l.datos.filas.length : 0);
  assert.equal(leidas(preparaLote({ lectura: { tipo: 'componentes', accion: ACCION_PLANTADA, dimension: 'title_asset', ausenteEsCero: true }, export: b(c), ...comun })), 30);
  assert.equal(leidas(preparaLote({ lectura: { tipo: 'prueba_ab', accion: ACCION_PLANTADA, ausenteEsCero: true }, export: b(ab), ...comun })), 42);
  const conciliacion = { lectura: { tipo: 'conciliacion' as const, accion: ACCION_PLANTADA, ausenteEsCero: true }, export: b(v.insights), registro: b(v.registro), margen: '0.37', baseMargen: 'sin IVA', ...comun };
  assert.equal(leidas(preparaLote(conciliacion)), 90);
});
