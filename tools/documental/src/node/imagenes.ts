/**
 * Imágenes generadas para los momentos de atmósfera. Cada una pasa por la puerta de gasto, se revisa con un modelo de
 * visión (rostro reconocible, logo, texto legible) y, si no pasa en dos intentos, su plano se cambia por uno de datos.
 * Lo que sale a OpenRouter: solo la indicación visual (ni nombres, ni marcas, ni datos de nadie).
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Asset } from '../tipos.js';
import { huella } from './archivos.js';
import { jsonDe, pide } from './llm.js';
import { prompt, type Contexto } from './estaciones.js';

export const ESTILO = 'Editorial documentary illustration, engraved and textured, cinematic side light, deep shadows, muted palette, film grain, 16:9 composition. Strictly no text, no letters, no logos, no brand marks, no recognizable faces or real people; any human figure only as a distant silhouette or from behind.';

export interface Revision { readonly rostroReconocible: boolean; readonly logoOMarca: boolean; readonly textoLegible: boolean; readonly apto: boolean; readonly motivo: string }

export interface ImagenHecha {
  readonly id: string;
  readonly asset: Asset | null;
  readonly intentos: number;
  readonly revisiones: readonly Revision[];
}

function decodifica(url: string): { bytes: Uint8Array; ext: string } {
  const m = url.match(/^data:image\/(png|jpeg|webp);base64,(.+)$/);
  if (!m) throw new Error('la imagen no llegó como data URL');
  return { bytes: new Uint8Array(Buffer.from(m[2]!, 'base64')), ext: m[1] === 'jpeg' ? 'jpg' : m[1]! };
}

async function genera(indicacion: string, intento: number, ctx: Contexto): Promise<string | null> {
  const m = ctx.modelos.imagen;
  const extra = intento > 1 ? ' Absolutely no people at all, no writing of any kind.' : '';
  const r = await pide(ctx.llm, { clase: m.clase, modelo: m.modelo, precio: m.precio, sistema: 'You generate one image.', usuario: `${indicacion}. ${ESTILO}${extra}`, maxTokens: 1400, temperatura: 0.8 },
    { modalities: ['image', 'text'], image_config: { aspect_ratio: '16:9' } });
  return r.imagenes[0] ?? null;
}

async function revisa(url: string, ctx: Contexto): Promise<Revision> {
  const m = ctx.modelos.revisionImagen;
  const r = await pide(ctx.llm, { clase: m.clase, modelo: m.modelo, precio: m.precio, sistema: await prompt(ctx, 'revision-imagen'), usuario: [{ type: 'text', text: 'Revisa esta imagen.' }, { type: 'image_url', image_url: { url } }], maxTokens: 300, temperatura: 0 });
  const v = jsonDe<Revision>(r.texto);
  const apto = Boolean(v.apto) && !v.rostroReconocible && !v.logoOMarca && !v.textoLegible;
  return { ...v, apto };
}

/** Genera y revisa una imagen; hasta dos intentos. Devuelve el asset con su licencia, o null si no pasó. */
export async function haceImagen(id: string, indicacion: string, carpeta: string, ctx: Contexto): Promise<ImagenHecha> {
  const revisiones: Revision[] = [];
  for (let intento = 1; intento <= 2; intento++) {
    const url = await genera(indicacion, intento, ctx);
    if (!url) { revisiones.push({ rostroReconocible: false, logoOMarca: false, textoLegible: false, apto: false, motivo: 'el modelo no devolvió imagen' }); continue; }
    const v = await revisa(url, ctx);
    revisiones.push(v);
    if (!v.apto) { ctx.log(`imagen ${id} rechazada (intento ${intento}): ${v.motivo}`); continue; }
    const { bytes, ext } = decodifica(url);
    await mkdir(carpeta, { recursive: true });
    const ruta = join(carpeta, `${id}.${ext}`);
    await writeFile(ruta, bytes);
    const asset: Asset = { id, ruta, huella: huella(bytes), licencia: `generada con IA (${ctx.modelos.imagen.modelo}); sin obra de terceros incorporada`, origen: `indicación: ${indicacion}` };
    return { id, asset, intentos: intento, revisiones };
  }
  return { id, asset: null, intentos: 2, revisiones };
}

/** Todas las imágenes de la escaleta, como mucho `maximo`, en serie (el tope de gasto se revisa antes de cada una). */
export async function haceImagenes(indicaciones: Readonly<Record<string, string>>, carpeta: string, ctx: Contexto, maximo = 14): Promise<ImagenHecha[]> {
  const out: ImagenHecha[] = [];
  for (const [id, ind] of Object.entries(indicaciones).slice(0, maximo)) out.push(await haceImagen(id, ind, carpeta, ctx));
  return out;
}
