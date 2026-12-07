/**
 * Componentes del anuncio con verdad plantada, con la forma de la respuesta de Insights desglosada por `title_asset`.
 * Tres títulos con su efecto REAL sobre la conversión y dos públicos: frío y tibio (el tibio compra 4 veces más).
 *
 *  - `entrega: 'al-azar'`: cada título se reparte por igual entre los dos públicos, como en un experimento.
 *  - `entrega: 'de-meta'`: imita el reparto de Meta, que enseña cada componente a quien predice que responderá: el
 *    título C va sobre todo al público tibio. C «convierte más» sin ser mejor: la trampa de la correlación.
 *
 * El mejor de verdad es A (efecto 1.25); B y C valen lo mismo (1.0). Misma semilla, misma respuesta.
 */
import { muestreador } from '../bayes/distribuciones.js';
import { sorteador } from './guion.js';

export const ACCION_PLANTADA = 'offsite_conversion.fb_pixel_purchase';

export interface TituloPlantado { readonly id: string; readonly texto: string; readonly efecto: number; readonly ctr: number; readonly tibioDeMeta: number }

export const TITULOS_PLANTADOS: readonly TituloPlantado[] = [
  { id: '120210000000000001', texto: 'Envío gratis hoy', efecto: 1.25, ctr: 0.016, tibioDeMeta: 0.25 },
  { id: '120210000000000002', texto: 'Nueva colección', efecto: 1.0, ctr: 0.013, tibioDeMeta: 0.25 },
  { id: '120210000000000003', texto: 'Te lo apartamos 24 horas', efecto: 1.0, ctr: 0.014, tibioDeMeta: 0.8 },
];

/** Conversiones por impresión de cada público, antes del efecto del título. */
export const BASE_PLANTADA = { frio: 0.00012, tibio: 0.00048 } as const;
const CPM = 60;
const TICKET = 850;

export type Entrega = 'al-azar' | 'de-meta';

const tibioDe = (t: TituloPlantado, e: Entrega) => (e === 'al-azar' ? 0.5 : t.tibioDeMeta);

/** La conversión por impresión que se observaría en promedio con esa entrega (lo que el análisis debe recuperar). */
export function conversionEsperada(t: TituloPlantado, e: Entrega): number {
  const tibio = tibioDe(t, e);
  return ((1 - tibio) * BASE_PLANTADA.frio + tibio * BASE_PLANTADA.tibio) * t.efecto;
}

export function respuestaDeTitulos(o: { semilla: number; entrega: Entrega; dias?: number; titulos?: readonly TituloPlantado[] }): { data: Record<string, unknown>[] } {
  const s = sorteador(o.semilla);
  const data: Record<string, unknown>[] = [];
  for (let d = 0; d < (o.dias ?? 30); d++) {
    const fecha = new Date(Date.UTC(2026, 10, 1 + d)).toISOString().slice(0, 10);
    for (const t of o.titulos ?? TITULOS_PLANTADOS) {
      const impresiones = 14_000 + s.binomial(2000, 0.5);
      const tibias = s.binomial(impresiones, tibioDe(t, o.entrega));
      const compras = s.poisson((impresiones - tibias) * BASE_PLANTADA.frio * t.efecto) + s.poisson(tibias * BASE_PLANTADA.tibio * t.efecto);
      const fila: Record<string, unknown> = {
        date_start: fecha, date_stop: fecha, ad_id: '120210000000009001', ad_name: 'Creativo dinámico · colección de invierno',
        title_asset: { text: t.texto, id: t.id },
        impressions: String(impresiones), clicks: String(s.binomial(impresiones, t.ctr)), spend: ((impresiones * CPM) / 1000).toFixed(2),
      };
      // Meta omite los tipos de acción sin ocurrencias: un día sin compras no trae `actions`.
      if (compras > 0) {
        fila.actions = [{ action_type: ACCION_PLANTADA, value: String(compras) }];
        fila.action_values = [{ action_type: ACCION_PLANTADA, value: (compras * TICKET).toFixed(2) }];
      }
      data.push(fila);
    }
  }
  return { data };
}

/**
 * Títulos con otra verdad, para calibrar `lanzar_prueba_ab` (PRP-025, fase 3). Los mismos tres ids, y un escenario de tres,
 * cada uno con probabilidad 1/3:
 *  - ruido: el mismo efecto y el mismo reparto (la mitad al público tibio): lo que se vea distinto es azar;
 *  - correlación: el mismo efecto y un reparto de Meta U(0.2, 0.8) hacia el tibio: rinden distinto por el público;
 *  - causa: un título U(10 %, 40 %) mejor, con el reparto de la correlación.
 */
export function titulosAleatorios(semilla: number): TituloPlantado[] {
  const s = muestreador(semilla + 6_007);
  const escenario = Math.floor(s.uniforme() * 3);
  const mejor = Math.floor(s.uniforme() * TITULOS_PLANTADOS.length);
  const ventaja = 1.1 + 0.3 * s.uniforme();
  return TITULOS_PLANTADOS.map((t, i) => {
    const tibioDeMeta = escenario === 0 ? 0.5 : 0.2 + 0.6 * s.uniforme();
    return { ...t, efecto: escenario === 2 && i === mejor ? ventaja : 1, tibioDeMeta };
  });
}
