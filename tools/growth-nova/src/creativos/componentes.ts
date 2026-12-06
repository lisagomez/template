/**
 * Los componentes del anuncio con el kernel bayesiano. Lee la respuesta de Insights desglosada por UN componente
 * (título, texto, descripción, imagen, video, botón, URL o formato: el catálogo y sus límites están citados en el
 * glosario de Meta), suma por componente con las reglas del glosario (un hueco no es cero) y estima, por componente:
 * CTR, conversiones por cada mil impresiones y por cada mil gastados, costo por conversión y ROAS, cada uno con su
 * intervalo creíble del 90 %, más la probabilidad de ser el mejor y la pérdida esperada (decideCanales del kernel).
 *
 * Modelo: impresiones por cada mil gastados ~ Gamma-Poisson y conversión por impresión ~ Beta-Binomial, así que
 * θ = conversiones por cada mil gastados. Se mide por impresión y no por clic porque Meta también atribuye
 * conversiones vistas sin clic: las conversiones pueden superar a los clics, nunca a las impresiones.
 *
 * CORRELACIONAL por construcción: Meta reparte cada componente a quien predice que responderá, así que un componente
 * puede «convertir más» por el público que le tocó y no por sí mismo. Cada resultado lo dice; la causa pide un
 * experimento con reparto al azar.
 */
import { dimension, numero, revisaConsulta, suma } from '../../../glosario-meta/dist/index.js';
import { intervalo, media, muestreador, actualizaBeta, PRIOR_TASA_DEBIL, type Beta } from '../bayes/distribuciones.js';
import { decideCanales, posterioresDe } from '../bayes/canales.js';

export const ADVERTENCIA_CORRELACIONAL = 'Correlacional: Meta reparte cada componente a quien predice que responderá, así que la diferencia puede venir del público y no del componente. Para saber si un componente causa más conversiones hace falta un experimento con reparto al azar.';

/** Los campos que pide la consulta, y los únicos que el export puede traer por fila además del desglose (RF-123). */
export const CAMPOS_COMPONENTES = ['ad_id', 'ad_name', 'date_start', 'date_stop', 'impressions', 'clicks', 'spend', 'actions', 'action_values'] as const;

/** La consulta de Insights para un componente, revisada contra el catálogo del glosario. No llama a Meta. */
export function consultaDeComponente(dim: string, nivel: 'campaign' | 'adset' | 'ad' = 'ad') {
  dimension(dim);
  const consulta = { breakdowns: [dim], fields: [...CAMPOS_COMPONENTES], nivel };
  const problemas = revisaConsulta(consulta);
  if (problemas.length) throw new Error(`la consulta choca con la página de desgloses de Meta: ${problemas.join('; ')}`);
  return { ...consulta, parametros: { level: nivel, breakdowns: dim, fields: CAMPOS_COMPONENTES.join(','), time_increment: 1 } };
}

export interface FilaDeComponente {
  readonly componente: string;
  readonly etiqueta: string;
  readonly fecha: string | null;
  readonly impressions: number | null;
  readonly clicks: number | null;
  readonly spend: number | null;
  readonly conversiones: number | null;
  readonly valor: number | null;
}

export interface OpcionesDeLectura {
  /** Meta omite los tipos de acción sin ocurrencias. Solo si la acción estaba medida en todo el periodo, el hueco es 0. */
  readonly ausenteEsCero?: boolean;
}

const objeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Las filas de una respuesta de Insights: una página `{data}`, varias, o la lista suelta. */
export function filasDe(respuesta: unknown): Record<string, unknown>[] {
  const paginas = Array.isArray(respuesta) && respuesta.every((p) => objeto(p) && Array.isArray(p.data)) ? respuesta : [respuesta];
  return paginas.flatMap((p) => (objeto(p) && Array.isArray(p.data) ? p.data : Array.isArray(p) ? p : [])).filter(objeto);
}

