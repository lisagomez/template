/**
 * Lo que miden las reglas del catálogo (PRP-025, fase 2), sobre las lecturas de la fase 1 y con el kernel que ya existe:
 *
 *  - los anuncios de cada conjunto, con el estimador de los componentes (`estimaGrupos`): contactos por cada mil
 *    gastados, probabilidad de rendir más y pérdida esperada. Correlacional: Meta reparte cada anuncio a quien predice
 *    que responderá;
 *  - los conjuntos entre sí, con Thompson del kernel (`decideCanales`) sobre lo cobrado por cada mil gastados: contactos
 *    por mil (Gamma-Poisson) × pacientes por contacto (Beta-Binomial) × lo cobrado por paciente. La calidad del contacto
 *    y lo cobrado son los de su campaña si hay embudo, y los de toda la clínica si no. Se reparte por lo cobrado y no por
 *    pacientes: por pacientes, el presupuesto se iría al tratamiento más barato. Solo entran los conjuntos con el mínimo
 *    del kernel en contactos y en pacientes;
 *  - el cansancio de cada anuncio: la frecuencia que da Meta para la última semana, sin promediar, y la tasa de clics de
 *    sus primeras semanas contra la de las últimas (Beta-Binomial);
 *  - la asistencia de la clínica frente a la meta que declaró por escrito (Beta-Binomial).
 *
 * Todo con semilla: mismas lecturas, mismas cifras.
 */
import { decideCanales, MINIMO_LEADS_CONVERSION } from '../bayes/canales.js';
import type { PosteriorDeCanal } from '../bayes/decision.js';
import { actualizaBeta, actualizaGamma, intervalo, media, muestreador, PRIOR_LLEGADA_DEBIL, PRIOR_TASA_DEBIL, type Beta, type Gamma } from '../bayes/distribuciones.js';
import { cuantiles, estimaGrupos, type AnalisisDeComponentes, type FilaDeComponente } from '../creativos/componentes.js';
import type { LecturaDeClinica } from './clinica.js';
import type { Embudo } from './embudo.js';
import type { SemanaDeAnuncio } from './semanas.js';

const DIA = 864e5;
export const semanaMas = (s: string, n: number): string => new Date(Date.parse(s) + n * 7 * DIA).toISOString().slice(0, 10);
export interface Ventana { readonly desde: string; readonly hasta: string; readonly semanas: number }
export const ventanaDe = (hasta: string, semanas: number): Ventana => ({ desde: semanaMas(hasta, -(semanas - 1)), hasta, semanas });
const dentro = (v: Ventana) => (s: string) => s >= v.desde && s <= v.hasta;
export type Rango = readonly [number, number, number];
export interface Opciones { readonly semilla: number; readonly muestras: number }

