/** Las llamadas del navegador a la ruta de la app. Un error llega con el motivo que dio el servidor. */
import type { LandingCreada, Panel, Pedido, PedidoNuevo, PedidoPlantilla, RespuestaContactos } from './tipos';

async function pide<T>(ruta: string, init?: RequestInit): Promise<T> {
  const r = await fetch(ruta, init);
  const cuerpo = (await r.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!r.ok || cuerpo === null) throw new Error(cuerpo?.error ?? 'No se pudo hablar con la herramienta de landings.');
  return cuerpo;
}

const envio = (datos: unknown): RequestInit => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(datos) });

export const mensajeDe = (e: unknown) => (e instanceof Error ? e.message : String(e));
export const leePanel = () => pide<Panel>('/api/landing-pages');
export const creaPedido = (p: PedidoNuevo) => pide<Pedido>('/api/landing-pages', envio(p));
export const leePedido = (inquilino: string, id: string) => pide<Pedido>(`/api/landing-pages/${inquilino}/${id}`);
export const contestaPedido = (inquilino: string, id: string, texto: string) => pide<Pedido>(`/api/landing-pages/${inquilino}/${id}`, envio({ texto }));
export const creaDesdePlantilla = (p: PedidoPlantilla) => pide<LandingCreada>('/api/landing-pages/plantilla', envio(p));
export const duplicaLanding = (inquilino: string, id: string, pedido: string) => pide<LandingCreada>(`/api/landing-pages/editor/${inquilino}/${id}/copia`, envio({ pedido }));

export const leeContactos = (inquilino: string) => pide<RespuestaContactos>(`/api/landing-pages/contactos/${inquilino}`);
export const borraContacto = (inquilino: string, id: string) => pide<{ borrado: true }>(`/api/landing-pages/contactos/${inquilino}/${id}`, { method: 'DELETE' });

const NOMBRE_DE_ARCHIVO = /filename="([^"]+)"/;

/** Pide la hoja (queda en la bitácora) y la descarga con el nombre que le puso la galería. */
export async function exportaContactos(inquilino: string): Promise<void> {
  const r = await fetch(`/api/landing-pages/contactos/${inquilino}/exporta`, { method: 'POST' });
  if (!r.ok) {
    const cuerpo = (await r.json().catch(() => null)) as { error?: string } | null;
    throw new Error(cuerpo?.error ?? 'No se pudo exportar la hoja de contactos.');
  }
  const nombre = NOMBRE_DE_ARCHIVO.exec(r.headers.get('content-disposition') ?? '')?.[1] ?? `contactos-${inquilino}.csv`;
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => { URL.revokeObjectURL(url); }, 1000);
}