/** El valor del desglose: Meta lo define como el ID del componente; si viene como objeto, se toma su `id` y su texto. */
function componenteDe(v: unknown): { id: string; etiqueta: string } | null {
  if (typeof v === 'string' || typeof v === 'number') return { id: String(v), etiqueta: String(v) };
  if (!objeto(v)) return null;
  const id = v.id ?? v.hash ?? v.video_id;
  if (id == null) return null;
  const etiqueta = [v.text, v.name, v.title, v.website_url, v.url].find((x) => typeof x === 'string' && x.trim()) as string | undefined;
  return { id: String(id), etiqueta: etiqueta ?? String(id) };
}

function accionDe(fila: Record<string, unknown>, campo: string, accion: string, cero: boolean): number | null {
  const lista = fila[campo];
  const hallada = Array.isArray(lista) ? lista.find((a) => objeto(a) && a.action_type === accion) : undefined;
  if (objeto(hallada)) return numero(hallada.value);
  return cero ? 0 : null;
}

/** Las filas de una respuesta de Insights (una página, una lista de páginas o la lista de filas) para un componente. */
export function leeComponentes(respuesta: unknown, dim: string, accion: string, o: OpcionesDeLectura = {}): FilaDeComponente[] {
  dimension(dim);
  return filasDe(respuesta).map((f, i) => {
    const c = componenteDe(f[dim]);
    if (!c) throw new Error(`la fila ${i + 1} no trae el desglose ${dim}: ¿se pidió con breakdowns=${dim}?`);
    return {
      componente: c.id, etiqueta: c.etiqueta, fecha: typeof f.date_start === 'string' ? f.date_start : null,
      impressions: numero(f.impressions), clicks: numero(f.clicks), spend: numero(f.spend),
      conversiones: accionDe(f, 'actions', accion, o.ausenteEsCero === true), valor: accionDe(f, 'action_values', accion, o.ausenteEsCero === true),
    };
  });
}

export interface EstimacionDeComponente {
  readonly componente: string;
  readonly etiqueta: string;
  readonly estado: 'medido' | 'no_medido';
  readonly motivo: string | null;
  readonly impresiones: number | null;
  readonly clics: number | null;
  readonly gasto: number | null;
  readonly conversiones: number | null;
  readonly valor: number | null;
  readonly ctr: readonly [number, number, number] | null;
  readonly conversionesPorMilImpresiones: readonly [number, number, number] | null;
  readonly costoPorConversion: readonly [number, number, number] | null;
  readonly roas: readonly [number, number, number] | null;
  readonly probMejor: number | null;
  readonly perdidaEsperada: number | null;
  readonly repartoSugerido: number | null;
}

export interface AnalisisDeComponentes {
  readonly dimension: string;
  readonly nombre: string;
  readonly accion: string;
  readonly componentes: readonly EstimacionDeComponente[];
  readonly decision: { readonly tipo: 'decidido' | 'explorar'; readonly porque: string; readonly umbral: number } | null;
  readonly advertencia: string;
}

export const cuantiles = (xs: number[]): [number, number, number] => {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))]!;
  return [q(0.05), q(0.5), q(0.95)];
};

export function analizaComponentes(filas: readonly FilaDeComponente[], o: { dimension: string; accion: string; semilla: number; muestras?: number }): AnalisisDeComponentes {
  const d = dimension(o.dimension);
  const { componentes, decision } = estimaGrupos(filas, o);
  return { dimension: d.id, nombre: d.nombre, accion: o.accion, componentes, decision, advertencia: ADVERTENCIA_CORRELACIONAL };
}

/**
 * El estimador de cualquier agrupación de filas (un componente, una celda de una prueba A/B): sumas con las reglas del
 * glosario, posteriores del kernel, decisión con pérdida esperada y, por grupo, sus intervalos del 90 %.
 */
