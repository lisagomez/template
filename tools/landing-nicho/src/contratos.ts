/**
 * Lo que se declara y lo que se genera. El agente edita una especificación validada contra un
 * catálogo de bloques; no dibuja HTML (el patrón de `tools/estudio-dashboards`).
 *
 * La anatomía sale de lo observado: una promesa y una acción, casos concretos del nicho, prueba si
 * la hay, objeciones si se conocen, y la conversión al final sobre un mosaico.
 */
import { z } from 'zod';
import { ETAPAS } from './etapas.js';

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,62}$/);

/** Una regla dura de marca: gana sobre todo ajuste automático. Lo que choca se reporta. */
export const esquemaReglaDura = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('proporcion-color'), texto: z.string(), tonoMin: z.number(), tonoMax: z.number(), saturacionMin: z.number(), luzMin: z.number(), luzMax: z.number(), maxPct: z.number() }),
  z.strictObject({ tipo: z.literal('color-exacto'), texto: z.string(), rol: z.enum(['acento', 'sobreAcento', 'fondo', 'texto']), hex }),
  z.strictObject({ tipo: z.literal('nombre-exacto'), texto: z.string(), nombre: z.string(), prohibidos: z.array(z.string()) }),
  z.strictObject({ tipo: z.literal('sin-emoji'), texto: z.string() }),
  z.strictObject({ tipo: z.literal('fuentes-autoalojadas'), texto: z.string() }),
  z.strictObject({ tipo: z.literal('neutros-calidos'), texto: z.string() }),
  z.strictObject({ tipo: z.literal('declarativa'), texto: z.string() }),
]);
export type ReglaDura = z.output<typeof esquemaReglaDura>;

export const esquemaColores = z.strictObject({
  fondo: hex, superficie: hex, sutil: hex, texto: hex, textoSuave: hex, borde: hex,
  acento: hex, sobreAcento: hex, acentoSuave: hex, inverso: hex, sobreInverso: hex,
});

const medida = z.number().int().min(8).max(200);
const altoDeSeccion = z.strictObject({ movil: medida, escritorio: medida });
/**
 * La escala de espacios de la marca (spec 016, RF-29): el alto de las secciones, en px, para cada tamaño que ofrece el
 * editor (s, m, l; sin ajuste es m). Ausente: la escala del render, y la página sale igual que siempre, byte por byte.
 */
export const esquemaEspacios = z.strictObject({ s: altoDeSeccion, m: altoDeSeccion, l: altoDeSeccion })
  .refine((e) => e.s.movil <= e.m.movil && e.m.movil <= e.l.movil && e.s.escritorio <= e.m.escritorio && e.m.escritorio <= e.l.escritorio, 'la escala va de chico a grande');

export const esquemaMarca = z.strictObject({
  nombre: z.string().min(1),
  lema: z.string().nullable(),
  /** `null` es un hueco declarado: no se inventa un logo. */
  logo: z.string().nullable(),
  colores: esquemaColores,
  tipografia: z.strictObject({
    titulos: z.string(), cuerpo: z.string(), etiquetas: z.string(),
    /** Archivos a copiar al paquete, relativos a la raíz del repo. */
    archivos: z.array(z.strictObject({ familia: z.string(), archivo: z.string(), destino: z.string(), peso: z.string(), licencia: z.string() })),
  }),
  radio: z.string(),
  espacios: esquemaEspacios.optional(),
  origen: z.enum(['guia', 'sitio', 'descripcion', 'archivo']),
  confirmada: z.boolean(),
  reglasDuras: z.array(esquemaReglaDura),
  conflictos: z.array(z.strictObject({ regla: z.string(), detalle: z.string() })),
  notas: z.array(z.string()),
});
export type MarcaResuelta = z.output<typeof esquemaMarca>;

export const esquemaClaim = z.strictObject({ id: z.string(), texto: z.string().min(1), fuente: z.string(), respaldo: z.string() });
export type Claim = z.output<typeof esquemaClaim>;

/**
 * Cómo se ve la página, no qué dice: el mismo texto y la misma anatomía en cuatro composiciones. Las de video
 * reservan el espacio; sin el archivo del negocio queda POR CONFIRMAR y la página no se publica.
 */
