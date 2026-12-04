/**
 * Ventas registradas con verdad plantada, para cuadrarlas con lo que Meta se atribuye (`creativos/conciliacion.ts`).
 * Cada día:
 *  - Meta se atribuye A compras distintas (Poisson según el gasto de cada conjunto);
 *  - de esas, una fracción plantada es incremental: sin el anuncio no habrían ocurrido. Las demás habrían ocurrido igual;
 *  - el registro tiene las A, una vez cada una, más las ventas que Meta no se atribuye (Poisson por día);
 *  - con `duplicadas`, Meta cuenta además una fracción de sus compras dos veces (una compra que llega repetida).
 *
 * La fracción incremental no se ve en ninguna de las dos fuentes: se sortea con su propia semilla, y con cualquier
 * fracción la conciliación sale igual. Por eso cuadrar no mide incrementalidad. Misma semilla, mismas respuestas.
 */
import { muestreador, type Muestreador } from '../bayes/distribuciones.js';
import { ACCION_PLANTADA } from './creativos.js';

/** Margen de contribución del cliente sintético: equilibrio en ROAS 2.5. */
export const MARGEN_PLANTADO = 0.4;
/** De lo que Meta se atribuye, la parte que de verdad causó. */
export const INCREMENTAL_PLANTADO = 0.6;

export interface DiaAtribuido { readonly fecha: string; readonly compras: number; readonly valor: number }
export interface VerdadDeVentas { readonly fecha: string; readonly atribuidas: number; readonly incrementales: number; readonly valorIncremental: number }

const binomial = (s: Muestreador, n: number, p: number): number => { let x = 0; for (let i = 0; i < n; i++) if (s.uniforme() < p) x += 1; return x; };
const centavos = (x: number) => Math.round(x * 100) / 100;

/** El registro de la tienda a partir de lo que Meta se atribuye cada día (compras distintas, sin las repetidas). */
export function registroDesdeMeta(dias: readonly DiaAtribuido[], o: { semilla: number; organicasPorDia?: number; ticketOrganico?: number; incremental?: number }) {
  const s = muestreador(o.semilla), sv = muestreador(o.semilla + 7919);
  const ventas: { fecha: string; total: number; pedidos: number }[] = [];
  const verdad: VerdadDeVentas[] = [];
  for (const d of dias) {
    const organicas = s.poisson(o.organicasPorDia ?? 6);
    let total = d.valor;
    for (let i = 0; i < organicas; i++) total += centavos((o.ticketOrganico ?? 760) * (0.6 + 0.8 * s.uniforme()));
    if (d.compras + organicas) ventas.push({ fecha: d.fecha, total: centavos(total), pedidos: d.compras + organicas });
    const incrementales = binomial(sv, d.compras, o.incremental ?? INCREMENTAL_PLANTADO);
    verdad.push({ fecha: d.fecha, atribuidas: d.compras, incrementales, valorIncremental: d.compras ? (d.valor * incrementales) / d.compras : 0 });
  }
  const fechas = dias.map((d) => d.fecha).sort();
  return { registro: { desde: fechas[0]!, hasta: fechas[fechas.length - 1]!, ventas }, verdad };
}

const CONJUNTOS = [['120200000000020001', 'Ventas · Catálogo', 0.6], ['120200000000020002', 'Ventas · Remarketing', 0.4]] as const;

/**
 * Una campaña de ventas sintética de `dias` días desde el lunes 2 de noviembre de 2026 (dos conjuntos, una fila por conjunto y
 * día, con la forma de Insights) y su registro de ventas. `roasReal`: el ROAS que Meta reportaría en promedio sin repetidas.
 */
export function ventasPlantadas(o: { semilla: number; dias?: number; gastoPorDia?: number; comprasPorMil?: number; ticket?: number; duplicadas?: number; organicasPorDia?: number; incremental?: number }) {
  const s = muestreador(o.semilla + 104_729);
  const tasa = o.comprasPorMil ?? 3, ticket = o.ticket ?? 850;
  const data: Record<string, unknown>[] = [];
  const atribuidos: DiaAtribuido[] = [];
  for (let d = 0; d < (o.dias ?? 28); d++) {
    const fecha = new Date(Date.UTC(2026, 10, 2 + d)).toISOString().slice(0, 10);
    let compras = 0, valor = 0;
    for (const [id, nombre, parte] of CONJUNTOS) {
      const gasto = centavos((o.gastoPorDia ?? 1500) * parte * (0.8 + 0.4 * s.uniforme()));
      const n = s.poisson((gasto / 1000) * tasa);
      const v = centavos(Array.from({ length: n }, () => ticket * (0.7 + 0.6 * s.uniforme())).reduce((a, b) => a + b, 0));
      const repetidas = binomial(s, n, o.duplicadas ?? 0);
      const fila: Record<string, unknown> = { date_start: fecha, date_stop: fecha, campaign_id: '120210000000020000', campaign_name: 'Ventas', adset_id: id, adset_name: nombre, spend: gasto.toFixed(2) };
      // Meta omite los tipos de acción sin ocurrencias: un día sin compras no trae `actions`.
      if (n > 0) {
        fila.actions = [{ action_type: ACCION_PLANTADA, value: String(n + repetidas) }];
        fila.action_values = [{ action_type: ACCION_PLANTADA, value: centavos(v + (v * repetidas) / n).toFixed(2) }];
      }
      data.push(fila);
      compras += n; valor += v;
    }
    atribuidos.push({ fecha, compras, valor: centavos(valor) });
  }
  const { registro, verdad } = registroDesdeMeta(atribuidos, { semilla: o.semilla, organicasPorDia: o.organicasPorDia, incremental: o.incremental });
  return { insights: { data }, registro, verdad, roasReal: (tasa * ticket) / 1000 };
}