function agrupa<T>(xs: readonly T[], clave: (x: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const x of xs) { const k = clave(x); const g = m.get(k); if (g) g.push(x); else m.set(k, [x]); }
  return new Map([...m].sort(([a], [b]) => a.localeCompare(b)));
}
const suma = <T>(xs: readonly T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
const pareja = (a: readonly number[], b: readonly number[], f: (x: number, y: number) => number) => a.map((x, i) => f(x, b[i]!));
const fraccion = (a: readonly number[], b: readonly number[]) => a.filter((x, i) => x > b[i]!).length / a.length;

export interface ComparacionDeAnuncios {
  readonly conjunto: string;
  readonly campana: string;
  readonly ganador: string;
  readonly perdedor: string;
  /** La regla del kernel: la pérdida esperada de quedarse con el ganador bajó del 2 % (Stucchio). */
  readonly decidido: boolean;
  readonly probGanador: number;
  readonly contactosPorMil: { readonly ganador: number; readonly perdedor: number; readonly conjunto: number };
  readonly gastoSemanalPerdedor: number;
  /** Contactos por semana de más si el gasto del perdedor rindiera como el ganador. */
  readonly efecto: Rango;
  readonly datosMinimos: boolean;
  readonly otros: readonly string[];
}

/** Los anuncios activos (con gasto en la última semana) de cada conjunto, comparados dentro de la ventana. */
export function comparaAnuncios(semanas: readonly SemanaDeAnuncio[], v: Ventana, o: Opciones): ComparacionDeAnuncios[] {
  const filas = semanas.filter((s) => dentro(v)(s.semana));
  const fuera: ComparacionDeAnuncios[] = [];
  for (const [conjunto, fs] of agrupa(filas, (s) => s.conjunto)) {
    const activos = new Set(fs.filter((s) => s.semana === v.hasta && s.gasto > 0).map((s) => s.anuncio));
    if (activos.size < 2) continue;
    const propias = fs.filter((s) => activos.has(s.anuncio));
    const fc: FilaDeComponente[] = propias.map((s) => ({ componente: s.anuncio, etiqueta: s.anuncio, fecha: s.semana, impressions: s.impresiones, clicks: s.clics, spend: s.gasto, conversiones: s.contactos, valor: null }));
    const { componentes, decision, muestrasTheta } = estimaGrupos(fc, o);
    const medidos = componentes.filter((c) => c.estado === 'medido' && c.probMejor != null);
    if (medidos.length < 2) continue;
    const ganador = medidos.reduce((a, c) => (c.probMejor! > a.probMejor! ? c : a));
    const mediana = (id: string) => cuantiles([...muestrasTheta.get(id)!])[1];
    const perdedor = medidos.filter((c) => c !== ganador).reduce((a, c) => (mediana(c.componente) < mediana(a.componente) ? c : a));
    const [tg, tp] = [muestrasTheta.get(ganador.componente)!, muestrasTheta.get(perdedor.componente)!];
    const gastoSemanalPerdedor = suma(propias.filter((s) => s.anuncio === perdedor.componente && s.semana === v.hasta), (s) => s.gasto);
    const contactos = (id: string) => suma(propias.filter((s) => s.anuncio === id), (s) => s.contactos ?? 0);
    fuera.push({
      conjunto, campana: fs[0]!.campana, ganador: ganador.componente, perdedor: perdedor.componente, decidido: decision?.tipo === 'decidido',
      probGanador: fraccion(tg, tp),
      contactosPorMil: { ganador: mediana(ganador.componente), perdedor: mediana(perdedor.componente), conjunto: (suma(propias, (s) => s.contactos ?? 0) / suma(propias, (s) => s.gasto)) * 1000 },
      gastoSemanalPerdedor, efecto: cuantiles(pareja(tg, tp, (g, p) => ((g - p) * gastoSemanalPerdedor) / 1000)),
      datosMinimos: medidos.every((c) => contactos(c.componente) >= MINIMO_LEADS_CONVERSION),
      otros: [...activos].filter((a) => a !== perdedor.componente).sort(),
    });
  }
  return fuera;
}

export interface ComparacionDeConjuntos {
  readonly origen: string;
  readonly destino: string;
  readonly anunciosDelDestino: readonly string[];
  readonly calidad: 'campana' | 'clinica';
  readonly probDestino: number;
  /** Lo cobrado por cada mil gastados: medianas y el piso del destino (5 %). */
  readonly cobradoPorMil: { readonly origen: number; readonly destino: number; readonly pisoDestino: number };
  readonly diferencia: number;
  readonly gastoDiario: { readonly origen: number; readonly destino: number };
  /** Pesos diarios que pasan del origen al destino: lo que el reparto de Thompson le quita al origen. */
  readonly monto: number;
  readonly efecto: Rango;
  /** Los conjuntos activos que quedan fuera: sin el mínimo de contactos o de pacientes del kernel. */
  readonly sinDatos: readonly string[];
}

interface Conjunto { conjunto: string; campana: string; gasto: number; contactos: number; gastoDiario: number; anuncios: string[] }

/** Pacientes, contactos y lo cobrado por paciente de un conjunto: los de su campaña con el embudo, o los de toda la clínica. */
export function calidadDe(c: Pick<Conjunto, 'campana'>, filas: readonly SemanaDeAnuncio[], embudo: Embudo | null, v: Ventana, clinica: LecturaDeClinica | null) {
  if (embudo) {
    const de = embudo.filas.filter((f) => f.campana === c.campana && dentro(v)(f.semana));
    const contactos = suma(filas.filter((s) => s.campana === c.campana), (s) => s.contactos ?? 0);
    const iniciaron = suma(de, (f) => f.iniciaron), cobrado = suma(de, (f) => f.cobrado);
    if (!contactos || !iniciaron || iniciaron > contactos) return null;
    return { pacientes: iniciaron, contactos, porPaciente: cobrado / iniciaron };
  }
  const t = clinica?.total;
  if (!t?.contactos || !t.pacientes || t.pacientes > t.contactos) return null;
  return { pacientes: t.pacientes, contactos: t.contactos, porPaciente: t.cobrado / t.pacientes };
}

/** Thompson entre los conjuntos activos: de dónde a dónde movería presupuesto, cuánto y con qué seguridad. */
export function comparaConjuntos(semanas: readonly SemanaDeAnuncio[], embudo: Embudo | null, clinica: LecturaDeClinica | null, v: Ventana, o: Opciones): ComparacionDeConjuntos | null {
  const filas = semanas.filter((s) => dentro(v)(s.semana));
  const conjuntos: Conjunto[] = [...agrupa(filas, (s) => s.conjunto)].map(([conjunto, fs]) => ({
    conjunto, campana: fs[0]!.campana, gasto: suma(fs, (s) => s.gasto), contactos: suma(fs, (s) => s.contactos ?? 0),
    gastoDiario: suma(fs.filter((s) => s.semana === v.hasta), (s) => s.gasto) / 7,
    anuncios: [...new Set(fs.filter((s) => s.semana === v.hasta && s.gasto > 0).map((s) => s.anuncio))].sort(),
  })).filter((c) => c.gastoDiario > 0 && c.gasto > 0);
  // Solo entre conjuntos con datos: el mínimo del kernel en contactos del conjunto y en pacientes de su calidad. Con menos,
  // la previa débil deja que el azar de una campaña chica parezca una diferencia (calibración de la fase 3; decidido por el
  // laboratorio el 2026-12-07).
  const medidos = conjuntos.map((c) => ({ c, q: calidadDe(c, filas, embudo, v, clinica) }))
    .filter((x) => x.q != null && x.c.contactos >= MINIMO_LEADS_CONVERSION && x.q.pacientes >= MINIMO_LEADS_CONVERSION);
  const sinDatos = conjuntos.filter((c) => !medidos.some((m) => m.c === c)).map((c) => c.conjunto);
  if (medidos.length < 2) return null;
  // λ·(cobrado por paciente) ~ Gamma(forma, tasa ÷ cobrado por paciente): el kernel de canales, tal cual, en pesos cobrados.
  const post: PosteriorDeCanal[] = medidos.map(({ c, q }) => {
    const llegada = actualizaGamma(PRIOR_LLEGADA_DEBIL.distribucion as Gamma, c.contactos, c.gasto / 1000);
    return { canal: c.conjunto, llegada: { ...llegada, tasa: llegada.tasa / q!.porPaciente }, conversion: actualizaBeta(PRIOR_TASA_DEBIL.distribucion as Beta, q!.pacientes, q!.contactos - q!.pacientes) };
  });
  const presupuesto = medidos.reduce((a, { c }) => a + Math.round(c.gastoDiario * 100), 0);
  const dec = decideCanales(post, presupuesto, o.semilla + 1);
  const destino = dec.filas.reduce((a, f) => (f.probMejor > a.probMejor ? f : a));
  const origen = dec.filas.filter((f) => f !== destino).reduce((a, f) => (f.media < a.media ? f : a));
  const s = muestreador(o.semilla + 2);
  // θ ya es por cada mil: la llegada se cuenta por cada mil gastados.
  const theta = (id: string) => { const p = post.find((x) => x.canal === id)!; return Array.from({ length: o.muestras }, () => s.muestra(p.llegada) * s.muestra(p.conversion)); };
  const [td, to] = [theta(destino.canal), theta(origen.canal)];
  const [cd, co] = [medidos.find((x) => x.c.conjunto === destino.canal)!.c, medidos.find((x) => x.c.conjunto === origen.canal)!.c];
  const monto = Math.round(Math.max(0, co.gastoDiario - origen.asignacionCentavos / 100));
  const qd = cuantiles([...td]), qo = cuantiles([...to]);
  return {
    origen: co.conjunto, destino: cd.conjunto, anunciosDelDestino: cd.anuncios, calidad: embudo ? 'campana' : 'clinica',
    probDestino: fraccion(td, to), cobradoPorMil: { origen: qo[1], destino: qd[1], pisoDestino: qd[0] }, diferencia: qd[1] / qo[1] - 1,
    gastoDiario: { origen: co.gastoDiario, destino: cd.gastoDiario }, monto,
    efecto: cuantiles(pareja(td, to, (d, x) => ((d - x) * monto * 7) / 1000)),
    sinDatos,
  };
}

export interface CansancioDeAnuncio {
  readonly anuncio: string;
  readonly conjunto: string;
  /** La que da Meta para la última semana y ese anuncio: ni se promedia ni se recalcula. */
  readonly frecuencia: number;
  readonly ctr: { readonly primeras: number; readonly ultimas: number; readonly pisoPrimeras: number };
  readonly probCaida: number;
  /** Tasa de clics de las últimas semanas ÷ la de las primeras − 1. */
  readonly cambio: Rango;
}

/** El cansancio de cada anuncio activo con al menos el doble de `porLado` semanas hasta la última. */
export function cansancio(semanas: readonly SemanaDeAnuncio[], hasta: string, porLado: number, o: Opciones): CansancioDeAnuncio[] {
  const s = muestreador(o.semilla + 3);
  const fuera: CansancioDeAnuncio[] = [];
  for (const [anuncio, fs] of agrupa(semanas.filter((x) => x.semana <= hasta), (x) => x.anuncio)) {
    const orden = [...fs].sort((a, b) => a.semana.localeCompare(b.semana));
    const ultima = orden.at(-1)!;
    if (ultima.semana !== hasta || ultima.frecuencia == null || ultima.gasto <= 0 || orden.length < 2 * porLado) continue;
    const beta = (xs: readonly SemanaDeAnuncio[]) => actualizaBeta(PRIOR_TASA_DEBIL.distribucion as Beta, suma(xs, (x) => x.clics), suma(xs, (x) => x.impresiones - x.clics));
    const [bp, bu] = [beta(orden.slice(0, porLado)), beta(orden.slice(-porLado))];
    const mp = Array.from({ length: o.muestras }, () => s.muestra(bp)), mu = Array.from({ length: o.muestras }, () => s.muestra(bu));
    fuera.push({
      anuncio, conjunto: ultima.conjunto, frecuencia: ultima.frecuencia,
      ctr: { primeras: media(bp), ultimas: media(bu), pisoPrimeras: intervalo(bp, 0.9)[0] },
      probCaida: fraccion(mp, mu), cambio: cuantiles(pareja(mu, mp, (u, p) => u / p - 1)),
    });
  }
  return fuera;
}

export interface AsistenciaDeLaClinica {
  readonly agendadas: number;
  readonly llegaron: number;
  readonly mediana: number;
  readonly meta: number;
  readonly probBajoMeta: number;
  /** Pacientes nuevos por semana de más si la asistencia llegara a la meta. */
  readonly efecto: Rango;
}

/** La asistencia de toda la agenda (con campaña y sin ella) frente a la meta escrita. Sin meta, nada. */
export function asistencia(e: Embudo, v: Ventana, o: Opciones): AsistenciaDeLaClinica | null {
  if (!e.metaAsistencia) return null;
  const fs = e.filas.filter((f) => dentro(v)(f.semana));
  const agendadas = suma(fs, (f) => f.agendadas), llegaron = suma(fs, (f) => f.llegaron), iniciaron = suma(fs, (f) => f.iniciaron);
  if (!agendadas || !llegaron) return null;
  const b = actualizaBeta(PRIOR_TASA_DEBIL.distribucion as Beta, llegaron, agendadas - llegaron);
  const s = muestreador(o.semilla + 4);
  const m = Array.from({ length: o.muestras }, () => s.muestra(b));
  const meta = e.metaAsistencia.valor;
  const porSemana = agendadas / v.semanas, inicio = iniciaron / llegaron;
  return {
    agendadas, llegaron, mediana: cuantiles(m)[1], meta, probBajoMeta: m.filter((x) => x < meta).length / m.length,
    efecto: cuantiles(m.map((x) => Math.max(0, meta - x) * porSemana * inicio)),
  };
}

export interface ComparacionDeComponentes {
  /** El de mayor probabilidad de rendir más, y el de menor costo entre los demás. */
  readonly primero: string;
  readonly segundo: string;
  readonly probPrimero: number;
  readonly costo: { readonly primero: number; readonly segundo: number };
  /** Costo por conversión del segundo ÷ el del primero − 1 (medianas). */
  readonly diferencia: number;
}

/** El par de componentes que vale la pena probar con reparto al azar. Correlacional: el desglose sale de la entrega de Meta. */
export function comparaComponentes(k: AnalisisDeComponentes): ComparacionDeComponentes | null {
  const medidos = k.componentes.filter((x) => x.estado === 'medido' && x.probMejor != null && x.costoPorConversion);
  if (medidos.length < 2) return null;
  const top = medidos.reduce((a, x) => (x.probMejor! > a.probMejor! ? x : a));
  const seg = medidos.filter((x) => x !== top).reduce((a, x) => (x.costoPorConversion![1] < a.costoPorConversion![1] ? x : a));
  const costo = { primero: top.costoPorConversion![1], segundo: seg.costoPorConversion![1] };
  return { primero: top.componente, segundo: seg.componente, probPrimero: top.probMejor!, costo, diferencia: costo.segundo / costo.primero - 1 };
}
