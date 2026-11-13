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
import type { Revision } from '../editor/revision.js';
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
  /** Si la generó un agente, cuál (RF-17): el trío. En Supabase, la versión de un agente entra por su API (fase 8). */
  readonly agente?: string;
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

/**
 * Una persona aprobó la huella exacta del paquete de una versión, después de que el Supervisor la aprobara. Solo se
 * aprueba la versión actual; editar crea otra versión y la aprobación deja de estar vigente.
 */
export interface Aprobacion {
  readonly landing: string;
  readonly version: number;
  /** SHA-256 del paquete, la misma que calcula el Supervisor del trío. */
  readonly huella: string;
  readonly reglasHuella: string | null;
  /** Cuántos gates pasó el veredicto que se aprobó. */
  readonly gates: number;
  /** En Supabase lo pone la base (`auth.uid()`). */
  readonly autor: string | null;
  readonly cuando: string;
}

export interface NuevaAprobacion {
  readonly version: number;
  readonly huella: string;
  readonly reglasHuella: string | null;
  readonly gates: number;
  readonly autor: string;
  readonly cuando: string;
}

export interface Aprobaciones {
  /** Las aprobaciones de la landing, de la primera a la última. */
  lee(landing: string): Promise<readonly Aprobacion[]>;
  /** Una versión ya aprobada devuelve su constancia, sea o no la actual. Si no, solo se aprueba la actual: si no, `ConflictoDeVersion`. */
  aprueba(landing: string, n: NuevaAprobacion): Promise<Aprobacion>;
}

export const PERMISOS = ['aprueba', 'publica', 've_contactos'] as const;
/** Lo que una persona puede en un negocio además de ver y editar (spec 016, RF-4, RF-5 y RF-67). */
export type Permiso = (typeof PERMISOS)[number];

/** Lo que la persona puede en un negocio. `miembro: false` es «ese negocio no existe para ti» (RF-3). */
export interface Acceso {
  readonly usuario: string;
  readonly miembro: boolean;
  readonly laboratorio: boolean;
  readonly permisos: readonly Permiso[];
}

export interface Miembro {
  readonly usuario: string;
  readonly rol: 'dueno' | 'editor';
  readonly laboratorio: boolean;
  readonly permisos: readonly Permiso[];
}

/** Una alta o baja de un permiso: quién, a quién, cuál y cuándo. No se borra. */
export interface MovimientoDePermiso {
  readonly usuario: string;
  readonly permiso: Permiso;
  readonly accion: 'otorga' | 'retira';
  readonly por: string | null;
  readonly cuando: string;
}

/**
 * Las personas de un negocio y sus permisos. `por` es quien lo pide: en archivo se juzga con él; en Supabase lo pone la
 * sesión (`auth.uid()`) y esto se ignora. Sin derecho a hacerlo, `ErrorAlmacen('sin-permiso')`.
 */
export interface Accesos {
  de(usuario: string): Promise<Acceso>;
  miembros(): Promise<readonly Miembro[]>;
  agrega(por: string, usuario: string, rol: Miembro['rol']): Promise<readonly Miembro[]>;
  otorga(por: string, usuario: string, permiso: Permiso): Promise<readonly Miembro[]>;
  retira(por: string, usuario: string, permiso: Permiso): Promise<readonly Miembro[]>;
  bitacora(): Promise<readonly MovimientoDePermiso[]>;
}

/** Los veredictos del Supervisor de una landing, del primero al último. Se agregan, no se reescriben (RF-6, RF-24). */
export interface Revisiones {
  lee(landing: string): Promise<readonly Revision[]>;
  guarda(landing: string, r: Revision): Promise<Revision>;
}

