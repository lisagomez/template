/**
 * El lazo dinámico del cerebro, de punta a punta y sin base (PRP-025, fase 6). Semana tras semana, sobre una clínica
 * sintética:
 *
 *   los tres lotes de la semana → las propuestas, por el mismo camino que la skill (`propuestasDeLotes`) y con el
 *   supervisor → lo que la clínica decide (plantado) → las órdenes, que aplica o no (plantado) → el lote siguiente, con lo
 *   aplicado dentro → el seguimiento → propuestas nuevas.
 *
 * Lo que no se decide queda superado: la semana siguiente se re-deriva todo. Una orden vence con su lote, como en el
 * almacén. La verdad (qué se aplicó y cuánto vale la métrica de cada regla en su semana de revisión) sale de lo plantado,
 * nunca del export: con ella se mide si el seguimiento acierta. Solo con sintéticos (L2).
 */
import { MUESTRAS_ANUNCIOS, SEMILLA_ANUNCIOS } from '../anuncios/entrega.js';
import { lotesPorTipo, previasDe, propuestasDeLotes } from '../anuncios/propuestas.js';
import { preparaLote, type LoteGuardado } from '../anuncios/lotes.js';
import { cargaCatalogo, type Catalogo } from '../cerebro/catalogo.js';
import { ordenDe, type Orden } from '../cerebro/orden.js';
import type { Previas } from '../cerebro/propone.js';
import type { LecturasDelCerebro } from '../cerebro/reglas.js';
import type { EntregaDePropuestas, Propuesta, Seguimiento } from '../cerebro/salida.js';
import { sigue } from '../cerebro/seguimiento.js';
import { supervisaPropuestas } from '../cerebro/supervisa.js';
import { muestreador } from '../bayes/distribuciones.js';
import { huella } from '../comun/huella.js';
import { tasaConBanda, type Tasa } from './calibracion-cerebro.js';
import {
  CAMPANAS_CLINICA, clinicaAleatoria, clinicaPlantada, entradasDeClinica, INICIO_CLINICA, META_ASISTENCIA_CLINICA, SIN_CAMPANA, verdadDeLaSemana,
  type Cambio, type CampanaPlantada, type SinCampana,
} from '../sinteticos/clinica-dental.js';

const DIA = 864e5;

/** Lo que la clínica hace con una propuesta para aprobar. Aplicar es en Meta o en su agenda, a mano, desde el lunes de revisión más `diasTarde`. */
export type QueHace =
  | { readonly decision: 'rechaza' }
  | { readonly decision: 'aprueba'; readonly aplica: false }
  | { readonly decision: 'aprueba'; readonly aplica: true; readonly diasTarde?: number; readonly asistencia?: number };
/** La política plantada: qué hace la clínica con cada propuesta para aprobar de la semana `w` (desde 1). null: no la decide. */
export type Politica = (p: Propuesta, w: number) => QueHace | null;

export interface OpcionesDelLazo {
  readonly semilla: number;
  /** La primera semana con propuestas y la última (contadas desde 1: la semana 4 trae cuatro semanas de export). */
  readonly desde: number;
  readonly hasta: number;
  readonly politica: Politica;
  readonly catalogo?: Catalogo;
  readonly campanas?: readonly CampanaPlantada[];
  readonly sinCampana?: SinCampana;
  /** Lo que nadie ordena y también mueve las cifras: la temporada. */
  readonly temporada?: readonly Cambio[];
  /** El plazo de retención de cada lote (D-3): la orden vence con el suyo. */
  readonly plazoDias?: number;
  /** Otros niveles del rango con que se juzga cada regla, para medirlos: el seguimiento entregado usa el del catálogo. */
  readonly niveles?: readonly number[];
}

export interface OrdenDelLazo {
  readonly orden: Orden;
  readonly semana: number;
  readonly venceEn: number;
  /** Lo que se plantó al aplicarla; null si no se aplicó o si no hay nada que plantar en el export. */
  readonly cambios: readonly Cambio[] | null;
  readonly aplica: boolean;
}

