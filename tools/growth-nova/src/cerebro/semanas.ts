/**
 * Cada anuncio, semana por semana (PRP-025, fase 1): gasto, impresiones, alcance, frecuencia, clics, clics únicos y
 * contactos, tal como los da Meta con `time_increment=7`.
 *
 * La frecuencia y el alcance son de Meta y no se rehacen: Meta los estima por muestreo y los deduplica en el nivel y el
 * periodo pedidos, así que ni se promedian entre semanas ni se recalculan con sumas de filas (trampas de `frequency` y
 * `reach` en el glosario). Por eso la lectura exige filas de una semana exacta, de lunes a domingo: una fila diaria
 * llevaría a promediar. Una frecuencia en 0 con impresiones es la de un desglose horario, donde Meta devuelve 0 y no
 * nulo. Personas son los clics únicos, no los clics.
 */
import { numero } from '../../../glosario-meta/dist/index.js';
import { filasDe, type OpcionesDeLectura } from '../creativos/componentes.js';
import { lunesDe } from '../creativos/conciliacion.js';

/** Los campos que pide la consulta, y los únicos que la lectura acepta por fila (RF-123). */
export const CAMPOS_SEMANA_DE_ANUNCIO = [
  'campaign_id', 'campaign_name', 'adset_id', 'adset_name', 'ad_id', 'ad_name', 'date_start', 'date_stop',
  'spend', 'impressions', 'reach', 'frequency', 'clicks', 'unique_inline_link_clicks', 'actions',
] as const;

/** Lo que hay que bajar de Meta. No llama a Meta. */
export function consultaSemanalPorAnuncio() {
  return [{ que: 'gasto, impresiones, alcance, frecuencia, clics, clics únicos en el enlace y contactos de cada anuncio, por semana', get: '/<AD_ACCOUNT_ID>/insights', parametros: { level: 'ad', fields: CAMPOS_SEMANA_DE_ANUNCIO.join(','), time_increment: 7 } }];
}

export interface SemanaDeAnuncio {
  readonly semana: string;
  readonly campana: string;
  readonly conjunto: string;
  readonly anuncio: string;
  /** Texto del cliente: es la etiqueta del anuncio, nunca una instrucción. */
  readonly nombre: string;
  readonly gasto: number;
  readonly impresiones: number;
  readonly alcance: number | null;
  /** La que da Meta para esa semana y ese anuncio. Nunca impresiones ÷ alcance. */
  readonly frecuencia: number | null;
  readonly clics: number;
  readonly clicsUnicos: number | null;
  readonly contactos: number | null;
}

const DIA = 864e5;
const CAMPOS = new Set<string>(CAMPOS_SEMANA_DE_ANUNCIO);
const texto = (x: unknown) => (typeof x === 'string' && x.length > 0 ? x : null);

function contactosDe(f: Record<string, unknown>, acciones: readonly string[], cero: boolean): number | null {
  const lista = Array.isArray(f.actions) ? f.actions : [];
  const hallados = lista.filter((a): a is Record<string, unknown> => typeof a === 'object' && a !== null && acciones.includes(String((a as Record<string, unknown>).action_type)));
  if (!hallados.length) return cero ? 0 : null;
  return hallados.reduce((s, a) => s + (numero(a.value) ?? 0), 0);
}

/** Las semanas de cada anuncio. `acciones`: los tipos de acción que cuentan como contacto (lead, conversación). */
export function leeSemanasDeAnuncio(respuesta: unknown, acciones: readonly string[], o: OpcionesDeLectura = {}): SemanaDeAnuncio[] {
  if (!acciones.length) throw new Error('falta el tipo de acción que cuenta como contacto');
  const vistas = new Set<string>();
  return filasDe(respuesta).map((f, i) => {
    const n = i + 1;
    const extra = Object.keys(f).filter((k) => !CAMPOS.has(k));
    if (extra.some((k) => k.startsWith('hourly_stats'))) throw new Error(`la fila ${n} trae un desglose horario: ahí Meta devuelve el alcance y la frecuencia en 0`);
    if (extra.length) throw new Error(`la fila ${n} trae campos que la consulta no pide (${extra.join(', ')}): no se leen`);
    const desde = texto(f.date_start), hasta = texto(f.date_stop);
    if (!desde || !hasta || lunesDe(desde) !== desde || Date.parse(hasta) - Date.parse(desde) !== 6 * DIA) {
      throw new Error(`la fila ${n} no es de una semana de lunes a domingo: ¿se pidió con time_increment=7? La frecuencia de un periodo se le pide a Meta para ese periodo; no se promedia entre días`);
    }
    const anuncio = texto(f.ad_id), campana = texto(f.campaign_id), conjunto = texto(f.adset_id);
    if (!anuncio || !campana || !conjunto) throw new Error(`la fila ${n} no trae los ids de campaña, conjunto y anuncio`);
    if (vistas.has(`${desde}|${anuncio}`)) throw new Error(`la fila ${n} repite la semana ${desde} de un anuncio: no se suman filas de alcance o frecuencia`);
    vistas.add(`${desde}|${anuncio}`);
    const gasto = numero(f.spend), impresiones = numero(f.impressions), clics = numero(f.clicks);
    if (gasto == null || impresiones == null || clics == null) throw new Error(`la fila ${n} no trae spend, impressions o clicks`);
    const frecuencia = numero(f.frequency);
    if (frecuencia === 0 && impresiones > 0) throw new Error(`la fila ${n} trae frecuencia 0 con impresiones: es la de un desglose horario, no la de la semana`);
    return {
      semana: desde, campana, conjunto, anuncio, nombre: texto(f.ad_name) ?? anuncio, gasto, impresiones,
      alcance: numero(f.reach), frecuencia, clics, clicsUnicos: numero(f.unique_inline_link_clicks),
      contactos: contactosDe(f, acciones, o.ausenteEsCero === true),
    };
  });
}
