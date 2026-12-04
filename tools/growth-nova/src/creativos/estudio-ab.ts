/**
 * Los resultados de una prueba A/B de Meta (un estudio `SPLIT_TEST`) con el kernel bayesiano: una celda por versión de
 * lo que se prueba (aquí, el título), con el mismo estimador que los componentes del anuncio (`estimaGrupos`).
 *
 * La diferencia con el desglose por componente es el reparto. En una prueba A/B Meta reparte el público al azar en grupos
 * que no se traslapan, así que la diferencia entre celdas se debe a la versión y no al público que le tocó: aquí el
 * resultado sí se lee como causa, dentro de la prueba. Cada afirmación sobre Meta lleva su cita (CITAS_PRUEBA_AB).
 *
 * Además de lo de cada celda (costo por resultado, probabilidad de ser la mejor, pérdida esperada), da el cambio del costo
 * frente al control con su intervalo del 90 %, la regla de Meta (65 %) junto a la del kernel (pérdida esperada < 2 % del
 * mejor) y cómo evolucionó la decisión día por día: cuándo se habría podido decidir con cada regla.
 */
import { numero } from '../../../glosario-meta/dist/index.js';
import { cuantiles, estimaGrupos, type EstimacionDeComponente, type FilaDeComponente, type OpcionesDeLectura } from './componentes.js';

export interface CitaDeMeta { readonly url: string; readonly texto: string }

const AYUDA = 'https://www.facebook.com/business/help/';
const GUIA = 'https://developers.facebook.com/documentation/ads-commerce/marketing-api/guides/split-testing';

/** Lo que dice Meta de sus pruebas A/B, literal (verificado con el lector de citas del glosario el 2026-12-04). */
export const CITAS_PRUEBA_AB = {
  reparto: { url: `${AYUDA}1738164643098669`, texto: 'Each version is shown to a segment of your audience, ensuring nobody sees both, then the test determines which version performs best.' },
  sinTraslape: { url: GUIA, texto: 'The API automates audience division, ensures no overlap between groups and helps you to test different variables.' },
  unaVariable: { url: GUIA, texto: 'Select only one variable per test.' },
  ganador: { url: `${AYUDA}166313650471318`, texto: 'The winning campaign is determined by comparing the cost per result of each campaign' },
  simulacion: { url: `${AYUDA}166313650471318`, texto: 'Based on the activity observed during the test, Meta simulates possible outcomes tens of thousands of times to determine how often winning outcomes would have won.' },
  umbral: { url: `${AYUDA}239549606692303`, texto: 'For A/B tests, a 65 percent or higher confidence percentage represents a winning result.' },
  duracion: { url: `${AYUDA}290009911394576`, texto: 'For the most reliable results, run tests for at least 7 days.' },
  informal: { url: `${AYUDA}1738164643098669`, texto: 'Informal testing can lead to inefficient ad delivery and unreliable test results.' },
} as const satisfies Record<string, CitaDeMeta>;

/** La confianza desde la que Meta declara un ganador en una prueba A/B (CITAS_PRUEBA_AB.umbral). */
export const UMBRAL_META = 0.65;
/** Los días mínimos que Meta recomienda (CITAS_PRUEBA_AB.duracion). */
export const DIAS_MINIMOS_META = 7;

export const ALCANCE_PRUEBA_AB = 'Causal dentro de la prueba: Meta reparte el público al azar en grupos que no se traslapan, así que la diferencia entre celdas se debe a la versión (el título y cómo Meta entrega cada una), no al público que le tocó. Vale para ese público, ese periodo y esa atribución.';

const CAMPOS = ['adset_id', 'adset_name', 'ad_id', 'ad_name', 'date_start', 'date_stop', 'impressions', 'clicks', 'spend', 'actions', 'action_values'] as const;

/** Las lecturas para analizar una prueba: celdas (campos del ejemplo de lectura de Meta), Insights diarios y, opcional, lo que reporta Meta. */
export function consultaDePruebaAB() {
  return [
    { que: 'las celdas del estudio y qué conjunto o campaña tiene cada una', get: '/<AD_STUDY_ID>/cells', parametros: { fields: 'name,treatment_percentage,campaigns,adsets,adaccounts' } },
    { que: 'los Insights diarios de cada conjunto de cada celda', get: '/<AD_SET_ID>/insights', parametros: { level: 'ad', fields: CAMPOS.join(','), time_increment: 1 } },
    { que: 'opcional: los objetivos del estudio', get: '/<AD_STUDY_ID>/objectives', parametros: { fields: 'id,name' } },
    { que: 'opcional: lo que reporta Meta de ese objetivo', get: '/<OBJECTIVE_ID>', parametros: { fields: 'results' } },
  ];
}

