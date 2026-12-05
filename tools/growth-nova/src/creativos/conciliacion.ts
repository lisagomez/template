/**
 * Lo que Meta se atribuye frente a las ventas registradas del cliente (su tienda o sus facturas), semana por semana, y el
 * ROAS llevado a la utilidad.
 *
 * Meta cuenta una compra cuando cae dentro de la ventana de atribución del conjunto de anuncios (después de un clic o de
 * una vista) y la fecha el día de la compra (CITAS_CONCILIACION). Eso es atribución, no causa: una compra que habría
 * ocurrido sin el anuncio cuenta igual. Las ventas registradas, al revés, incluyen las que no vinieron de Meta. Ninguna
 * de las dos dice cuánto vendió de más la publicidad; eso pide un experimento con grupo de control.
 *
 * Lo que sí se puede decir:
 *  - si Meta se atribuye más compras que las registradas, algo cuenta de más, y su ROAS sale inflado;
 *  - el ROAS de equilibrio es 1 ÷ margen de contribución: debajo de él, cada peso en anuncios deja menos de un peso;
 *  - si ni el MER (todas las ventas registradas ÷ gasto en Meta) llega al equilibrio, los anuncios no se pagan aunque se
 *    les atribuyera cada venta. Es la única lectura concluyente; las demás dependen de cuánto de lo atribuido es causa.
 */
import { z } from 'zod';
import { numero } from '../../../glosario-meta/dist/index.js';
import { muestreador, actualizaGamma, PRIOR_LLEGADA_DEBIL, type Gamma } from '../bayes/distribuciones.js';
import { cuantiles, type OpcionesDeLectura } from './componentes.js';
import type { CitaDeMeta } from './estudio-ab.js';

const INSIGHTS = 'https://developers.facebook.com/documentation/ads-commerce/graph-api/reference/adgroup/insights.md';

/** Lo que dice Meta de cómo cuenta y fecha las compras, literal (las mismas citas del glosario, verificadas el 2026-12-04). */
export const CITAS_CONCILIACION = {
  fecha: { url: 'https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/best-practices.md', texto: 'Actions will be reported using `action_report_time=mixed`: on-Meta actions (e.g., Link Clicks) will use impression-based reporting time; whereas off-Meta actions (e.g., Web Purchases) will leverage conversion-based reporting time.' },
  ventana: { url: INSIGHTS, texto: 'The attribution window determines the window (e.g. 7d) and engagement type (e.g click) that’s used as a filter to report actions.' },
  porConjunto: { url: INSIGHTS, texto: 'Each ad set has its own attribution setting value. The attribution setting for campaign or account is calculated based on existing ad sets.' },
  noMezclar: { url: 'https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md', texto: 'When there is an attempted aggregation across multiple attribution settings' },
} as const satisfies Record<string, CitaDeMeta>;

export const ALCANCE_CONCILIACION = 'Atribución, no causa: Meta cuenta una compra si cae dentro de la ventana de atribución del conjunto (después de un clic o de una vista), aunque habría ocurrido sin el anuncio, y las ventas registradas incluyen las que no vinieron de Meta. La parte que Meta se atribuye no es la que causó; eso lo mide un experimento con grupo de control. El valor de Meta es el que manda el sitio con cada compra: compáralo con ventas en la misma base (con o sin IVA y envío). El gasto se fecha el día de la impresión y la compra el día de la compra, así que el ROAS de una semana incluye compras de anuncios vistos la semana anterior.';

const CAMPOS = ['campaign_id', 'campaign_name', 'adset_id', 'adset_name', 'attribution_setting', 'date_start', 'date_stop', 'spend', 'actions', 'action_values'] as const;

/** Lo que hay que bajar de Meta: gasto, compras y valor por conjunto y día, con su configuración de atribución. No llama a Meta. */
export function consultaDeVentasMeta() {
  return [{ que: 'gasto, compras y valor de cada conjunto por día, con su configuración de atribución', get: '/<AD_ACCOUNT_ID>/insights', parametros: { level: 'adset', fields: CAMPOS.join(','), time_increment: 1 } }];
}

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const lista = (x: unknown): unknown[] => (Array.isArray(x) ? x : objeto(x) && Array.isArray(x.data) ? x.data : []);
const filasDe = (r: unknown): Record<string, unknown>[] => (Array.isArray(r) && r.every((p) => objeto(p) && Array.isArray(p.data)) ? r : [r]).flatMap((p) => lista(p)).filter(objeto);
const accionDe = (f: Record<string, unknown>, campo: string, accion: string, cero: boolean): number | null => {
  const hallada = lista(f[campo]).find((a) => objeto(a) && a.action_type === accion);
  return objeto(hallada) ? numero(hallada.value) : cero ? 0 : null;
};
const sumaONull = (xs: readonly (number | null)[]): number | null => (xs.some((x) => x == null) ? null : xs.reduce<number>((a, x) => a + x!, 0));

