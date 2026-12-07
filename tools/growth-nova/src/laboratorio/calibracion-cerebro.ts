/**
 * La calibración del cerebro contra la verdad plantada (PRP-025, fase 3). Junto con los generadores, es el único lugar
 * que lee la verdad de una clínica: aquí se mide cada regla del catálogo desde fuera.
 *
 * En cada réplica, una clínica con otros parámetros plantados (`clinicaAleatoria`) y otros títulos (`titulosAleatorios`)
 * genera lo que entregaría el cliente; el cerebro mide con lo mismo que usa en producción (`medidas.ts`, semilla 1 y las
 * muestras del contrato) y se anota lo que mide junto a la verdad. Después se barre cada umbral: con ese valor, ¿cuántas
 * propuestas saldrían, cuántas contradicen la verdad (dañinas) y cuántas aciertan (útiles)? Cada tasa lleva su banda
 * del 90 % (Jeffreys, Beta(½ + x, ½ + n − x), con el borde en 0 o en 1 cuando x = 0 o x = n).
 *
 * La verdad de cada tipo, en la ventana de las últimas semanas que mira el catálogo:
 *  - `pausar_anuncio`: dañina si pausa el anuncio que de verdad trae más contactos por cada mil;
 *  - `mover_presupuesto`: dañina si manda presupuesto al conjunto que de verdad cobra menos por cada mil gastados;
 *  - `renovar_anuncio`: dañina si pide renovar un anuncio cuya tasa de clics plantada no bajó;
 *  - `mejorar_asistencia`: dañina si la asistencia plantada ya está en la meta o arriba;
 *  - `lanzar_prueba_ab`: dañina si manda probar dos componentes que rinden igual en la verdad (mismo efecto y mismo
 *    público): la diferencia vista es azar y la prueba no tiene qué encontrar. Si difieren por el público que Meta les
 *    dio, la prueba sí sirve: dice que no era el componente.
 * Útil es lo contrario, y su tasa se cuenta sobre las oportunidades: cuántas veces la regla encuentra lo que hay.
 * El umbral lo fija el laboratorio al ver la tabla. Esta función no elige ninguno.
 */
import { actualizaBeta, intervalo, PRIOR_TASA_DEBIL, type Beta } from '../bayes/distribuciones.js';
import { asistencia, cansancio, comparaAnuncios, comparaComponentes, comparaConjuntos, leeEmbudo, leeSemanasDeAnuncio, ventanaDe, type TipoDePropuesta } from '../cerebro/index.js';
import { analizaComponentes, leeComponentes } from '../creativos/componentes.js';
import {
  ACCION_LEAD, ACCION_MENSAJE, ACCION_PLANTADA, clinicaAleatoria, clinicaPlantada, conversionEsperada, respuestaDeTitulos, semanaPlantada, titulosAleatorios,
  type AnuncioPlantado, type CampanaPlantada, type SinCampana,
} from '../sinteticos/index.js';

export const TAMANOS_CALIBRACION = { semanas: 12, hasta: '2026-11-23', ventanaSemanas: 4, semanasPorLado: 2, metaAsistencia: 0.75, diasDeTitulos: 30 } as const;
/** Los valores que se barren. El 0 es la contraprueba: sin umbral, la tasa dañina tiene que subir. */
export const REJILLA = {
  prob: [0, 0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 0.95, 0.99],
  diferencia: [0, 0.05, 0.1, 0.15, 0.25, 0.5],
  frecuencia: [0, 2, 2.5, 3, 3.5, 4, 4.5],
} as const;
/** Los del prototipo (90 %, 3.5 vistas, 15 %): solo para comparar con el cero, no son una propuesta de valor. */
export const CANDIDATOS_DEL_PROTOTIPO = { prob: 0.9, diferencia: 0.15, frecuencia: 3.5 } as const;

const ACCIONES = [ACCION_LEAD, ACCION_MENSAJE];
const CONTRATO = { semilla: 1, muestras: 4000 } as const;

