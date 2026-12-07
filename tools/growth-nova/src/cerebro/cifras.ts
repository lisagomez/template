/**
 * Las cifras de las propuestas (PRP-025, fase 2): cada número que entra a un texto se escribe aquí y queda anotado con el
 * valor exacto que se escribió, como en la estrategia (`Cifras` de `estrategia.ts`). El supervisor re-ejecuta la
 * propuesta desde las lecturas, toma estos valores y exige que cada cifra del texto entregado sea uno de ellos
 * (`verificaNarracion` del kernel): una cifra inventada o retocada no pasa.
 *
 * La seguridad se dice de modo que se lea bien: con M simulaciones la resolución es 1/M, así que nunca sale «100 %» ni
 * «0 %». Si ninguna simulación contradice, «más de 99.9 %»; si ninguna la sostiene, «menos de 0.1 %». Se trunca, no se
 * redondea: 99.96 % se escribe 99.9 %, nunca 100 %.
 */
import type { ValorVerificado } from '../../../crecimiento-demostrado/dist/index.js';

const formato = (x: number, decimales: number) => x.toLocaleString('es-MX', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

export class Cifras {
  readonly permitidos: ValorVerificado[] = [];

  private anota(etiqueta: string, clase: ValorVerificado['clase'], num: number, den: number): void {
    this.permitidos.push({ etiqueta, clase, num: BigInt(num), den: BigInt(den) });
  }

  /** Pesos enteros: «$1,234». */
  pesos(etiqueta: string, x: number): string {
    const n = Math.round(x);
    this.anota(etiqueta, 'pesos', n, 1);
    return `$${formato(n, 0)}`;
  }

  /** Una cantidad con sus decimales: «3.5», «12». */
  numero(etiqueta: string, x: number, decimales = 0): string {
    const den = 10 ** decimales;
    this.anota(etiqueta, 'cantidad', Math.round(x * den), den);
    return formato(Math.round(x * den) / den, decimales);
  }

  /** Una proporción como porcentaje: «12 %», «3.4 %». */
  porcentaje(etiqueta: string, p: number, decimales = 0): string {
    const den = 100 * 10 ** decimales;
    const n = Math.round(p * den);
    this.anota(etiqueta, 'proporcion', n, den);
    return `${formato((n * 100) / den, decimales)} %`;
  }

  /** La seguridad de una afirmación, sin «100 %» ni «0 %». */
  seguridad(etiqueta: string, p: number): string {
    if (!(p >= 0 && p <= 1)) throw new RangeError('una probabilidad va de 0 a 1');
    // El 1e-9 absorbe el error de 3892 / 4000 × 1000 en doble precisión; truncar nunca dice más de lo que hay.
    const milesimas = Math.min(999, Math.floor(p * 1000 + 1e-9));
    if (p >= 1) return `más de ${this.porcentajeExacto(etiqueta, 999)}`;
    if (milesimas <= 0) return `menos de ${this.porcentajeExacto(etiqueta, 1)}`;
    return this.porcentajeExacto(etiqueta, milesimas);
  }

  private porcentajeExacto(etiqueta: string, milesimas: number): string {
    this.anota(etiqueta, 'proporcion', milesimas, 1000);
    return `${formato(milesimas / 10, 1)} %`;
  }
}

/** La seguridad de una afirmación: la probabilidad, de cuántas simulaciones sale y cómo se lee. */
export interface Seguridad {
  readonly afirmacion: string;
  readonly probabilidad: number;
  readonly muestras: number;
  readonly texto: string;
}

export function seguridadDe(c: Cifras, afirmacion: string, p: number, muestras: number): Seguridad {
  return { afirmacion, probabilidad: p, muestras, texto: `${afirmacion}: ${c.seguridad(`seguridad de ${afirmacion}`, p)}` };
}
