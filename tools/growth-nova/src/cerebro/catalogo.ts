/**
 * El catálogo cerrado de propuestas (PRP-025, fase 2): los diez tipos, sus umbrales y su prioridad, en un archivo
 * versionado (`catalogo/propuestas.json`) que se valida entero con zod estricto. Un tipo de más (subir el gasto, generar
 * un creativo, segmentar personas) o de menos no carga, y un umbral fuera de su rango tampoco.
 *
 * Los umbrales se miden en la fase 3 contra la verdad plantada y los fija el laboratorio: mientras valen null, su tipo
 * no se evalúa y la entrega lo nombra como sin calibrar. Ninguno se pone a ojo. La huella del catálogo va en cada
 * entrega y en cada propuesta: otro catálogo da otras propuestas, y `verifica` lo ve. Cambiarlo es CDC.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { huella } from '../comun/huella.js';

export const TIPOS_DE_PROPUESTA = [
  'corregir_medicion', 'bajar_gasto', 'cerrar_prueba_ab', 'renovar_anuncio', 'pausar_anuncio',
  'mover_presupuesto', 'mejorar_asistencia', 'medir_incrementalidad', 'lanzar_prueba_ab', 'seguir_midiendo',
] as const;
export type TipoDePropuesta = (typeof TIPOS_DE_PROPUESTA)[number];

/** Los que no se aprueban nunca: `renovar_anuncio` se vigila (el creativo nuevo lo hace la clínica) y `seguir_midiendo` espera. */
export const TIPOS_NO_APROBABLES: readonly TipoDePropuesta[] = ['renovar_anuncio', 'seguir_midiendo'];

const prob = z.number().gt(0).lt(1).nullable();
const sin = z.strictObject({});
const tipo = <T extends z.ZodType>(umbrales: T) => z.strictObject({ orden: z.number().int().min(1).max(TIPOS_DE_PROPUESTA.length), umbrales });

export const esquemaCatalogo = z.strictObject({
  version: z.string().regex(/^\d+\.\d+\.\d+(?:-[0-9a-z.-]+)?$/),
  _comentario: z.string().optional(),
  /**
   * El criterio con que el laboratorio fija los umbrales al ver la calibración (`evidencia/calibracion-cerebro.json`): de la
   * rejilla, el que más acierta sin que la banda del 90 % de las propuestas dañinas pase de este tope.
   */
  criterio: z.strictObject({ topeDeDaninas: z.number().gt(0).lt(1) }),
  /** Cuántas propuestas se pueden aprobar por entrega (pregunta 5): las demás que alcanzan esperan a la siguiente. */
  k: z.number().int().min(1).max(10),
  metodo: z.strictObject({
    /** Las semanas, hasta la última, con que se comparan anuncios y conjuntos. */
    ventanaSemanas: z.number().int().min(1).max(26),
    /** Las primeras y las últimas semanas de cada anuncio que se comparan para el cansancio. */
    semanasPorLado: z.number().int().min(1).max(8),
    /**
     * El nivel del rango con que el seguimiento juzga la regla de cada orden (fase 6): se sostiene o se refuta solo si el
     * rango entero queda de un lado del umbral. Lo fijó el laboratorio al ver `evidencia/seguimiento-cerebro.json`.
     */
    nivelDelSeguimiento: z.number().gt(0.5).lt(1),
  }),
  tipos: z.strictObject({
    corregir_medicion: tipo(sin),
    bajar_gasto: tipo(sin),
    cerrar_prueba_ab: tipo(sin),
    renovar_anuncio: tipo(z.strictObject({ frecuencia: z.number().gt(1).nullable(), probCaida: prob })),
    pausar_anuncio: tipo(z.strictObject({ probMejor: prob })),
    mover_presupuesto: tipo(z.strictObject({ probMejor: prob, diferencia: prob })),
    mejorar_asistencia: tipo(z.strictObject({ probBajoMeta: prob })),
    medir_incrementalidad: tipo(sin),
    lanzar_prueba_ab: tipo(z.strictObject({ probMejor: prob, diferencia: prob })),
    seguir_midiendo: tipo(sin),
  }),
}).superRefine((c, ctx) => {
  const ordenes = Object.values(c.tipos).map((t) => t.orden);
  if (new Set(ordenes).size !== ordenes.length) ctx.addIssue({ code: 'custom', path: ['tipos'], message: 'dos tipos con el mismo orden' });
});
export type Catalogo = z.output<typeof esquemaCatalogo>;

export function leeCatalogo(x: unknown): Catalogo {
  const r = esquemaCatalogo.safeParse(x);
  if (!r.success) throw new Error(`el catálogo de propuestas no es válido: ${r.error.issues.map((i) => `${i.path.join('.') || 'raíz'}: ${i.message}`).join('; ')}`);
  return r.data;
}

export const RUTA_CATALOGO = fileURLToPath(new URL('../../catalogo/propuestas.json', import.meta.url));

/** El catálogo del repo, validado. */
export function cargaCatalogo(ruta = RUTA_CATALOGO): Catalogo {
  return leeCatalogo(JSON.parse(readFileSync(ruta, 'utf8')));
}

/** La huella del catálogo ya leído, comentario incluido (cambiar el archivo es CDC): va en la entrega y en cada propuesta. */
export const huellaDelCatalogo = (c: Catalogo): string => huella(c);

/** El umbral de un tipo, o null si todavía no se fija. */
export function umbral(c: Catalogo, t: TipoDePropuesta, nombre: string): number | null {
  return (c.tipos[t].umbrales as Record<string, number | null>)[nombre] ?? null;
}

/** Los tipos con algún umbral sin valor: no se evalúan. */
export const sinCalibrar = (c: Catalogo): TipoDePropuesta[] =>
  TIPOS_DE_PROPUESTA.filter((t) => Object.values(c.tipos[t].umbrales as Record<string, number | null>).some((v) => v == null));

/** Otro catálogo con esos umbrales (para la calibración y las pruebas): se valida entero, como el del repo. */
export function conUmbrales(c: Catalogo, umbrales: Partial<Record<TipoDePropuesta, Record<string, number | null>>>, version = c.version): Catalogo {
  const tipos = Object.fromEntries(TIPOS_DE_PROPUESTA.map((t) => [t, { ...c.tipos[t], umbrales: { ...c.tipos[t].umbrales, ...umbrales[t] } }]));
  return leeCatalogo({ ...c, version, tipos });
}