interface Observacion {
  pausar: { prob: number; decidido: boolean; datos: boolean; danina: boolean }[];
  mover: { prob: number; diferencia: number; danina: boolean } | null;
  renovar: { frecuencia: number; prob: number; cansado: boolean }[];
  asistencia: { prob: number; bajoMeta: boolean } | null;
  lanzar: { prob: number; diferencia: number; difiere: boolean } | null;
}

const media = (xs: readonly number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;
const semanasDe = (desde: number, hasta: number) => Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);

/** Lo que de verdad pasa en la clínica plantada, en las semanas (índices desde 0) de la ventana. */
function verdadDe(campanas: readonly CampanaPlantada[], sinCampana: SinCampana) {
  const T = TAMANOS_CALIBRACION;
  const ventana = semanasDe(T.semanas - T.ventanaSemanas, T.semanas - 1);
  const porMil = (a: AnuncioPlantado) => media(ventana.map((w) => semanaPlantada(a, w).contactosPorMil));
  const anuncio = new Map(campanas.flatMap((c) => c.anuncios.map((a) => [a.id, a] as const)));
  const campanaDe = new Map(campanas.map((c) => [c.conjunto, c] as const));
  const cobradoPorMil = (c: CampanaPlantada) => media(c.anuncios.map(porMil)) * c.cita * c.asistencia * c.inicio * c.ticket;
  const clics = (a: AnuncioPlantado, ws: readonly number[]) => media(ws.map((w) => semanaPlantada(a, w).ctr));
  const cansado = (a: AnuncioPlantado) => clics(a, semanasDe(T.semanas - T.semanasPorLado, T.semanas - 1)) < clics(a, semanasDe(0, T.semanasPorLado - 1)) - 1e-12;
  const citas = campanas.map((c) => ({ n: c.anuncios.reduce((s, a) => s + (c.gastoPorDia / 2) * 7 * ventana.length * porMil(a) / 1000, 0) * c.cita, asistencia: c.asistencia }));
  const todas = [...citas, { n: sinCampana.citasPorDia * 7 * ventana.length, asistencia: sinCampana.asistencia }];
  const asistenciaReal = todas.reduce((s, x) => s + x.n * x.asistencia, 0) / todas.reduce((s, x) => s + x.n, 0);
  return { porMil: (id: string) => porMil(anuncio.get(id)!), cobradoPorMil: (conjunto: string) => cobradoPorMil(campanaDe.get(conjunto)!), cansado: (id: string) => cansado(anuncio.get(id)!), asistenciaReal };
}

/** Una réplica: lo que mide el cerebro y la verdad de al lado. */
export function observaReplica(semilla: number, muestras: number = CONTRATO.muestras): Observacion {
  const T = TAMANOS_CALIBRACION;
  const o = { semilla: CONTRATO.semilla, muestras };
  const { campanas, sinCampana } = clinicaAleatoria(semilla);
  const c = clinicaPlantada({ semilla, semanas: T.semanas, campanas, sinCampana });
  const verdad = verdadDe(campanas, sinCampana);
  const v = ventanaDe(T.hasta, T.ventanaSemanas);
  const semanas = leeSemanasDeAnuncio(c.semanal, ACCIONES, { ausenteEsCero: true });
  const embudo = leeEmbudo({ ...c.embudo, metaAsistencia: { valor: T.metaAsistencia, base: 'calibración' } });
  const conj = comparaConjuntos(semanas, embudo, null, v, o);
  const asis = asistencia(embudo, v, o);
  const titulos = titulosAleatorios(semilla);
  const k = analizaComponentes(leeComponentes(respuestaDeTitulos({ semilla, entrega: 'de-meta', dias: T.diasDeTitulos, titulos }), 'title_asset', ACCION_PLANTADA, { ausenteEsCero: true }), { dimension: 'title_asset', accion: ACCION_PLANTADA, ...o });
  const comp = comparaComponentes(k);
  const rinde = (id: string) => conversionEsperada(titulos.find((t) => t.id === id)!, 'de-meta');
  return {
    pausar: comparaAnuncios(semanas, v, o).map((x) => ({ prob: x.probGanador, decidido: x.decidido, datos: x.datosMinimos, danina: verdad.porMil(x.perdedor) > verdad.porMil(x.ganador) })),
    mover: conj && conj.monto >= 1 ? { prob: conj.probDestino, diferencia: conj.diferencia, danina: verdad.cobradoPorMil(conj.destino) < verdad.cobradoPorMil(conj.origen) } : null,
    renovar: cansancio(semanas, T.hasta, T.semanasPorLado, o).map((x) => ({ frecuencia: x.frecuencia, prob: x.probCaida, cansado: verdad.cansado(x.anuncio) })),
    asistencia: asis ? { prob: asis.probBajoMeta, bajoMeta: verdad.asistenciaReal < T.metaAsistencia } : null,
    lanzar: comp ? { prob: comp.probPrimero, diferencia: comp.diferencia, difiere: Math.abs(rinde(comp.primero) - rinde(comp.segundo)) > 1e-15 } : null,
  };
}

