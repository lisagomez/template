/**
 * Las cifras por motor (RF-13, RF-14, RF-18, RF-19), recalculables: salen SOLO del registro por clip
 * y del libro de gasto. El dinero sale del libro (lo que se anotó al gastar); la validez, del juicio
 * del Supervisor. Una suma con un hueco no es una suma: si un intento no tiene costo, el total del
 * motor es desconocido y se dice cuánto falta.
 */
import type { FilaGasto } from '../../trio/dist/index.js';
import type { Leido } from './registro.js';
import { CLASE_CLIP } from './tope.js';
import type { Intento } from './tipos.js';

export interface CifrasMotor {
  readonly motor: string;
  readonly intentados: number;
  readonly fallidos: number;
  readonly sinJuicio: number;
  /** RF-19: fallidos sobre intentados. */
  readonly proporcionFallidos: number | null;
  readonly clipsValidos: number;
  readonly minutosValidos: number;
  /** RF-18: todo lo gastado por el motor, fallidos incluidos; `null` si un intento no tiene costo. */
  readonly usd: number | null;
  readonly usdConocido: number;
  readonly intentosSinCosto: number;
  readonly usdPorMinuto: number | null;
  /** Segundos de GPU (abiertos, RF-13) o de espera (referencia, RF-14), fallidos incluidos. */
  readonly segundos: number | null;
  readonly segundosPorMinuto: number | null;
  readonly vramMaxMb: number | null;
  readonly fps: readonly number[];
  readonly resoluciones: readonly string[];
  readonly sinFotogramaClave: number;
  readonly origenesCosto: readonly string[];
}

const r6 = (n: number) => Math.round(n * 1e6) / 1e6;
const juicioDe = (l: Leido, i: Intento) => l.juicios.find((j) => j.task_id === i.task_id && j.intento === i.intento);

export function sumaONull(xs: readonly (number | null)[]): number | null {
  return xs.some((x) => x === null) ? null : r6(xs.reduce<number>((n, x) => n + (x ?? 0), 0));
}

export function cifrasDe(motor: string, abierto: boolean, l: Leido, filas: readonly FilaGasto[]): CifrasMotor {
  const intentos = l.intentos.filter((i) => i.toma.motor === motor);
  const juzgados = intentos.map((i) => ({ i, j: juicioDe(l, i) }));
  const validos = juzgados.filter((x) => x.j?.valido === true).map((x) => x.i);
  const dinero = filas.filter((f) => f.clase === CLASE_CLIP && f.modelo === motor);
  const usd = sumaONull(dinero.map((f) => f.costoUsd));
  const minutos = r6(validos.reduce((n, i) => n + (i.medido.duracion_s ?? 0), 0) / 60);
  const segundos = sumaONull(intentos.map((i) => (abierto ? i.gpu_segundos : i.espera_s)));
  const vram = intentos.map((i) => i.vram_max_mb).filter((x): x is number => x !== null);
  return {
    motor,
    intentados: intentos.length,
    fallidos: juzgados.filter((x) => x.j?.valido === false).length,
    sinJuicio: juzgados.filter((x) => !x.j).length,
    proporcionFallidos: intentos.length ? r6(juzgados.filter((x) => x.j?.valido === false).length / intentos.length) : null,
    clipsValidos: validos.length,
    minutosValidos: minutos,
    usd,
    usdConocido: r6(dinero.reduce((n, f) => n + (f.costoUsd ?? 0), 0)),
    intentosSinCosto: dinero.filter((f) => f.costoUsd === null).length,
    usdPorMinuto: usd === null || minutos === 0 ? null : r6(usd / minutos),
    segundos,
    segundosPorMinuto: segundos === null || minutos === 0 ? null : r6(segundos / minutos),
    vramMaxMb: vram.length ? Math.max(...vram) : null,
    fps: [...new Set(validos.map((i) => i.medido.fps).filter((x): x is number => x !== null))].sort((a, b) => a - b),
    resoluciones: [...new Set(validos.map((i) => `${i.medido.ancho}x${i.medido.alto}`))].sort(),
    sinFotogramaClave: intentos.filter((i) => i.sin_fotograma_clave).length,
    origenesCosto: [...new Set(dinero.map((f) => f.origen ?? 'desconocido'))].sort(),
  };
}

/** Lo gastado en la prueba que no es de un clip (fotogramas, GPU sin clip, almacenamiento, ajuste a la factura). */
export function gastoNoAtribuible(filas: readonly FilaGasto[]): { clase: string; usd: number | null; filas: number }[] {
  const clases = [...new Set(filas.filter((f) => f.clase !== CLASE_CLIP).map((f) => f.clase))].sort();
  return clases.map((c) => {
    const de = filas.filter((f) => f.clase === c);
    return { clase: c, usd: sumaONull(de.map((f) => f.costoUsd)), filas: de.length };
  });
}