export interface DiaDeMeta { readonly fecha: string; readonly gasto: number; readonly compras: number | null; readonly valor: number | null }
export interface VentasDeMeta { readonly dias: readonly DiaDeMeta[]; readonly atribucion: string | null }

/** Los días de Meta (suma de los conjuntos). Filas con configuraciones de atribución distintas no se suman: Meta tampoco lo hace. */
export function leeVentasMeta(respuesta: unknown, accion: string, o: OpcionesDeLectura = {}): VentasDeMeta {
  const filas = filasDe(respuesta);
  const configuraciones = [...new Set(filas.map((f) => f.attribution_setting).filter((v) => v != null && v !== '').map(String))];
  if (configuraciones.length > 1) throw new Error(`la respuesta mezcla configuraciones de atribución (${configuraciones.join(', ')}): Meta no suma entre configuraciones; concilia cada una por separado`);
  const porFecha = new Map<string, DiaDeMeta[]>();
  filas.forEach((f, i) => {
    if (typeof f.date_start !== 'string' || f.date_start !== f.date_stop) throw new Error(`la fila ${i + 1} no es de un solo día: ¿se pidió con time_increment=1?`);
    const gasto = numero(f.spend);
    if (gasto == null) throw new Error(`la fila ${i + 1} no trae spend`);
    const d = { fecha: f.date_start, gasto, compras: accionDe(f, 'actions', accion, o.ausenteEsCero === true), valor: accionDe(f, 'action_values', accion, o.ausenteEsCero === true) };
    porFecha.set(d.fecha, [...(porFecha.get(d.fecha) ?? []), d]);
  });
  const dias = [...porFecha.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([fecha, ds]) => ({
    fecha, gasto: ds.reduce((a, d) => a + d.gasto, 0), compras: sumaONull(ds.map((d) => d.compras)), valor: sumaONull(ds.map((d) => d.valor)),
  }));
  return { dias, atribucion: configuraciones[0] ?? null };
}

const FECHA = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'fecha AAAA-MM-DD');

/** Las ventas registradas: el periodo que cubre la exportación completa (un día sin ventas dentro de él es cero) y las ventas. */
export const esquemaDeRegistro = z.strictObject({
  desde: FECHA,
  hasta: FECHA,
  ventas: z.array(z.strictObject({ fecha: FECHA, total: z.number().nonnegative(), pedidos: z.number().int().nonnegative().default(1) })),
}).refine((r) => r.desde <= r.hasta, 'desde va antes que hasta');

export type RegistroDeVentas = z.output<typeof esquemaDeRegistro>;

export function leeRegistro(entrada: unknown): RegistroDeVentas {
  const r = esquemaDeRegistro.safeParse(entrada);
  if (!r.success) throw new Error(`el registro de ventas no es válido: ${r.error.issues.map((i) => `${i.path.join('.') || 'raíz'}: ${i.message}`).join('; ')}`);
  const fuera = r.data.ventas.filter((v) => v.fecha < r.data.desde || v.fecha > r.data.hasta);
  if (fuera.length) throw new Error(`${fuera.length} venta(s) fuera del periodo declarado (${r.data.desde} a ${r.data.hasta}), p. ej. ${fuera[0]!.fecha}`);
  return r.data;
}

/** 1 ÷ margen de contribución (fracción de la venta que queda tras costo del producto, envío y comisiones, sin anuncios). */
export function roasDeEquilibrio(margen: number): number {
  if (!(margen > 0 && margen <= 1)) throw new RangeError('el margen de contribución es una fracción de la venta, mayor que 0 y hasta 1');
  return 1 / margen;
}

export interface LecturaDeRentabilidad {
  readonly margen: number;
  readonly equilibrio: number;
  readonly roas: readonly [number, number, number];
  readonly probSobreEquilibrio: number;
  /** Lo que queda de cada mil gastados tras pagar el anuncio: 1000 × (ROAS × margen − 1), intervalo del 90 %. */
  readonly contribucionPorMil: readonly [number, number, number];
}