export const DISENOS = ['mosaico', 'portada', 'video-lateral', 'video-central'] as const;
export type Diseno = (typeof DISENOS)[number];
export const conVideo = (d: Diseno) => d === 'video-lateral' || d === 'video-central';

export const FIGURAS = ['documento', 'codigo', 'conversacion', 'lista', 'caja', 'plato', 'prenda', 'sello'] as const;

export const esquemaNicho = z.strictObject({
  slug, nombre: z.string().min(1), situacion: z.string().min(1), claims: z.array(z.string()).min(1),
  mosaico: z.array(z.string()).default([]),
  figura: z.enum(FIGURAS).default('documento'),
  nota: z.string().optional(),
});
export type Nicho = z.output<typeof esquemaNicho>;

export const CAMPOS_FORMULARIO = ['nombre', 'correo', 'telefono', 'empresa'] as const;

export const esquemaDestino = z.strictObject({
  tipo: z.enum(['agenda', 'whatsapp', 'formulario']),
  /** `null` queda POR CONFIRMAR. */
  url: z.string().nullable(),
  campos: z.array(z.enum(CAMPOS_FORMULARIO)).default([]),
  /** Los campos que la persona puede dejar vacíos. */
  opcionales: z.array(z.enum(CAMPOS_FORMULARIO)).default([]),
});

export const esquemaInquilino = z.strictObject({
  slug, nombre: z.string().min(1), ficticia: z.boolean(),
  /** Las promesas aprobadas. Con `false` las páginas se generan y el Supervisor las rechaza. */
  aprobada: z.boolean(),
  dominio: z.string().nullable(),
  giro: z.string().default('general'),
  marca: esquemaMarca.nullable(),
  /** Si el negocio tiene reglas duras antes de cargar su marca, aquí esperan. */
  reglasDeMarca: z.array(esquemaReglaDura).default([]),
  funnel: z.strictObject({ perfil: z.string(), accion: z.string().min(1) }),
  voz: z.strictObject({ trato: z.enum(['tu', 'usted']), notas: z.string(), nuncaUsa: z.array(z.string()).default([]) }),
  claims: z.array(esquemaClaim).min(1),
  nichos: z.array(esquemaNicho).min(1),
  prohibido: z.array(z.string()).default([]),
  /** Frases de muestra de una guía: no son mediciones y ninguna entra a una página. */
  cifrasDeEjemplo: z.array(z.string()).default([]),
  precio: z.strictObject({ confirmado: z.boolean(), texto: z.string(), minMxn: z.number().nullable(), maxMxn: z.number().nullable(), conImpuestos: z.boolean() }).nullable().default(null),
  destino: esquemaDestino,
  /**
   * `version` es la del aviso que acepta quien marca la casilla: sin ella la página no lleva formulario. `vigente` lo
   * declara una persona cuando el aviso ya lo revisó un abogado con los datos reales: sin eso, una página con formulario
   * no se publica (C3 T-22).
   */
  privacidad: z.strictObject({ responsable: z.string(), finalidad: z.string(), avisoUrl: z.string().nullable(), version: z.string().min(1).nullable().default(null), vigente: z.boolean().default(false) }),
  clasificacion: z.strictObject({ eje_dei: z.enum(['investigacion', 'desarrollo', 'operacion']), vendible: z.boolean() }),
  /** El tope de gasto de IA de este negocio, en dólares (spec 016, RF-18). Sin él, el de la corrida para todos. */
  topeGastoUsd: z.number().positive().max(100).optional(),
  /** Datos públicos del negocio que sí pueden salir en una página. */
  contactoPublico: z.array(z.string()).default([]),
});
export type Inquilino = z.output<typeof esquemaInquilino>;

const texto = z.string().min(1);
const esquemaAccion = z.strictObject({ etiqueta: texto, href: texto, tipo: z.enum(['agenda', 'whatsapp', 'formulario']), porConfirmar: z.boolean() });
export type AccionPrincipal = z.output<typeof esquemaAccion>;

const esquemaFormulario = z.strictObject({
  action: z.string(), campos: z.array(z.strictObject({ nombre: z.enum(CAMPOS_FORMULARIO), etiqueta: texto, tipo: z.enum(['text', 'email', 'tel']), autocomplete: texto, requerido: z.boolean().default(true) })),
  aviso: texto, avisoUrl: z.string(), enviar: texto,
});