/** Un comentario sobre una sección (o la página) de una versión (spec 016, RF-27). Lo cierra solo una persona (RF-28). */
export interface Comentario {
  readonly id: string;
  readonly landing: string;
  /** La versión en que se dejó. */
  readonly numero: number;
  /** El índice de la sección en esa versión, o `null` si es de la página entera. */
  readonly bloque: number | null;
  /** El nombre de esa sección cuando se dejó («Casos»). */
  readonly seccion: string | null;
  readonly texto: string;
  /** Quién lo dejó: una persona o un agente (la fase 8), nunca los dos. */
  readonly autor: string | null;
  readonly agente: string | null;
  readonly cuando: string;
  readonly cerrado: { readonly por: string; readonly cuando: string } | null;
}

export interface NuevoComentario {
  readonly numero: number;
  readonly bloque: number | null;
  readonly seccion: string | null;
  readonly texto: string;
  /** En Supabase lo pone la base (`auth.uid()`). */
  readonly autor: string | null;
  readonly agente: string | null;
  readonly cuando: string;
}

export interface Comentarios {
  lista(landing: string): Promise<readonly Comentario[]>;
  crea(landing: string, n: NuevoComentario): Promise<Comentario>;
  /** Solo una persona: sin `persona` (un agente), `sin-permiso`. Cerrar uno cerrado devuelve el mismo. */
  cierra(landing: string, id: string, persona: string | null, cuando: string): Promise<Comentario>;
}

/**
 * La ficha de un negocio (spec 016, RF-33): lo que su marca no usa además de lo que trae el corpus. La edita una persona
 * del negocio; el Supervisor la suma a la lista del corpus en cada revisión.
 */
export interface Ficha {
  readonly nuncaUsa: readonly string[];
  /** En Supabase lo pone la base (`auth.uid()`). */
  readonly autor: string | null;
  readonly cuando: string;
}

export interface Fichas {
  lee(): Promise<Ficha | null>;
  guarda(nuncaUsa: readonly string[], autor: string, cuando: string): Promise<Ficha>;
}

/**
 * Lo que declara quien sube una foto sobre las personas que se reconocen en ella (spec 016, RF-70, decidido el
 * 2026-11-12): que no sale nadie reconocible, o que tiene su permiso para páginas y videos de ese negocio. Sin una de
 * las dos, no se sube.
 */
export const PERSONAS_EN_IMAGEN = ['ninguna', 'con-permiso'] as const;
export type PersonasEnImagen = (typeof PERSONAS_EN_IMAGEN)[number];

export interface VarianteGuardada { readonly ancho: number; readonly alto: number; readonly peso: number }

/** Una imagen de un negocio (RF-37): su ficha, sin los bytes. Ni la ficha ni las variantes cambian: otra foto es otra imagen. */
export interface FichaImagen {
  readonly huella: string;
  /** El formato del archivo que llegó; las variantes son WebP. */
  readonly formato: 'jpeg' | 'png' | 'webp';
  readonly ancho: number;
  readonly alto: number;
  readonly personas: PersonasEnImagen;
  /** Quien la subió e hizo la declaración. En Supabase lo pone la base (`auth.uid()`). */
  readonly subidaPor: string;
  readonly cuando: string;
  readonly variantes: readonly VarianteGuardada[];
}

export interface NuevaImagen {
  readonly huella: string;
  readonly formato: FichaImagen['formato'];
  readonly ancho: number;
  readonly alto: number;
  readonly personas: PersonasEnImagen;
  readonly variantes: readonly (VarianteGuardada & { readonly bytes: Uint8Array })[];
}

export interface Imagenes {
  /** La guarda. Si ese negocio ya tiene esa huella, devuelve la que existe y no toca nada. */
  sube(n: NuevaImagen, autor: string, cuando: string): Promise<FichaImagen>;
  /** Las del negocio, la más reciente primero. */
  lista(): Promise<readonly FichaImagen[]>;
  /** Los bytes de una variante, o `null` si ese negocio no la tiene. */
  bytes(huella: string, ancho: number): Promise<Uint8Array | null>;
}

/**
 * Los archivos de un video (spec 016, fase 7): los borradores con su marca, sus hojas de cuadros, su miniatura y la voz
 * (que no se vuelve a sintetizar: con ella se rinde el final); al aprobarse, los finales sin marca y su miniatura.
 */
