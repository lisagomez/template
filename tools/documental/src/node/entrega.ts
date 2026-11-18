/**
 * Entrega: paquete (título, descripción, capítulos, SRT, miniatura, short) con su manifiesto de huellas, y el
 * veredicto del Supervisor (reglas en código + modelo fresco). La huella del manifiesto es lo que una persona aprueba.
 */
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { capitulosDeYoutube, descripcion, revisaPaquete, srt, type Declaracion } from '../paquete.js';
import { combinaVeredicto, reglasDelSupervisor, type Medidas, type Veredicto } from '../supervisor.js';
import type { Composicion, Expediente, Guion, Hallazgo, TiempoDeFrase } from '../tipos.js';
import { huella, huellaDeArchivo } from './archivos.js';
import { jsonDe, pide } from './llm.js';
import { prompt, type Contexto } from './estaciones.js';
import { haceShort } from './master.js';
import { rindeCuadros, type Lienzo } from './render.js';

export interface Paquete {
  readonly carpeta: string;
  readonly titulo: string;
  readonly descripcion: string;
  readonly capitulos: readonly string[];
  readonly archivos: ReadonlyArray<{ ruta: string; huella: string }>;
  readonly huella: string;
  readonly hallazgos: readonly Hallazgo[];
}

export async function armaPaquete(g: Guion, x: Expediente, c: Composicion, tiempos: readonly TiempoDeFrase[], master: string, lienzo: Lienzo, imagenMiniatura: string | null, carpeta: string, d: Declaracion): Promise<Paquete> {
  await mkdir(carpeta, { recursive: true });
  const titulo = g.titulo.trim();
  const desc = descripcion(g, x, c, g.resumen ?? g.tesis, d);
  const caps = capitulosDeYoutube(c);
  await writeFile(join(carpeta, 'titulo.txt'), `${titulo}\n`);
  await writeFile(join(carpeta, 'descripcion.txt'), `${desc}\n`);
  await writeFile(join(carpeta, 'capitulos.txt'), `${caps.join('\n')}\n`);
  await writeFile(join(carpeta, 'subtitulos.es.srt'), srt(g, tiempos));
  const mini: Composicion = { ...c, ancho: 1280, alto: 720, duracion: 1, escenas: [{ id: 'miniatura', inicio: 0, fin: 1, tipo: 'miniatura', lamina: 'carbon', capitulo: c.capitulos[0]!.id, hechos: [], datos: { texto: g.miniatura ?? titulo.split(/\s+/).slice(0, 4).join(' '), imagen: imagenMiniatura ?? '' } }], golpes: [], palabras: [] };
  await rindeCuadros({ ...lienzo, comp: mini }, [0.5], [join(carpeta, 'miniatura.png')]);
  const prologo = c.capitulos.find((k) => k.tipo === 'prologo');
  await haceShort(master, Math.min(58, Math.max(20, (prologo?.fin ?? 40) + 6)), join(carpeta, 'short-9x16.mp4'));
  await copyFile(master, join(carpeta, basename(master)));
  const nombres = ['titulo.txt', 'descripcion.txt', 'capitulos.txt', 'subtitulos.es.srt', 'miniatura.png', 'short-9x16.mp4', basename(master)];
  const archivos = await Promise.all(nombres.map(async (n) => ({ ruta: n, huella: await huellaDeArchivo(join(carpeta, n)) })));
  const manifiesto = JSON.stringify({ titulo, archivos }, null, 2);
  await writeFile(join(carpeta, 'manifiesto.json'), manifiesto);
  return { carpeta, titulo, descripcion: desc, capitulos: caps, archivos, huella: huella(manifiesto), hallazgos: revisaPaquete(titulo, desc, g, x, c) };
}

export { huellaActualDelPaquete } from './huella-paquete.js';

/** Supervisor: las reglas en código y un modelo distinto al que produjo, que ve el paquete y la hoja de cuadros. */
export async function supervisa(g: Guion, x: Expediente, m: Medidas, p: Paquete, hoja: string, ctx: Contexto): Promise<Veredicto> {
  const reglas = reglasDelSupervisor(m);
  const sm = ctx.modelos.supervisor;
  const usados = new Set(g.frases.flatMap((f) => f.hechos));
  const texto = [
    `TÍTULO: ${p.titulo}`, `DESCRIPCIÓN:\n${p.descripcion}`,
    `REGLAS EN CÓDIGO:\n${reglas.map((r) => `${r.ok ? 'OK ' : 'MAL'} ${r.id} ${r.descripcion} — ${r.detalle}`).join('\n')}`,
    `RÚBRICA: ${JSON.stringify(m.rubrica)}`,
    `HECHOS USADOS:\n${x.hechos.filter((h) => usados.has(h.id)).map((h) => `${h.id}${h.sensible ? ' [SENSIBLE]' : ''}: ${h.texto}`).join('\n')}`,
    `GUION:\n${g.capitulos.map((c) => `## ${c.titulo} (${c.tipo}${c.anio ? `, ${c.anio}` : ''})\n${g.frases.filter((f) => f.capitulo === c.id).map((f) => f.texto).join(' ')}`).join('\n')}`,
  ].join('\n\n');
  const img = `data:image/jpeg;base64,${(await readFile(hoja)).toString('base64')}`;
  const r = await pide(ctx.llm, { clase: sm.clase, modelo: sm.modelo, precio: sm.precio, sistema: await prompt(ctx, 'supervisor'), usuario: [{ type: 'text', text: texto }, { type: 'image_url', image_url: { url: img } }], maxTokens: 7000, temperatura: 0.1, razonamiento: 2500 });
  const v = jsonDe<{ hallazgos?: Array<{ regla: string; estacion: string; detalle: string; bloquea: boolean }> }>(r.texto);
  const delModelo = (v.hallazgos ?? []).map((h) => ({ regla: `${h.estacion}:${h.regla}`, donde: h.estacion, detalle: h.detalle, bloquea: Boolean(h.bloquea) }));
  return combinaVeredicto(reglas, delModelo, sm.modelo);
}
