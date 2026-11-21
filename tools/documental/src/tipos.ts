/** Tipos del estudio documental. El núcleo no importa nada: ni Node, ni React, ni Next. */

export type Idioma = 'es' | 'en';

/** Lo que llega por A2A: qué documental se quiere. */
export interface Encargo {
  readonly tema: string;
  readonly idioma: 'es';
  readonly minutos: number;
  readonly angulo?: string;
  readonly topeUsd: number;
}

/** Una fuente pública guardada tal cual se leyó (su texto es la prueba de cada hecho). */
export interface Fuente {
  readonly id: string;
  readonly url: string;
  readonly dominio: string;
  readonly titulo: string;
  readonly idioma: Idioma;
  readonly licencia: string;
  readonly obtenida: string;
  readonly huella: string;
  readonly texto: string;
}

export interface Respaldo {
  readonly fuente: string;
  readonly fragmento: string;
}

/** Un hecho: una afirmación en español respaldada por un fragmento literal de una fuente. */
export interface Hecho {
  readonly id: string;
  readonly texto: string;
  readonly respaldos: readonly Respaldo[];
  readonly anio?: string;
  /** Toca la reputación de una persona o empresa: exige dos fuentes de dominios distintos y atribución. */
  readonly sensible: boolean;
}

export interface Expediente {
  readonly tema: string;
  readonly fuentes: readonly Fuente[];
  readonly hechos: readonly Hecho[];
}

export type TipoCapitulo = 'prologo' | 'acto' | 'contrapunto' | 'cierre';

export interface Capitulo {
  readonly id: string;
  readonly titulo: string;
  readonly anio?: string;
  readonly tipo: TipoCapitulo;
  /** El sello del canal se agrieta en los capítulos de caída. */
  readonly caida?: boolean;
}

export interface Frase {
  readonly id: string;
  readonly capitulo: string;
  readonly texto: string;
  readonly hechos: readonly string[];
}

export interface Guion {
  readonly titulo: string;
  readonly tesis: string;
  /** Dos frases para la descripción. */
  readonly resumen?: string;
  /** De 2 a 4 palabras enormes para la miniatura. */
  readonly miniatura?: string;
  readonly acento: string;
  readonly capitulos: readonly Capitulo[];
  readonly frases: readonly Frase[];
}

export interface Hallazgo {
  readonly regla: string;
  readonly donde: string;
  readonly detalle: string;
  readonly bloquea: boolean;
}

export const TIPOS_DE_PLANO = [
  'apertura', 'capitulo', 'titular', 'cifra', 'grafica', 'linea-tiempo',
  'documento', 'cita', 'comparacion', 'imagen', 'cierre', 'miniatura',
] as const;
export type TipoPlano = (typeof TIPOS_DE_PLANO)[number];

export type Lamina = 'carbon' | 'papel';

/** Un plano de la escaleta: qué se ve durante (una parte de) una frase. */
export interface Plano {
  readonly frase: string;
  readonly tipo: TipoPlano;
  readonly lamina: Lamina;
  readonly hechos: readonly string[];
  readonly datos: Readonly<Record<string, unknown>>;
}

export interface Escaleta {
  readonly planos: readonly Plano[];
  /** Indicaciones de imagen por id (solo descripción visual, nunca personas reales ni marcas). */
  readonly imagenes: Readonly<Record<string, string>>;
}

/** Tiempos reales de la voz por frase (segundos en la pista final). */
export interface TiempoDeFrase {
  readonly frase: string;
  readonly t0: number;
  readonly t1: number;
}

export interface Palabra {
  readonly t0: number;
  readonly t1: number;
  readonly texto: string;
}

export type TipoGolpe = 'impacto' | 'whoosh' | 'tic' | 'riser' | 'sello' | 'silencio';

export interface Golpe {
  readonly t: number;
  readonly tipo: TipoGolpe;
  readonly fuerza: number;
}

export interface Escena {
  readonly id: string;
  readonly inicio: number;
  readonly fin: number;
  readonly tipo: TipoPlano;
  readonly lamina: Lamina;
  readonly capitulo: string;
  readonly anio?: string;
  readonly fuente?: string;
  readonly hechos: readonly string[];
  readonly datos: Readonly<Record<string, unknown>>;
}

export interface CapituloEnTiempo {
  readonly id: string;
  readonly titulo: string;
  readonly folio: number;
  readonly inicio: number;
  readonly fin: number;
  readonly tipo: TipoCapitulo;
}

/** La composición es un dato: el motor la dibuja; nadie escribe HTML ni código para un video. */
export interface Composicion {
  readonly version: 1;
  readonly ancho: number;
  readonly alto: number;
  readonly fps: number;
  readonly duracion: number;
  readonly acento: string;
  readonly capitulos: readonly CapituloEnTiempo[];
  readonly escenas: readonly Escena[];
  readonly palabras: readonly Palabra[];
  readonly golpes: readonly Golpe[];
  /** id de imagen → huella sha256 del archivo (el renderizador la resuelve a una ruta). */
  readonly imagenes: Readonly<Record<string, string>>;
}

/** Un archivo del paquete con su licencia: nada entra a la composición sin esto. */
export interface Asset {
  readonly id: string;
  readonly ruta: string;
  readonly huella: string;
  readonly licencia: string;
  readonly origen: string;
  readonly atribucion?: string;
}

/** Una frase (o la cabecera) que el crítico no deja pasar y se le pide a una persona, con el motivo y sus hechos. */
export interface Pendiente {
  readonly donde: string;
  readonly texto: string;
  readonly detalle: string;
  readonly hechos: readonly string[];
}

/** Lo que la persona hace con un pendiente: lo reescribe (y puede cambiar sus hechos) o lo quita (`texto` vacío). */
export interface Edicion {
  readonly donde: string;
  readonly texto: string;
  readonly hechos?: readonly string[];
}
