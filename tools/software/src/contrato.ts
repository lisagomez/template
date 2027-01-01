/**
 * Lo que viaja en `contexto` de cada tarea del departamento, y lo que el Ejecutor devuelve. El Orquestador guarda el
 * contexto al crear la tarea: de ahí lee el Supervisor la base y el alcance, nunca del paquete.
 */
import { z } from 'zod';

export const TIPOS = ['implementar', 'integrar'] as const;
export type Tipo = (typeof TIPOS)[number];

export const esquemaContexto = z.looseObject({
  tipo: z.enum(TIPOS),
  clase: z.string().min(1),
  base: z.string().regex(/^[0-9a-f]{40}$/),
  alcance: z.array(z.string().regex(/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*\/$/)).min(1),
  notas: z.string().default(''),
  /** Una revisión de debilidades CWE: el Supervisor busca en todo el alcance. */
  revision: z.boolean().default(false),
  dependencias: z.record(z.string(), z.object({ estado: z.string(), worktree: z.string().nullable() })).optional(),
});
export type ContextoTarea = z.output<typeof esquemaContexto>;

/** Lo que el agente afirma al terminar. Viaja en el paquete y no cuenta: el Supervisor juzga el parche. */
export const esquemaSalida = z.strictObject({
  resumen: z.string().min(1).max(4000),
  archivos: z.array(z.string()).max(200),
  pruebas: z.array(z.string()).max(50),
  pendientes: z.array(z.string()).max(30),
  /**
   * Un sí o un no, y el porqué aparte. Medido el 2026-12-31: con un texto «vacío si no», el modelo devolvió `""` (dos
   * comillas) y la tarea escaló sin motivo.
   */
  necesita_persona: z.boolean(),
  por_que_persona: z.string().max(1000),
});
export type SalidaAgente = z.output<typeof esquemaSalida>;

/** El JSON Schema que recibe `claude --json-schema`. */
export const ESQUEMA_SALIDA_JSON = {
  type: 'object',
  additionalProperties: false,
  required: ['resumen', 'archivos', 'pruebas', 'pendientes', 'necesita_persona', 'por_que_persona'],
  properties: {
    resumen: { type: 'string', description: 'Qué cambiaste y por qué, en pocas líneas' },
    archivos: { type: 'array', items: { type: 'string' }, description: 'Las rutas que creaste, cambiaste o borraste' },
    pruebas: { type: 'array', items: { type: 'string' }, description: 'Las rutas de las pruebas que agregaste o cambiaste' },
    pendientes: { type: 'array', items: { type: 'string' }, description: 'Lo que no hiciste o queda abierto' },
    necesita_persona: { type: 'boolean', description: 'true solo si la tarea no se puede hacer sin una persona (una dependencia nueva, tocar la verificación, un falso positivo)' },
    por_que_persona: { type: 'string', description: 'Si necesita_persona es true, por qué; si no, una cadena vacía' },
  },
} as const;

/** El tipo de una tarea por su id: `sw-<tipo>-…`. */
export function tipoDeTarea(taskId: string): Tipo | null {
  const t = /^sw-([a-z]+)-/.exec(taskId)?.[1];
  return t && (TIPOS as readonly string[]).includes(t) ? (t as Tipo) : null;
}
