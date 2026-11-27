/**
 * La lista del gate 2 (RF-3): las escenas aprobadas y sus fotogramas, en un directorio del volumen
 * del trío. Su huella (la del Supervisor: rutas y bytes) es lo que el laboratorio aprueba; ningún
 * clip sale hacia un motor si la lista que se le pasa no tiene, hoy, esa misma huella.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { huellaDe } from '../../trio/dist/index.js';
import { costo, formato, idEscena, type Toma } from './tipos.js';

export const MANIFIESTO = 'lista.json';
export const ESCENAS = 'escenas.json';
export const DIR_FOTOGRAMAS = 'fotogramas';

const fotograma = z.object({
  escena: idEscena,
  formato,
  archivo: z.string().regex(/^fotogramas\/e(0[1-9]|10)-[hv]\.png$/),
  sha256: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  ancho: z.number().int(),
  alto: z.number().int(),
  ref_origen: z.string().nullable(),
  costo,
  /** La semilla con que se pidió (RF-10: repetible). Las listas anteriores al 2026-11-26 no la traen. */
  semilla: z.number().int().optional(),
});

export const manifiestoLista = z.object({ modelo: z.string().min(1), escenas_sha256: z.string().regex(/^sha256:[0-9a-f]{64}$/), fotogramas: z.array(fotograma) });
export type ManifiestoLista = z.infer<typeof manifiestoLista>;

export const leeLista = (dir: string): ManifiestoLista => manifiestoLista.parse(JSON.parse(readFileSync(join(dir, MANIFIESTO), 'utf8')));

export class ListaNoAprobada extends Error {
  override readonly name = 'ListaNoAprobada';
}

/** RF-3: la lista que se usa es, byte a byte, la aprobada. Si no, no sale ninguna escena. */
export function exigeLista(dir: string, huella: string): ManifiestoLista {
  if (!existsSync(join(dir, MANIFIESTO))) throw new ListaNoAprobada(`no hay lista en ${dir}`);
  const actual = huellaDe(dir);
  if (actual !== huella) throw new ListaNoAprobada(`la lista cambió después de aprobarse (${actual.slice(0, 12)}… ≠ ${huella.slice(0, 12)}…): no sale ninguna escena`);
  return leeLista(dir);
}

/** El fotograma de una toma en la lista aprobada. */
export function fotogramaDe(dir: string, m: ManifiestoLista, t: Pick<Toma, 'escena' | 'formato'>): { ruta: string; sha256: string } {
  const f = m.fotogramas.find((x) => x.escena === t.escena && x.formato === t.formato);
  if (!f) throw new ListaNoAprobada(`la lista aprobada no trae fotograma para ${t.escena}-${t.formato}`);
  return { ruta: join(dir, f.archivo), sha256: f.sha256 };
}
