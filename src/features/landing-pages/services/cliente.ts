/** Las llamadas del navegador a la ruta de la app. Un error llega con el motivo que dio el servidor. */
import type {
  CambioAcceso, Dominio, LandingCreada, MiAcceso, Panel, Pedido, PedidoNuevo, PedidoPlantilla, PedidoPublicar, PreviaPublicacion, Publicacion, RespuestaAcceso, RespuestaContactos,
  RespuestaMarca, RespuestaPublicacion, ResultadoPublicar, CambioAgentes, RespuestaAgentes,
} from './tipos';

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

const publicacion = (inquilino: string) => `/api/landing-pages/publicacion/${inquilino}`;
export const leePublicacion = (inquilino: string) => pide<RespuestaPublicacion>(publicacion(inquilino));
export const agregaDominio = (inquilino: string, hostname: string) => pide<Dominio>(`${publicacion(inquilino)}/dominios`, envio({ hostname }));
export const verificaDominio = (inquilino: string, hostname: string) => pide<Dominio>(`${publicacion(inquilino)}/dominios/${hostname}/verifica`, { method: 'POST' });
export const leePrevia = (inquilino: string, landing: string) => pide<PreviaPublicacion>(`${publicacion(inquilino)}/${landing}/previa`);
/** RF-68: quien es del laboratorio deja constancia de que probó esa versión en su vista de laboratorio. */
export const pruebaEnLaboratorio = (inquilino: string, landing: string, version: number) => pide<{ prueba: { version: number; por: string; cuando: string } }>(`${publicacion(inquilino)}/${landing}/prueba`, envio({ version }));
export const despublica = (inquilino: string, id: string) => pide<{ publicacion: Publicacion }>(`${publicacion(inquilino)}/${id}`, { method: 'DELETE' });

/** Publicar puede no pasar por razones que la persona tiene que ver una por una: vuelven como lista, no como error. */
export async function publicaLanding(inquilino: string, landing: string, p: PedidoPublicar): Promise<ResultadoPublicar> {
  const r = await fetch(`${publicacion(inquilino)}/${landing}`, envio(p));
  const cuerpo = (await r.json().catch(() => null)) as { url?: string; publicacion?: Publicacion; error?: string; motivos?: string[] } | null;
  if (r.ok && cuerpo?.url && cuerpo.publicacion) return { ok: true, url: cuerpo.url, publicacion: cuerpo.publicacion };
  return { ok: false, error: cuerpo?.error ?? 'No se pudo publicar.', motivos: cuerpo?.motivos ?? [] };
}

export const leeMiAcceso = () => pide<MiAcceso>('/api/landing-pages/acceso');
export const reclamaLaboratorio = () => pide<MiAcceso>('/api/landing-pages/acceso/reclama', envio({}));
export const leeAcceso = (inquilino: string) => pide<RespuestaAcceso>(`/api/landing-pages/acceso/${inquilino}`);
export const cambiaAcceso = (inquilino: string, c: CambioAcceso) => pide<RespuestaAcceso>(`/api/landing-pages/acceso/${inquilino}`, envio(c));
export const leeAgentes = (inquilino: string) => pide<RespuestaAgentes>(`/api/landing-pages/agentes/${inquilino}`);
export const cambiaAgentes = (inquilino: string, c: CambioAgentes) => pide<RespuestaAgentes>(`/api/landing-pages/agentes/${inquilino}`, envio(c));

export const leeMarca = (inquilino: string) => pide<RespuestaMarca>(`/api/landing-pages/marca/${inquilino}`);
export const guardaFicha = (inquilino: string, nuncaUsa: readonly string[]) => pide<RespuestaMarca>(`/api/landing-pages/marca/${inquilino}`, envio({ nuncaUsa }));
/** Sin marca confirmada: una frase da una propuesta; con `confirma`, se guarda. */
export const defineMarca = (inquilino: string, frase: string, confirma: boolean) => pide<RespuestaMarca>(`/api/landing-pages/marca/${inquilino}`, envio({ frase, confirma }));
