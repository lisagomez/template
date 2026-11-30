/**
 * Un HECHO normalizado: fuente → hecho → huella. Lo que una pieza afirma sobre el inquilino, con la ruta y la huella de
 * lo que leyó. Sin procedencia no hay hecho: `exigeProcedencia` hace fallar a quien lo intente (lazo L4).
 */
import { huella } from '../comun/huella.js';

export type PiezaDeHecho = 'inventario' | 'asesor-ventas' | 'crecimiento' | 'oraculo' | 'entrevista' | 'kernel' | 'finanzas' | 'estratega' | 'reglas';

export type ValorHecho =
  | { readonly tipo: 'centavos'; readonly v: number }
  | { readonly tipo: 'cantidad'; readonly v: number }
  | { readonly tipo: 'proporcion'; readonly num: number; readonly den: number }
  | { readonly tipo: 'texto'; readonly v: string };

export interface Fuente { readonly ruta: string; readonly huella: string; readonly cita?: string }

export interface Hecho {
  readonly id: string;
  readonly inquilino: string;
  readonly pieza: PiezaDeHecho;
  /** Qué afirma, en una línea. Es también la etiqueta con la que el narrador lo puede citar. */
  readonly afirma: string;
  readonly valor: ValorHecho | null;
  readonly fuente: Fuente;
  readonly huella: string;
}

export class HechoSinProcedencia extends Error {
  constructor(afirma: string) {
    super(`sin cita no hay hecho: «${afirma}» no trae ruta y huella de su fuente`);
    this.name = 'HechoSinProcedencia';
  }
}

const HUELLA = /^(sha256:[0-9a-f]{64}|snap:[0-9a-f]{32}|hecho:[0-9a-f]{32})$/;

/** Valida la procedencia: ruta no vacía y huella con forma de huella. */
export function exigeProcedencia(f: Fuente | null | undefined, afirma: string): Fuente {
  if (!f || !f.ruta || !HUELLA.test(f.huella)) throw new HechoSinProcedencia(afirma);
  return f;
}

export function hecho(inquilino: string, pieza: PiezaDeHecho, idLocal: string, afirma: string, valor: ValorHecho | null, fuente: Fuente | null): Hecho {
  const f = exigeProcedencia(fuente, afirma);
  const h = huella({ inquilino, pieza, afirma, valor, fuente: f });
  return { id: `${pieza}:${idLocal}`, inquilino, pieza, afirma, valor, fuente: f, huella: h };
}

/** El texto de un valor, como lo escribe el narrador: pesos con dos decimales, cantidades enteras, porcentajes. */
export function textoDeValor(v: ValorHecho): string {
  if (v.tipo === 'centavos') return `$${(v.v / 100).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (v.tipo === 'cantidad') return v.v.toLocaleString('es-MX');
  if (v.tipo === 'proporcion') return `${((v.num / v.den) * 100).toLocaleString('es-MX', { maximumFractionDigits: 1 })} %`;
  return v.v;
}