export function estimaGrupos(filas: readonly FilaDeComponente[], o: { semilla: number; muestras?: number }): { componentes: EstimacionDeComponente[]; decision: AnalisisDeComponentes['decision']; muestrasTheta: Map<string, number[]> } {
  const M = o.muestras ?? 4000;
  const s = muestreador(o.semilla);
  const grupos = new Map<string, FilaDeComponente[]>();
  // Agregar a la lista del grupo, no copiarla: copiarla en cada fila es cuadrático (40 de 65 ms con 13,500 filas).
  for (const f of filas) { const g = grupos.get(f.componente); if (g) g.push(f); else grupos.set(f.componente, [f]); }
  const medidos: { id: string; gastoCentavos: number; impresiones: number; conversiones: number }[] = [];
  const base = [...grupos].map(([id, fs]) => {
    const filasG = fs as unknown as Record<string, unknown>[];
    const t = Object.fromEntries((['impressions', 'clicks', 'spend', 'conversiones', 'valor'] as const).map((k) => [k, suma(filasG, k)]));
    const huecos = Object.entries(t).filter(([k, r]) => r.huecos > 0 && k !== 'valor').map(([k, r]) => `${r.huecos} de ${fs.length} filas sin ${k}`);
    const [imp, clics, gasto, conv, valor] = [t.impressions!.valor, t.clicks!.valor, t.spend!.valor, t.conversiones!.valor, t.valor!.huecos ? null : t.valor!.valor];
    const etiqueta = fs.find((f) => f.etiqueta !== f.componente)?.etiqueta ?? id;
    const motivo = huecos.length ? `${huecos.join('; ')}: un hueco no se toma como cero` : !imp || gasto == null || conv == null ? 'sin impresiones, gasto o conversiones' : conv > imp ? 'más conversiones que impresiones' : null;
    if (!motivo) medidos.push({ id, gastoCentavos: Math.round(gasto! * 100), impresiones: imp!, conversiones: conv! });
    return { id, etiqueta, motivo, imp, clics, gasto, conv, valor };
  });
  // El kernel de canales con impresiones en lugar de interesados y conversiones en lugar de clientes: θ = conversiones por cada mil.
  const post = posterioresDe(medidos.map((m) => ({ canal: m.id, nombre: m.id, segmento: null, gastoCentavos: m.gastoCentavos, leads: m.impresiones, clientes: m.conversiones })));
  const presupuesto = medidos.reduce((a, m) => a + m.gastoCentavos, 0);
  const dec = post.length >= 2 ? decideCanales(post, presupuesto, o.semilla + 1) : null;
  // Las simulaciones de θ (conversiones por cada mil gastados) de cada grupo medido: las comparaciones entre grupos salen de ahí.
  const muestrasTheta = new Map<string, number[]>();
  const componentes = base.map((b): EstimacionDeComponente => {
    const p = post.find((x) => x.canal === b.id);
    const vacio = { ctr: null, conversionesPorMilImpresiones: null, costoPorConversion: null, roas: null, probMejor: null, perdidaEsperada: null, repartoSugerido: null };
    const comun = { componente: b.id, etiqueta: b.etiqueta, impresiones: b.imp, clics: b.clics, gasto: b.gasto, conversiones: b.conv, valor: b.valor };
    if (!p) return { ...comun, estado: 'no_medido', motivo: b.motivo, ...vacio };
    const ctrB: Beta | null = b.clics != null && b.clics <= b.imp! ? actualizaBeta(PRIOR_TASA_DEBIL.distribucion as Beta, b.clics, b.imp! - b.clics) : null;
    const theta = Array.from({ length: M }, () => s.muestra(p.llegada) * s.muestra(p.conversion));
    muestrasTheta.set(b.id, theta);
    const ticket = b.valor != null && b.conv ? b.valor / b.conv : null;
    const fila = dec?.filas.find((f) => f.canal === b.id);
    return {
      ...comun, estado: 'medido', motivo: null,
      ctr: ctrB ? [intervalo(ctrB)[0], media(ctrB), intervalo(ctrB)[1]] : null,
      conversionesPorMilImpresiones: [intervalo(p.conversion)[0] * 1000, media(p.conversion) * 1000, intervalo(p.conversion)[1] * 1000],
      costoPorConversion: cuantiles(theta.map((x) => 1000 / x)),
      roas: ticket != null ? cuantiles(theta.map((x) => (x * ticket) / 1000)) : null,
      probMejor: fila?.probMejor ?? null, perdidaEsperada: fila?.perdidaEsperada ?? null,
      repartoSugerido: fila && presupuesto ? fila.asignacionCentavos / presupuesto : null,
    };
  });
  return { componentes, decision: dec ? { tipo: dec.tipo, porque: dec.porque, umbral: dec.umbral } : null, muestrasTheta };
}