/** El ROAS (muestras de su posterior) frente al equilibrio: la probabilidad de estar arriba y la contribución por cada mil. */
export function rentabilidad(muestrasRoas: readonly number[], margen: number): LecturaDeRentabilidad {
  const equilibrio = roasDeEquilibrio(margen);
  if (!muestrasRoas.length) throw new RangeError('sin muestras del ROAS');
  return {
    margen, equilibrio, roas: cuantiles([...muestrasRoas]),
    probSobreEquilibrio: muestrasRoas.filter((x) => x > equilibrio).length / muestrasRoas.length,
    contribucionPorMil: cuantiles(muestrasRoas.map((x) => 1000 * (x * margen - 1))),
  };
}

export interface Cuadre {
  readonly dias: number;
  readonly diasConMeta: number;
  readonly gasto: number;
  readonly comprasMeta: number | null;
  readonly valorMeta: number | null;
  readonly pedidos: number;
  readonly ventas: number;
  /** Compras que Meta se atribuye ÷ pedidos registrados (y lo mismo en valor). Más de 1: Meta cuenta de más. */
  readonly parteDePedidos: number | null;
  readonly parteDeVentas: number | null;
  readonly roasMeta: number | null;
  /** Ventas registradas ÷ gasto en Meta: el tope de lo que la publicidad pudo haber traído por peso. */
  readonly mer: number | null;
  readonly excede: boolean;
}
export interface SemanaConciliada extends Cuadre { readonly semana: string }

export type Veredicto = 'no-se-paga' | 'no-se-paga-segun-meta' | 'se-paga-segun-meta' | 'incierto';

export interface Conciliacion {
  readonly desde: string;
  readonly hasta: string;
  readonly atribucion: string | null;
  readonly semanas: readonly SemanaConciliada[];
  readonly total: Cuadre;
  readonly rentabilidad: LecturaDeRentabilidad | null;
  readonly veredicto: { readonly tipo: Veredicto; readonly texto: string } | null;
  readonly avisos: readonly string[];
  readonly alcance: string;
}

const DIA = 864e5;
// Una fecha AAAA-MM-DD sin hora se lee en UTC (ECMAScript, formato de fecha simple).
const fechaMas = (f: string, n: number) => new Date(Date.parse(f) + n * DIA).toISOString().slice(0, 10);
/** El lunes de la semana de esa fecha. */
export const lunesDe = (f: string): string => fechaMas(f, -((new Date(Date.parse(f)).getUTCDay() + 6) % 7));

function cuadra(fechas: readonly string[], meta: ReadonlyMap<string, DiaDeMeta>, registro: ReadonlyMap<string, { total: number; pedidos: number }>): Cuadre {
  const ds = fechas.map((f) => meta.get(f)).filter((d): d is DiaDeMeta => d != null);
  const gasto = ds.reduce((a, d) => a + d.gasto, 0);
  const comprasMeta = sumaONull(ds.map((d) => d.compras)), valorMeta = sumaONull(ds.map((d) => d.valor));
  const pedidos = fechas.reduce((a, f) => a + (registro.get(f)?.pedidos ?? 0), 0);
  const ventas = fechas.reduce((a, f) => a + (registro.get(f)?.total ?? 0), 0);
  const razon = (a: number | null, b: number) => (a == null || b === 0 ? null : a / b);
  return {
    dias: fechas.length, diasConMeta: ds.length, gasto, comprasMeta, valorMeta, pedidos, ventas,
    parteDePedidos: razon(comprasMeta, pedidos), parteDeVentas: razon(valorMeta, ventas), roasMeta: razon(valorMeta, gasto), mer: razon(ventas, gasto),
    // Medio centavo de tolerancia: las dos fuentes redondean al centavo por su lado.
    excede: (comprasMeta ?? 0) > pedidos || (valorMeta ?? 0) - ventas > 0.005,
  };
}

const f2 = (x: number) => (Math.round(x * 100) / 100).toLocaleString('es-MX');

