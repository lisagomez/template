/**
 * De guion + escaleta + tiempos reales de la voz a la composición (un dato que el motor dibuja).
 * El sonido sale de la misma línea de tiempo: cada corte lleva su golpe en el cuadro exacto.
 */
import type {
  CapituloEnTiempo, Composicion, Escaleta, Escena, Expediente, Golpe, Guion, Palabra, Plano, TiempoDeFrase,
} from './tipos.js';

export const PAUSA_CAPITULO = 2.8;
export const PAUSA_FRASE = 0.32;
export const COLA_CIERRE = 4;
export const PLANO_MAXIMO = 7.5;

export interface Colocacion {
  readonly frases: readonly TiempoDeFrase[];
  readonly tarjetas: ReadonlyArray<{ capitulo: string; t0: number; t1: number }>;
  readonly duracion: number;
}

/** Coloca cada frase en la pista: pausa de tarjeta al abrir cada capítulo (salvo el prólogo) y respiro entre frases. */
export function colocaFrases(g: Guion, duraciones: ReadonlyMap<string, number>): Colocacion {
  const frases: TiempoDeFrase[] = [];
  const tarjetas: Array<{ capitulo: string; t0: number; t1: number }> = [];
  let t = 0.6;
  let previo = '';
  for (const f of g.frases) {
    if (f.capitulo !== previo) {
      const cap = g.capitulos.find((c) => c.id === f.capitulo);
      if (cap && cap.tipo !== 'prologo') { tarjetas.push({ capitulo: cap.id, t0: t, t1: t + PAUSA_CAPITULO }); t += PAUSA_CAPITULO; }
      previo = f.capitulo;
    }
    const d = duraciones.get(f.id);
    if (d === undefined) throw new Error(`falta la duración de la voz de ${f.id}`);
    frases.push({ frase: f.id, t0: t, t1: t + d });
    t += d + PAUSA_FRASE;
  }
  return { frases, tarjetas, duracion: Math.ceil((t + COLA_CIERRE) * 30) / 30 };
}

function dominioDe(e: Expediente, hechos: readonly string[]): string | undefined {
  const h = e.hechos.find((x) => hechos.includes(x.id));
  const r = h?.respaldos[0];
  return r ? e.fuentes.find((f) => f.id === r.fuente)?.dominio : undefined;
}

/** Reparte el tramo de una frase entre sus planos; un plano largo se parte para que nada se quede quieto > 7,5 s. */
function tramosDeFrase(planos: readonly Plano[], t0: number, t1: number): Array<{ p: Plano; a: number; b: number; parte: number }> {
  const base = planos.length ? planos : [];
  const n = base.length;
  const out: Array<{ p: Plano; a: number; b: number; parte: number }> = [];
  base.forEach((p, i) => {
    const a = t0 + ((t1 - t0) * i) / n, b = t0 + ((t1 - t0) * (i + 1)) / n;
    const partes = Math.max(1, Math.ceil((b - a) / PLANO_MAXIMO));
    for (let k = 0; k < partes; k++) out.push({ p, a: a + ((b - a) * k) / partes, b: a + ((b - a) * (k + 1)) / partes, parte: k });
  });
  return out;
}

const cuadro = (t: number) => Math.round(t * 30) / 30;

function escenaDePlano(id: string, p: Plano, a: number, b: number, parte: number, capitulo: string, anio: string | undefined, e: Expediente): Escena {
  const datos = parte > 0 && p.tipo === 'imagen' ? { ...p.datos, movimiento: parte % 2 ? 'aleja' : 'paneo-der' } : p.datos;
  return { id, inicio: cuadro(a), fin: cuadro(b), tipo: p.tipo, lamina: p.lamina, capitulo, anio, fuente: dominioDe(e, p.hechos), hechos: p.hechos, datos };
}

export interface EntradaComposicion {
  readonly guion: Guion;
  readonly expediente: Expediente;
  readonly escaleta: Escaleta;
  readonly colocacion: Colocacion;
  readonly palabras: readonly Palabra[];
  readonly imagenes: Readonly<Record<string, string>>;
  readonly ancho?: number;
  readonly alto?: number;
}

