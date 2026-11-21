/**
 * El vocabulario del banco (spec 018). Todo lo que cruza un archivo se valida con Zod al leerlo: un
 * registro mal formado no se suma, se rechaza.
 */
import { z } from 'zod';

/** RF-4 y RF-5: lo que se pide a los tres motores. Lo que cada uno entrega se mide aparte. */
export const FORMATOS = { h: { ancho: 1280, alto: 720 }, v: { ancho: 720, alto: 1280 } } as const;
export type Formato = keyof typeof FORMATOS;
export const DURACION_S = 5;
/** RF-16: fallido si la duración se aparta más del 10 % de la pedida. */
export const TOLERANCIA_DURACION = 0.1;
export const INTENTOS_POR_TOMA = 2; // RF-17: un solo reintento

export const formato = z.enum(['h', 'v']);
export const idEscena = z.string().regex(/^e(0[1-9]|10)$/, 'escena: e01 a e10');
export const idMotor = z.string().regex(/^[a-z][a-z0-9.-]{1,40}$/);

/**
 * De dónde sale un costo. Solo `cobrado` es lo que se cobró de verdad: lo demás es una cifra con su
 * apellido, y el informe no la presenta como cobrada (RF-15, «lo cobrado, no la tarifa»).
 */
export const ORIGENES = ['cobrado', 'prorrateo_de_lo_cobrado', 'registro_pasarela', 'tarifa', 'estimado'] as const;
export const origenCosto = z.enum(ORIGENES);
export type OrigenCosto = z.infer<typeof origenCosto>;

/** Un costo es un número con su origen, o desconocido. Nunca cero por falta de dato (RF-15). */
export const costo = z.object({ usd: z.number().nonnegative().nullable(), origen: origenCosto.nullable(), ref: z.string().nullable() })
  .refine((c) => (c.usd === null) === (c.origen === null), 'un costo desconocido no tiene origen, y uno conocido lo tiene');
export type Costo = z.infer<typeof costo>;
export const DESCONOCIDO: Costo = { usd: null, origen: null, ref: null };

/** La toma que se encarga: una escena, un formato, un motor. */
export const toma = z.object({ escena: idEscena, formato, motor: idMotor });
export type Toma = z.infer<typeof toma>;
export const claveToma = (t: Toma) => `${t.escena}-${t.formato}-${t.motor}`;

export const SALIDAS = ['clip', 'error', 'sin_salida'] as const;

/**
 * Un intento de una toma (RF-11, RF-13, RF-14, RF-16). Lo escribe el motor del Ejecutor ANTES de
 * devolver el resultado: si el proceso muere después, el intento ya quedó. El `task_id` del trío es
 * el hilo: el mismo id está en el libro de gasto, en la traza y en la correspondencia sellada.
 */
export const intento = z.object({
  task_id: z.string().min(1),
  intento: z.number().int().min(1).max(INTENTOS_POR_TOMA),
  toma,
  semilla: z.number().int().nonnegative(),
  parametros: z.record(z.string(), z.unknown()),
  fotograma_sha256: z.string().regex(/^sha256:[0-9a-f]{64}$/).nullable(),
  sin_fotograma_clave: z.boolean(),
  inicio: z.string(),
  fin: z.string(),
  salida: z.enum(SALIDAS),
  motivo: z.string().nullable(),
  medido: z.object({ duracion_s: z.number().nullable(), ancho: z.number().int().nullable(), alto: z.number().int().nullable(), fps: z.number().nullable(), audio: z.boolean().nullable() }),
  gpu_segundos: z.number().nonnegative().nullable(),
  vram_max_mb: z.number().nonnegative().nullable(),
  espera_s: z.number().nonnegative().nullable(),
  costo,
  ref_origen: z.string().nullable(),
  sha256_origen: z.string().regex(/^sha256:[0-9a-f]{64}$/).nullable(),
  sha256_local: z.string().regex(/^sha256:[0-9a-f]{64}$/).nullable(),
  archivo: z.string().nullable(),
});
export type Intento = z.infer<typeof intento>;

/**
 * El juicio del Supervisor sobre un intento, tal como lo cuenta la traza del trío, y la demora del salto
 * A2A: desde que el Orquestador envió la tarea hasta que el motor del Ejecutor empezó. Va aparte de los
 * segundos de GPU (RF-13, medidos en el pod) y de la espera de la referencia (RF-14, medida en el Ejecutor).
 */
export const juicio = z.object({
  task_id: z.string().min(1), intento: z.number().int().min(1), valido: z.boolean(), hallazgos: z.array(z.string()),
  enviada: z.string().nullable(), demora_a2a_ms: z.number().nullable(),
});
export type Juicio = z.infer<typeof juicio>;

/** Lo que el Orquestador cerró para una toma: válida, fallida tras su reintento, o detenida por el tope. */
export const CIERRES = ['valida', 'fallida', 'tope'] as const;
export const cierre = z.object({ task_id: z.string().min(1), toma, cierre: z.enum(CIERRES), motivo: z.string().nullable() });
export type Cierre = z.infer<typeof cierre>;

export const sha256 = (hex: string) => `sha256:${hex}`;
