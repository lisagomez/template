/**
 * El sello de la regla (lazo `l-regla-antes`): la huella de `src/regla.ts` se publica antes del
 * primer clip y se comprueba al revelar. La regla que se aplica es la que se carga de ese mismo
 * archivo, tras comprobar su huella: no hay otra copia que pueda decidir.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { z } from 'zod';
import type { aplicaRegla, calificacionDe } from './regla.js';

export const RUTA_REGLA = fileURLToPath(new URL('../src/regla.ts', import.meta.url));
export const RUTA_SELLO = fileURLToPath(new URL('../config/sello-regla.json', import.meta.url));

const sello = z.strictObject({
  archivo: z.literal('src/regla.ts'),
  huella: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  version: z.string().min(1),
  sellada: z.string().min(1),
  nota: z.string().optional(),
});
export type Sello = z.infer<typeof sello>;

export const huellaDeArchivo = (ruta: string) => `sha256:${createHash('sha256').update(readFileSync(ruta)).digest('hex')}`;

export const leeSello = (ruta = RUTA_SELLO): Sello => sello.parse(JSON.parse(readFileSync(ruta, 'utf8')));

export class ReglaAlterada extends Error {
  override readonly name = 'ReglaAlterada';
}

export interface ReglaSellada {
  readonly huella: string;
  readonly aplicaRegla: typeof aplicaRegla;
  readonly calificacionDe: typeof calificacionDe;
}

/** Carga la regla solo si su huella es la sellada. Lo que no coincide no decide nada. */
export async function cargaReglaSellada(huellaSellada: string, ruta = RUTA_REGLA): Promise<ReglaSellada> {
  const actual = huellaDeArchivo(ruta);
  if (actual !== huellaSellada) throw new ReglaAlterada(`la regla no es la sellada: ${actual} ≠ ${huellaSellada}`);
  const m = (await import(`${pathToFileURL(ruta).href}?h=${actual.slice(7, 19)}`)) as ReglaSellada;
  return { huella: actual, aplicaRegla: m.aplicaRegla, calificacionDe: m.calificacionDe };
}
