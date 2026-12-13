/**
 * El plazo de retención de un lote (D-3) después de cargarlo (PRP-024, fase 7): la prórroga que pide el cliente por
 * escrito y el aviso de los lotes vencidos o por vencer. Sin base ni reloj propio: el CLI pasa `ahora`.
 *
 * Una prórroga solo alarga, y solo antes del vencimiento: un lote vencido ya tocaba borrarlo, y alargarlo después
 * legitimaría el retraso. Acortar es borrar antes del plazo, con su constancia (`anuncios-borra --motivo peticion`).
 */
import type { TipoDeLote } from './lotes.js';

export const DIA_MS = 86_400_000;

/**
 * D-3 de la AISIA de datos reales (decidida por el laboratorio el 2026-12-12): un lote vive como mucho 90 días desde su
 * carga, prórrogas incluidas. La carga y la prórroga lo exigen, y la base también (`gn_lotes_plazo_maximo`). Pasar de
 * ahí no es una prórroga más: reabre la AISIA.
 */
export const PLAZO_MAXIMO_DIAS = 90;

/** Si un vencimiento pasa del máximo de D-3, contado desde la carga. */
export function pasaDelMaximo(cargadoEn: string, venceEn: string): boolean {
  return Date.parse(venceEn) > Date.parse(cargadoEn) + PLAZO_MAXIMO_DIAS * DIA_MS;
}

export interface Vencimiento { readonly lote: string; readonly tipo: TipoDeLote; readonly venceEn: string }
export interface Aviso extends Vencimiento {
  /** Los días que lleva vencido, o los que le faltan para vencer. */
  readonly dias: number;
}

/** Lo que queda de una prórroga: las dos fechas y la huella de la petición escrita, sin su contenido. */
export interface Prorroga {
  readonly lote: string;
  readonly venceAntes: string;
  readonly venceDespues: string;
  readonly huellaPeticion: string;
  readonly persona: string;
  readonly confirmadaPor: string;
  readonly en: string;
}

/** El vencimiento nuevo tras una prórroga de `dias` días. `null` si el lote ya venció: tocaba borrarlo, no alargarlo. */
export function prorrogado(venceEn: string, dias: number, ahora: Date): string | null {
  if (!Number.isInteger(dias) || dias < 1) throw new RangeError('la prórroga es un número entero de días, mayor que 0');
  const antes = Date.parse(venceEn);
  if (antes <= ahora.getTime()) return null;
  return new Date(antes + dias * DIA_MS).toISOString();
}

/** Los lotes vivos que ya vencieron y los que vencen dentro de `dias` días, cada uno con sus días de más o de menos. */
export function clasificaVencimientos(lotes: readonly Vencimiento[], ahora: Date, dias: number): { vencidos: Aviso[]; porVencer: Aviso[] } {
  const t = ahora.getTime();
  const vencidos: Aviso[] = [];
  const porVencer: Aviso[] = [];
  for (const l of lotes) {
    const v = Date.parse(l.venceEn);
    if (v <= t) vencidos.push({ ...l, dias: Math.floor((t - v) / DIA_MS) });
    else if (v <= t + dias * DIA_MS) porVencer.push({ ...l, dias: Math.ceil((v - t) / DIA_MS) });
  }
  return { vencidos, porVencer };
}