const esquemaTesela = z.strictObject({ etiqueta: texto, figura: z.enum(FIGURAS), tono: z.enum(['sutil', 'superficie', 'inverso', 'acento']), alto: z.enum(['s', 'm', 'l']) });

/**
 * Una imagen del negocio puesta en la página (spec 016, RF-37 a RF-41): la huella del archivo que subió una persona,
 * la variante que cabe en el presupuesto de peso (su ancho y su alto) y su texto alternativo. El alternativo lo propone
 * Plano desde la sección y queda POR CONFIRMAR (`altConfirmado: false`) hasta que una persona lo escribe o lo confirma.
 */
export const esquemaImagenCliente = z.strictObject({
  huella: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  ancho: z.number().int().min(16).max(4000),
  alto: z.number().int().min(16).max(8000),
  alt: texto.max(200),
  altConfirmado: z.boolean(),
});
export type ImagenCliente = z.output<typeof esquemaImagenCliente>;

/**
 * Ajustes de diseño de un bloque: valores cerrados que el render traduce a tokens de la marca. Nunca un color,
 * un tamaño o una fuente sueltos: así una regla dura de la marca y el contraste se cumplen por construcción, y el
 * Supervisor sigue midiendo el paquete ya renderizado. Qué ajuste admite cada tipo lo dice `editor/ajustes.ts`.
 * Ausente es «como lo dejó el generador»: una especificación sin ajustes se renderiza igual que antes.
 */
export const FONDOS = ['base', 'superficie', 'sutil', 'inverso'] as const;
export const ESPACIOS = ['s', 'm', 'l'] as const;
export const ALINEACIONES = ['izquierda', 'centro'] as const;
export const TAMANOS_TITULAR = ['m', 'l', 'xl'] as const;
export const COLUMNAS = [1, 2, 3] as const;

export const esquemaAjustes = z.strictObject({
  fondo: z.enum(FONDOS).optional(),
  espacio: z.enum(ESPACIOS).optional(),
  alineacion: z.enum(ALINEACIONES).optional(),
  titular: z.enum(TAMANOS_TITULAR).optional(),
  columnas: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
});
export type Ajustes = z.output<typeof esquemaAjustes>;
const ajustes = esquemaAjustes.optional();

/**
 * La sección libre: filas de una a tres columnas, y en cada columna elementos de un catálogo cerrado. Como en los
 * ajustes, el estilo es un token (tamaño, tono, alto) que el render pinta con la marca: ni color, ni medida, ni fuente,
 * ni código. El botón no lleva texto ni destino propios: es la acción principal del negocio, la misma de toda la
 * página. La promesa se elige de la lista, como en cualquier otro bloque.
 */
export const ELEMENTOS_LIBRES = ['titular', 'texto', 'lista', 'promesa', 'figura', 'boton', 'espacio'] as const;
export const TAMANOS_TEXTO = ['s', 'm', 'l'] as const;
export const TONOS_TEXTO = ['texto', 'suave'] as const;
export const ALTOS_ESPACIO = ['s', 'm', 'l'] as const;
export const MAX_FILAS = 6;
export const MAX_POR_COLUMNA = 6;
export const MAX_LISTA = 8;

export const esquemaElementoLibre = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('titular'), texto, tamano: z.enum(TAMANOS_TITULAR) }),
  z.strictObject({ tipo: z.literal('texto'), texto, tamano: z.enum(TAMANOS_TEXTO), tono: z.enum(TONOS_TEXTO) }),
  z.strictObject({ tipo: z.literal('lista'), items: z.array(texto).min(1).max(MAX_LISTA) }),
  z.strictObject({ tipo: z.literal('promesa'), texto }),
  z.strictObject({ tipo: z.literal('figura'), figura: z.enum(FIGURAS) }),
  z.strictObject({ tipo: z.literal('boton') }),
  z.strictObject({ tipo: z.literal('espacio'), alto: z.enum(ALTOS_ESPACIO) }),
  /** No está en `ELEMENTOS_LIBRES`: no nace vacía, se pone con el parche `imagen` y una foto del negocio. */
  z.strictObject({ tipo: z.literal('imagen'), imagen: esquemaImagenCliente }),
]);
export type ElementoLibre = z.output<typeof esquemaElementoLibre>;
const esquemaColumna = z.strictObject({ elementos: z.array(esquemaElementoLibre).max(MAX_POR_COLUMNA) });
const esquemaFila = z.strictObject({ columnas: z.array(esquemaColumna).min(1).max(3) });

