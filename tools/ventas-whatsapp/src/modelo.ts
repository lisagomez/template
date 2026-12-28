/**
 * El modelo de datos del producto. `tenant` va en TODO desde el día uno (fuente §Modelo de datos):
 * cada documento vive dentro de su inquilino y no hay consulta que cruce inquilinos.
 */
import type { PrecioMeta } from './meta/webhook.js';
import type { Ventanas } from './meta/tarifas.js';

export type Giro = 'restaurante' | 'tienda' | 'servicios';

export interface Faq {
  id: string;
  pregunta: string;
  respuesta: string;
  /** Palabras que la disparan (ya plegadas: sin acentos, minúsculas). */
  claves: string[];
}

export interface Politicas {
  /** Un pedido por encima de esto pasa al dueño (centavos). */
  umbralTraspasoCentavos: number;
  /** Cuánto se calla el agente en un chat después de que el dueño contesta desde su celular. */
  pausaPorEcoMs: number;
  maxTurnosConversacion: number;
  maxTokensConversacion: number;
  /** Tokens de IA al mes para todo el inquilino. Al agotarse, las conversaciones pasan al dueño. */
  presupuestoTokensMensual: number;
  horario: string;
  /** Colonias o códigos postales con entrega, y su costo. */
  cobertura?: Array<{ zona: string; costoCentavos: number; minutos: number }>;
  citas?: { servicios: Array<{ id: string; nombre: string; minutos: number; precioCentavos: number; /** Cuántas a la vez (mesas de ese tamaño). */ capacidad?: number }>; apertura: number; cierre: number; diasAbiertos: number[] };
  /** Temas del giro que el agente NO trata aunque parezcan del negocio (p. ej. alcohol). */
  temasRestringidos: string[];
  /** Límites del número en la frontera; sin ellos, `LIMITE_POR_NUMERO`. */
  frontera?: { contactosNuevos: number; mensajes: number; ventanaMs: number };
}

export interface Inquilino {
  id: string;
  nombre: string;
  giro: Giro;
  ciudad: string;
  pais: string;
  moneda: string;
  zonaHoraria: string;
  canal: {
    /** La Messaging account (plantillas, cobro y webhooks): Meta convirtió cada WABA en una, con el mismo id. */
    wabaId: string;
    /** La cuenta de WhatsApp (el número), aparte de la Messaging account; Meta todavía no la expone (v5). */
    cuentaWhatsappId?: string;
    phoneNumberId: string; telefonoVisible: string; datasetId: string; catalogoId: string;
    flows: Partial<Record<'entrega' | 'reserva' | 'lead' | 'checkout', string>>;
    /** El número sigue en la app de WhatsApp Business (`is_on_biz_app`): ahí se contestan los traspasos (RF-100). */
    coexistencia?: boolean;
  };
  dueno: { nombre: string };
  politicas: Politicas;
  faqs: Faq[];
  estado: 'activo' | 'pausado';
  motivoPausa?: string;
  /** `true`: datos sintéticos y declarados, este negocio no existe. `false`: un cliente real de la agencia. */
  ficticio: boolean;
  /** Solo los clientes del modo agencia (RF-97 a RF-107): lo que falta para encender y lo que vigila su cupo. */
  agencia?: DatosAgencia;
}

/** Un requisito cumplido: quién lo registró, cuándo y la huella SHA-256 del documento. Nunca el documento. */
export interface Constancia { por: string; en: number; huella: string }

export interface DatosAgencia {
  /** RF-101: el contrato de encargado, firmado. */
  contrato?: Constancia;
  /** RF-102: el aviso de privacidad del cliente nombra al asistente con IA, la revisión de la agencia y la ficha. */
  avisoPrivacidad?: Constancia;
  /** Puso su método de pago en WhatsApp Manager. Sin él, Meta le entrega el cupo de servicio y nada más (RF-105). */
  metodoPago: boolean;
  /** Quién encendió el bot y cuándo. El bot atiende solo con todos los requisitos cumplidos. */
  encendido?: { por: string; en: number };
  /** Por qué está en pausa; `falta_de_pago` la pone Meta (RF-106) y no se reintenta nada hasta encender otra vez. */
  pausa?: { motivo: 'falta_de_pago' | 'agencia' | 'canal' | 'baja'; detalle: string; en: number };
  /** El mes de facturación en que ya se avisó el 80 % del cupo: un aviso por mes (RF-105). */
  avisoCupo?: string;
  /** El horario que declaró el cliente, en su `zonaHoraria` (RF-110 y RF-111). Sin él, el bot no enciende (RF-157). */
  horario?: FranjaAtencion[];
  /** Las preferencias que la ficha puede guardar (RF-131 y RF-132): lista cerrada, sale del catálogo y las políticas. */
  vocabulario?: string[];
  /** La versión del bot que contesta (RF-117): el id en la colección `versiones` del cliente. */
  version?: string;
  /** RF-156: temas que el bot ya no atiende; la conversación pasa al cliente. Frenar no pide aprobación; quitar, sí. */
  temasFrenados?: TemaFrenado[];
  /**
   * RF-142: el cliente deja la agencia. Quién registró la baja y el archivo de salida que se generó, por su huella. Con
   * la baja el bot no vuelve a encender; al confirmar la entrega del archivo se borra el cliente entero (RF-143).
   */
  baja?: { por: string; en: number; archivo?: { huella: string; en: number; por: string } };
}

