/**
 * Lo que el conductor encarga, escrito ANTES de encargarlo. Es la referencia del Supervisor: la lee
 * de su lado, nunca del paquete del Ejecutor. Si el registro de un intento dice otra toma u otra
 * lista, el Supervisor lo caza.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { z } from 'zod';
import { toma } from './tipos.js';

export const encargo = z.object({
  task_id: z.string().min(1),
  departamento: z.string().min(1),
  toma: toma.nullable(),
  lista: z.object({ dir: z.string().min(1), huella: z.string().regex(/^[0-9a-f]{64}$/) }).nullable(),
  cuando: z.string(),
});
export type Encargo = z.infer<typeof encargo>;

export function anotaEncargo(ruta: string, e: Encargo): void {
  mkdirSync(dirname(ruta), { recursive: true });
  appendFileSync(ruta, `${JSON.stringify(encargo.parse(e))}\n`);
}

export function leeEncargos(ruta: string): Map<string, Encargo> {
  const m = new Map<string, Encargo>();
  if (!existsSync(ruta)) return m;
  for (const l of readFileSync(ruta, 'utf8').split('\n').filter(Boolean)) {
    const e = encargo.parse(JSON.parse(l));
    m.set(e.task_id, e);
  }
  return m;
}
