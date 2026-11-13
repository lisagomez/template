/**
 * Las llamadas del editor visual a la ruta de la app. Los tipos son los del núcleo del editor (`tools/landing-nicho`):
 * solo tipos, nada de su código entra al navegador.
 */
import type { Accion, Comparacion, VistaEditor } from '../../../../tools/landing-nicho/dist/editor/index.js';

export type {
  Accion, AccionLibre, Comparacion, EntradaHistorial, HallazgoUbicado, Parche, Ranura, Revision, TrabajoReescritura, VistaBloque, VistaEditor,
} from '../../../../tools/landing-nicho/dist/editor/index.js';
export type ComentarioDeLanding = VistaEditor['comentarios'][number];
export type { Bloque, ElementoLibre, ImagenCliente } from '../../../../tools/landing-nicho/dist/index.js';
export type { FichaImagen as FotoDelNegocio } from '../../../../tools/landing-nicho/dist/almacen/index.js';
import type { FichaImagen, FichaVideo, MovimientoDeServicio, ServicioDelNegocio, ServicioExterno } from '../../../../tools/landing-nicho/dist/almacen/index.js';

export type ResultadoGuardado =
  | { readonly ok: true; readonly vista: VistaEditor }
  | { readonly ok: false; readonly tipo: 'conflicto' | 'rechazo' | 'error'; readonly mensaje: string; readonly cambios?: Comparacion | null };

const ruta = (inquilino: string, id: string) => `/api/landing-pages/editor/${inquilino}/${id}`;

/** El lienzo de una versión: la versión en la liga hace que el marco recargue cuando cambia. */
export const urlLienzo = (inquilino: string, id: string, version: number) => `${ruta(inquilino, id)}/lienzo/index.html?v=${version}`;

export async function abreLanding(inquilino: string, id: string): Promise<VistaEditor> {
  const r = await fetch(ruta(inquilino, id), { cache: 'no-store' });
  const c = (await r.json().catch(() => null)) as (VistaEditor & { error?: string }) | null;
  if (!r.ok || c === null) throw new Error(c?.error ?? 'No se pudo abrir la landing.');
  return c;
}

/** Un POST del editor. 409 es que la página cambió en otra pestaña; 422, que se rechazó con su motivo. */
async function postea(url: string, cuerpo: unknown, porDefecto: string): Promise<ResultadoGuardado> {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
    const c = (await r.json().catch(() => null)) as (VistaEditor & { error?: string; cambios?: Comparacion | null }) | null;
    if (r.ok && c !== null) return { ok: true, vista: c };
    const tipo = r.status === 409 ? 'conflicto' : r.status === 422 ? 'rechazo' : 'error';
    // RF-21: el conflicto trae qué cambió quien guardó primero, para revisarlo antes de seguir.
    return { ok: false, tipo, mensaje: c?.error ?? porDefecto, cambios: c?.cambios ?? null };
  } catch {
    return { ok: false, tipo: 'error', mensaje: 'Sin conexión con la herramienta de landings.' };
  }
}

export const guardaCambio = (inquilino: string, id: string, base: number, accion: Accion) => postea(ruta(inquilino, id), { base, accion }, 'No se pudo guardar el cambio.');
/** Guarda una sección en la biblioteca del negocio. Devuelve la vista con la biblioteca al día, o el motivo. */
export const guardaBloque = (inquilino: string, id: string, bloque: number, nombre: string) => postea(`${ruta(inquilino, id)}/biblioteca`, { bloque, nombre }, 'No se pudo guardar la sección.');
/** El Supervisor juzga la versión actual en un navegador real: tarda unos segundos. */
export const revisaLanding = (inquilino: string, id: string) => postea(`${ruta(inquilino, id)}/revision`, {}, 'No se pudo revisar la página.');
export const apruebaLanding = (inquilino: string, id: string, version: number) => postea(`${ruta(inquilino, id)}/aprobacion`, { version }, 'No se pudo aprobar la página.');
/** Le pide al trío los textos de una sección; la propuesta llega después, en la vista. */
export const reescribeSeccion = (inquilino: string, id: string, bloque: number) => postea(`${ruta(inquilino, id)}/reescritura`, { bloque }, 'No se pudo pedir la reescritura.');
export const descartaReescritura = (inquilino: string, id: string) => postea(`${ruta(inquilino, id)}/reescritura`, { descarta: true }, 'No se pudo descartar la propuesta.');

