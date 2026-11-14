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
  /** Plano (spec 016): con los nichos, el pedido es un brief y genera sin preguntar el mapa. */
  readonly nichos?: readonly string[];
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
  /** Lo que el brief traía sin fuente: no se usó y queda POR CONFIRMAR (RF-13). */
  readonly porConfirmar?: readonly string[];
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

/** Un dominio del negocio. Nace sin verificar: sin verificar no recibe certificado ni páginas. */
export interface Dominio {
  readonly hostname: string;
  readonly inquilino: string;
  readonly verificado: boolean;
  readonly token: string;
  readonly creado: string;
  readonly verificadoEn: string | null;
  /** `.test` o `.localhost`: se verifica a mano en el laboratorio. */
  readonly prueba: boolean;
  /** El registro TXT que prueba que el negocio controla un dominio real. */
  readonly txt: { readonly nombre: string; readonly valor: string };
}

/** Qué versión de qué landing salió en qué dominio y ruta, quién, cuándo, con qué promesas, y cuándo se retiró. */
export interface Publicacion {
  readonly id: string;
  readonly inquilino: string;
  readonly dominio: string;
  readonly ruta: string;
  readonly landing: string;
  readonly version: number;
  readonly huella: string;
  readonly promesas: readonly string[];
  readonly autor: string;
  readonly cuando: string;
  readonly retiro: { readonly motivo: 'despublicada' | 'reemplazada'; readonly autor: string | null; readonly cuando: string } | null;
  /** `https://<dominio><ruta>`. */
  readonly url: string;
}

export interface RespuestaPublicacion {
  readonly negocio: string;
  readonly dominios: readonly Dominio[];
  /** De la más reciente a la más vieja. */
  readonly publicaciones: readonly Publicacion[];
}

/** Lo que hace falta para pedir la publicación de la última versión aprobada de una landing. */
export interface PreviaPublicacion {
  readonly version: number;
  readonly ruta: string;
  readonly canonica: string;
  /** Las promesas de la página, tal como las dice: la persona confirma que siguen siendo ciertas. */
  readonly promesas: readonly string[];
  /** Cada dominio del negocio con lo que hoy impediría publicar ahí (sin contar lo que ya esté publicado en la ruta). */
  readonly dominios: readonly { readonly dominio: string; readonly verificado: boolean; readonly prueba: boolean; readonly motivos: readonly string[] }[];
  /**
   * La prueba del laboratorio de esta versión (Plano, fase 9, RF-68): sin ella no se publica. `vista` es la dirección de
   * la vista de laboratorio (en la máquina del laboratorio); `puedeProbar`, si quien mira es del laboratorio.
   */
  readonly laboratorio: { readonly probada: { readonly por: string; readonly cuando: string } | null; readonly vista: string | null; readonly puedeProbar: boolean };
}

export interface PedidoPublicar {
  readonly dominio: string;
  readonly version: number;
  readonly promesas: readonly string[];
  readonly reemplaza: boolean;
}

export type ResultadoPublicar =
  | { readonly ok: true; readonly url: string; readonly publicacion: Publicacion }
  | { readonly ok: false; readonly error: string; readonly motivos: readonly string[] };

/** Plano (spec 016): lo que una persona puede en un negocio además de ver y editar. */
export type Permiso = 'aprueba' | 'publica' | 've_contactos';

/** Quién soy y qué negocios veo. `hayLaboratorio: false` es el laboratorio vacío, que la primera persona reclama. */
export interface MiAcceso {
  readonly usuario: string;
  readonly laboratorio: boolean;
  readonly negocios: readonly { readonly slug: string; readonly nombre: string }[];
  readonly hayLaboratorio: boolean | null;
}

export interface MiembroNegocio {
  readonly usuario: string;
  readonly rol: 'dueno' | 'editor';
  readonly laboratorio: boolean;
  readonly permisos: readonly Permiso[];
}

export interface MovimientoPermiso {
  readonly usuario: string;
  readonly permiso: Permiso;
  readonly accion: 'otorga' | 'retira';
  readonly por: string | null;
  readonly cuando: string;
}

export interface RespuestaAcceso {
  readonly negocio: string;
  readonly yo: { readonly usuario: string; readonly laboratorio: boolean; readonly permisos: readonly Permiso[] };
  readonly miembros: readonly MiembroNegocio[];
  readonly bitacora: readonly MovimientoPermiso[];
}

export type CambioAcceso =
  | { readonly accion: 'otorga' | 'retira'; readonly usuario: string; readonly permiso: Permiso }
  | { readonly accion: 'agrega'; readonly usuario: string; readonly rol: 'dueno' | 'editor' };

/** Una credencial de agente de un negocio (Plano, fase 8). El secreto no viene nunca, salvo en `nueva` al darla. */
export interface CredencialDeAgente {
  readonly id: string;
  readonly nombre: string;
  readonly creadaPor: string | null;
  readonly creada: string;
  readonly revocadaPor: string | null;
  readonly revocada: string | null;
}

/** Lo que hizo un agente, con lo que le respondió Plano: también lo rechazado. */
export interface AccionDeAgente {
  readonly credencial: string;
  readonly nombre: string;
  readonly accion: string;
  readonly objeto: string | null;
  readonly resultado: string;
  readonly cuando: string;
}

export interface RespuestaAgentes {
  readonly negocio: string;
  readonly puede: { readonly emite: boolean; readonly revoca: boolean };
  readonly credenciales: readonly CredencialDeAgente[];
  readonly bitacora: readonly AccionDeAgente[];
  /** Solo en la respuesta de darla: se muestra una vez y no se puede volver a leer. */
  readonly nueva?: { readonly credencial: CredencialDeAgente; readonly secreto: string };
}

export type CambioAgentes = { readonly accion: 'emite'; readonly nombre: string } | { readonly accion: 'revoca'; readonly credencial: string };

/** La marca de un negocio en Plano (fase 3): qué fondos se leen y lo que no usa, del corpus y de su ficha. */
export interface RespuestaMarca {
  readonly negocio: string;
  readonly marca: {
    readonly nombre: string;
    readonly colores: Readonly<Record<string, string>>;
    readonly legibilidad: readonly { readonly fondo: string; readonly contraste: number; readonly legible: boolean }[];
    readonly espacios: Readonly<Record<'s' | 'm' | 'l', { readonly movil: number; readonly escritorio: number }>> | null;
    readonly tipografia: { readonly titulos: string; readonly cuerpo: string };
  } | null;
  readonly nuncaUsa: { readonly delCorpus: readonly string[]; readonly deLaFicha: readonly string[]; readonly autor: string | null; readonly cuando: string | null };
  /** Cómo quedaría la marca de una frase, antes de confirmarla. */
  readonly propuesta?: { readonly colores: { readonly principal: string; readonly fondo: string; readonly texto: string }; readonly pregunta: string } | null;
}