export interface CeldaDeEstudio { readonly id: string; readonly nombre: string; readonly porcentaje: number | null; readonly objetos: ReadonlySet<string> }

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : objeto(x) && Array.isArray(x.data) ? x.data : []);
const ids = (x: unknown): string[] => lista(x).map((v) => (objeto(v) ? v.id : v)).filter((v) => v != null).map(String);

/** Las celdas de la respuesta de `/<AD_STUDY_ID>/cells`: los conjuntos, campañas o anuncios que tiene cada una. */
export function celdasDe(respuesta: unknown): CeldaDeEstudio[] {
  const celdas = lista(respuesta).filter(objeto).map((c, i) => {
    const objetos = new Set([...ids(c.adsets), ...ids(c.campaigns), ...ids(c.ads)]);
    if (!objetos.size) throw new Error(`la celda ${String(c.name ?? i + 1)} no trae conjuntos, campañas ni anuncios: ¿se pidió con fields=…,adsets,campaigns?`);
    return { id: String(c.id ?? c.name ?? i + 1), nombre: String(c.name ?? c.id ?? `Celda ${i + 1}`), porcentaje: numero(c.treatment_percentage), objetos };
  });
  if (celdas.length < 2) throw new Error('una prueba A/B tiene al menos dos celdas');
  return celdas;
}

const filasDe = (r: unknown): Record<string, unknown>[] => (Array.isArray(r) && r.every((p) => objeto(p) && Array.isArray(p.data)) ? r : [r]).flatMap((p) => lista(p)).filter(objeto);

function accionDe(fila: Record<string, unknown>, campo: string, accion: string, cero: boolean): number | null {
  const hallada = lista(fila[campo]).find((a) => objeto(a) && a.action_type === accion);
  return objeto(hallada) ? numero(hallada.value) : cero ? 0 : null;
}

/** Las filas de Insights de la prueba, cada una en su celda (por conjunto, campaña o anuncio). Una fila sin celda no se adivina. */
export function leePruebaAB(entrada: { celdas: unknown; insights: unknown }, accion: string, o: OpcionesDeLectura = {}): FilaDeComponente[] {
  const celdas = celdasDe(entrada.celdas);
  return filasDe(entrada.insights).map((f, i) => {
    const claves = ['adset_id', 'campaign_id', 'ad_id'].map((k) => f[k]).filter((v) => v != null).map(String);
    const suyas = celdas.filter((c) => claves.some((k) => c.objetos.has(k)));
    if (suyas.length !== 1) throw new Error(`la fila ${i + 1} (${claves.join(', ') || 'sin adset_id, campaign_id ni ad_id'}) cae en ${suyas.length} celdas: debe caer en una`);
    const c = suyas[0]!;
    return {
      componente: c.id, etiqueta: c.nombre, fecha: typeof f.date_start === 'string' ? f.date_start : null,
      impressions: numero(f.impressions), clicks: numero(f.clicks), spend: numero(f.spend),
      conversiones: accionDe(f, 'actions', accion, o.ausenteEsCero === true), valor: accionDe(f, 'action_values', accion, o.ausenteEsCero === true),
    };
  });
}

export interface CeldaEstimada extends EstimacionDeComponente {
  readonly porcentaje: number | null;
  readonly esControl: boolean;
  /** Costo por resultado de la celda ÷ el del control − 1 (negativo: más barata), intervalo del 90 %. */
  readonly cambioCostoVsControl: readonly [number, number, number] | null;
  readonly probMasBarataQueControl: number | null;
}

export interface PuntoDeEvolucion { readonly dia: number; readonly fecha: string; readonly celda: string; readonly etiqueta: string; readonly probMejor: number | null; readonly perdidaEsperada: number | null; readonly decidido: boolean }

