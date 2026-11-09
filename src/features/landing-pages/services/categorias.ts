/**
 * Las categorías de la vista son las que pidió el laboratorio, con sus nombres y en su orden. Cada página cae en la
 * suya por lo que hace, y «My funnels» las junta todas. Una categoría sin páginas se queda vacía: no se rellena.
 */
import type { Etapa, PaginaLanding, TipoPagina } from './tipos';

export type Categoria = TipoPagina | 'my-funnels';

export const CATEGORIAS: readonly { readonly id: Categoria; readonly nombre: string }[] = [
  { id: 'opt-in', nombre: 'Opt-in' },
  { id: 'thank-you', nombre: 'Thank you' },
  { id: 'sales', nombre: 'Sales' },
  { id: 'order', nombre: 'Order' },
  { id: 'oto', nombre: 'OTO (Upsell / Downsell)' },
  { id: 'order-confirmation', nombre: 'Order Confirmation' },
  { id: 'my-funnels', nombre: 'My funnels' },
];

export const entraEn = (id: Categoria) => (p: PaginaLanding) => id === 'my-funnels' || p.tipo === id;

/** Las clases que se piden al crear: lo que la herramienta sabe generar. */
export type ClasePagina = 'madre' | Etapa;

/** Una página real de esa clase, para enseñarla como ejemplo: primero del negocio elegido, si no de cualquiera. Solo del trío. */
export function ejemploDe(paginas: readonly PaginaLanding[], clase: ClasePagina, inquilino: string): PaginaLanding | null {
  const conFoto = paginas.filter((p) => p.captura && p.origen === 'trio' && (clase === 'madre' ? p.madre : !p.madre && p.etapa === clase));
  return conFoto.find((p) => p.inquilino === inquilino) ?? conFoto[0] ?? null;
}