/** Un comentario en una sección de la versión actual (`null`: de la página entera). Lo ven el laboratorio y el cliente. */
export const comentaSeccion = (inquilino: string, id: string, bloque: number | null, texto: string) => postea(`${ruta(inquilino, id)}/comentarios`, { bloque, texto }, 'No se pudo dejar el comentario.');
/** Cerrarlo lo hace una persona: queda quién y cuándo. */
export const cierraComentario = (inquilino: string, id: string, comentario: string) => postea(`${ruta(inquilino, id)}/comentarios/${comentario}/cierre`, {}, 'No se pudo cerrar el comentario.');

/** Qué secciones y textos cambiaron de la versión `a` a la `b`. */
export async function comparaVersiones(inquilino: string, id: string, a: number, b: number): Promise<Comparacion> {
  const r = await fetch(`${ruta(inquilino, id)}/compara/${a}/${b}`, { cache: 'no-store' });
  const c = (await r.json().catch(() => null)) as (Comparacion & { error?: string }) | null;
  if (!r.ok || c === null) throw new Error(c?.error ?? 'No se pudieron comparar esas versiones.');
  return c;
}

const rutaFotos = (inquilino: string) => `/api/landing-pages/imagenes/${inquilino}`;

/** Una variante de una foto del negocio, para verla en el editor (solo la ven sus miembros). */
export const urlDeFoto = (inquilino: string, huella: string, ancho: number) => `${rutaFotos(inquilino)}/${huella.slice(7)}/${ancho}`;

/** Las fotos que ha subido el negocio, la más reciente primero. */
export async function fotosDelNegocio(inquilino: string): Promise<FichaImagen[]> {
  const r = await fetch(rutaFotos(inquilino), { cache: 'no-store' });
  const c = (await r.json().catch(() => null)) as { imagenes?: FichaImagen[]; error?: string } | null;
  if (!r.ok || !c?.imagenes) throw new Error(c?.error ?? 'No se pudieron leer las fotos del negocio.');
  return c.imagenes;
}

/**
 * Sube una foto con la declaración de quien la sube (RF-70): `ninguna` si no se reconoce a nadie, `con-permiso` si
 * tiene el permiso de quien sale. Devuelve la foto guardada, o lanza el motivo en palabras de la galería.
 */
export async function subeFoto(inquilino: string, archivo: Blob, personas: 'ninguna' | 'con-permiso'): Promise<FichaImagen> {
  const r = await fetch(rutaFotos(inquilino), { method: 'POST', headers: { 'content-type': 'application/octet-stream', 'x-plano-personas': personas }, body: archivo });
  const c = (await r.json().catch(() => null)) as { imagen?: FichaImagen; error?: string } | null;
  if (!r.ok || !c?.imagen) throw new Error(c?.error ?? 'No se pudo subir la foto.');
  return c.imagen;
}

const rutaVideos = (inquilino: string, landing: string) => `/api/landing-pages/videos/${inquilino}/${landing}`;

/** Un video guardado de la landing, con su estado: listo para revisar, aprobado o desactualizado (RF-48). */
export type VideoDeLanding = FichaVideo & { readonly estado: 'listo' | 'aprobado' | 'desactualizado' };
/** Un video que el trío todavía hace (o que escaló a una persona, con su motivo). */
export interface EncargoDeVideo { readonly id: string; readonly version: number; readonly cuando: string; readonly estado: string; readonly intentos: number; readonly motivo: string | null }

/** Un archivo de un video (borrador, final, hoja de cuadros, miniatura). */
export const urlDeArchivoDeVideo = (inquilino: string, landing: string, video: string, archivo: string) => `${rutaVideos(inquilino, landing)}/${video}/${archivo}`;

