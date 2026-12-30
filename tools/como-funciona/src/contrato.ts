/**
 * La forma de los datos del departamento, antes que la lógica. Tres artefactos, uno por tipo de tarea:
 *
 *  - explorar → `hallazgos.json`: lo que un explorador sacó de su ángulo, afirmación por afirmación;
 *  - explicar → `explicacion.md` y `afirmaciones.json`: la explicación y las afirmaciones de las que depende;
 *  - criticar → `critica.json`: los hallazgos de arquitectura, cada uno con su evidencia.
 *
 * Toda afirmación lleva su etiqueta, y una **medida** lleva al menos una cita. Una cita es archivo, línea y el
 * literal que dice esa línea: el Supervisor la vuelve a leer en el repo y no le cree al motor.
 */
import { z } from 'zod';

export const TIPOS = ['explorar', 'explicar', 'criticar'] as const;
export type Tipo = (typeof TIPOS)[number];

/** Lo que cada tipo deja en su workspace, y nada más. */
export const ARCHIVOS: Readonly<Record<Tipo, readonly string[]>> = {
  explorar: ['hallazgos.json'],
  explicar: ['afirmaciones.json', 'explicacion.md'],
  criticar: ['critica.json'],
};

export const ETIQUETAS = ['medido', 'inferido', 'supuesto'] as const;
export const GRAVEDADES = ['estructural', 'preocupacion', 'observacion'] as const;
export const SECCIONES = ['pieza', 'flujo', 'frontera', 'no_obvio'] as const;

/** Un literal más corto que esto casa con cualquier línea (`}`, `return`): no prueba nada. */
export const LITERAL_MIN = 8;

const texto = z.string().trim().min(1);

export const esquemaCita = z.strictObject({
  archivo: texto.max(300).describe('ruta relativa a la raíz del repo, sin «..»'),
  linea: z.int().min(1).describe('número de línea, empezando en 1'),
  literal: z.string().min(LITERAL_MIN).max(160).regex(/^[^\n\r]*$/, 'una sola línea')
    .describe('un trozo de UNA sola línea, copiado tal cual de lo que devolvió Read, sin el número de línea'),
});

export const esquemaAfirmacion = z.strictObject({
  texto: texto.max(1200),
  etiqueta: z.enum(ETIQUETAS).describe('medido: lo leíste en el código; inferido: se sigue de lo leído; supuesto: no lo comprobaste'),
  citas: z.array(esquemaCita).max(6),
});

export const esquemaHallazgos = z.strictObject({
  angulo: texto.max(400),
  afirmaciones: z.array(esquemaAfirmacion.extend({ seccion: z.enum(SECCIONES) })).min(1).max(60),
  archivos_leidos: z.array(texto.max(300)).max(200),
  preguntas_abiertas: z.array(texto.max(600)).max(30),
});

export const esquemaExplicacion = z.strictObject({
  markdown: texto.max(40_000).describe('la explicación, en español, con sus secciones'),
  afirmaciones: z.array(esquemaAfirmacion).min(1).max(40).describe('las afirmaciones de las que depende la explicación'),
  preguntas_abiertas: z.array(texto.max(600)).max(30),
});

export const esquemaCritica = z.strictObject({
  sano: z.boolean().describe('true si no encontraste problemas de arquitectura'),
  hallazgos: z.array(z.strictObject({
    gravedad: z.enum(GRAVEDADES),
    titulo: texto.max(200),
    piezas: texto.max(600),
    hallazgo: texto.max(2000),
    costo: texto.max(1200),
    evidencia: z.array(esquemaCita).min(1).max(8),
  })).max(20),
});

export type Cita = z.output<typeof esquemaCita>;
export type Afirmacion = z.output<typeof esquemaAfirmacion>;
export type Hallazgos = z.output<typeof esquemaHallazgos>;
export type Explicacion = z.output<typeof esquemaExplicacion>;
export type Critica = z.output<typeof esquemaCritica>;

export const ESQUEMAS = { explorar: esquemaHallazgos, explicar: esquemaExplicacion, criticar: esquemaCritica } as const;

/**
 * El JSON Schema que se le pasa al agente para la salida estructurada. En draft-07 y sin `$schema`: `claude -p`
 * rechaza la cabecera del 2020-12 que zod pone por defecto («no schema with key or ref», corrida del 2026-12-30).
 */
export function esquemaJson(t: Tipo): Record<string, unknown> {
  const e = z.toJSONSchema(ESQUEMAS[t], { target: 'draft-7' }) as Record<string, unknown>;
  delete e.$schema;
  return e;
}

/** El tipo sale del prefijo del id de la tarea: el Supervisor lo lee de ahí, no del paquete. */
export const tipoDeTarea = (taskId: string): Tipo | null => TIPOS.find((t) => taskId.startsWith(`cf-${t}-`)) ?? null;

/** Las citas de un artefacto ya validado, sea del tipo que sea. */
export function citasDe(t: Tipo, dato: Hallazgos | Explicacion | Critica): Cita[] {
  if (t === 'criticar') return (dato as Critica).hallazgos.flatMap((h) => h.evidencia);
  return (dato as Hallazgos | Explicacion).afirmaciones.flatMap((a) => a.citas);
}