export interface SeguidoDelLazo {
  /** El lunes de la última semana del export con que se siguió. */
  readonly hasta: string;
  readonly seguimiento: Seguimiento;
  readonly seRefutaSi: Orden['refutacion']['seRefutaSi'];
  /** Si el export ya puede mostrarla aplicada (una semana entera después de aplicarla); null si el export no la muestra. */
  readonly aplicadaVisible: boolean | null;
  /** El valor plantado de la métrica de la regla en su semana de revisión; null si no se planta esa métrica. */
  readonly metrica: number | null;
  /** El resultado con cada nivel de `niveles`, con las mismas lecturas. */
  readonly porNivel: Readonly<Record<string, Seguimiento['resultado']>>;
}

export interface SemanaDelLazo {
  readonly hasta: string;
  readonly entrega: EntregaDePropuestas;
  readonly huellaResultado: string;
  /** Con qué se propuso: las lecturas de los lotes y las órdenes abiertas que leyó (para que el supervisor juzgue otra vez). */
  readonly lecturas: LecturasDelCerebro;
  readonly previas: Previas;
}

export interface Lazo {
  readonly semanas: readonly SemanaDelLazo[];
  readonly ordenes: readonly OrdenDelLazo[];
  readonly seguidos: readonly SeguidoDelLazo[];
  readonly cambios: readonly Cambio[];
}

export const lunesDeLaSemana = (w: number) => new Date(Date.parse(INICIO_CLINICA) + 7 * (w - 1) * DIA).toISOString().slice(0, 10);
const diaMas = (s: string, n: number) => new Date(Date.parse(s) + n * DIA).toISOString().slice(0, 10);

/** Lo que se planta en la clínica al aplicar una orden. Lo que el export no muestra (un estudio, una prueba, la medición) no planta nada. */
export function plantaDe(o: Orden, q: Extract<QueHace, { aplica: true }>, desde: string, campanas: readonly CampanaPlantada[]): Cambio[] | null {
  const campanaDe = (conjunto: string) => campanas.find((c) => c.conjunto === conjunto)?.id;
  switch (o.tipo) {
    case 'pausar_anuncio': return [{ tipo: 'pausa', anuncio: o.objeto.id, desde }];
    case 'mejorar_asistencia': return [{ tipo: 'asistencia', valor: q.asistencia ?? META_ASISTENCIA_CLINICA.valor, desde }];
    case 'mover_presupuesto':
      return o.cambios.flatMap((k) => (typeof k.para === 'number' && campanaDe(k.objeto) ? [{ tipo: 'presupuesto' as const, campana: campanaDe(k.objeto)!, gastoPorDia: k.para, desde }] : []));
    case 'bajar_gasto': {
      const [k] = o.cambios;
      const f = typeof k?.para === 'number' && typeof k.de === 'number' && k.de > 0 ? k.para / k.de : 1;
      return campanas.map((c) => ({ tipo: 'presupuesto' as const, campana: c.id, gastoPorDia: c.gastoPorDia * f, desde }));
    }
    default: return null;
  }
}

/** Los lotes del cerebro de la semana, por el mismo camino que la carga: `preparaLote` y nada más. */
function lotesDeLaSemana(c: ReturnType<typeof clinicaPlantada>, ahora: Date, plazoDias: number): Partial<Record<'semanas' | 'clinica' | 'embudo', LoteGuardado>> {
  const e = entradasDeClinica(c, { ahora, plazoDias });
  const lotes = [preparaLote(e.semanas), preparaLote(e.clinica), preparaLote(e.embudo)];
  const porTipo = lotesPorTipo(lotes);
  if (typeof porTipo === 'string') throw new Error(`los lotes de la semana no sirven: ${porTipo}`);
  return porTipo;
}