export const ARCHIVOS_BORRADOR = ['borrador-9x16.mp4', 'borrador-16x9.mp4', 'hoja-9x16.png', 'hoja-16x9.png', 'miniatura-borrador.png', 'voz.wav'] as const;
export const ARCHIVOS_FINALES = ['final-9x16.mp4', 'final-16x9.mp4', 'miniatura.png'] as const;
export const ARCHIVOS_VIDEO = [...ARCHIVOS_BORRADOR, ...ARCHIVOS_FINALES] as const;
export type ArchivoVideo = (typeof ARCHIVOS_VIDEO)[number];

/**
 * Un video de una landing (RF-42 a RF-54, RF-84, RF-85): lo que el Supervisor de video aprobó, con su guion, su
 * tratamiento, su cola de entrega y la composición con que se rindió. No se cambia: otra idea es otro video (RF-54). Lo
 * único que se le agrega, una vez, es la aprobación de una persona con sus finales.
 */
export interface FichaVideo {
  /** El de la tarea del trío. */
  readonly id: string;
  readonly landing: string;
  readonly version: number;
  /** La huella de la versión de la que salió: si la landing ya va en otra, el video está desactualizado (RF-48). */
  readonly huellaVersion: string;
  /** La huella del paquete que juzgó el Supervisor. */
  readonly huellaPaquete: string;
  readonly tratamiento: { readonly idea: string; readonly motivo: string; readonly descartadas: readonly { readonly idea: string; readonly motivo: string }[] };
  readonly guion: readonly { readonly texto: string; readonly hechos: readonly string[]; readonly pantalla: string | null }[];
  readonly cola: { readonly titulo: string; readonly descripcion: string; readonly segundoMiniatura: number };
  readonly composicion: unknown;
  readonly pedidoPor: string;
  readonly cuando: string;
  /** Quién lo aprobó y cuándo (y con ello, el guion: RF-85), o `null`. */
  readonly aprobado: { readonly por: string; readonly cuando: string } | null;
  readonly archivos: readonly { readonly nombre: ArchivoVideo; readonly peso: number }[];
}

export type NuevoVideo = Omit<FichaVideo, 'pedidoPor' | 'cuando' | 'aprobado' | 'archivos'> & {
  readonly archivos: readonly { readonly nombre: (typeof ARCHIVOS_BORRADOR)[number]; readonly bytes: Uint8Array }[];
};

export interface Videos {
  /** Lo guarda con sus borradores. El mismo id devuelve el que existe y no toca nada. */
  guarda(n: NuevoVideo, autor: string, cuando: string): Promise<FichaVideo>;
  /** Los del negocio, el más reciente primero. */
  lista(): Promise<readonly FichaVideo[]>;
  lee(id: string): Promise<FichaVideo | null>;
  archivo(id: string, nombre: ArchivoVideo): Promise<Uint8Array | null>;
  /** Una vez: la aprobación de una persona con los finales sin marca y su miniatura. */
  aprueba(id: string, finales: readonly { readonly nombre: (typeof ARCHIVOS_FINALES)[number]; readonly bytes: Uint8Array }[], autor: string, cuando: string): Promise<FichaVideo>;
}