export interface Tasa { readonly media: number; readonly banda: readonly [number, number] }
export interface PuntoDeCurva {
  readonly umbral: Readonly<Record<string, number>>;
  readonly propuestas: number;
  readonly daninas: number;
  /** Dañinas ÷ propuestas: de lo que saldría, cuánto contradice la verdad. */
  readonly tasaDanina: Tasa | null;
  readonly utiles: number;
  /** Útiles ÷ oportunidades: de lo que hay que encontrar, cuánto encuentra. */
  readonly tasaUtil: Tasa | null;
}
export interface CurvaDeTipo { readonly tipo: TipoDePropuesta; readonly verdad: string; readonly casos: number; readonly oportunidades: number; readonly curva: readonly PuntoDeCurva[] }

/** x de n, con su banda del 90 % de Jeffreys; null sin casos. */
export const tasaConBanda = (x: number, n: number): Tasa | null => {
  if (!n) return null;
  const [lo, hi] = intervalo(actualizaBeta(PRIOR_TASA_DEBIL.distribucion as Beta, x, n - x), 0.9);
  // En los bordes el de Jeffreys no contiene lo observado: con x = 0 el límite de abajo es 0, y con x = n el de arriba es 1
  // (Brown, Cai y DasGupta, «Interval Estimation for a Binomial Proportion», 2001).
  return { media: x / n, banda: [x === 0 ? 0 : lo, x === n ? 1 : hi] };
};

/** Un caso: si la regla lo propondría con ese umbral, y si sería dañino o útil. */
interface Caso<U> { readonly propone: (u: U) => boolean; readonly danina: boolean; readonly oportunidad: boolean }

function curva<U extends Record<string, number>>(tipo: TipoDePropuesta, verdad: string, casos: readonly Caso<U>[], umbrales: readonly U[]): CurvaDeTipo {
  const oportunidades = casos.filter((c) => c.oportunidad).length;
  return {
    tipo, verdad, casos: casos.length, oportunidades,
    curva: umbrales.map((u) => {
      const salen = casos.filter((c) => c.propone(u));
      // Útil es lo que sale y no es dañino: en los cinco tipos, eso es encontrar una oportunidad.
      const daninas = salen.filter((c) => c.danina).length, utiles = salen.length - daninas;
      return { umbral: u, propuestas: salen.length, daninas, tasaDanina: tasaConBanda(daninas, salen.length), utiles, tasaUtil: tasaConBanda(utiles, oportunidades) };
    }),
  };
}

const rejilla2 = <A extends string, B extends string>(a: A, as: readonly number[], b: B, bs: readonly number[]) => as.flatMap((x) => bs.map((y) => ({ [a]: x, [b]: y }) as Record<A | B, number>));

