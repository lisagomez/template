/**
 * Revelar (RF-31, RF-32). En este orden, y ninguno se salta:
 *  1. La completitud se mide contra los códigos del PAQUETE, sin abrir la correspondencia: N clips por
 *     5 respuestas (4 criterios de 1 a 5 y el sí o no). Si falta una, no se revela nada y se dice cuál.
 *  2. La huella de la correspondencia tiene que ser la sellada al empaquetar.
 *  3. Solo entonces se une código → motor, y la calificación de cada motor es el promedio de los cuatro
 *     criterios sobre todos sus clips, con la regla sellada (`calificacionDe`).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CABECERA, CORRESPONDENCIA, PLANTILLA, correspondencia, type Correspondencia } from './ciego.js';
import { sha256Archivo } from './medios.js';
import type { CalificacionClip } from './regla.js';
import type { ReglaSellada } from './sello.js';

export interface Respuesta extends CalificacionClip { readonly codigo: string; readonly escena: string; readonly formato: string; readonly publicaria: boolean; readonly marcaDeAgua: boolean }

export class Incompleta extends Error {
  override readonly name = 'Incompleta';
  readonly faltan: readonly string[];
  constructor(faltan: readonly string[]) {
    super(`RF-31: faltan ${faltan.length} respuestas; no se revela la correspondencia`);
    this.faltan = faltan;
  }
}

export class CorrespondenciaAlterada extends Error {
  override readonly name = 'CorrespondenciaAlterada';
}

const entero = (s: string | undefined) => (s && /^[1-5]$/.test(s.trim()) ? Number(s.trim()) : null);
const siNo = (s: string | undefined) => { const t = (s ?? '').trim().toLowerCase(); return t === 'sí' || t === 'si' ? true : t === 'no' ? false : null; };

/** Los códigos que hay en el paquete, de los nombres de sus clips: la lista contra la que se mide la completitud. */
export const codigosDelPaquete = (paquete: string): string[] => readdirSync(paquete, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .flatMap((e) => readdirSync(join(paquete, e.name)).filter((a) => a.endsWith('.mp4')).map((a) => a.slice(0, -4)))
  .sort();

/** RF-29, RF-30, RF-31: lee la plantilla llena. Lanza `Incompleta` con la lista de lo que falta. */
export function leeCalificaciones(paquete: string, rutaPlantilla = join(paquete, PLANTILLA)): Respuesta[] {
  const [cab, ...lineas] = readFileSync(rutaPlantilla, 'utf8').split('\n').filter((l) => l.trim() !== '');
  if (cab?.split(',').map((c) => c.trim()).join(',') !== CABECERA.join(',')) throw new Error('la plantilla no tiene la cabecera de la prueba: no se cambia');
  const por = new Map<string, string[]>();
  for (const l of lineas) { const c = l.split(','); por.set((c[3] ?? '').trim(), c); }
  const faltan: string[] = [];
  const salida: Respuesta[] = [];
  for (const k of codigosDelPaquete(paquete)) {
    const c = por.get(k);
    const v = { fidelidad: entero(c?.[4]), coherencia: entero(c?.[5]), sin_deformaciones: entero(c?.[6]), calidad: entero(c?.[7]), publicaria: siNo(c?.[8]) };
    const huecos = Object.entries(v).filter(([, x]) => x === null).map(([n]) => n);
    if (!c || huecos.length) { faltan.push(`${k}: ${c ? huecos.join(', ') : 'sin fila'}`); continue; }
    salida.push({ codigo: k, escena: c[0]!.trim(), formato: c[1]!.trim(), fidelidad: v.fidelidad!, coherencia: v.coherencia!, sin_deformaciones: v.sin_deformaciones!, calidad: v.calidad!, publicaria: v.publicaria!, marcaDeAgua: siNo(c[9]) === true });
  }
  if (faltan.length) throw new Incompleta(faltan);
  return salida;
}

export interface Revelado {
  readonly correspondencia: Correspondencia;
  readonly porMotor: ReadonlyMap<string, { readonly calificacion: number | null; readonly clips: number; readonly publicaria: number }>;
  readonly noCiegas: readonly string[];
}

/** Revela solo con todo calificado y la correspondencia intacta. */
export async function revela(paquete: string, sellado: string, huellaSellada: string, regla: ReglaSellada): Promise<Revelado> {
  const respuestas = leeCalificaciones(paquete); // lanza Incompleta antes de tocar la correspondencia
  const ruta = join(sellado, CORRESPONDENCIA);
  const actual = await sha256Archivo(ruta);
  if (actual !== huellaSellada) throw new CorrespondenciaAlterada(`la correspondencia no es la sellada: ${actual} ≠ ${huellaSellada}`);
  const c = correspondencia.parse(JSON.parse(readFileSync(ruta, 'utf8')));
  const motorDe = new Map(c.entradas.map((e) => [e.codigo, e.toma.motor]));
  const motores = [...new Set(c.entradas.map((e) => e.toma.motor))].sort();
  const porMotor = new Map(motores.map((m) => {
    const suyas = respuestas.filter((r) => motorDe.get(r.codigo) === m);
    return [m, { calificacion: regla.calificacionDe(suyas), clips: suyas.length, publicaria: suyas.filter((r) => r.publicaria).length }];
  }));
  const noCiegas = [...new Set(respuestas.filter((r) => r.marcaDeAgua).map((r) => `${r.escena}-${r.formato}`))].sort();
  return { correspondencia: c, porMotor, noCiegas };
}
