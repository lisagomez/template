/**
 * Preparar una imagen subida (spec 016, RF-38 y RF-41), con `sharp` INYECTADO: el núcleo no decodifica imágenes.
 *
 * - Primero la firma (`firma.ts`): lo que no es JPEG, PNG o WebP no llega a decodificarse.
 * - Cada variante se orienta según el EXIF y se vuelve a codificar en WebP. `sharp` no copia metadatos si no se le pide,
 *   así que salen sin EXIF, sin GPS y sin XMP; y aquí se comprueba en los bytes, no se da por hecho.
 * - Las variantes van por ancho (480, 720, 960, 1280) y nunca se agranda: una foto angosta da menos variantes. La
 *   página elige la que cabe en su presupuesto de peso (`editor/imagenes.ts`).
 * - La huella es la del archivo que llegó: subir dos veces el mismo archivo da la misma imagen. El original no se guarda.
 */
import { createHash } from 'node:crypto';
import { formatoDe, metadatosDe, rechazoDe, type Formato } from './firma.js';

export interface CanalImagen {
  rotate(): CanalImagen;
  resize(o: { width: number; withoutEnlargement: boolean }): CanalImagen;
  webp(o: { quality: number; effort: number }): CanalImagen;
  toBuffer(o: { resolveWithObject: true }): Promise<{ data: Uint8Array; info: { width: number; height: number } }>;
}

/** Lo que se usa de `sharp`: `(entrada, opciones) => canal`. Se inyecta `sharp` tal cual. */
export type FabricaImagen = (entrada: Uint8Array, opciones: { failOn: 'error'; limitInputPixels: number }) => CanalImagen;

export const ANCHOS = [480, 720, 960, 1280] as const;
export const CALIDAD = 74;
/** Una imagen de más píxeles no se decodifica: es la defensa contra una bomba de descompresión. */
const MAXIMO_PIXELES = 60_000_000;

export interface Variante { readonly ancho: number; readonly alto: number; readonly peso: number; readonly bytes: Uint8Array }

export interface ImagenPreparada {
  readonly huella: string;
  /** El formato del archivo que llegó. Lo que se guarda es WebP. */
  readonly formato: Formato;
  /** Las medidas de la variante más grande: lo que Plano guarda de la foto. */
  readonly ancho: number;
  readonly alto: number;
  readonly variantes: readonly Variante[];
}

export type Preparacion = { readonly ok: true; readonly imagen: ImagenPreparada } | { readonly ok: false; readonly motivo: string };

export const huellaDe = (b: Uint8Array): string => `sha256:${createHash('sha256').update(b).digest('hex')}`;

/** Las variantes, de la más angosta a la más ancha, ya sin metadatos. */
async function variantes(sharp: FabricaImagen, bytes: Uint8Array): Promise<Variante[]> {
  const salida: Variante[] = [];
  for (const ancho of ANCHOS) {
    const r = await sharp(bytes, { failOn: 'error', limitInputPixels: MAXIMO_PIXELES })
      .rotate().resize({ width: ancho, withoutEnlargement: true }).webp({ quality: CALIDAD, effort: 4 }).toBuffer({ resolveWithObject: true });
    if (salida.some((v) => v.ancho === r.info.width)) continue;
    const b = new Uint8Array(r.data);
    const m = metadatosDe(b);
    if (formatoDe(b) !== 'webp' || m.exif || m.xmp) throw new Error('la variante no salió limpia');
    salida.push({ ancho: r.info.width, alto: r.info.height, peso: b.length, bytes: b });
  }
  return salida;
}

export async function preparaImagen(sharp: FabricaImagen, bytes: Uint8Array): Promise<Preparacion> {
  const rechazo = rechazoDe(bytes);
  if (rechazo) return { ok: false, motivo: rechazo };
  let v: Variante[];
  try {
    v = await variantes(sharp, bytes);
  } catch {
    return { ok: false, motivo: 'no se pudo leer como imagen: el archivo está dañado, incompleto o es demasiado grande' };
  }
  const mayor = v[v.length - 1];
  if (!mayor) return { ok: false, motivo: 'no se pudo leer como imagen' };
  return { ok: true, imagen: { huella: huellaDe(bytes), formato: formatoDe(bytes)!, ancho: mayor.ancho, alto: mayor.alto, variantes: v } };
}