/** Escenas en orden: tarjetas de capítulo, planos de cada frase (cubren también el respiro) y el cierre. */
export function escenasDe(x: EntradaComposicion): Escena[] {
  const { guion: g, escaleta: es, colocacion: col, expediente: e } = x;
  const escenas: Escena[] = [];
  const folios = new Map(g.capitulos.filter((c) => c.tipo !== 'prologo').map((c, i) => [c.id, i + 1]));
  col.frases.forEach((tf, i) => {
    const f = g.frases.find((z) => z.id === tf.frase)!;
    const cap = g.capitulos.find((c) => c.id === f.capitulo)!;
    const tarjeta = col.tarjetas.find((t) => Math.abs(t.t1 - tf.t0) < 1e-6);
    if (tarjeta) escenas.push({ id: `cap-${cap.id}`, inicio: cuadro(tarjeta.t0), fin: cuadro(tarjeta.t1), tipo: 'capitulo', lamina: 'papel', capitulo: cap.id, anio: cap.anio, hechos: [], datos: { anio: cap.anio ?? '', titulo: cap.titulo, folio: folios.get(cap.id) ?? 0, grieta: cap.caida ? 1 : 0 } });
    const inicio = i === 0 ? 0 : tf.t0;
    const sig = col.frases[i + 1];
    const fin = sig ? (col.tarjetas.find((t) => Math.abs(t.t1 - sig.t0) < 1e-6)?.t0 ?? sig.t0) : col.duracion - COLA_CIERRE + 0.4;
    tramosDeFrase(es.planos.filter((p) => p.frase === f.id), inicio, fin).forEach(({ p, a, b, parte }, k) =>
      escenas.push(escenaDePlano(`${f.id}-${k}`, p, a, b, parte, cap.id, cap.anio, e)));
  });
  const ultima = escenas[escenas.length - 1];
  const t0 = ultima ? ultima.fin : 0;
  escenas.push({ id: 'cierre', inicio: t0, fin: col.duracion, tipo: 'cierre', lamina: 'carbon', capitulo: g.capitulos[g.capitulos.length - 1]!.id, hechos: [], datos: { texto: g.tesis } });
  return marcaSelloDelPrologo(escenas, g);
}

function marcaSelloDelPrologo(escenas: Escena[], g: Guion): Escena[] {
  const prologo = g.capitulos.find((c) => c.tipo === 'prologo')?.id;
  const ult = [...escenas].reverse().find((s) => s.capitulo === prologo && s.tipo === 'apertura');
  return escenas.map((s) => (s === ult ? { ...s, datos: { ...s.datos, sello: true } } : s));
}

/** Golpes: whoosh o impacto en cada corte, riser antes de cada capítulo, sello al estampar, silencio antes del más fuerte. */
export function golpesDe(escenas: readonly Escena[]): Golpe[] {
  const out: Golpe[] = [];
  for (const s of escenas) {
    const d = s.fin - s.inicio;
    if (s.tipo === 'capitulo') {
      out.push({ t: Math.max(0, s.inicio - 1.8), tipo: 'riser', fuerza: 0.6 }, { t: s.inicio, tipo: 'impacto', fuerza: 1 });
      out.push({ t: s.inicio + d - 0.84, tipo: 'sello', fuerza: 0.8 });
    } else if (s.tipo === 'titular' || s.tipo === 'cifra') out.push({ t: s.inicio, tipo: 'impacto', fuerza: 0.65 });
    else if (s.tipo === 'cierre') out.push({ t: s.inicio, tipo: 'impacto', fuerza: 0.9 }, { t: s.inicio + Math.min(d * 0.5, 2.2), tipo: 'sello', fuerza: 1 });
    else if (s.inicio > 0) out.push({ t: s.inicio, tipo: 'whoosh', fuerza: s.tipo === 'imagen' ? 0.45 : 0.55 });
    if (s.tipo === 'apertura' && s.datos.sello) out.push({ t: s.fin - 1.3, tipo: 'sello', fuerza: 0.9 });
  }
  return out.map((g) => ({ ...g, t: cuadro(g.t) })).sort((a, b) => a.t - b.t);
}

export function componer(x: EntradaComposicion): Composicion {
  const escenas = escenasDe(x);
  const caps = capitulosEnTiempo(x.guion, escenas, x.colocacion.duracion);
  return {
    version: 1, ancho: x.ancho ?? 1920, alto: x.alto ?? 1080, fps: 30, duracion: x.colocacion.duracion,
    acento: x.guion.acento, capitulos: caps, escenas, palabras: x.palabras, golpes: golpesDe(escenas), imagenes: x.imagenes,
  };
}

export function capitulosEnTiempo(g: Guion, escenas: readonly Escena[], duracion: number): CapituloEnTiempo[] {
  let folio = 0;
  const out = g.capitulos.map((c) => {
    const propias = escenas.filter((s) => s.capitulo === c.id && s.id !== 'cierre');
    if (c.tipo !== 'prologo') folio++;
    return { id: c.id, titulo: c.titulo, folio: c.tipo === 'prologo' ? 0 : folio, tipo: c.tipo, inicio: propias[0]?.inicio ?? 0, fin: propias[propias.length - 1]?.fin ?? 0 };
  });
  return out.map((c, i) => ({ ...c, inicio: i === 0 ? 0 : c.inicio, fin: out[i + 1]?.inicio ?? duracion }));
}