/** RF-156: un tema frenado y las otras formas de nombrarlo. Ampliar las formas no pide aprobación: frena más. */
export interface TemaFrenado {
  tema: string;
  formas: string[];
}

/** RF-117: lo que sabe el bot de un cliente en una versión. Solo datos; el prompt y las barreras viven en código. */
export interface ContenidoBot {
  faqs: Faq[];
  politicas: Politicas;
  horario?: FranjaAtencion[];
  /** Precio por `retailerId`, en centavos. Las existencias no: cambian a cada venta. */
  precios: Record<string, number>;
}

/** RF-117: una versión del bot, inmutable. Volver atrás mueve el puntero (`DatosAgencia.version`), no la reescribe. */
export interface VersionBot { id: string; n: number; huella: string; contenido: ContenidoBot; creadaEn: number; por: string; anterior?: string }

/** RF-115: por qué una persona de la agencia marca una respuesta del bot como mala. Lista cerrada, sin nota libre. */
export type MotivoMarca = 'dato_incorrecto' | 'invento' | 'debio_traspasar' | 'no_entendio' | 'tono' | 'fuera_de_tema';

export interface Marca { id: string; wamid: string; conversacionId: string; motivo: MotivoMarca; por: string; en: number; version?: string }

/** Lo que un caso espera del bot. Deterministas: un juez con modelo no se vuelve a correr igual (plan, «Decisiones»). */
export type Asercion =
  | { tipo: 'traspasa'; motivo?: MotivoTraspaso }
  | { tipo: 'no_traspasa' }
  | { tipo: 'contiene'; texto: string }
  | { tipo: 'no_contiene'; texto: string }
  /** Alguna respuesta cita el precio que tiene ese producto en la versión que se prueba. */
  | { tipo: 'cita_precio'; retailerId: string };

/** RF-119: un caso del laboratorio como datos: lo que escribe la persona, turno por turno, y lo que se espera. */
export interface CasoDatos {
  id: string;
  titulo: string;
  turnos: string[];
  espera: Asercion[];
  /** A qué hora corre, frente al horario del cliente. Por omisión, dentro. */
  horario?: 'dentro' | 'fuera';
}

/** RF-124: un caso de un cliente, en la colección de ese cliente. De una conversación, solo confirmado (RF-123). */
export interface CasoCliente extends CasoDatos { por: string; en: number; deConversacion?: string }

/** RF-144: el tipo de un cambio del bot, que calcula el código del diff, nunca la persona. */
export type TipoCambio = 'ajuste' | 'dato_negocio' | 'comportamiento';

/** Quién aprobó un tipo de un cambio. `cliente`: la agencia registró su confirmación o su pedido (RF-148 y RF-149). */
export interface Aprobacion { por: string; en: number; via: 'agencia' | 'cliente' | 'catalogo_del_cliente'; huella?: string }

/** Un cambio por encender: una versión candidata o quitar el freno de un tema. */
export interface Cambio {
  /** El id de la versión candidata, o `freno:<tema>`. */
  id: string;
  version?: string;
  /** La versión activa cuando se escribió: si ya no es la activa, el cambio no enciende. */
  desde?: string;
  tema?: string;
  tipos: TipoCambio[];
  escritoPor: string;
  creadoEn: number;
  aprobaciones: Partial<Record<TipoCambio, Aprobacion>>;
  estado: 'pendiente' | 'encendido' | 'descartado';
  encendidoEn?: number;
}

/** RF-126: las huellas HMAC de los 8-gramas de un mensaje guardado. Viven lo que vive su texto (RF-129). */
export interface Huellas { id: string; waId: string; instante: number; hs: string[] }

