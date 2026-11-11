/**
 * La publicación de landings en un dominio propio (PRP-014, fase 9, tras la revisión 2 del C3 y la AISIA de la
 * publicación, firmadas el 2026-11-10). Dos registros:
 *   · los **dominios** de cada negocio: nacen sin verificar y no reciben certificado ni páginas hasta que el publicador
 *     los verifica (un registro TXT en su DNS; en el laboratorio, una persona y solo para dominios de prueba);
 *   · las **publicaciones**: qué versión, con qué huella y qué promesas confirmadas, salió en qué dominio y ruta, quién y
 *     cuándo, y cuándo se retiró. Una ruta de un dominio tiene una sola publicación activa.
 * Solo el publicador escribe publicaciones y verifica dominios: es el que vuelve a juzgar el paquete exacto (C3 T-18).
 */
import { z } from 'zod';

export const SLUG = /^[a-z0-9-]{1,64}$/;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** Un nombre de dominio en minúsculas, sin puerto, sin punto final ni comodines. */
export const HOSTNAME = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}$/;
/** Los dominios de prueba del laboratorio (C3 T-24): una marca ficticia solo se publica aquí. */
export const DOMINIO_DE_PRUEBA = /\.(?:test|localhost)$/;
export const esDePrueba = (hostname: string) => DOMINIO_DE_PRUEBA.test(hostname);
/** La ruta de una página: empieza y termina en `/`, sin `.` ni `..` como segmento. */
export const RUTA = /^\/(?:[a-z0-9-]+\/)*$/;
/** El registro TXT que prueba que el negocio controla el dominio. */
export const nombreTxt = (hostname: string) => `_landing-verificacion.${hostname}`;
export const valorTxt = (token: string) => `landing-verificacion=${token}`;

export const esquemaDominio = z.strictObject({
  hostname: z.string().regex(HOSTNAME),
  inquilino: z.string().regex(SLUG),
  verificado: z.boolean(),
  /** Lo que el negocio pone en su TXT para verificarlo. No es secreto: solo prueba control del DNS. */
  token: z.string().regex(/^[0-9a-f]{32}$/),
  creado: z.string(),
  verificadoEn: z.string().nullable(),
});
export type Dominio = z.output<typeof esquemaDominio>;

export const esquemaRetiro = z.strictObject({
  motivo: z.enum(['despublicada', 'reemplazada']),
  /** `null` cuando la retira el reemplazo, que ya lleva su autor. */
  autor: z.string().nullable(),
  cuando: z.string(),
});

export const esquemaPublicacion = z.strictObject({
  id: z.string().regex(UUID),
  inquilino: z.string().regex(SLUG),
  dominio: z.string().regex(HOSTNAME),
  ruta: z.string().regex(RUTA),
  landing: z.string().regex(UUID),
  version: z.number().int().min(1),
  /** La huella aprobada, que el publicador volvió a calcular sobre el paquete juzgado otra vez. */
  huella: z.string().regex(/^[0-9a-f]{64}$/),
  /** Las promesas de la página que la persona confirmó como ciertas al publicar (C3 T-25). */
  promesas: z.array(z.string().min(1)),
  autor: z.string().min(1),
  cuando: z.string(),
  retiro: esquemaRetiro.nullable(),
});
export type Publicacion = z.output<typeof esquemaPublicacion>;

export const esquemaNuevaPublicacion = esquemaPublicacion.omit({ id: true, retiro: true }).extend({
  /** Sin esto, una ruta con publicación activa de otra versión o landing se rechaza (C3 T-20). */
  reemplaza: z.boolean(),
});
export type NuevaPublicacion = z.output<typeof esquemaNuevaPublicacion>;

export interface Dominios {
  lista(): Promise<readonly Dominio[]>;
  /** Lo da de alta sin verificar. Un dominio de otro negocio da `ocupado`. */
  registra(hostname: string, autor: string, cuando: string): Promise<Dominio>;
}

export interface PuertoPublicacion {
  dominios(inquilino: string): Dominios;
  /** Solo el publicador, después de comprobar el TXT (o, en el laboratorio, de que una persona lo marque en uno de prueba). */
  verifica(hostname: string, cuando: string): Promise<Dominio>;
  /** Lo que pregunta Caddy antes de emitir un certificado: registrado y verificado. */
  permitido(hostname: string): Promise<boolean>;
  dominio(hostname: string): Promise<Dominio | null>;
  /** La historia del negocio, de la más reciente a la más vieja. */
  publicaciones(inquilino: string): Promise<readonly Publicacion[]>;
  /** Las activas de un dominio: lo que se sirve en él. */
  activas(hostname: string): Promise<readonly Publicacion[]>;
  /** Registra la publicación y retira la activa de esa ruta si `reemplaza`; sin `reemplaza`, `ruta-ocupada`. */
  registra(n: NuevaPublicacion): Promise<Publicacion>;
  /** La retira (`despublicada`). `null` si no existía o ya estaba retirada. */
  retira(inquilino: string, id: string, autor: string, cuando: string): Promise<Publicacion | null>;
}

export type CodigoPublicacion = 'no-existe' | 'ocupado' | 'ruta-ocupada' | 'sin-verificar' | 'invalida' | 'sin-permiso' | 'rechazada' | 'gate-cerrado' | 'base';

export class ErrorPublicacion extends Error {
  constructor(readonly codigo: CodigoPublicacion, mensaje: string, readonly motivos: readonly string[] = []) {
    super(mensaje);
  }
}

export const VARIABLE_GATE = 'LANDINGS_PUBLICACION_REAL';
/** Publicar en un dominio que no es de prueba exige que una persona lo declare (C3, revisión 2). */
export const publicacionRealAbierta = (env: Readonly<Record<string, string | undefined>>) => env[VARIABLE_GATE] === '1';
