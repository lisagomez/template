/**
 * Las llamadas del editor visual a la ruta de la app. Los tipos son los del núcleo del editor (`tools/landing-nicho`):
 * solo tipos, nada de su código entra al navegador.
 */
import type { Accion, VistaEditor } from '../../../../tools/landing-nicho/dist/editor/index.js';

export type { Accion, AccionLibre, Parche, Ranura, VistaBloque, VistaEditor } from '../../../../tools/landing-nicho/dist/editor/index.js';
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

/** Guarda una sección en la biblioteca del negocio. Devuelve la vista con la biblioteca al día, o el motivo. */
export async function guardaBloque(inquilino: string, id: string, bloque: number, nombre: string): Promise<ResultadoGuardado> {
  try {
    const r = await fetch(`${ruta(inquilino, id)}/biblioteca`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ bloque, nombre }) });
    const c = (await r.json().catch(() => null)) as (VistaEditor & { error?: string }) | null;
    if (r.ok && c !== null) return { ok: true, vista: c };
    return { ok: false, tipo: r.status === 422 ? 'rechazo' : 'error', mensaje: c?.error ?? 'No se pudo guardar la sección.' };
  } catch {
    return { ok: false, tipo: 'error', mensaje: 'Sin conexión con la herramienta de landings.' };
  }
}

export async function guardaCambio(inquilino: string, id: string, base: number, accion: Accion): Promise<ResultadoGuardado> {
  try {
    const r = await fetch(ruta(inquilino, id), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ base, accion }) });
    const c = (await r.json().catch(() => null)) as (VistaEditor & { error?: string }) | null;
    if (r.ok && c !== null) return { ok: true, vista: c };
    const tipo = r.status === 409 ? 'conflicto' : r.status === 422 ? 'rechazo' : 'error';
    return { ok: false, tipo, mensaje: c?.error ?? 'No se pudo guardar el cambio.' };
  } catch {
    return { ok: false, tipo: 'error', mensaje: 'Sin conexión con la herramienta de landings.' };
  }
}
