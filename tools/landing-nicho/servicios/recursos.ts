/**
 * Lo que un render necesita además de la especificación (spec 016, fase 5): las fuentes de la marca, del repo, y los
 * bytes de las imágenes del negocio, de su almacén. Lo comparten el lienzo, la revisión, los contactos, la publicación y
 * el panel: todos rinden la misma página con las mismas imágenes (RF-19). Una imagen que el almacén no tiene no se
 * inventa: el render falla con «falta la imagen».
 */
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { archivoDeImagen, imagenesDe, leeRecursos, type Especificacion } from '../dist/index.js';
import { contextoImagenes, type ContextoImagenes } from '../dist/editor/index.js';
import type { PuertoAlmacen } from '../dist/almacen/index.js';

export async function recursosDe(spec: Especificacion, repo: string, almacen: PuertoAlmacen): Promise<Record<string, Uint8Array>> {
  const r = leeRecursos(spec, repo);
  const propias = imagenesDe(spec);
  if (!propias.length) return r;
  const imagenes = almacen.imagenes(spec.inquilino);
  for (const { imagen } of propias) {
    const destino = archivoDeImagen(imagen);
    if (r[destino]) continue;
    const b = await imagenes.bytes(imagen.huella, imagen.ancho);
    if (b) r[destino] = b;
  }
  return r;
}

/** Las imágenes del negocio y el peso de cada fuente: con esto el editor pone una imagen que cabe (RF-41). */
export async function contextoDe(spec: Especificacion, repo: string, almacen: PuertoAlmacen): Promise<ContextoImagenes> {
  const fuentes = new Map(spec.marca.tipografia.archivos.map((f) => [f.destino, statSync(join(repo, f.archivo)).size]));
  return contextoImagenes(await almacen.imagenes(spec.inquilino).lista(), fuentes);
}
