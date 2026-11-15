/**
 * La composición de un video de Plano (spec 016, fase 6) es un **dato**, no HTML: escenas en fila, cada una con su
 * fondo de la marca y hasta cinco elementos de un catálogo cerrado. Un texto se nombra por su ruta en la versión de la
 * página y se toma de ahí; una foto, por la huella con que el negocio la subió; el logo y la acción principal son los
 * del negocio. La compila nuestro código (`compila.ts`) a HTML con animaciones CSS y sin scripts: quien escribe la
 * composición (una persona, o el agente de la fase 7) no escribe nada que corra en el navegador.
 *
 * Lo que la llena es el **material**: la marca (colores y fuentes), los textos de la versión, las fotos del negocio y su
 * logo tal como lo subió. Nada más entra al video: ni datos de visitantes (RF-45) ni textos de otra versión.
 */
import { z } from 'zod';

export const PROPORCIONES = { '9:16': { ancho: 1080, alto: 1920 }, '16:9': { ancho: 1920, alto: 1080 } } as const;
export type Proporcion = keyof typeof PROPORCIONES;
export const LISTA_PROPORCIONES = Object.keys(PROPORCIONES) as Proporcion[];
export const FPS = 30;
/** La duración máxima del video, decidida por el laboratorio el 2026-11-13 (RF-71). Su único sonido es la voz del guion (RF-72). */
export const DURACION_MAXIMA_S = 30;

export const FONDOS = ['fondo', 'superficie', 'acento', 'inverso'] as const;
export const ESTILOS = ['titular', 'cuerpo', 'etiqueta'] as const;
/** Entradas cortas (medio segundo) y sin destellos: lo demás queda quieto. */
export const ENTRADAS = ['ninguna', 'aparece', 'sube', 'desliza'] as const;
export const DISPOSICIONES = ['centro', 'arriba', 'abajo'] as const;
export const AJUSTES = ['cubre', 'contiene'] as const;

/** Segundos en cuadros enteros: lo que no cae en un cuadro no se puede rendir igual dos veces. */
const segundos = (min: number, max: number) => z.number().min(min).max(max)
  .refine((n) => Math.abs(n * FPS - Math.round(n * FPS)) < 1e-6, `en cuadros enteros (múltiplos de 1/${FPS} s)`);
const entrada = { entrada: z.enum(ENTRADAS).default('aparece'), retraso: segundos(0, 5).default(0) };
export const HUELLA = /^sha256:[0-9a-f]{64}$/;

export const esquemaElemento = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('texto'), ruta: z.string().min(1).max(120), estilo: z.enum(ESTILOS), ...entrada }),
  z.strictObject({ tipo: z.literal('imagen'), huella: z.string().regex(HUELLA), ajuste: z.enum(AJUSTES).default('cubre'), ...entrada }),
  z.strictObject({ tipo: z.literal('logo'), ...entrada }),
  z.strictObject({ tipo: z.literal('accion'), ...entrada }),
]);
export type Elemento = z.output<typeof esquemaElemento>;

export const esquemaEscena = z.strictObject({
  duracion: segundos(1, 10),
  fondo: z.enum(FONDOS),
  disposicion: z.enum(DISPOSICIONES).default('centro'),
  elementos: z.array(esquemaElemento).min(1).max(5),
}).refine((e) => e.elementos.every((x) => x.retraso < e.duracion), 'un elemento entra antes de que acabe su escena');
export type Escena = z.output<typeof esquemaEscena>;

export const esquemaComposicion = z.strictObject({ version: z.literal(1), escenas: z.array(esquemaEscena).min(1).max(8) })
  .refine((c) => duracionDe(c) <= DURACION_MAXIMA_S + 1e-9, `el video dura a lo más ${DURACION_MAXIMA_S} s`);
export type Composicion = z.output<typeof esquemaComposicion>;

export const duracionDe = (c: { readonly escenas: readonly { readonly duracion: number }[] }): number =>
  Math.round(c.escenas.reduce((n, e) => n + e.duracion, 0) * FPS) / FPS;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
export const esquemaColoresVideo = z.strictObject({
  fondo: hex, superficie: hex, texto: hex, textoSuave: hex, acento: hex, sobreAcento: hex, inverso: hex, sobreInverso: hex,
});
export type ColoresVideo = z.output<typeof esquemaColoresVideo>;

/** Un nombre de familia que no puede cerrar la regla CSS donde va. */
export const FAMILIA = /^[\p{L}\p{N} _-]{1,60}$/u;

export interface FuenteVideo { readonly familia: string; readonly peso: string; readonly bytes: Uint8Array }
export interface ImagenVideo { readonly bytes: Uint8Array; readonly ancho: number; readonly alto: number }
export interface LogoVideo { readonly bytes: Uint8Array; readonly formato: 'png' | 'jpeg' | 'webp' }

export interface Material {
  readonly marca: string;
  readonly colores: ColoresVideo;
  readonly tipografia: { readonly titulos: string; readonly cuerpo: string; readonly fuentes: readonly FuenteVideo[] };
  /** Los textos de la versión, por su ruta (`bloques.0.titular`). Solo estos pueden salir en el video. */
  readonly textos: ReadonlyMap<string, string>;
  /** Las fotos del negocio, por su huella: la variante que se usa, ya sin metadatos. */
  readonly imagenes: ReadonlyMap<string, ImagenVideo>;
  /** El logo tal como lo subió el negocio, o `null` si no tiene. */
  readonly logo: LogoVideo | null;
  /** La etiqueta de la acción principal del negocio. */
  readonly accion: string;
}

/** La primera familia de una pila CSS (`"Source Sans 3", ui-sans-serif, …` → `Source Sans 3`). */
export const primeraFamilia = (pila: string): string => (/^\s*["']?([^"',]+)["']?/.exec(pila)?.[1] ?? pila).trim();

export interface Preferidas { readonly titular: string; readonly apoyo?: string; readonly imagen?: string }

/**
 * Una composición de tres escenas para empezar, sin modelo: la marca y el titular, la foto con un texto de apoyo, y la
 * acción principal. Sirve para probar el render y como respaldo; la del agente llega en la fase 7.
 */
export function composicionBase(m: Pick<Material, 'logo'>, p: Preferidas): Composicion {
  const abre: Elemento[] = [
    ...(m.logo ? [{ tipo: 'logo' as const, entrada: 'aparece' as const, retraso: 0 }] : []),
    { tipo: 'texto', ruta: p.titular, estilo: 'titular', entrada: 'sube', retraso: m.logo ? 0.4 : 0 },
  ];
  const medio: Elemento[] = [
    ...(p.imagen ? [{ tipo: 'imagen' as const, huella: p.imagen, ajuste: 'cubre' as const, entrada: 'aparece' as const, retraso: 0 }] : []),
    ...(p.apoyo ? [{ tipo: 'texto' as const, ruta: p.apoyo, estilo: 'cuerpo' as const, entrada: 'sube' as const, retraso: 0.3 }] : []),
  ];
  const escenas: Escena[] = [{ duracion: 2.5, fondo: 'inverso', disposicion: 'centro', elementos: abre }];
  if (medio.length) escenas.push({ duracion: 3, fondo: 'fondo', disposicion: 'centro', elementos: medio });
  escenas.push({ duracion: 2.5, fondo: 'acento', disposicion: 'centro', elementos: [{ tipo: 'accion', entrada: 'sube', retraso: 0 }] });
  return esquemaComposicion.parse({ version: 1, escenas });
}
