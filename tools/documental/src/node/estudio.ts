/**
 * El estudio: corre las estaciones del grafo en orden, guarda cada artefacto (retomable: lo hecho no se vuelve a pagar)
 * y reporta el progreso por estación. Termina con el paquete y el veredicto; aprobar es de una persona, fuera de aquí.
 */
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { colocaFrases, componer, type Colocacion } from '../composicion.js';
import { saneaEscaleta, verificaEscaleta } from '../escaleta.js';
import { estadoDeGasto } from '../gobierno.js';
import { verificaExpediente } from '../hechos.js';
import { midaRubrica } from '../rubrica.js';
import type { Veredicto } from '../supervisor.js';
import type { Estacion, EstadoEstacion } from '../tareas.js';
import type { Asset, Composicion, Encargo, Escaleta, Expediente, Guion, Hallazgo, Palabra } from '../tipos.js';
import { escribeJson, leeJsonSiExiste, wav16 } from './archivos.js';
import { armaPaquete, supervisa, type Paquete } from './entrega.js';
import { EsperaPersona, guionCriticado, type RondaDeCritica } from './ciclo-guion.js';
import { extraeHechos, haceEscaleta, investiga, revisaGuionEnCodigo, type Contexto } from './estaciones.js';
import { haceImagenes, type ImagenHecha } from './imagenes.js';
import { mezclaAudio, unaMaster } from './master.js';
import { cuadrosDelMaster, destellos, hojaDeCuadros, sincronia, sonda, sonoridad } from './qa.js';
import { rindeVideo, type MarcaMotor } from './render.js';
import { HZ, sintetizaEfectos, sintetizaMusica, wavFlotanteEstereo } from './sonido.js';
import { armaPistaDeVoz, grabaGuion, type Compara, type MotorVoz, type Recorta } from './voz.js';

export interface Dependencias {
  readonly ctx: Contexto;
  readonly voz: { readonly motor: MotorVoz; readonly compara: Compara; readonly recorta: Recorta };
  readonly raizRepo: string;
  readonly carpetaMotor: string;
  readonly marca: MarcaMotor;
  readonly estante: string;
  readonly venvPython: string;
  readonly trabajadores: number;
  readonly paso: (estacion: Estacion, estado: EstadoEstacion, nota?: string) => Promise<void>;
  /** Carpeta de la caché de voz (tomas verificadas por la huella de voz y texto). */
  readonly cacheVoz?: string;
}

export interface Produccion { readonly paquete: Paquete; readonly veredicto: Veredicto; readonly medidas: unknown }

async function etapa<T>(carpeta: string, nombre: string, d: Dependencias, estacion: Estacion, fn: () => Promise<T>, nota?: (t: T) => string): Promise<T> {
  const ruta = join(carpeta, `${nombre}.json`);
  const previa = await leeJsonSiExiste<T>(ruta);
  if (previa) { await d.paso(estacion, 'hecha', 'retomada del disco'); return previa; }
  await d.paso(estacion, 'en-curso');
  try {
    const r = await fn();
    await escribeJson(ruta, r);
    await d.paso(estacion, 'hecha', nota?.(r));
    return r;
  } catch (e) {
    // Esperar a una persona no es una falla: la estación sigue en curso hasta que conteste.
    if (e instanceof EsperaPersona) await d.paso(estacion, 'en-curso', 'espera a una persona');
    else await d.paso(estacion, 'fallida', (e as Error).message.slice(0, 300));
    throw e;
  }
}

interface Voz { colocacion: Colocacion; palabras: Palabra[]; frases: Array<{ frase: string; duracion: number; oido: string; tomas: number }> }

async function etapaVoz(g: Guion, carpeta: string, d: Dependencias): Promise<Voz> {
  return etapa(carpeta, 'voz', d, 'voz', async () => {
    const r = await grabaGuion(g, d.voz.motor, d.voz.compara, d.voz.recorta, undefined, 3, d.cacheVoz);
    if (!r.ok) throw new Error(`la voz no dice la frase ${r.frase}: ${r.motivo}`);
    const col = colocaFrases(g, new Map(r.frases.map((f) => [f.frase, f.duracion])));
    const pista = armaPistaDeVoz(r.frases, col);
    await writeFile(join(carpeta, 'voz.wav'), wav16(pista.muestras, pista.hz));
    return { colocacion: col, palabras: pista.palabras, frases: r.frases.map((f) => ({ frase: f.frase, duracion: f.duracion, oido: f.oido, tomas: f.tomas })) };
  }, (v) => `${v.frases.length} frases, ${(v.colocacion.duracion / 60).toFixed(2)} min, ${v.frases.filter((f) => f.tomas > 1).length} regrabadas`);
}

interface Visuales { escaleta: Escaleta; imagenes: ImagenHecha[]; hallazgosAntes: Hallazgo[] }

