/** Las llamadas del navegador a la ruta de la app. Un error llega con el motivo que dio el servidor. */
import type { Panel, Pedido, PedidoNuevo } from './tipos';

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