export const VERDADES: Readonly<Record<'pausar_anuncio' | 'mover_presupuesto' | 'renovar_anuncio' | 'mejorar_asistencia' | 'lanzar_prueba_ab', string>> = {
  pausar_anuncio: 'dañina si pausa el anuncio que de verdad trae más contactos por cada mil en la ventana; oportunidad: cada conjunto con dos anuncios activos',
  mover_presupuesto: 'dañina si manda presupuesto al conjunto que de verdad cobra menos por cada mil gastados en la ventana; oportunidad: cada réplica con un movimiento',
  renovar_anuncio: 'dañina si pide renovar un anuncio cuya tasa de clics plantada no bajó entre sus primeras y sus últimas semanas; oportunidad: cada anuncio que de verdad se cansó',
  mejorar_asistencia: 'dañina si la asistencia plantada de la agenda ya está en la meta o arriba; oportunidad: cada réplica con la asistencia plantada bajo la meta',
  lanzar_prueba_ab: 'dañina si manda probar dos componentes que rinden igual en la verdad (mismo efecto y mismo público: lo que se ve distinto es azar); oportunidad: cada réplica en que rinden distinto, por efecto o por el público que Meta les dio',
};

/** Las curvas de los cinco tipos con umbral, sobre las observaciones de n réplicas. */
export function curvas(obs: readonly Observacion[]): CurvaDeTipo[] {
  const R = REJILLA;
  return [
    curva('pausar_anuncio', VERDADES.pausar_anuncio, obs.flatMap((x) => x.pausar).map((p) => ({ propone: (u: { probMejor: number }) => p.datos && p.decidido && p.prob >= u.probMejor, danina: p.danina, oportunidad: true })),
      R.prob.map((probMejor) => ({ probMejor }))),
    curva('mover_presupuesto', VERDADES.mover_presupuesto, obs.flatMap((x) => (x.mover ? [x.mover] : [])).map((m) => ({ propone: (u: { probMejor: number; diferencia: number }) => m.prob >= u.probMejor && m.diferencia >= u.diferencia, danina: m.danina, oportunidad: !m.danina })),
      rejilla2('probMejor', R.prob, 'diferencia', R.diferencia)),
    curva('renovar_anuncio', VERDADES.renovar_anuncio, obs.flatMap((x) => x.renovar).map((r) => ({ propone: (u: { frecuencia: number; probCaida: number }) => r.frecuencia >= u.frecuencia && r.prob >= u.probCaida, danina: !r.cansado, oportunidad: r.cansado })),
      rejilla2('frecuencia', R.frecuencia, 'probCaida', R.prob)),
    curva('mejorar_asistencia', VERDADES.mejorar_asistencia, obs.flatMap((x) => (x.asistencia ? [x.asistencia] : [])).map((a) => ({ propone: (u: { probBajoMeta: number }) => a.prob >= u.probBajoMeta, danina: !a.bajoMeta, oportunidad: a.bajoMeta })),
      R.prob.map((probBajoMeta) => ({ probBajoMeta }))),
    curva('lanzar_prueba_ab', VERDADES.lanzar_prueba_ab, obs.flatMap((x) => (x.lanzar ? [x.lanzar] : [])).map((l) => ({ propone: (u: { probMejor: number; diferencia: number }) => l.prob >= u.probMejor && l.diferencia >= u.diferencia, danina: !l.difiere, oportunidad: l.difiere })),
      rejilla2('probMejor', R.prob, 'diferencia', R.diferencia)),
  ];
}

/** La semilla de la réplica r (desde 0): separadas por un primo, como en `calibracion.ts`. */
export const semillaDeReplica = (semilla: number, r: number): number => semilla + 7919 * (r + 1);

export function calibraCerebro(o: { n: number; semilla: number; muestras?: number }): { readonly n: number; readonly semilla: number; readonly muestras: number; readonly tipos: readonly CurvaDeTipo[] } {
  const muestras = o.muestras ?? CONTRATO.muestras;
  const obs = Array.from({ length: o.n }, (_, r) => observaReplica(semillaDeReplica(o.semilla, r), muestras));
  return { n: o.n, semilla: o.semilla, muestras, tipos: curvas(obs) };
}

/** El punto de la curva con ese umbral. */
export function punto(c: CurvaDeTipo, umbral: Readonly<Record<string, number>>): PuntoDeCurva {
  const p = c.curva.find((x) => Object.entries(umbral).every(([k, v]) => x.umbral[k] === v));
  if (!p) throw new Error(`${c.tipo}: no hay punto con ${JSON.stringify(umbral)}`);
  return p;
}
