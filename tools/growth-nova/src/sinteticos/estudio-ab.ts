/**
 * Una prueba A/B de Meta con verdad plantada: el título como variable, una celda por título, cada celda con su conjunto de
 * anuncios idéntico salvo el título (la forma de un estudio `SPLIT_TEST` a nivel de conjunto). Usa los mismos títulos, públicos y conversiones de `creativos.ts`, así que
 * el tablero puede contar las dos historias con los mismos datos de fondo.
 *
 *  - `reparto: 'al-azar'`: Meta reparte el público al azar en grupos que no se traslapan; cada celda recibe la misma
 *    mezcla de público frío y tibio. La diferencia entre celdas es la del título.
 *  - `reparto: 'informal'`: lo que Meta desaconseja, prender y apagar conjuntos a mano. Cada versión llega al público
 *    que la entrega de Meta le busca (el `tibioDeMeta` de cada título), y la prueba deja de ser un experimento.
 *
 * El control es «Nueva colección» (el título actual). El mejor de verdad es «Envío gratis hoy» (efecto 1.25): cuesta
 * 20 % menos por compra que el control; «Te lo apartamos 24 horas» cuesta lo mismo que el control. Misma semilla, misma respuesta.
 */
import { sorteador } from './guion.js';
import { ACCION_PLANTADA, BASE_PLANTADA, TITULOS_PLANTADOS, conversionEsperada, type TituloPlantado } from './creativos.js';

export interface CeldaPlantada { readonly celda: string; readonly nombre: string; readonly conjunto: string; readonly anuncio: string; readonly porcentaje: number; readonly titulo: TituloPlantado; readonly esControl: boolean }

const titulo = (texto: string) => TITULOS_PLANTADOS.find((t) => t.texto === texto)!;

export const CELDAS_PLANTADAS: readonly CeldaPlantada[] = [
  { celda: '6100000000000000001', nombre: 'Control · Nueva colección', conjunto: '120200000000010001', anuncio: '120210000000010001', porcentaje: 34, titulo: titulo('Nueva colección'), esControl: true },
  { celda: '6100000000000000002', nombre: 'Envío gratis hoy', conjunto: '120200000000010002', anuncio: '120210000000010002', porcentaje: 33, titulo: titulo('Envío gratis hoy'), esControl: false },
  { celda: '6100000000000000003', nombre: 'Te lo apartamos 24 horas', conjunto: '120200000000010003', anuncio: '120210000000010003', porcentaje: 33, titulo: titulo('Te lo apartamos 24 horas'), esControl: false },
];

/** Impresiones diarias de toda la prueba; cada celda recibe su porcentaje. */
const IMPRESIONES_DIA = 48_000;
const CPM = 60;
const TICKET = 850;

export type Reparto = 'al-azar' | 'informal';

const entregaDe = (r: Reparto): 'al-azar' | 'de-meta' => (r === 'al-azar' ? 'al-azar' : 'de-meta');

/** La conversión por impresión que se observaría en promedio en esa celda con ese reparto y ese efecto. */
export function conversionDeCelda(c: CeldaPlantada, r: Reparto, efecto = c.titulo.efecto): number {
  return conversionEsperada({ ...c.titulo, efecto }, entregaDe(r));
}

/** El cambio REAL del costo por compra de la celda frente al control (mismo CPM en todas: costo ∝ 1 / conversión). */
export function cambioDeCostoPlantado(c: CeldaPlantada, r: Reparto, efectos?: readonly number[]): number {
  const control = CELDAS_PLANTADAS.find((x) => x.esControl)!;
  const ef = (x: CeldaPlantada) => efectos?.[CELDAS_PLANTADAS.indexOf(x)] ?? x.titulo.efecto;
  return conversionDeCelda(control, r, ef(control)) / conversionDeCelda(c, r, ef(c)) - 1;
}

/**
 * Lo que se bajaría de Meta para analizar la prueba: las celdas del estudio (`GET /<AD_STUDY_ID>/cells`, con la forma de
 * la respuesta de ejemplo de Meta) y los Insights diarios de cada conjunto de anuncios. `efectos` reemplaza el efecto de cada celda (en el orden de CELDAS_PLANTADAS): con todos
 * iguales es una prueba A/A.
 */
export function respuestaDePruebaAB(o: { semilla: number; dias?: number; reparto?: Reparto; efectos?: readonly number[] }) {
  const s = sorteador(o.semilla);
  const reparto = o.reparto ?? 'al-azar';
  const celdas = { data: CELDAS_PLANTADAS.map((c) => ({ id: c.celda, name: c.nombre, treatment_percentage: c.porcentaje, adsets: { data: [{ id: c.conjunto }] } })) };
  const data: Record<string, unknown>[] = [];
  for (let d = 0; d < (o.dias ?? 21); d++) {
    const fecha = new Date(Date.UTC(2026, 10, 2 + d)).toISOString().slice(0, 10);
    CELDAS_PLANTADAS.forEach((c, i) => {
      const efecto = o.efectos?.[i] ?? c.titulo.efecto;
      const media = (IMPRESIONES_DIA * c.porcentaje) / 100;
      const impresiones = Math.round(media * 0.9) + s.binomial(Math.round(media * 0.2), 0.5);
      const tibio = reparto === 'al-azar' ? 0.5 : c.titulo.tibioDeMeta;
      const tibias = s.binomial(impresiones, tibio);
      const compras = s.poisson((impresiones - tibias) * BASE_PLANTADA.frio * efecto) + s.poisson(tibias * BASE_PLANTADA.tibio * efecto);
      const fila: Record<string, unknown> = {
        date_start: fecha, date_stop: fecha, adset_id: c.conjunto, adset_name: `Prueba de títulos · ${c.nombre}`, ad_id: c.anuncio, ad_name: c.titulo.texto,
        impressions: String(impresiones), clicks: String(s.binomial(impresiones, c.titulo.ctr)), spend: ((impresiones * CPM) / 1000).toFixed(2),
      };
      // Meta omite los tipos de acción sin ocurrencias: un día sin compras no trae `actions`.
      if (compras > 0) {
        fila.actions = [{ action_type: ACCION_PLANTADA, value: String(compras) }];
        fila.action_values = [{ action_type: ACCION_PLANTADA, value: (compras * TICKET).toFixed(2) }];
      }
      data.push(fila);
    });
  }
  return { celdas, insights: { data } };
}