/** La verdad de un seguimiento: si el export ya puede mostrar la orden aplicada y cuánto vale la métrica de su regla. */
function verdadDe(x: OrdenDelLazo, hasta: string, cambios: readonly Cambio[], o: OpcionesDelLazo): Pick<SeguidoDelLazo, 'aplicadaVisible' | 'metrica'> {
  const r = x.orden.refutacion;
  const verdad = verdadDeLaSemana({ campanas: o.campanas, sinCampana: o.sinCampana, cambios }, r.revisaConSemana);
  // Con el export semanal, una pausa se ve en la primera semana entera después de empezar.
  const desde = x.cambios?.[0]?.desde;
  const visible = x.aplica && desde != null && hasta >= lunesDeHasta(desde);
  switch (x.orden.tipo) {
    case 'pausar_anuncio': return { aplicadaVisible: visible, metrica: verdad.contactosPorMil.get(r.objeto) ?? null };
    case 'mejorar_asistencia': return { aplicadaVisible: null, metrica: verdad.asistencia };
    case 'mover_presupuesto': case 'bajar_gasto': return { aplicadaVisible: visible, metrica: null };
    default: return { aplicadaVisible: null, metrica: null };
  }
}
/** El primer lunes en que la semana entera ya está aplicada. */
const lunesDeHasta = (desde: string) => {
  const d = (new Date(desde).getUTCDay() + 6) % 7;
  return d === 0 ? desde : diaMas(desde, 7 - d);
};

/** Corre el lazo de la semana `desde` a la `hasta`. Misma semilla y misma política, mismas huellas. */
export function correLazo(o: OpcionesDelLazo): Lazo {
  const cat = o.catalogo ?? cargaCatalogo(), plazoDias = o.plazoDias ?? 30;
  const campanas = o.campanas ?? CAMPANAS_CLINICA, sinCampana = o.sinCampana ?? SIN_CAMPANA;
  const cambios: Cambio[] = [...(o.temporada ?? [])];
  const ordenes: OrdenDelLazo[] = [];
  const semanas: SemanaDelLazo[] = [];
  const crudos: { hasta: string; seguimiento: Seguimiento; porNivel: Record<string, Seguimiento['resultado']> }[] = [];
  for (let w = o.desde; w <= o.hasta; w++) {
    const hasta = lunesDeLaSemana(w), ahora = new Date(Date.parse(diaMas(hasta, 7)) + 12 * 3600e3);
    const c = clinicaPlantada({ semilla: o.semilla, semanas: w, cambios, campanas, sinCampana });
    const lotes = lotesDeLaSemana(c, ahora, plazoDias);
    const abiertas = ordenes.filter((x) => x.venceEn > ahora.getTime());
    const previas = previasDe(abiertas.map((x) => ({ contenido: JSON.stringify(x.orden) })));
    const r = propuestasDeLotes(lotes, previas, cat);
    const juicio = supervisaPropuestas(r.entrega, r.lecturas, cat, previas);
    if (!juicio.ok) throw new Error(`la semana del ${hasta} no pasa al supervisor: ${juicio.hallazgos.map((h) => `${h.regla}: ${h.evidencia}`).join('; ')}`);
    semanas.push({ hasta, entrega: r.entrega, huellaResultado: huella(r.entrega), lecturas: r.lecturas, previas });
    const fija = { semilla: SEMILLA_ANUNCIOS, muestras: MUESTRAS_ANUNCIOS };
    crudos.push(...r.entrega.seguimiento.map((s) => {
      const previa = previas.ordenesAbiertas.find((x) => x.orden === s.orden)!;
      return { hasta, seguimiento: s, porNivel: Object.fromEntries((o.niveles ?? []).map((n) => [String(n), sigue(previa, r.lecturas, fija, n).seguimiento.resultado])) };
    }));
    for (const p of r.entrega.propuestas.filter((x) => x.semaforo === 'actuar')) {
      const q = o.politica(p, w);
      if (!q || q.decision === 'rechaza') continue;
      const orden = ordenDe(p);
      const planta = q.aplica ? plantaDe(orden, q, diaMas(orden.refutacion.revisaConSemana, q.diasTarde ?? 0), campanas) : null;
      if (planta) cambios.push(...planta);
      ordenes.push({ orden, semana: w, venceEn: ahora.getTime() + plazoDias * DIA, cambios: planta, aplica: q.aplica });
    }
  }
  const seguidos = crudos.map(({ hasta, seguimiento, porNivel }) => {
    const x = ordenes.find((y) => y.orden.orden === seguimiento.orden)!;
    return { hasta, seguimiento, seRefutaSi: x.orden.refutacion.seRefutaSi, ...verdadDe(x, hasta, cambios, o), porNivel };
  });
  return { semanas, ordenes, seguidos, cambios };
}

