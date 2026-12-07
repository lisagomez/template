/**
 * La medida del p95 (PRP-024, fase 6): el percentil con su método escrito y el desglose por etapa leído de la traza de
 * cada pedido. En `tools/` hay varios percentiles con métodos distintos; este es el de rango más cercano, y la
 * evidencia lo lleva junto a la cifra.
 */
import { SPANS_ANUNCIOS } from '../dist/anuncios/index.js';
import type { SpanOtlp } from '../../plataforma/dist/obs/index.js';

export const METODO_PERCENTIL = 'rango más cercano: el valor en la posición ⌈p·n/100⌉ de la muestra ordenada, contando desde 1 (con n = 40, el p95 es el valor 38)';

/** Rango más cercano, con `p` en por ciento. Sin interpolar: la cifra es siempre un valor que se midió. */
export function percentil(xs: readonly number[], p: number): number | null {
  if (!xs.length) return null;
  const orden = [...xs].sort((a, b) => a - b);
  return orden[Math.max(1, Math.ceil((p * orden.length) / 100)) - 1]!;
}

export interface Resumen { readonly n: number; readonly p50: number | null; readonly p95: number | null; readonly max: number | null }

export const decima = <T extends number | null>(x: T): T => (x == null ? x : Math.round(x * 10) / 10) as T;

/** n, p50, p95 y máximo, a la décima. */
export function resume(xs: readonly number[]): Resumen {
  return { n: xs.length, p50: decima(percentil(xs, 50)), p95: decima(percentil(xs, 95)), max: decima(xs.length ? Math.max(...xs) : null) };
}

/** Las etapas del agente, con el nombre de su span y el de su padre: el árbol de la fase 5 sin el comando. */
export const ETAPAS = ['agente', 'herramienta', 'leeLote', 'analiza', 'anota'] as const;
/** Las de las propuestas (PRP-025, fase 4): en lugar de `analiza`, las órdenes abiertas, `propone` y `supervisa`. */
export const ETAPAS_PROPUESTAS = ['agente', 'herramienta', 'leeLote', 'leeOrdenes', 'propone', 'supervisa', 'anota'] as const;
export type Etapa = (typeof ETAPAS)[number] | (typeof ETAPAS_PROPUESTAS)[number];
const PADRE: Record<Etapa, Etapa | null> = {
  agente: null, herramienta: 'agente', leeLote: 'herramienta', analiza: 'herramienta', leeOrdenes: 'herramienta', propone: 'herramienta', supervisa: 'herramienta', anota: 'herramienta',
};
const esDe = (e: Etapa, nombre: string) => (e === 'herramienta' ? nombre.startsWith(SPANS_ANUNCIOS.herramienta('')) : nombre === SPANS_ANUNCIOS[e]);

const ms = (s: SpanOtlp) => Number(BigInt(s.endTimeUnixNano) - BigInt(s.startTimeUnixNano)) / 1e6;

/**
 * La duración de cada etapa de un pedido, en ms. Un pedido sin una etapa, con una repetida o colgada de otro padre
 * tumba la medición: un tiempo leído de un árbol roto no es el de esa etapa.
 */
export function etapasDe<E extends Etapa = (typeof ETAPAS)[number]>(spans: readonly SpanOtlp[], traceId: string, etapas: readonly E[] = ETAPAS as readonly Etapa[] as readonly E[]): Record<E, number> {
  const de = spans.filter((s) => s.traceId === traceId);
  const halla = (e: Etapa): SpanOtlp => {
    const xs = de.filter((s) => esDe(e, s.name));
    if (xs.length !== 1) throw new Error(`la traza ${traceId} trae ${xs.length} spans de ${e}, se esperaba 1`);
    return xs[0]!;
  };
  const vistos = Object.fromEntries(etapas.map((e) => [e, halla(e)])) as Record<Etapa, SpanOtlp>;
  for (const e of etapas) {
    const p = PADRE[e];
    if (p && vistos[e].parentSpanId !== vistos[p].spanId) throw new Error(`en la traza ${traceId}, ${e} no cuelga de ${p}`);
  }
  return Object.fromEntries(etapas.map((e) => [e, ms(vistos[e])])) as Record<E, number>;
}

/** La duración de un span por su nombre, en la traza dada (la raíz del comando en frío). */
export function duracionDe(spans: readonly SpanOtlp[], traceId: string, nombre: string): number {
  const xs = spans.filter((s) => s.traceId === traceId && s.name === nombre);
  if (xs.length !== 1) throw new Error(`la traza ${traceId} trae ${xs.length} spans «${nombre}», se esperaba 1`);
  return ms(xs[0]!);
}