function veredictoDe(mer: number | null, r: LecturaDeRentabilidad): { tipo: Veredicto; texto: string } {
  const eq = `equilibrio (${f2(r.equilibrio)}, con margen de ${f2(r.margen * 100)} %)`;
  const roas = `el ROAS de Meta (${f2(r.roas[0])} a ${f2(r.roas[2])})`;
  if (mer != null && mer < r.equilibrio) return { tipo: 'no-se-paga', texto: `No se paga, ni atribuyéndole a Meta todas las ventas registradas: el MER (${f2(mer)}) no llega al ${eq}.` };
  if (r.roas[0] > r.equilibrio) return { tipo: 'se-paga-segun-meta', texto: `Según lo que Meta se atribuye, se paga: ${roas} está arriba del ${eq}. Cuánto de eso habría pasado sin anuncios lo dice una prueba con grupo de control.` };
  if (r.roas[2] < r.equilibrio) return { tipo: 'no-se-paga-segun-meta', texto: `Según lo que Meta se atribuye, no se paga: ${roas} está debajo del ${eq}. El MER sí pasa, así que no es concluyente: si Meta se queda corto al contar, podría pagarse.` };
  return { tipo: 'incierto', texto: `No se sabe: ${roas} cruza el ${eq}.` };
}

/** El ROAS de Meta del periodo: compras por cada mil gastados ~ Gamma-Poisson (prior débil del kernel) × el ticket observado. */
function muestrasDeRoas(t: Cuadre, semilla: number, muestras: number): number[] | null {
  if (!t.comprasMeta || t.valorMeta == null || !t.gasto) return null;
  const post = actualizaGamma(PRIOR_LLEGADA_DEBIL.distribucion as Gamma, t.comprasMeta, t.gasto / 1000);
  const s = muestreador(semilla), ticket = t.valorMeta / t.comprasMeta;
  return Array.from({ length: muestras }, () => (s.muestra(post) * ticket) / 1000);
}

/** Cuadra los días de Meta con el registro, semana por semana (de lunes a domingo) dentro del periodo del registro. */
export function concilia(meta: VentasDeMeta, registro: RegistroDeVentas, o: { margen?: number; semilla?: number; muestras?: number } = {}): Conciliacion {
  if (o.margen != null) roasDeEquilibrio(o.margen); // un margen inválido se rechaza aunque no haya compras que evaluar
  const fechas: string[] = [];
  for (let f = registro.desde; f <= registro.hasta; f = fechaMas(f, 1)) fechas.push(f);
  const porFecha = new Map(meta.dias.map((d) => [d.fecha, d]));
  const reg = new Map<string, { total: number; pedidos: number }>();
  for (const v of registro.ventas) { const x = reg.get(v.fecha) ?? { total: 0, pedidos: 0 }; reg.set(v.fecha, { total: x.total + v.total, pedidos: x.pedidos + v.pedidos }); }
  const semanas = [...new Set(fechas.map(lunesDe))].map((semana) => ({ semana, ...cuadra(fechas.filter((f) => lunesDe(f) === semana), porFecha, reg) }));
  const total = cuadra(fechas, porFecha, reg);
  const muestras = o.margen == null ? null : muestrasDeRoas(total, o.semilla ?? 1, o.muestras ?? 4000);
  const r = muestras && o.margen != null ? rentabilidad(muestras, o.margen) : null;
  return {
    desde: registro.desde, hasta: registro.hasta, atribucion: meta.atribucion, semanas, total,
    rentabilidad: r, veredicto: r ? veredictoDe(total.mer, r) : null, avisos: avisosDe(meta, fechas, semanas), alcance: ALCANCE_CONCILIACION,
  };
}

function avisosDe(meta: VentasDeMeta, fechas: readonly string[], semanas: readonly SemanaConciliada[]): string[] {
  const avisos: string[] = [];
  const excede = semanas.filter((s) => s.excede);
  if (excede.length) avisos.push(`En ${excede.length} semana(s) Meta se atribuye más de lo registrado (${excede.map((s) => s.semana).join(', ')}): algo cuenta de más (una compra que llega dos veces, compras de prueba o pedidos cancelados que el registro no cuenta), y el ROAS de Meta sale inflado.`);
  const sinMeta = fechas.filter((f) => !meta.dias.some((d) => d.fecha === f));
  if (sinMeta.length) avisos.push(`${sinMeta.length} día(s) del periodo sin fila de Meta (desde ${sinMeta[0]}): si no hubo entrega son cero; si faltan en la bajada, esas semanas quedan cortas.`);
  const fuera = meta.dias.filter((d) => d.fecha < fechas[0]! || d.fecha > fechas[fechas.length - 1]!);
  if (fuera.length) avisos.push(`${fuera.length} día(s) de Meta fuera del periodo del registro: no se usan.`);
  if (semanas.some((s) => s.comprasMeta == null)) avisos.push('Hay días en que Meta no trae la compra: sin marcar que un hueco es cero (la acción medida todo el periodo), esas semanas quedan sin medir.');
  return avisos;
}