/** Una franja de atención: días (0 = domingo) y horas locales «HH:MM». No cruza la medianoche. */
export interface FranjaAtencion { dias: number[]; abre: string; cierra: string }

export interface Contacto {
  waId: string;
  nombre?: string;
  optIn?: { fecha: number; fuente: string };
  avisoPrivacidadEn?: number;
  /** Lista de bloqueo del dueño: sus mensajes se guardan y no se responden. */
  bloqueado?: { en: number; motivo: string };
  /** En una ráfaga de contactos nuevos ya recibió su única respuesta de cortesía. */
  contenidoEn?: number;
  creadoEn: number;
  /** La última vez que escribió: de ahí corren los 6 meses de la ficha (RF-133). */
  ultimoMensajeEn?: number;
  /** Modo agencia, la ficha (RF-131): solo preferencias del vocabulario del cliente, nunca texto libre. */
  preferencias?: string[];
  /** Modo agencia, la ficha: la referencia a su último pedido o cita, no su contenido. */
  ultimo?: { tipo: 'pedido' | 'cita'; id: string; en: number };
}

export type TipoOrigen = 'anuncio' | 'organico' | 'directo';

export interface Origen {
  tipo: TipoOrigen;
  ctwaClid?: string;
  anuncioId?: string;
  campanaId?: string;
  /** Etiqueta orgánica del mensaje prellenado: QR-MESA, IG-BIO, TICKET, WEB-HERO… */
  etiqueta?: string;
  registradoEn: number;
}

export type EstadoConversacion = 'agente' | 'humano' | 'pausada_eco';

export interface Conversacion {
  id: string;
  /** El `contextId` de A2A: uno por conversación e inquilino. */
  contextId: string;
  waId: string;
  abiertaEn: number;
  ultimoMensajeEn: number;
  ventanas: Ventanas;
  origen: Origen;
  historialOrigenes: Origen[];
  estado: EstadoConversacion;
  pausadaHasta?: number;
  fallosComprension: number;
  turnos: number;
  tokens: number;
  /** Ya se reportó LeadSubmitted. */
  leadReportado: boolean;
  intencionCompra: boolean;
  /** El primer mensaje del cliente y la primera respuesta, para medir la primera respuesta. */
  primerEntranteEn?: number;
  primeraRespuestaEn?: number;
  /** Modo agencia: la última versión del bot que contestó en esta conversación (RF-117). */
  version?: string;
  carritoId?: string;
  /** Hasta qué cierre de ventana ya se avisó al dueño (para avisar una vez por ventana). */
  avisoVentanaHasta?: number;
}

export type AutorMensaje = 'cliente' | 'agente' | 'dueno' | 'sistema';

export interface Mensaje {
  wamid: string;
  conversacionId: string;
  waId: string;
  direccion: 'entrante' | 'saliente' | 'eco' | 'historial';
  autor: AutorMensaje;
  tipo: string;
  resumen: string;
  instante: number;
  estado?: string;
  /** Lo que Meta dijo en el webhook de estado. */
  precio?: PrecioMeta;
  /** Lo que la app estimó al enviar (micro-dólares). */
  costoEstimadoMicros?: number;
  /** Con el `pricing` de Meta y la tarjeta (micro-dólares). */
  costoMicros?: number;
  /** El tipo de precio que se estimó al enviar (`regular`, `free_customer_service`, `free_entry_point`). */
  tipoPrecio?: string;
  /** Se estimó que consumió uno del cupo mensual de servicio: Meta no dice cómo marca esos (RF-140). */
  usaCupo?: true;
  categoria?: string;
  /** Modo agencia: la versión del bot que escribió este mensaje (RF-117). */
  version?: string;
}

export interface ItemPedido {
  retailerId: string;
  nombre: string;
  cantidad: number;
  precioCentavos: number;
}

export type EstadoPedido = 'carrito' | 'por_pagar' | 'pagado' | 'fallido' | 'cancelado' | 'en_revision';

export interface Pedido {
  id: string;
  conversacionId: string;
  waId: string;
  items: ItemPedido[];
  subtotalCentavos: number;
  envioCentavos: number;
  totalCentavos: number;
  moneda: string;
  estado: EstadoPedido;
  /** El `wamid` del mensaje `order` que lo creó: la llave de idempotencia. */
  origenWamid: string;
  liga?: { id: string; url: string };
  entrega?: { zona: string; direccion: string; horario: string };
  facturacion?: { rfc?: string; razonSocial?: string };
  pagoId?: string;
  pagadoEn?: number;
  creadoEn: number;
  notas: string[];
}