async function etapaVisuales(g: Guion, x: Expediente, voz: Voz, carpeta: string, d: Dependencias): Promise<Visuales> {
  const bruta = await etapa(carpeta, 'escaleta', d, 'escaleta', () => haceEscaleta(g, x, new Map(voz.frases.map((f) => [f.frase, f.duracion])), d.ctx),
    (es) => `${es.planos.length} planos, ${new Set(es.planos.map((p) => p.tipo)).size} tipos, ${Object.keys(es.imagenes).length} imágenes pedidas`);
  return etapa(carpeta, 'visuales', d, 'visuales', async () => {
    const imagenes = await haceImagenes(bruta.imagenes, join(carpeta, 'imagenes'), d.ctx);
    const disponibles = new Set(imagenes.filter((i) => i.asset).map((i) => i.id));
    return { escaleta: saneaEscaleta(bruta, g, x, disponibles), imagenes, hallazgosAntes: verificaEscaleta(bruta, g, x) };
  }, (v) => `${v.imagenes.filter((i) => i.asset).length}/${v.imagenes.length} imágenes aprobadas por la revisión`);
}

function lienzoDe(d: Dependencias, comp: Composicion, imagenes: readonly ImagenHecha[]) {
  const rutas = Object.fromEntries(imagenes.filter((i) => i.asset && comp.imagenes[i.id]).map((i) => [i.id, i.asset!.ruta]));
  return { comp, marca: d.marca, raizRepo: d.raizRepo, carpetaMotor: d.carpetaMotor, imagenes: rutas };
}

async function etapaMontaje(g: Guion, x: Expediente, voz: Voz, vis: Visuales, carpeta: string, d: Dependencias): Promise<Composicion> {
  return etapa(carpeta, 'composicion', d, 'montaje', async () => {
    const usadas = new Set(vis.escaleta.planos.filter((p) => p.tipo === 'imagen').map((p) => String(p.datos.imagen)));
    const imagenes = Object.fromEntries(vis.imagenes.filter((i) => i.asset && usadas.has(i.id)).map((i) => [i.id, i.asset!.huella]));
    const comp = componer({ guion: g, expediente: x, escaleta: vis.escaleta, colocacion: voz.colocacion, palabras: voz.palabras, imagenes });
    const caidas = new Set(g.capitulos.filter((c) => c.caida).map((c) => c.id));
    await writeFile(join(carpeta, 'musica.wav'), wavFlotanteEstereo(sintetizaMusica(comp, caidas)));
    await writeFile(join(carpeta, 'efectos.wav'), wavFlotanteEstereo(sintetizaEfectos(comp)));
    return comp;
  }, (c) => `${c.escenas.length} escenas, ${c.golpes.length} golpes, ${HZ / 1000} kHz`);
}

async function etapaRender(comp: Composicion, vis: Visuales, carpeta: string, d: Dependencias): Promise<{ master: string; ms: number }> {
  return etapa(carpeta, 'render', d, 'render', async () => {
    const t0 = Date.now();
    const video = join(carpeta, 'video.mp4');
    await rindeVideo(lienzoDe(d, comp, vis.imagenes), video, d.trabajadores, (n, total) => { void d.paso('render', 'en-curso', `${Math.round((100 * n) / total)} % de ${total} cuadros`); });
    const audio = await mezclaAudio(join(carpeta, 'voz.wav'), join(carpeta, 'musica.wav'), join(carpeta, 'efectos.wav'), carpeta);
    const master = join(carpeta, 'master.mp4');
    await unaMaster(video, audio, master);
    return { master, ms: Date.now() - t0 };
  }, (r) => `${(r.ms / 60000).toFixed(1)} min de render`);
}

export interface Fuentes { expediente: Expediente; descartados: Hallazgo[] }

/** Corre el encargo entero. Devuelve el paquete y el veredicto; la tarea queda esperando la aprobación humana. */
export async function produce(e: Encargo, carpeta: string, d: Dependencias): Promise<Produccion> {
  await mkdir(carpeta, { recursive: true });
  const fx = await etapa<Fuentes>(carpeta, 'expediente', d, 'investigacion', async () => extraeHechos(e, await investiga(e, d.ctx), d.ctx),
    (r) => `${r.expediente.fuentes.length} fuentes, ${r.expediente.hechos.length} hechos verificados, ${r.descartados.length} descartados`);
  const x = fx.expediente;
  const gc = await etapa<{ guion: Guion; rondas: RondaDeCritica[] }>(carpeta, 'guion', d, 'guion', () => guionCriticado(e, x, d.ctx),
    (r) => `${r.guion.frases.length} frases, ${r.rondas.length} rondas de crítica`);
  await d.paso('critica', 'hecha', `aprobado en la ronda ${gc.rondas.length}`);
  const g = gc.guion;
  const voz = await etapaVoz(g, carpeta, d);
  const vis = await etapaVisuales(g, x, voz, carpeta, d);
  const comp = await etapaMontaje(g, x, voz, vis, carpeta, d);
  const ren = await etapaRender(comp, vis, carpeta, d);
  return entrega(e, g, x, voz, vis, comp, ren.master, carpeta, d);
}