/** De qué lado de la regla cae un valor: el de la propuesta («se_sostiene») o el contrario («refutada»). */
export function ladoDe(valor: number, umbral: number, seRefutaSi: SeguidoDelLazo['seRefutaSi']): 'se_sostiene' | 'refutada' {
  return (seRefutaSi === 'mayor_que' ? valor > umbral : valor < umbral) ? 'refutada' : 'se_sostiene';
}

/**
 * La política con que se mide el seguimiento: de cada propuesta para aprobar, con los bits de la huella de su tipo, su
 * objeto y su semana (no la de la propuesta, que lleva la del catálogo dentro), una de cada seis se rechaza, otra se
 * aprueba y no se aplica, y las demás se aplican: una de cada cuatro, tres días tarde (a media semana), y la de
 * asistencia con un efecto entre 0.55 y 0.95 (hay efectos grandes, chicos y al revés).
 */
export function politicaDeMedida(p: Propuesta): QueHace {
  const h = huella({ tipo: p.tipo, objeto: p.objeto.id, semana: p.semana });
  const u = (k: number) => parseInt(h.slice(7 + 4 * k, 11 + 4 * k), 16) / 0x10000;
  if (u(0) < 1 / 6) return { decision: 'rechaza' };
  if (u(0) < 1 / 3) return { decision: 'aprueba', aplica: false };
  return { decision: 'aprueba', aplica: true, diasTarde: u(1) < 0.25 ? 3 : 0, asistencia: 0.55 + 0.4 * u(2) };
}

export const TAMANOS_SEGUIMIENTO = { desde: 4, hasta: 10, plazoDias: 30 } as const;
/** Los niveles del rango que se miden para que el laboratorio elija (`metodo.nivelDelSeguimiento` del catálogo). */
export const NIVELES_MEDIDOS = [0.8, 0.9, 0.95, 0.99] as const;

type Lado = 'se_sostiene' | 'refutada';
/** Lo que se observa de una réplica: cada lectura de «aplicada» y el veredicto de cada orden con métrica plantada. */
export interface ObservacionDelLazo {
  readonly aplicadas: readonly { readonly tipo: string; readonly aplicada: Seguimiento['aplicada']; readonly visible: boolean | null }[];
  readonly veredictos: readonly { readonly tipo: string; readonly lado: Lado; readonly ladoDeLaMediana: Lado; readonly porNivel: Readonly<Record<string, Seguimiento['resultado']>> }[];
}

/**
 * Una réplica: una clínica aleatoria (`clinicaAleatoria`), en un tercio de ellas una temporada que nadie ordenó (por
 * 0.6 a 1.2 desde una semana al azar), y la política de medida, de la semana 4 a la 10.
 */
export function observaLazo(semilla: number, catalogo?: Catalogo): ObservacionDelLazo {
  const s = muestreador(semilla + 11);
  const [a, b, c] = [s.uniforme(), s.uniforme(), s.uniforme()];
  const temporada: Cambio[] = a < 1 / 3 ? [{ tipo: 'temporada', factor: 0.6 + 0.6 * b, desde: lunesDeLaSemana(TAMANOS_SEGUIMIENTO.desde + 1 + Math.floor(c * 5)) }] : [];
  const l = correLazo({ semilla, ...TAMANOS_SEGUIMIENTO, ...clinicaAleatoria(semilla), temporada, catalogo, politica: politicaDeMedida, niveles: NIVELES_MEDIDOS });
  const porOrden = new Map<string, SeguidoDelLazo>();
  for (const x of l.seguidos) if (x.seguimiento.resultado !== 'pendiente' && !porOrden.has(x.seguimiento.orden)) porOrden.set(x.seguimiento.orden, x);
  return {
    aplicadas: l.seguidos.map((x) => ({ tipo: x.seguimiento.tipo, aplicada: x.seguimiento.aplicada, visible: x.aplicadaVisible })),
    veredictos: [...porOrden.values()].filter((x) => x.metrica != null && x.seguimiento.observado).map((x) => {
      const o = x.seguimiento.observado!;
      return { tipo: x.seguimiento.tipo, lado: ladoDe(x.metrica!, o.umbral, x.seRefutaSi), ladoDeLaMediana: ladoDe(o.rango[1], o.umbral, x.seRefutaSi), porNivel: x.porNivel };
    }),
  };
}

