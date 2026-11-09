/** Lo que la vista recibe del puente de `tools/landing-nicho/servicios/panel.ts`. */
export type Etapa = 'descubre' | 'compara' | 'decide';

/** Lo que el laboratorio pidió como categorías. La herramienta hoy solo genera `opt-in` y `sales`. */
export type TipoPagina = 'opt-in' | 'thank-you' | 'sales' | 'order' | 'oto' | 'order-confirmation';

/** Cómo se ve la página. Las de video reservan el espacio y lo dejan POR CONFIRMAR hasta que llegue el archivo. */
export type Diseno = 'mosaico' | 'portada' | 'video-lateral' | 'video-central';

export interface Negocio { readonly slug: string; readonly nombre: string }

export interface PaginaLanding {
  readonly inquilino: string;
  readonly negocio: string;
  readonly taskId: string;
  readonly titulo: string;
  /** La que lleva a cada nicho: va en `descubre`, pero es otra clase de página. */
  readonly madre: boolean;
  /** Qué hace la página en el funnel. Sin dato hasta que el paquete exista: entonces solo está en «My funnels». */
  readonly tipo: TipoPagina | null;
  /** Sin dato hasta que el paquete exista. */
  readonly diseno: Diseno | null;
  readonly etapa: string;
  readonly estado: string;
  readonly motivo: string | null;
  readonly url: string;
  /** Sin captura todavía, o si la foto falló. */
  readonly captura: string | null;
  /** La landing que se edita (PRP-014). Sin dato mientras la página está en vuelo o si el almacén no la aceptó. */
  readonly landing: string | null;
}

export interface Panel {
  readonly redactor: 'modelo' | 'plantillas';
  readonly negocios: readonly Negocio[];
  readonly paginas: readonly PaginaLanding[];
}

export interface PedidoNuevo {
  readonly inquilino: string;
  readonly etapas: readonly Etapa[];
  readonly madre: boolean;
  readonly diseno: Diseno;
  readonly contexto: { readonly origen: string; readonly conversion: string; readonly objeciones: readonly string[] };
}

export interface TareaPedido {
  readonly taskId: string;
  readonly titulo: string;
  readonly etapa: string;
  readonly estado: string;
  readonly motivo: string | null;
  readonly url: string;
}

export interface MapaPrevio {
  readonly madre: { readonly titulo: string } | null;
  readonly nichos: readonly { readonly slug: string; readonly nombre: string; readonly promesa: string }[];
}

export interface MarcaPrevia {
  readonly nombre: string;
  readonly colores: { readonly principal: string; readonly fondo: string; readonly texto: string };
  readonly notas: readonly string[];
  readonly conflictos: readonly string[];
}

export interface Pedido {
  readonly id: string;
  readonly inquilino: string;
  readonly estado: string;
  readonly fase: string;
  readonly pregunta: string | null;
  readonly vistaPrevia: unknown;
  readonly rechazo: string | null;
  readonly tareas: readonly TareaPedido[];
}
