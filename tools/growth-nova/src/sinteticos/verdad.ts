/**
 * La VERDAD PLANTADA de la pyme sintética «Tostadora Bruma». Solo la leen el generador (para producir lo observable)
 * y la calibración del laboratorio (para medir contra ella). El núcleo de growth-nova nunca la importa: lo vigila
 * `pruebas/estructura.ts` leyendo los imports (lazo L2). Este archivo no importa nada: es otro camino, constante.
 *
 * Nada aquí es de una empresa real. Los parámetros están elegidos para que haya un mejor canal claro (las muestras en
 * cafeterías), un canal caro y malo (la pauta), dolores que la dueña dice en su guion y una falla en la cadena que
 * solo un pre-mortem destapa: el revendedor de restaurantes se va en el mes 8 de la proyección.
 */

export interface CanalPlantado {
  readonly nombre: string;
  /** Interesados por cada mil pesos invertidos (tasa de Poisson). */
  readonly leadsPorMil: number;
  /** Probabilidad de que un interesado compre. */
  readonly conversion: number;
  /** Lo que la dueña invirtió en los 90 días observados, en centavos. */
  readonly gasto90dCentavos: number;
}

export interface DolorPlantado {
  readonly id: string;
  /** Una frase que el guion o las reuniones contienen tal cual. */
  readonly frase: string;
  readonly quien: string;
}

export const VERDAD = {
  semilla: 20261129,
  inquilino: 'agencia-lumbre',
  cliente: 'tostadora-bruma',
  canales: {
    muestras: { nombre: 'Visitas con muestra a cafeterías', leadsPorMil: 2.4, conversion: 0.3, gasto90dCentavos: 1_800_000 },
    referidos: { nombre: 'Referidos de clientes', leadsPorMil: 1.1, conversion: 0.35, gasto90dCentavos: 900_000 },
    pauta: { nombre: 'Pauta en redes', leadsPorMil: 3.0, conversion: 0.06, gasto90dCentavos: 2_400_000 },
    ferias: { nombre: 'Ferias de café', leadsPorMil: 1.6, conversion: 0.15, gasto90dCentavos: 1_200_000 },
  } satisfies Record<string, CanalPlantado>,
  /** θ = leadsPorMil × conversion: muestras 0.72, referidos 0.385, ferias 0.24, pauta 0.18 clientes por mil pesos. */
  mejorCanal: 'muestras',
  /** Bajas mensuales por segmento (probabilidad de que un cliente activo se vaya en un mes). */
  churn: { CAF: 0.03, SUS: 0.09 },
  /** Clientes activos al corte, por segmento (los observa el generador). */
  activos: { CAF: 18, SUS: 140, RES: 90 },
  ticketMensualCentavos: { CAF: 680_000, SUS: 39_000, RES: 175_000 },
  dolores: [
    { id: 'P1', frase: 'las cafeterías se quedan sin grano a media semana', quien: 'cafetería cliente' },
    { id: 'P2', frase: 'tardamos en entregar las suscripciones', quien: 'suscriptor' },
    { id: 'P3', frase: 'no tenemos control de cuánto nos deja cada cliente', quien: 'la dueña' },
    { id: 'P4', frase: 'batallamos con la molienda en cada cafetería', quien: 'cafetería cliente' },
  ] satisfies readonly DolorPlantado[],
  /** La falla de la cadena: el revendedor (aliado vertical de restaurantes) se va en el mes 8 después del corte. */
  falla: { tipo: 'sale-aliado', parte: 'A1', nombre: 'Distribuidora Altiplano', mesesDespuesDelCorte: 8 },
  corte: '2026-10',
} as const;

export type Verdad = typeof VERDAD;

/** El sello de la verdad: su forma canónica, para que el reporte de calibración diga contra QUÉ midió. */
export function textoSellado(): string {
  const orden = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(orden);
    if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, orden((v as Record<string, unknown>)[k])]));
    return v;
  };
  return JSON.stringify(orden(VERDAD));
}