async function entrega(e: Encargo, g: Guion, x: Expediente, voz: Voz, vis: Visuales, comp: Composicion, master: string, carpeta: string, d: Dependencias): Promise<Produccion> {
  await d.paso('qa', 'en-curso');
  const qa = join(carpeta, 'qa');
  await mkdir(qa, { recursive: true });
  const [so, son, des] = await Promise.all([sonda(master), sonoridad(master), destellos(master)]);
  const sin = await sincronia(master, d.estante, d.venvPython).catch(() => null);
  const hoja = join(qa, 'hoja.jpg');
  await hojaDeCuadros(master, d.estante, hoja);
  const caps = comp.capitulos;
  const instantes = [Math.min(8, caps[0]!.fin / 2), ...pickDatos(comp), comp.duracion - 2];
  const cuadros = await cuadrosDelMaster(master, instantes, qa);
  const rubrica = midaRubrica(g, comp);
  await d.paso('qa', 'hecha', `${so.ancho}×${so.alto} ${(so.duracion / 60).toFixed(2)} min, ${son.integradaLufs} LUFS, sincronía ${sin?.picoX ?? 'n/a'}×`);
  await d.paso('paquete', 'en-curso');
  const assets: Asset[] = vis.imagenes.filter((i) => i.asset && comp.imagenes[i.id]).map((i) => i.asset!);
  const miniatura = Object.keys(comp.imagenes)[0] ?? null;
  const lienzo = lienzoDe(d, comp, vis.imagenes);
  const paquete = await armaPaquete(g, x, comp, voz.colocacion.frases, master, lienzo, miniatura, join(carpeta, 'paquete'), declaracion(d, assets.length > 0));
  await d.paso('paquete', 'hecha', `huella ${paquete.huella.slice(0, 19)}…`);
  await d.paso('supervisor', 'en-curso');
  const medidas = {
    formato: so, sonoridad: son, destellosPorSegundo: des.maxPorSegundo, sincroniaX: sin && Number.isFinite(sin.picoX) ? sin.picoX : null, rubrica,
    hallazgosExpediente: verificaExpediente(x), hallazgosGuion: revisaGuionEnCodigo(g, x, e.minutos), hallazgosEscaleta: verificaEscaleta(vis.escaleta, g, x),
    hallazgosPaquete: paquete.hallazgos, imagenes: vis.imagenes.map((i) => ({ id: i.id, apto: Boolean(i.asset), enUso: Boolean(comp.imagenes[i.id]) })), assets,
    gasto: estadoDeGasto(d.ctx.llm.gastos, e.topeUsd),
  };
  const veredicto = await supervisa(g, x, medidas, paquete, hoja, d.ctx);
  await escribeJson(join(carpeta, 'veredicto.json'), veredicto);
  await escribeJson(join(carpeta, 'qa.json'), { sonda: { ...so, crudo: undefined }, sonoridad: son, destellos: des, sincronia: sin, rubrica, cuadros, hoja });
  await d.paso('supervisor', veredicto.veredicto === 'aprobado' ? 'hecha' : 'fallida', `${veredicto.veredicto}: ${veredicto.bloqueantes} bloqueantes`);
  return { paquete, veredicto, medidas: { ...medidas, cuadros, hoja, sincronia: sin } };
}

function pickDatos(c: Composicion): number[] {
  const pick = (t: string) => c.escenas.find((s) => s.tipo === t && s.inicio > 30);
  return ['grafica', 'linea-tiempo', 'cifra'].map(pick).filter(Boolean).slice(0, 2).map((s) => s!.inicio + Math.min(2.6, (s!.fin - s!.inicio) * 0.8));
}

function declaracion(d: Dependencias, conImagenes: boolean) {
  return { voz: `${d.voz.motor.id}, local`, guion: d.ctx.modelos.guion.modelo, imagenes: conImagenes ? d.ctx.modelos.imagen.modelo : null, musica: 'síntesis propia en la misma línea de tiempo' };
}

/** Vuelve a una estación: borra su artefacto y los que dependen de él (el siguiente intento se paga de nuevo). */
export async function reabreDesde(carpeta: string, estacion: 'guion' | 'escaleta' | 'render'): Promise<void> {
  const orden = ['guion', 'voz', 'escaleta', 'visuales', 'composicion', 'render'];
  const desde = orden.indexOf(estacion === 'render' ? 'composicion' : estacion);
  for (const n of orden.slice(desde)) await rm(join(carpeta, `${n}.json`), { force: true });
}
