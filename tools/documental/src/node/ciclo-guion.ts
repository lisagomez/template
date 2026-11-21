/**
 * El ciclo del guion: escribir, revisar en código (hechos, cifras, estructura, lapsos y estilo), criticar con un modelo
 * fresco, podar lo que basta con quitar y, al final, pedirle a una persona lo que el crítico no deja pasar.
 * Separado de `estaciones.ts` el 2026-11-20 (tope de 500 líneas por archivo).
 */
import { revisaEstilo } from '../estilo.js';
import { porcentajeIncoherente, reparaGuion } from '../hechos.js';
import { hechosEnTension } from '../tensiones.js';
import type { Edicion, Encargo, Expediente, Guion, Hallazgo, Pendiente } from '../tipos.js';
import { join } from 'node:path';
import { leeJsonSiExiste } from './archivos.js';
import { critica, cuentaPalabras, escribeGuion, revisaGuionEnCodigo, type Contexto, type Esqueleto, type Recuerdo } from './estaciones.js';

/** Una frase que se apoya en la anterior («Esa decisión…», «Por eso…»): si se quita la anterior, queda colgada. */
const SE_APOYA = /^[«"¿¡(]?\s*(?:es[ae]s?|est[ae]s?|esto|eso|aquel(?:la|los|las|lo)?|dich[oa]s?|tal(?:es)?|ello|por eso|por ello|por esa razón|así que|de ahí)(?![\p{L}\d])/iu;

/**
 * Las frases que se quitan: las señaladas y, detrás de cada una en su capítulo, hasta 2 que se apoyan en ella. Medido el
 * 2026-11-20 (corrida 0a98163a): podar la frase que presentaba la externalización dejó «Esa externalización…» sin
 * antecedente, y el crítico lo bloqueó.
 */
export function frasesQueSeQuitan(g: Pick<Guion, 'frases'>, senaladas: ReadonlySet<string>): Set<string> {
  const out = new Set(senaladas);
  g.frases.forEach((f, i) => {
    if (!senaladas.has(f.id)) return; // desde cada señalada, no desde las que arrastra: la cadena no crece sola
    for (let j = i + 1; j < g.frases.length && j <= i + 2; j++) {
      const sig = g.frases[j]!;
      if (sig.capitulo !== f.capitulo || !SE_APOYA.test(sig.texto)) break;
      out.add(sig.id);
    }
  });
  return out;
}

/** Quita las frases con hallazgos (y las que se apoyan en ellas) si así el guion queda limpio: quitar no inventa nada. */
export function podaSiBasta(g: Guion, codigo: readonly Hallazgo[], x: Expediente, minutos: number): Guion | null {
  const ids = new Set(g.frases.map((f) => f.id));
  if (!codigo.length || !codigo.every((h) => ids.has(h.donde))) return null;
  const malas = frasesQueSeQuitan(g, new Set(codigo.map((h) => h.donde)));
  const podado = { ...g, frases: g.frases.filter((f) => !malas.has(f.id)) };
  return revisaGuionEnCodigo(reparaGuion(podado, x), x, minutos).length ? null : podado;
}

/**
 * Frases que, como mucho, se podan al agotar las rondas del crítico. Medido el 2026-11-20 (corrida 33e576f3): tras 6
 * críticas quedaban 2 bloqueantes, los dos en frases (un 600 % que la fuente calcula mal y una fecha añadida). Quitar
 * frases no inventa nada; el crítico revisa una vez más lo que queda y decide él. Con más de 3, el guion tiene un
 * problema de fondo y no se rescata recortando.
 */
export const PODA_FINAL_MAXIMA = 3;

export interface RondaDeCritica { readonly ronda: number; readonly codigo: readonly Hallazgo[]; readonly critico: readonly Hallazgo[]; readonly aprobado: boolean }

/**
 * Con cuántos bloqueantes o menos se le pide el final a una persona. Emulado el 2026-11-20: cada pasada completa del
 * crítico encuentra ~4,4 bloqueantes nuevos, así que una pasada limpia sale el ~1 % de las veces; con una persona que
 * resuelve cuando quedan ≤ 3 y una revisión solo de lo que editó, el guion aprueba el 77 % (95 % con el revisor del grafo).
 */
export const PERSONA_AL_FINAL = 3;
const VUELTAS_CON_PERSONA = 2;

/** El guion espera a una persona: lleva lo que se le pide. Quien produce deja la tarea en `input-required`. */
export class EsperaPersona extends Error {
  readonly pendientes: readonly Pendiente[];
  readonly vuelta: number;
  constructor(pendientes: readonly Pendiente[], vuelta: number) {
    super(`el guion espera a una persona: ${pendientes.length} frase(s) en la vuelta ${vuelta}`);
    this.name = 'EsperaPersona';
    this.pendientes = pendientes;
    this.vuelta = vuelta;
  }
}

const CABECERA = new Set(['titulo', 'tesis', 'resumen']);

/**
 * La persona de una producción en disco: si ya respondió a ESTOS pendientes en esta vuelta (`ediciones-<vuelta>.json`,
 * que escribe la superficie A2A con una credencial de persona), devuelve sus ediciones; si no, `EsperaPersona`. Al
 * reanudar, el guion se repite de la caché hasta aquí: lo ya pagado no se vuelve a pagar.
 */
export function personaEnCarpeta(carpeta: string): (pendientes: readonly Pendiente[], vuelta: number) => Promise<readonly Edicion[]> {
  return async (pendientes, vuelta) => {
    const r = await leeJsonSiExiste<{ pendientes: Pendiente[]; ediciones: Edicion[] }>(join(carpeta, `ediciones-${vuelta}.json`));
    if (r && JSON.stringify(r.pendientes) === JSON.stringify(pendientes)) return r.ediciones;
    throw new EsperaPersona(pendientes, vuelta);
  };
}

/** Lo que se le enseña a la persona: el texto, el motivo y los hechos; solo frases o cabecera (lo global no se edita). */
export function pendientesDe(g: Guion, bloquean: readonly Hallazgo[]): Pendiente[] | null {
  const frase = new Map(g.frases.map((f) => [f.id, f]));
  const out: Pendiente[] = [];
  for (const h of bloquean) {
    const f = frase.get(h.donde);
    if (f) out.push({ donde: f.id, texto: f.texto, detalle: h.detalle, hechos: [...f.hechos] });
    else if (CABECERA.has(h.donde)) out.push({ donde: h.donde, texto: String(h.donde === 'resumen' ? (g.resumen ?? '') : g[h.donde as 'titulo' | 'tesis']), detalle: h.detalle, hechos: [] });
    else return null;
  }
  return out;
}

/** Aplica solo las ediciones de lo pendiente; una frase con texto vacío se quita (la cabecera no se puede quitar). */
export function aplicaEdiciones(g: Guion, ediciones: readonly Edicion[], pendientes: readonly Pendiente[]): { guion: Guion; tocadas: Set<string> } {
  const permitidas = new Set(pendientes.map((p) => p.donde));
  const ed = new Map(ediciones.filter((e) => permitidas.has(e.donde)).map((e) => [e.donde, { ...e, texto: e.texto.trim() }]));
  const frases = g.frases.flatMap((f) => { const e = ed.get(f.id); return !e ? [f] : !e.texto ? [] : [{ ...f, texto: e.texto, hechos: e.hechos ? [...e.hechos] : f.hechos }]; });
  const cab = <K extends 'titulo' | 'tesis' | 'resumen'>(k: K, v: string | undefined) => ed.get(k)?.texto || v;
  const guion: Guion = { ...g, titulo: cab('titulo', g.titulo)!, tesis: cab('tesis', g.tesis)!, ...(g.resumen !== undefined ? { resumen: cab('resumen', g.resumen) } : {}), frases };
  return { guion, tocadas: new Set([...ed].filter(([, e]) => e.texto).map(([k]) => k)) };
}

/**
 * Hasta `VUELTAS_CON_PERSONA` vueltas: la persona edita lo pendiente, su texto pasa por las mismas revisiones de código y
 * estilo, y el crítico juzga solo lo que editó. `'sin-persona'` si no hay quien; `null` si no quedó resuelto.
 */
async function conPersona(e: Encargo, x: Expediente, g0: Guion, bloquean: readonly Hallazgo[], ctx: Contexto, ronda: number): Promise<{ guion: Guion; ronda: RondaDeCritica } | 'sin-persona' | null> {
  let g = g0, pend = pendientesDe(g0, bloquean);
  for (let vuelta = 1; pend && vuelta <= VUELTAS_CON_PERSONA; vuelta++) {
    const ed = await ctx.persona!(pend, vuelta);
    if (!ed) return vuelta === 1 ? 'sin-persona' : null;
    const { guion, tocadas } = aplicaEdiciones(g, ed, pend);
    const codigo = [...revisaGuionEnCodigo(guion, x, e.minutos), ...(ctx.estilo ? revisaEstilo(guion, x, ctx.estilo) : [])];
    const critico = codigo.length || !tocadas.size ? [] : await critica(guion, x, ctx, tocadas);
    const quedan = [...codigo, ...critico.filter((h) => h.bloquea)];
    ctx.log(`   persona, vuelta ${vuelta}: ${ed.length} edición(es) de ${pend.length} pendiente(s); el crítico revisó ${tocadas.size} y quedan ${quedan.length}`);
    if (!quedan.length) return { guion, ronda: { ronda, codigo: [], critico, aprobado: true } };
    g = guion;
    pend = pendientesDe(guion, quedan);
  }
  return null;
}

/** El guion no pasó la crítica: el error lleva la última versión y sus rondas (para un borrador técnico, nunca entregable). */
export class GuionNoAprobado extends Error {
  readonly ultimo: Guion;
  readonly rondas: readonly RondaDeCritica[];
  constructor(rondas: readonly RondaDeCritica[], ultimo: Guion) {
    super(`el guion no pasó la crítica en ${rondas.filter((r) => !r.codigo.length).length} rondas del crítico (${rondas.length} vueltas con las de código)`);
    this.name = 'GuionNoAprobado';
    this.ultimo = ultimo;
    this.rondas = rondas;
  }
}

/**
 * Crítico fresco: solo ve hechos y frases. Hasta 6 rondas del crítico; cada rechazo vuelve al guionista con sus
 * hallazgos, lo que ya se le señaló antes en ese lugar, y los hechos en tensión del expediente.
 * Las reparaciones de código (cifras, largo, estructura) van aparte, con su propio tope: medido el 2026-11-20, el 71 % de
 * las rondas se iban en el código y el crítico veía menos de 2 versiones de 6. Una reparación suele tocar un capítulo
 * (~0,02 USD); el tope de gasto del encargo sigue mandando.
 */
export async function guionCriticado(e: Encargo, x0: Expediente, ctxBase: Contexto, rondas = 6, reparaciones = 6): Promise<{ guion: Guion; rondas: RondaDeCritica[] }> {
  // Un expediente reusado puede traer hechos de antes de esta regla: un porcentaje que no cuadra no llega al guionista.
  const fuera = x0.hechos.filter((h) => porcentajeIncoherente(h.texto));
  const x: Expediente = fuera.length ? { ...x0, hechos: x0.hechos.filter((h) => !fuera.includes(h)) } : x0;
  if (fuera.length) ctxBase.log(`hechos fuera por un porcentaje que no cuadra con sus cifras: ${fuera.map((h) => { const p = porcentajeIncoherente(h.texto)!; return `${h.id} (dice ${p.dice} %, dan ${p.dan} %)`; }).join(', ')}`);
  const ctx: Contexto = { ...ctxBase, tensiones: ctxBase.tensiones ?? hechosEnTension(x) };
  if (ctx.tensiones!.length) ctx.log(`hechos en tensión: ${ctx.tensiones!.map((t) => `${t.a}↔${t.b}`).join(', ')}`);
  let g: Guion & { esqueleto?: Esqueleto } = await escribeGuion(e, x, ctx);
  const historia: RondaDeCritica[] = [];
  const memoria: Recuerdo[] = [];
  let criticas = 0, arreglos = 0, extra = 0;
  for (let n = 1; ; n++) {
    g = { ...reparaGuion(g, x), esqueleto: g.esqueleto };
    const codigo = [...revisaGuionEnCodigo(g, x, e.minutos), ...(ctx.estilo ? revisaEstilo(g, x, ctx.estilo) : [])];
    let critico: Hallazgo[] = [];
    if (!codigo.length) { criticas++; critico = await critica(g, x, ctx); }
    const aprobado = codigo.length === 0 && !critico.some((h) => h.bloquea);
    historia.push({ ronda: n, codigo, critico, aprobado });
    ctx.log(`crítica ronda ${n}: ${codigo.length} hallazgos de código, ${critico.filter((h) => h.bloquea).length} del crítico que bloquean`);
    for (const h of [...codigo, ...critico.filter((z) => z.bloquea)].slice(0, 12)) ctx.log(`   · ${h.regla} (${h.donde}): ${h.detalle.slice(0, 200)}`);
    if (aprobado) return { guion: { titulo: g.titulo, tesis: g.tesis, resumen: g.resumen, miniatura: g.miniatura, acento: g.acento, capitulos: g.capitulos, frases: g.frases }, rondas: historia };
    const bloqueanCritico = critico.filter((h) => h.bloquea);
    if (ctx.persona && !codigo.length && bloqueanCritico.length <= PERSONA_AL_FINAL) {
      const r = await conPersona(e, x, g, bloqueanCritico, ctx, n + 1);
      if (r && r !== 'sin-persona') { const p = r.guion; return { guion: { titulo: p.titulo, tesis: p.tesis, resumen: p.resumen, miniatura: p.miniatura, acento: p.acento, capitulos: p.capitulos, frases: p.frases }, rondas: [...historia, r.ronda] }; }
      if (r === null) break;
    }
    if (codigo.length) {
      const podado = podaSiBasta(g, codigo, x, e.minutos);
      if (podado) { ctx.log(`   poda: ${codigo.length} frase(s) con hallazgos de código, sin llamar al modelo`); g = { ...podado, esqueleto: g.esqueleto }; continue; }
      if (arreglos >= reparaciones) break;
      arreglos++;
    } else if (criticas >= rondas + extra) {
      const bloquean = critico.filter((h) => h.bloquea);
      const podado = extra === 0 && bloquean.length <= PODA_FINAL_MAXIMA ? podaSiBasta(g, bloquean, x, e.minutos) : null;
      if (!podado) break;
      extra = 1;
      const apoyadas = g.frases.length - podado.frases.length - bloquean.length;
      ctx.log(`   poda final: ${bloquean.length} frase(s) que el crítico bloqueó (${bloquean.map((h) => h.donde).join(', ')})${apoyadas ? ` y ${apoyadas} que se apoyaban en ellas` : ''}, ${cuentaPalabras(podado.frases)} palabras; el crítico revisa una vez más`);
      g = { ...podado, esqueleto: g.esqueleto };
      continue;
    }
    const bloquean = [...codigo, ...critico.filter((h) => h.bloquea)];
    const capDe = new Map(g.frases.map((f) => [f.id, f.capitulo]));
    g = await escribeGuion(e, x, ctx, { guion: g, hallazgos: bloquean, esqueleto: g.esqueleto, memoria: [...memoria] });
    memoria.push(...bloquean.map((h) => ({ donde: capDe.get(h.donde) ?? h.donde, detalle: h.detalle, ronda: n })));
  }
  throw new GuionNoAprobado(historia, { titulo: g.titulo, tesis: g.tesis, resumen: g.resumen, miniatura: g.miniatura, acento: g.acento, capitulos: g.capitulos, frases: g.frases });
}
