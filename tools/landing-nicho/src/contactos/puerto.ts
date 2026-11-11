/**
 * Los contactos que deja quien llena el formulario de una landing (PRP-014, fase 8, tras la firma de C3 y AISIA del
 * 2026-11-10). Dos mitades con permisos distintos, y un adaptador por lugar:
 *   · la **recepción**, del lado de internet: solo guarda un envío ya validado y no lee nada;
 *   · los **contactos** de un negocio, del lado del panel: listar, exportar (queda en la bitácora) y borrar a petición
 *     (deja una constancia sin datos personales).
 * La retención la aplica `purga`: un contacto se borra solo 12 meses después de su último envío.
 *
 * Los datos personales nunca salen de aquí hacia el modelo, los logs ni la analítica. La IP no se guarda.
 */
import { z } from 'zod';
import { CAMPOS_FORMULARIO } from '../contratos.js';

export const SLUG = /^[a-z0-9-]{1,64}$/;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;
export type Utm = Partial<Record<(typeof UTM)[number], string>>;

/** Lo firmado: el contacto se borra solo 12 meses después de su último envío. */
export const RETENCION_MESES = 12;
/** Lo firmado: el tope de envíos por landing en un día (hora de la base, UTC). Se ajusta con datos. */
export const TOPE_POR_LANDING_AL_DIA = 200;

export const LARGOS = { nombre: 120, correo: 254, telefono: 32, empresa: 160 } as const satisfies Record<(typeof CAMPOS_FORMULARIO)[number], number>;

const opcional = (max: number) => z.string().min(1).max(max).nullable();

export const esquemaDatos = z.strictObject({
  nombre: opcional(LARGOS.nombre), correo: opcional(LARGOS.correo), telefono: opcional(LARGOS.telefono), empresa: opcional(LARGOS.empresa),
});
export type Datos = z.output<typeof esquemaDatos>;

export const esquemaUtm = z.strictObject(Object.fromEntries(UTM.map((k) => [k, z.string().min(1).max(200).optional()])) as Record<(typeof UTM)[number], z.ZodOptional<z.ZodString>>);

/** Un envío que ya pasó el formulario (campos declarados, casilla marcada, campo trampa vacío) y se guarda. */
export const esquemaEnvio = z.strictObject({
  inquilino: z.string().regex(SLUG),
  landing: z.string().regex(UUID),
  version: z.number().int().min(1),
  datos: esquemaDatos,
  /** Junta los envíos repetidos de la misma persona: `correo:<en minúsculas>` o `telefono:<solo dígitos>`. */
  clave: z.string().regex(/^(correo|telefono):\S{3,254}$/),
  utm: esquemaUtm,
  /** La versión del aviso de privacidad que aceptó la persona al marcar la casilla. */
  aviso: z.string().min(1).max(120),
  finalidad: z.string().min(1).max(200),
  /** En archivo queda tal cual; en la base la hora la pone la base. */
  cuando: z.string().min(1),
});
export type Envio = z.output<typeof esquemaEnvio>;

export const esquemaEnvioDeContacto = z.strictObject({
  landing: z.string().regex(UUID), version: z.number().int().min(1), utm: esquemaUtm,
  aviso: z.string(), finalidad: z.string(), cuando: z.string(),
});
export type EnvioDeContacto = z.output<typeof esquemaEnvioDeContacto>;

export const esquemaContacto = z.strictObject({
  id: z.string().regex(UUID),
  inquilino: z.string().regex(SLUG),
  nombre: z.string().nullable(), correo: z.string().nullable(), telefono: z.string().nullable(), empresa: z.string().nullable(),
  creado: z.string(),
  ultimoEnvio: z.string(),
  /** Cada envío con su consentimiento, del primero al último. */
  envios: z.array(esquemaEnvioDeContacto).min(1),
});
export type Contacto = z.output<typeof esquemaContacto>;

/** Lo que se hizo con los contactos, sin datos personales: quién, cuándo y cuántos. */
export const esquemaEntrada = z.strictObject({
  accion: z.enum(['exporta', 'borra', 'purga']),
  cuantos: z.number().int().min(0),
  /** `null` cuando lo hizo la retención (nadie). En la base es `auth.uid()`. */
  autor: z.string().nullable(),
  cuando: z.string(),
});
export type EntradaBitacora = z.output<typeof esquemaEntrada>;

export type Recibido = 'guardado' | 'tope';

/** Del lado de internet. Solo guarda: ni una lectura vuelve por aquí. */
export interface Recepcion {
  /** `tope` si la landing ya recibió `TOPE_POR_LANDING_AL_DIA` envíos hoy: no se guarda. */
  recibe(e: Envio): Promise<Recibido>;
}

/** Del lado del panel, por negocio. */
export interface Contactos {
  /** Del último envío al primero. */
  lista(): Promise<readonly Contacto[]>;
  /** Lo mismo que `lista`, y queda en la bitácora: quién exportó y cuántos. */
  exporta(autor: string): Promise<readonly Contacto[]>;
  /** Quita el contacto, sus envíos y sus consentimientos, y deja la constancia del borrado. `false` si no existía. */
  borra(id: string, autor: string): Promise<boolean>;
  /** De la más reciente a la más vieja. */
  bitacora(): Promise<readonly EntradaBitacora[]>;
}

export type CodigoContactos = 'no-existe' | 'invalido' | 'sin-permiso' | 'gate-cerrado' | 'base';

export class ErrorContactos extends Error {
  constructor(readonly codigo: CodigoContactos, mensaje: string) {
    super(mensaje);
  }
}

/** La fecha antes de la cual un último envío ya venció. */
export function vencimiento(ahora: Date): Date {
  const d = new Date(ahora.getTime());
  d.setUTCMonth(d.getUTCMonth() - RETENCION_MESES);
  return d;
}
