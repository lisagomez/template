/** Lo que la vista recibe del puente de `tools/landing-nicho/servicios/panel.ts`. */
export type Etapa = 'descubre' | 'compara' | 'decide';

/** Lo que el laboratorio pidió como categorías. La herramienta hoy solo genera `opt-in` y `sales`. */
export type TipoPagina = 'opt-in' | 'thank-you' | 'sales' | 'order' | 'oto' | 'order-confirmation';

/** Cómo se ve la página. Las de video reservan el espacio y lo dejan POR CONFIRMAR hasta que llegue el archivo. */
export type Diseno = 'mosaico' | 'portada' | 'video-lateral' | 'video-central';

export interface Nicho { readonly slug: string; readonly nombre: string }

/** `casa` es Turno 25: el negocio real del laboratorio, y el que va primero. Los demás son marcas ficticias de prueba. */
export interface Negocio { readonly slug: string; readonly nombre: string; readonly casa: boolean; readonly nichos: readonly Nicho[] }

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
  /**
   * De dónde salió: el trío (entonces `taskId` es su tarea y `url` su página en la galería), una plantilla o una copia
   * (entonces `taskId` es la landing, `url` el editor y `estado` es `borrador` o `concretada`).
   */
  readonly origen: 'trio' | 'plantilla' | 'copia';
  /**
   * La vista de laboratorio de una landing del editor con su versión actual aprobada: su propio origen local, con el
   * formulario que recibe contactos de prueba. `null` (o ausente, en las del trío) mientras no esté aprobada.
   */
  readonly vista?: string | null;
}

export interface Panel {
  readonly redactor: 'modelo' | 'plantillas';
  readonly negocios: readonly Negocio[];
  readonly paginas: readonly PaginaLanding[];
}

/** Crear desde una plantilla: la anatomía de la etapa con el diseño elegido. `pedido` evita crear dos con un doble envío. */
export interface PedidoPlantilla {
  readonly inquilino: string;
  /** `null` es la página madre, que va en `descubre`. */
  readonly nicho: string | null;
  readonly etapa: Etapa;
  readonly diseno: Diseno;
  readonly pedido: string;
}

export interface LandingCreada { readonly inquilino: string; readonly id: string; readonly titulo: string }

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

/** Los parámetros de campaña de la página desde la que se envió. */
export type Utm = Partial<Record<'utm_source' | 'utm_medium' | 'utm_campaign' | 'utm_term' | 'utm_content', string>>;

/** Un envío del formulario, con el consentimiento que dio la persona al marcar la casilla. */
export interface EnvioDeContacto {
  readonly landing: string;
  readonly version: number;
  readonly utm: Utm;
  /** La versión del aviso de privacidad que aceptó. */
  readonly aviso: string;
  readonly finalidad: string;
  readonly cuando: string;
}

/** Quien llenó el formulario. Los envíos repetidos de la misma persona se juntan en un contacto. */
export interface Contacto {
  readonly id: string;
  readonly inquilino: string;
  readonly nombre: string | null;
  readonly correo: string | null;
  readonly telefono: string | null;
  readonly empresa: string | null;
  readonly creado: string;
  readonly ultimoEnvio: string;
  /** Del primero al último. */
  readonly envios: readonly EnvioDeContacto[];
}

/** Lo que se hizo con los contactos, sin datos personales. `autor` es `null` cuando lo hizo la retención. */
export interface EntradaBitacora {
  readonly accion: 'exporta' | 'borra' | 'purga';
  readonly cuantos: number;
  readonly autor: string | null;
  readonly cuando: string;
}

export interface RespuestaContactos {
  /** El nombre del negocio, si la galería lo manda. */
  readonly negocio?: string;
  /** Del último envío al primero. */
  readonly contactos: readonly Contacto[];
  /** De la más reciente a la más vieja. */
  readonly bitacora: readonly EntradaBitacora[];
  /** La única finalidad para la que se pueden usar. */
  readonly finalidad: string;
  /** La versión del aviso vigente en el laboratorio; `null` si el negocio no tiene aviso y su página no lleva formulario. */
  readonly aviso: string | null;
}