export const esquemaBloque = z.discriminatedUnion('tipo', [
  z.strictObject({
    tipo: z.literal('hero'), etiqueta: texto, titular: texto, bajada: texto, promesa: z.string().nullable(), respaldo: z.string().nullable(), teselas: z.array(esquemaTesela),
    /** Una foto del negocio en lugar del mosaico (solo en los diseños sin video). */
    imagen: esquemaImagenCliente.optional(),
    ajustes,
  }),
  z.strictObject({ tipo: z.literal('casos'), titular: texto, items: z.array(z.strictObject({ titulo: texto, detalle: texto, promesa: texto, respaldo: z.string().nullable(), figura: z.enum(FIGURAS), etiquetas: z.array(texto) })), ajustes }),
  z.strictObject({ tipo: z.literal('objeciones'), titular: texto, items: z.array(z.strictObject({ pregunta: texto, respuesta: texto })), ajustes }),
  z.strictObject({ tipo: z.literal('respaldo'), titular: texto, bajada: texto, items: z.array(z.strictObject({ promesa: texto, respaldo: texto })), ajustes }),
  z.strictObject({ tipo: z.literal('precio'), titular: texto, texto, confirmado: z.boolean(), ajustes }),
  z.strictObject({ tipo: z.literal('oferta'), items: z.array(texto), ajustes }),
  z.strictObject({ tipo: z.literal('indice'), titular: texto, items: z.array(z.strictObject({ nombre: texto, titulo: texto, ruta: texto, figura: z.enum(FIGURAS) })), ajustes }),
  z.strictObject({ tipo: z.literal('cierre'), titular: texto, bajada: texto, teselas: z.array(esquemaTesela), formulario: esquemaFormulario.nullable(), nota: z.string().nullable(), ajustes }),
  z.strictObject({ tipo: z.literal('libre'), filas: z.array(esquemaFila).min(1).max(MAX_FILAS), ajustes }),
]);
export type Bloque = z.output<typeof esquemaBloque>;
export type Tesela = z.output<typeof esquemaTesela>;

export const TIPOS_PROCEDENCIA = ['promesa', 'libre', 'fijo', 'marca', 'precio', 'respaldo', 'nicho', 'negocio'] as const;

export const esquemaProcedencia = z.strictObject({
  tipo: z.enum(TIPOS_PROCEDENCIA), texto, fuente: texto,
  claim: z.string().optional(), ranura: z.string().optional(),
});
export type Procedencia = z.output<typeof esquemaProcedencia>;

/** `marca` es el logo de la propia marca, leído de su fuente única: el Supervisor lo coteja con la referencia. */
export const esquemaImagen = z.strictObject({ ref: texto, origen: z.enum(['generada-por-codigo', 'cliente', 'marca']), licencia: texto, fuente: texto });

export const esquemaEspecificacion = z.strictObject({
  version: z.literal(1),
  inquilino: slug,
  pagina: z.enum(['madre', 'nicho']),
  nicho: z.string().nullable(),
  etapa: z.enum(ETAPAS),
  /** Las páginas de antes no lo traen: eran mosaico. */
  diseno: z.enum(DISENOS).default('mosaico'),
  perfil: z.string(),
  url: z.strictObject({ canonica: z.string().url(), ruta: z.string(), indexable: z.boolean() }),
  seo: z.strictObject({
    titulo: texto, descripcion: texto,
    migas: z.array(z.strictObject({ nombre: texto, ruta: z.string() })).min(1),
    hermanas: z.array(z.strictObject({ nombre: texto, ruta: z.string() })),
    sitemap: z.array(z.string().url()),
  }),
  marca: esquemaMarca,
  accion: esquemaAccion,
  bloques: z.array(esquemaBloque).min(1),
  ficticia: z.boolean(),
  /** Lo que le faltó al contexto: se le dice a quien pidió. Ausente no es cero. */
  huecos: z.array(z.string()),
  /** Lo que queda POR CONFIRMAR antes de publicar. */
  pendientes: z.array(z.string()),
  procedencia: z.array(esquemaProcedencia),
  imagenes: z.array(esquemaImagen),
});
export type Especificacion = z.output<typeof esquemaEspecificacion>;