/** Los videos de una landing y los que se están haciendo. */
export async function videosDeLanding(inquilino: string, landing: string): Promise<{ videos: VideoDeLanding[]; encargos: EncargoDeVideo[] }> {
  const r = await fetch(rutaVideos(inquilino, landing), { cache: 'no-store' });
  const c = (await r.json().catch(() => null)) as { videos?: VideoDeLanding[]; encargos?: EncargoDeVideo[]; error?: string } | null;
  if (!r.ok || !c?.videos) throw new Error(c?.error ?? 'No se pudieron leer los videos.');
  return { videos: c.videos, encargos: c.encargos ?? [] };
}

/** Pide el video de la versión actual; con `otraIdea`, uno distinto de los que ya hay (que se conservan, RF-54). */
export async function pideVideo(inquilino: string, landing: string, otraIdea: boolean): Promise<void> {
  const r = await fetch(rutaVideos(inquilino, landing), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ otraIdea }) });
  const c = (await r.json().catch(() => null)) as { error?: string } | null;
  if (!r.ok) throw new Error(c?.error ?? 'No se pudo pedir el video.');
}

/** Aprueba un video: la galería rinde el final sin marca y lo compara con el borrador. Tarda. */
export async function apruebaVideo(inquilino: string, landing: string, video: string): Promise<void> {
  const r = await fetch(`${rutaVideos(inquilino, landing)}/${video}/aprobacion`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  const c = (await r.json().catch(() => null)) as { error?: string } | null;
  if (!r.ok) throw new Error(c?.error ?? 'No se pudo aprobar el video.');
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Quién hizo algo, dicho para una persona: «Tú», el trío (un agente) o el identificador corto de otra persona. */
export function nombreDeAutor(autor: string | null, yo: string | null): string {
  if (autor === null) return 'un agente';
  if (autor === yo) return 'Tú';
  if (autor === 'trío') return 'el trío (agente)';
  return UUID.test(autor) ? `${autor.slice(0, 8)}…` : autor;
}

const rutaExternos = (inquilino: string) => `/api/landing-pages/externos/${inquilino}`;

/** Un servicio externo del video tal como lo ve la pantalla: el registro del negocio y lo que dice el proceso de medios. */
export type ServicioExternoEnPantalla = ServicioDelNegocio & {
  readonly nombre: string;
  readonly estacion: 'voz' | 'laminas' | 'en-camara';
  readonly sale: string;
  readonly aQuien: string;
  readonly sinEl: string;
  readonly disponible: boolean;
  readonly topeEfectivoUsdMes: number | null;
  readonly gastadoUsdMes: number | null;
  readonly aviso: string | null;
};

export interface ExternosDelNegocio {
  /** Si la galería tiene levantado el proceso de medios (el único con las llaves). */
  readonly medios: boolean;
  readonly puede: { readonly enciende: boolean; readonly apaga: boolean; readonly tope: boolean };
  readonly servicios: readonly ServicioExternoEnPantalla[];
  readonly bitacora: readonly MovimientoDeServicio[];
}

/** Los servicios externos del video de un negocio (fase 7b). */
export async function externosDelNegocio(inquilino: string): Promise<ExternosDelNegocio> {
  const r = await fetch(rutaExternos(inquilino), { cache: 'no-store' });
  const c = (await r.json().catch(() => null)) as (ExternosDelNegocio & { error?: string }) | null;
  if (!r.ok || !c?.servicios) throw new Error(c?.error ?? 'No se pudieron leer los servicios externos.');
  return c;
}

export type CambioDeExterno =
  | { readonly accion: 'enciende'; readonly opciones: { readonly voz?: string; readonly avatar?: string }; readonly personas: 'ninguna' | 'con-permiso' }
  | { readonly accion: 'apaga' }
  | { readonly accion: 'tope'; readonly topeUsdMes: number | null };

/** Enciende, apaga o fija el tope de un servicio; lanza el motivo en palabras de la galería. */
export async function cambiaExterno(inquilino: string, servicio: ServicioExterno, cambio: CambioDeExterno): Promise<void> {
  const r = await fetch(`${rutaExternos(inquilino)}/${servicio}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cambio) });
  const c = (await r.json().catch(() => null)) as { error?: string } | null;
  if (!r.ok) throw new Error(c?.error ?? 'No se pudo cambiar el servicio.');
}