export interface VeredictosConNivel {
  readonly nivel: number;
  readonly delLado: number;
  readonly alReves: number;
  readonly noConcluyentes: number;
  /** Al revés ÷ órdenes: de lo que se le dice a la clínica, cuánto contradice la verdad. */
  readonly tasaAlReves: Tasa | null;
  /** Al revés ÷ concluyentes: cuánto vale un «se sostiene» o un «se refuta». */
  readonly tasaAlRevesDeConcluyentes: Tasa | null;
  /** Concluyentes ÷ órdenes: cuánto dice algo. */
  readonly tasaConcluyente: Tasa | null;
}

export interface MedidaDelSeguimiento {
  /** «Aplicada» donde el export la muestra: aciertos frente a lo plantado. */
  readonly aplicada: { readonly lecturas: number; readonly aciertos: number; readonly tasa: Tasa | null; readonly noSePuede: number; readonly todaviaNo: number };
  /** El resultado de cada orden con su métrica plantada, frente al lado de la regla en que cae la verdad, con cada nivel. */
  readonly veredictos: {
    readonly ordenes: number;
    readonly porNivel: readonly VeredictosConNivel[];
    /** Contraprueba: con la mediana sola, sin el rango, todo es concluyente y se dice al revés mucho más seguido. */
    readonly sinRango: { readonly alReves: number; readonly tasaAlReves: Tasa | null };
  };
}

/** Junta las observaciones: aciertos de «aplicada» y, por nivel, veredictos del lado de la verdad, al revés o no concluyentes. */
export function mideSeguimiento(obs: readonly ObservacionDelLazo[]): MedidaDelSeguimiento {
  const ap = obs.flatMap((o) => o.aplicadas);
  const leibles = ap.filter((x) => (x.aplicada === 'si' || x.aplicada === 'no') && x.visible != null);
  const aciertos = leibles.filter((x) => (x.aplicada === 'si') === x.visible).length;
  const vs = obs.flatMap((o) => o.veredictos);
  const porNivel = NIVELES_MEDIDOS.map((nivel): VeredictosConNivel => {
    const r = vs.map((x) => ({ resultado: x.porNivel[String(nivel)]!, lado: x.lado }));
    const concluyentes = r.filter((x) => x.resultado === 'se_sostiene' || x.resultado === 'refutada');
    const alReves = concluyentes.filter((x) => x.resultado !== x.lado).length;
    return {
      nivel, delLado: concluyentes.length - alReves, alReves, noConcluyentes: r.length - concluyentes.length,
      tasaAlReves: tasaConBanda(alReves, r.length), tasaAlRevesDeConcluyentes: tasaConBanda(alReves, concluyentes.length), tasaConcluyente: tasaConBanda(concluyentes.length, r.length),
    };
  });
  const sinRango = vs.filter((x) => x.ladoDeLaMediana !== x.lado).length;
  return {
    aplicada: { lecturas: leibles.length, aciertos, tasa: tasaConBanda(aciertos, leibles.length), noSePuede: ap.filter((x) => x.aplicada === 'no_se_puede_saber').length, todaviaNo: ap.filter((x) => x.aplicada === 'todavia_no').length },
    veredictos: { ordenes: vs.length, porNivel, sinRango: { alReves: sinRango, tasaAlReves: tasaConBanda(sinRango, vs.length) } },
  };
}
