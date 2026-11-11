/**
 * Las llamadas del editor visual a la ruta de la app. Los tipos son los del núcleo del editor (`tools/landing-nicho`):
 * solo tipos, nada de su código entra al navegador.
 */
import type { Accion, VistaEditor } from '../../../../tools/landing-nicho/dist/editor/index.js';

export type { Accion, AccionLibre, HallazgoUbicado, Parche, Ranura, Revision, TrabajoReescritura, VistaBloque, VistaEditor } from '../../../../tools/landing-nicho/dist/editor/index.js';
export type { Bloque, ElementoLibre } from '../../../../tools/landing-nicho/dist/index.js';

export type ResultadoGuardado =
  | { readonly ok: true; readonly vista: VistaEditor }
  | { readonly ok: false; readonly tipo: 'conflicto' | 'rechazo' | 'error'; readonly mensaje: string };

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
    const c = (await r.json().catch(() => null)) as (VistaEditor & { error?: string }) | null;
    if (r.ok && c !== null) return { ok: true, vista: c };
    const tipo = r.status === 409 ? 'conflicto' : r.status === 422 ? 'rechazo' : 'error';
    return { ok: false, tipo, mensaje: c?.error ?? porDefecto };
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