export interface AnalisisDePruebaAB {
  readonly accion: string;
  readonly control: string | null;
  readonly celdas: readonly CeldaEstimada[];
  readonly decision: { readonly tipo: 'decidido' | 'explorar'; readonly porque: string; readonly umbral: number } | null;
  readonly ganador: { readonly celda: string; readonly etiqueta: string; readonly probMejor: number; readonly reglaMeta: boolean; readonly reglaKernel: boolean } | null;
  /** Desde qué día (1 = el primero) la decisión ya no cambió hasta el final, con cada regla; null si nunca se sostuvo. */
  readonly diaDecisionKernel: number | null;
  readonly diaDecisionMeta: number | null;
  readonly dias: number;
  readonly evolucion: readonly PuntoDeEvolucion[];
  readonly avisos: readonly string[];
  readonly alcance: string;
}

const mejorDe = <T extends { probMejor: number | null }>(xs: readonly T[]): T | null => xs.reduce<T | null>((a, x) => (x.probMejor != null && (a == null || x.probMejor > a.probMejor!) ? x : a), null);

/** Desde qué día (1-based) la condición se sostiene hasta el final con el mismo ganador. */
function diaSostenido(evol: readonly PuntoDeEvolucion[], fechas: readonly string[], ganador: string, cumple: (mejor: PuntoDeEvolucion) => boolean): number | null {
  let desde: number | null = null;
  fechas.forEach((f, i) => {
    const mejor = mejorDe(evol.filter((p) => p.fecha === f));
    const ok = mejor != null && mejor.celda === ganador && cumple(mejor);
    desde = ok ? (desde ?? i + 1) : null;
  });
  return desde;
}

export function analizaPruebaAB(filas: readonly FilaDeComponente[], o: { accion: string; semilla: number; control?: string; porcentajes?: Readonly<Record<string, number | null>>; muestras?: number }): AnalisisDePruebaAB {
  const { componentes, decision, muestrasTheta } = estimaGrupos(filas, o);
  const control = o.control == null ? null : componentes.find((c) => c.componente === o.control || c.etiqueta === o.control)?.componente ?? null;
  if (o.control != null && control == null) throw new Error(`el control «${o.control}» no es una celda de la prueba`);
  const thetaControl = control ? muestrasTheta.get(control) : undefined;
  const celdas = componentes.map((c): CeldaEstimada => {
    const theta = muestrasTheta.get(c.componente);
    const compara = thetaControl && theta && c.componente !== control;
    return {
      ...c, porcentaje: o.porcentajes?.[c.componente] ?? null, esControl: c.componente === control,
      cambioCostoVsControl: compara ? cuantiles(theta.map((t, i) => thetaControl[i]! / t - 1)) : null,
      probMasBarataQueControl: compara ? theta.filter((t, i) => t > thetaControl[i]!).length / theta.length : null,
    };
  });
  const top = mejorDe(celdas);
  const ganador = top ? { celda: top.componente, etiqueta: top.etiqueta, probMejor: top.probMejor!, reglaMeta: top.probMejor! >= UMBRAL_META, reglaKernel: decision?.tipo === 'decidido' } : null;
  // La decisión día por día, con lo acumulado hasta ese día. Sin fecha en todas las filas no hay evolución.
  const fechas = filas.every((f) => f.fecha) ? [...new Set(filas.map((f) => f.fecha!))].sort() : [];
  const evolucion = fechas.flatMap((fecha, i) => {
    const e = estimaGrupos(filas.filter((f) => f.fecha! <= fecha), { semilla: o.semilla, muestras: 200 });
    return e.componentes.map((c) => ({ dia: i + 1, fecha, celda: c.componente, etiqueta: c.etiqueta, probMejor: c.probMejor, perdidaEsperada: c.perdidaEsperada, decidido: e.decision?.tipo === 'decidido' }));
  });
  const avisos = [
    ...(fechas.length && fechas.length < DIAS_MINIMOS_META ? [`la prueba duró ${fechas.length} días; Meta recomienda al menos ${DIAS_MINIMOS_META}`] : []),
    ...celdas.filter((c) => c.estado === 'no_medido').map((c) => `${c.etiqueta}: ${c.motivo}`),
  ];
  return {
    accion: o.accion, control, celdas, decision, ganador,
    diaDecisionKernel: ganador ? diaSostenido(evolucion, fechas, ganador.celda, (m) => m.decidido) : null,
    diaDecisionMeta: ganador ? diaSostenido(evolucion, fechas, ganador.celda, (m) => (m.probMejor ?? 0) >= UMBRAL_META) : null,
    dias: fechas.length, evolucion, avisos, alcance: ALCANCE_PRUEBA_AB,
  };
}
