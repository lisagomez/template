/**
 * Dónde viven las landings y su historial. Dos adaptadores con el mismo contrato: en archivo (el laboratorio) y en
 * Supabase (el panel con sesión, RLS por membresía). Todo acceso va por negocio: no hay lectura «de todos».
 *
 * Lo que entra se valida con Zod antes de guardarse y lo que sale se valida antes de llegar al editor: una
 * especificación de otro negocio, mal formada o con un movimiento desconocido no cruza en ninguna dirección.
 */
import { z } from 'zod';
import { esquemaBloque, esquemaEspecificacion, type Bloque, type Especificacion } from '../contratos.js';
import { esGuardable } from '../editor/biblioteca.js';
import { esquemaParche } from '../editor/parches.js';
import type { Movimiento, PuertoVersiones, Version } from '../editor/versiones.js';

export interface Landing {
  readonly id: string;
  readonly inquilino: string;
  readonly ruta: string;
  readonly titulo: string;
  /** De dónde salió (`trio:<task_id>` si la generó el trío). Registrarla otra vez devuelve la misma. */
  readonly origen: string | null;
  /** La última versión del historial. */
  readonly version: number;
  readonly creadaPor: string | null;
  readonly creada: string;
}

export interface NuevaLanding {
  readonly inquilino: string;
  readonly titulo: string;
  readonly origen: string | null;
  readonly especificacion: Especificacion;
  /** En archivo queda tal cual; en Supabase lo pone la base (`auth.uid()`) y esto se ignora. */
  readonly autor: string;
  /** En archivo queda tal cual; en Supabase la hora la pone la base. */
  readonly cuando: string;
}

/** Una sección guardada en la biblioteca de un negocio, para reusarla en sus landings. */
export interface BloqueGuardado {
  readonly id: string;
  readonly inquilino: string;
  readonly nombre: string;
  readonly bloque: Bloque;
  /** En Supabase lo pone la base (`auth.uid()`). */
  readonly autor: string | null;
  readonly creado: string;
}

export interface NuevoBloque {
  readonly nombre: string;
  readonly bloque: Bloque;
  readonly autor: string;
  readonly cuando: string;
}

export interface Biblioteca {
  lista(): Promise<readonly BloqueGuardado[]>;
  guarda(n: NuevoBloque): Promise<BloqueGuardado>;
}

export interface PuertoAlmacen {
  lista(inquilino: string): Promise<readonly Landing[]>;
  lee(inquilino: string, id: string): Promise<Landing | null>;
  /** La crea con su versión 1. Con un `origen` ya registrado devuelve la que existe y no toca nada. */
  crea(n: NuevaLanding): Promise<Landing>;
  /** El historial de las landings de un negocio, con el contrato del editor (`ConflictoDeVersion` incluido). */
  versiones(inquilino: string): PuertoVersiones;
  /** Las secciones guardadas del negocio. Solo las de tipo guardable, con nombre. */
  biblioteca(inquilino: string): Biblioteca;
}

export type CodigoAlmacen = 'no-existe' | 'otro-negocio' | 'invalida' | 'sin-permiso' | 'base';

export class ErrorAlmacen extends Error {
  constructor(readonly codigo: CodigoAlmacen, mensaje: string) {
    super(mensaje);
  }
}

export const SLUG = /^[a-z0-9-]{1,64}$/;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const numero = z.number().int().min(1);

export const esquemaMovimiento = z.union([
  z.strictObject({ op: z.literal('inicio') }),
  z.strictObject({ op: z.enum(['deshaz', 'rehaz', 'vuelve']), a: numero }),
  esquemaParche,
]);

export const esquemaVersion = z.strictObject({
  numero,
  especificacion: esquemaEspecificacion,
  movimiento: esquemaMovimiento,
  autor: z.string().min(1),
  cuando: z.string().min(1),
  anterior: numero.nullable(),
  deshecha: numero.nullable(),
});

export const esquemaLanding = z.strictObject({
  id: z.string().regex(UUID),
  inquilino: z.string().regex(SLUG),
  ruta: z.string().min(1),
  titulo: z.string().min(1),
  origen: z.string().nullable(),
  version: z.number().int().min(0),
  creadaPor: z.string().nullable(),
  creada: z.string().min(1),
});

export const esquemaBloqueGuardado = z.strictObject({
  id: z.string().regex(UUID),
  inquilino: z.string().regex(SLUG),
  nombre: z.string().min(1),
  bloque: esquemaBloque,
  autor: z.string().nullable(),
  creado: z.string().min(1),
});

export const titulo = z.string().trim().min(1).max(200);
export const nombreDeBloque = z.string().trim().min(1).max(80);

/** El bloque que se guarda: bien formado y de un tipo que va a la biblioteca. */
export function bloqueDe(entrada: unknown): Bloque {
  const r = esquemaBloque.safeParse(entrada);
  if (!r.success) throw new ErrorAlmacen('invalida', `el bloque no tiene la forma esperada: ${r.error.issues[0]?.message ?? ''}`);
  if (!esGuardable(r.data)) throw new ErrorAlmacen('invalida', 'ese tipo de sección no va a la biblioteca');
  return r.data;
}
export const origen = z.string().min(1).max(200).nullable();

/** La especificación que se guarda: bien formada y del negocio al que se le guarda. */
export function especificacionDe(inquilino: string, entrada: unknown): Especificacion {
  if (!SLUG.test(inquilino)) throw new ErrorAlmacen('invalida', 'el negocio no tiene un identificador válido');
  const r = esquemaEspecificacion.safeParse(entrada);
  if (!r.success) throw new ErrorAlmacen('invalida', `la especificación no tiene la forma esperada: ${r.error.issues[0]?.message ?? ''}`);
  if (r.data.inquilino !== inquilino) throw new ErrorAlmacen('otro-negocio', 'la especificación es de otro negocio');
  return r.data;
}

/** La versión que se guarda, validada igual que la que se lee. */
export function versionDe(inquilino: string, v: Version): Version {
  especificacionDe(inquilino, v.especificacion);
  const r = esquemaVersion.safeParse(v);
  if (!r.success) throw new ErrorAlmacen('invalida', `la versión no tiene la forma esperada: ${r.error.issues[0]?.message ?? ''}`);
  return r.data as Version;
}

export type { Movimiento, PuertoVersiones, Version };