export interface PuertoAlmacen {
  ficha(inquilino: string): Fichas;
  imagenes(inquilino: string): Imagenes;
  videos(inquilino: string): Videos;
  comentarios(inquilino: string): Comentarios;
  /** Los negocios de los que la persona es miembro. */
  negociosDe(usuario: string): Promise<readonly string[]>;
  accesos(inquilino: string): Accesos;
  revisiones(inquilino: string): Revisiones;
  lista(inquilino: string): Promise<readonly Landing[]>;
  lee(inquilino: string, id: string): Promise<Landing | null>;
  /** La crea con su versión 1. Con un `origen` ya registrado devuelve la que existe y no toca nada. */
  crea(n: NuevaLanding): Promise<Landing>;
  /** El historial de las landings de un negocio, con el contrato del editor (`ConflictoDeVersion` incluido). */
  versiones(inquilino: string): PuertoVersiones;
  /** Las secciones guardadas del negocio. Solo las de tipo guardable, con nombre. */
  biblioteca(inquilino: string): Biblioteca;
  aprobaciones(inquilino: string): Aprobaciones;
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
  agente: z.string().min(1).max(200).optional(),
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

export const HUELLA = /^[0-9a-f]{64}$/;

export const esquemaAprobacion = z.strictObject({
  landing: z.string().regex(UUID),
  version: numero,
  huella: z.string().regex(HUELLA),
  reglasHuella: z.string().nullable(),
  gates: z.number().int().min(1),
  autor: z.string().nullable(),
  cuando: z.string().min(1),
});

export const esquemaNuevaAprobacion = z.strictObject({
  version: numero, huella: z.string().regex(HUELLA), reglasHuella: z.string().max(200).nullable(), gates: z.number().int().min(1).max(200), autor: z.string().min(1), cuando: z.string().min(1),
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

export const esquemaPermiso = z.enum(PERMISOS);
const persona = z.string().min(1).max(200);
export const esquemaAcceso = z.strictObject({ usuario: persona, miembro: z.boolean(), laboratorio: z.boolean(), permisos: z.array(esquemaPermiso) });
export const esquemaMiembro = z.strictObject({ usuario: persona, rol: z.enum(['dueno', 'editor']), laboratorio: z.boolean(), permisos: z.array(esquemaPermiso) });
export const esquemaMovimientoDePermiso = z.strictObject({ usuario: persona, permiso: esquemaPermiso, accion: z.enum(['otorga', 'retira']), por: persona.nullable(), cuando: z.string().min(1) });

const esquemaHallazgo = z.strictObject({ regla: z.string().min(1), familia: z.string(), evidencia: z.string(), bloque: z.number().int().min(0).nullable(), escala: z.boolean() });
export const esquemaRevision = z.strictObject({
  version: numero, huella: z.string().regex(HUELLA).nullable(), reglasHuella: z.string().max(200).nullable(), veredicto: z.enum(['aprobado', 'rechazado']),
  gates: z.number().int().min(0).max(200), pasados: z.number().int().min(0).max(200), hallazgos: z.array(esquemaHallazgo).max(500), cuando: z.string().min(1),
});

export const textoDeComentario = z.string().trim().min(1).max(2000);
export const esquemaComentario = z.strictObject({
  id: z.string().regex(UUID), landing: z.string().regex(UUID), numero, bloque: z.number().int().min(0).max(99).nullable(), seccion: z.string().max(80).nullable(),
  texto: textoDeComentario, autor: persona.nullable(), agente: persona.nullable(), cuando: z.string().min(1),
  cerrado: z.strictObject({ por: persona, cuando: z.string().min(1) }).nullable(),
}).refine((c) => (c.autor === null) !== (c.agente === null), 'un comentario es de una persona o de un agente');
export const esquemaNuevoComentario = z.strictObject({
  numero, bloque: z.number().int().min(0).max(99).nullable(), seccion: z.string().max(80).nullable(), texto: textoDeComentario,
  autor: persona.nullable(), agente: persona.nullable(), cuando: z.string().min(1),
});

/** Una entrada de lo que la marca no usa: una palabra o frase, sin repetirse (sin importar mayúsculas). Hasta 100. */
export const esquemaNuncaUsa = z.array(z.string().trim().min(1).max(80)).max(100)
  .refine((l) => new Set(l.map((x) => x.toLocaleLowerCase('es'))).size === l.length, 'una palabra o frase repetida');
export const esquemaFicha = z.strictObject({ nuncaUsa: esquemaNuncaUsa, autor: persona.nullable(), cuando: z.string().min(1) });

export const HUELLA_IMAGEN = /^sha256:[0-9a-f]{64}$/;
const esquemaVariante = z.strictObject({ ancho: z.number().int().min(16).max(4000), alto: z.number().int().min(16).max(8000), peso: z.number().int().min(30).max(2_000_000) });
export const esquemaFichaImagen = z.strictObject({
  huella: z.string().regex(HUELLA_IMAGEN), formato: z.enum(['jpeg', 'png', 'webp']),
  ancho: z.number().int().min(16).max(4000), alto: z.number().int().min(16).max(8000),
  personas: z.enum(PERSONAS_EN_IMAGEN), subidaPor: persona, cuando: z.string().min(1),
  variantes: z.array(esquemaVariante).min(1).max(8),
});
export const esquemaNuevaImagen = z.strictObject({
  huella: z.string().regex(HUELLA_IMAGEN), formato: z.enum(['jpeg', 'png', 'webp']),
  ancho: z.number().int().min(16).max(4000), alto: z.number().int().min(16).max(8000),
  personas: z.enum(PERSONAS_EN_IMAGEN),
  variantes: z.array(esquemaVariante.extend({ bytes: z.instanceof(Uint8Array) })).min(1).max(8)
    .refine((vs) => vs.every((v) => v.bytes.length === v.peso), 'el peso de una variante no es el de sus bytes'),
});

export const ID_VIDEO = /^video-[a-z0-9-]{1,40}-v[0-9]{1,6}-[0-9a-f]{8}$/;
const textoCorto = (max: number) => z.string().trim().min(1).max(max);
export const esquemaFichaVideo = z.strictObject({
  id: z.string().regex(ID_VIDEO), landing: textoCorto(80), version: z.number().int().min(1),
  huellaVersion: z.string().regex(HUELLA_IMAGEN), huellaPaquete: z.string().regex(/^[0-9a-f]{64}$/),
  tratamiento: z.strictObject({ idea: textoCorto(600), motivo: textoCorto(200), descartadas: z.array(z.strictObject({ idea: textoCorto(300), motivo: textoCorto(300) })).max(5) }),
  guion: z.array(z.strictObject({ texto: textoCorto(200), hechos: z.array(z.string().max(130)).min(1).max(4), pantalla: z.string().max(120).nullable() })).min(1).max(8),
  cola: z.strictObject({ titulo: textoCorto(100), descripcion: z.string().max(1000), segundoMiniatura: z.number().min(0).max(30) }),
  composicion: z.unknown(),
  pedidoPor: persona, cuando: z.string().min(1),
  aprobado: z.strictObject({ por: persona, cuando: z.string().min(1) }).nullable(),
  archivos: z.array(z.strictObject({ nombre: z.enum(ARCHIVOS_VIDEO), peso: z.number().int().min(8).max(20_000_000) })).max(ARCHIVOS_VIDEO.length),
});
export const esquemaNuevoVideo = esquemaFichaVideo.omit({ pedidoPor: true, cuando: true, aprobado: true, archivos: true }).extend({
  archivos: z.array(z.strictObject({ nombre: z.enum(ARCHIVOS_BORRADOR), bytes: z.instanceof(Uint8Array) })).min(1).max(ARCHIVOS_BORRADOR.length)
    .refine((a) => new Set(a.map((x) => x.nombre)).size === a.length, 'un archivo repetido'),
});
export const esquemaFinales = z.array(z.strictObject({ nombre: z.enum(ARCHIVOS_FINALES), bytes: z.instanceof(Uint8Array) })).min(1).max(ARCHIVOS_FINALES.length)
  .refine((a) => new Set(a.map((x) => x.nombre)).size === a.length, 'un archivo repetido');

/** Lo que cada archivo tiene que ser por sus primeros bytes: un MP4 (`ftyp`), un PNG o un WAV. */
export function formatoDeArchivoVideo(nombre: string, b: Uint8Array): boolean {
  const ascii = (desde: number, n: number) => Buffer.from(b.subarray(desde, desde + n)).toString('latin1');
  if (nombre.endsWith('.mp4')) return ascii(4, 4) === 'ftyp';
  if (nombre.endsWith('.png')) return Buffer.from(b.subarray(0, 8)).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (nombre.endsWith('.wav')) return ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WAVE';
  return false;
}

export type { Movimiento, PuertoVersiones, Revision, Version };