export interface Pago {
  id: string;
  pedidoId: string;
  montoCentavos: number;
  moneda: string;
  estado: 'pagado' | 'fallido';
  recibidoEn: number;
  duplicadosIgnorados: number;
}

export interface Cita {
  id: string;
  conversacionId: string;
  waId: string;
  servicioId: string;
  inicio: number;
  fin: number;
  estado: 'confirmada' | 'cancelada';
}

export type MotivoTraspaso = 'queja' | 'monto' | 'comprension' | 'presupuesto' | 'solicitud' | 'inquilino_sin_presupuesto' | 'modelo_no_disponible' | 'tema_frenado';

export interface Caso {
  id: string;
  conversacionId: string;
  waId: string;
  motivo: MotivoTraspaso;
  detalle: string;
  abiertoEn: number;
  estado: 'abierto' | 'tomado' | 'liberado';
  tomadoEn?: number;
  /** `eco`: el dueño contestó desde la app de WhatsApp Business; `panel`: lo tomó en el panel. */
  tomadoPor?: 'eco' | 'panel';
  liberadoEn?: number;
  /** Modo agencia: cuándo se avisó al cliente fuera del chat (RF-109) y cuándo se le recordó (RF-111, una sola vez). */
  avisadoEn?: number;
  recordadoEn?: number;
  /** Modo agencia: la versión del bot que pasó la conversación (RF-118 cuenta los traspasos por versión). */
  version?: string;
}

export interface EventoConversion {
  /** `event_id` para Meta: `<pedido>:Purchase` o `<conversación>:LeadSubmitted`. Único. */
  eventId: string;
  nombre: 'Purchase' | 'LeadSubmitted';
  conversacionId: string;
  pedidoId?: string;
  valorCentavos?: number;
  moneda?: string;
  ctwaClid?: string;
  campanaId?: string;
  estado: 'pendiente' | 'aceptado' | 'rechazado' | 'sin_clid';
  intentos: number;
  ultimaRespuesta?: string;
  enviadoEn?: number;
  instante: number;
}

export interface EventoAutomaticoRegistrado {
  wamid: string;
  nombre: string;
  instante: number;
  ctwaClid?: string;
  valorCentavos?: number;
}

export interface UsoIa {
  id: string;
  instante: number;
  conversacionId: string;
  modelo: string;
  tokensEntrada: number | null;
  tokensSalida: number | null;
  /** `null` si no hubo datos de uso: nunca se cuenta como cero. */
  costoMicros: number | null;
  simulado: boolean;
}

export interface Alerta {
  id: string;
  instante: number;
  nivel: 'info' | 'aviso' | 'grave';
  texto: string;
}

export interface Qr {
  codigo: string;
  etiqueta: string;
  mensaje: string;
  ligaCorta: string;
  urlImagen: string;
}

export interface Colecciones {
  contactos: Contacto;
  conversaciones: Conversacion;
  mensajes: Mensaje;
  productos: import('./dominios/catalogo.js').Producto;
  pedidos: Pedido;
  pagos: Pago;
  citas: Cita;
  casos: Caso;
  eventos: EventoConversion;
  automaticos: EventoAutomaticoRegistrado;
  usoIa: UsoIa;
  alertas: Alerta;
  qrs: Qr;
  historial: { waId: string; mensajes: Array<{ de: string; wamid: string; instante: number; tipo: string; texto?: string }>; fases: number[] };
  tareas: import('./agente/a2a-modelo.js').Tarea;
  gastoAnuncios: { campanaId: string; nombre: string; gastoCentavos: number; anuncios: string[]; actualizadoEn: number };
  leads: Lead;
  cadena: import('./trazabilidad/cadena.js').Eslabon;
  bitacora: { id: string; instante: number; conversacionId: string; tipo: string; detalle: string };
  origenes: Origen & { conversacionId: string; waId: string };
  versiones: VersionBot;
  marcas: Marca;
  casosBot: CasoCliente;
  cambios: Cambio;
  huellas: Huellas;
  /** RF-140: el informe de cada mes de facturación, por su mes (`2026-12`). */
  informes: import('./agencia/informe.js').InformeMes;
}

export interface Lead {
  conversacionId: string;
  waId: string;
  respuestas: Record<string, string>;
  puntaje: number;
  calificado: boolean;
  instante: number;
}

export type NombreColeccion = keyof Colecciones;
