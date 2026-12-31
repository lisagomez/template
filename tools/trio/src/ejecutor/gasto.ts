/**
 * El gasto de modelo: se anota llamada por llamada, en disco, antes de seguir. Si la corrida muere a
 * media faena el gasto ya quedó (autopsia del 12 de julio: «cero filas en token_usage»).
 *
 * Una llamada sin datos de uso se guarda con costo `null`, nunca como cero: el resumen dice cuántas
 * quedaron sin costear. Para el tope, en cambio, cuentan con un costo supuesto: un hueco no abre margen.
 *
 * Los topes se comprueban antes de cada llamada y fallan cerrado: por tarea, por ventana de tiempo,
 * por inquilino y en total. Sin el agregado, ocho tareas chicas son un gasto que no acota nadie (O4).
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { TopeAlcanzado } from '../errores.js';

export interface UsoDeModelo {
  readonly entrada: number;
  readonly salida: number;
}

export interface FilaGasto {
  readonly cuando: string;
  readonly inquilino: string;
  readonly task_id: string;
  readonly intento: number;
  readonly clase: string;
  readonly modelo: string;
  readonly uso: UsoDeModelo | null;
  /** Costo por las tarifas del catálogo. `null` si el proveedor no devolvió uso. */
  readonly costoUsd: number | null;
  /** Lo que reportó el proveedor, si lo dijo. Sirve para contrastar la tarifa. */
  readonly costoProveedorUsd: number | null;
}

export interface Topes {
  readonly porTareaUsd: number;
  readonly porInquilinoUsd: number;
  /** El tope propio de un inquilino, si lo tiene; si no, `porInquilinoUsd` (Plano, spec 016 RF-18). */
  readonly porInquilino?: Readonly<Record<string, number>>;
  readonly totalUsd: number;
  readonly ventana: { readonly ms: number; readonly usd: number };
  /** Lo que cuenta para el tope una fila sin costo. El resumen no lo suma: solo cierra margen. */
  readonly supuestoSinDatoUsd: number;
}

export interface ResumenGasto {
  readonly llamadas: number;
  readonly usd: number;
  readonly filasSinCosto: number;
  readonly entrada: number;
  readonly salida: number;
}

export class LibroDeGasto {
  private readonly ruta: string;
  constructor(ruta: string) {
    this.ruta = ruta;
    mkdirSync(dirname(ruta), { recursive: true });
  }

  anota(fila: FilaGasto): void {
    appendFileSync(this.ruta, `${JSON.stringify(fila)}\n`);
  }

  filas(): FilaGasto[] {
    if (!existsSync(this.ruta)) return [];
    return readFileSync(this.ruta, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as FilaGasto);
  }
}

export function resumen(filas: readonly FilaGasto[]): ResumenGasto {
  return {
    llamadas: filas.length,
    usd: filas.reduce((n, f) => n + (f.costoUsd ?? 0), 0),
    filasSinCosto: filas.filter((f) => f.costoUsd === null).length,
    entrada: filas.reduce((n, f) => n + (f.uso?.entrada ?? 0), 0),
    salida: filas.reduce((n, f) => n + (f.uso?.salida ?? 0), 0),
  };
}

const paraTope = (filas: readonly FilaGasto[], supuesto: number) => filas.reduce((n, f) => n + (f.costoUsd ?? supuesto), 0);

/**
 * Lo gastado por unas tareas de un inquilino: el lector del presupuesto de un enjambre (`gasto` del Orquestador).
 * Las filas sin costo cuentan con el supuesto, igual que para los topes: un hueco no abre margen.
 */
/** Lo que costó cada intento de una tarea. Un intento con dos llamadas es uno que quiso retomar y empezó de cero. */
export interface IntentoGasto {
  readonly intento: number;
  readonly llamadas: number;
  /** Por las tarifas del routing; `null` si alguna llamada no trajo uso (un hueco no es un cero). */
  readonly usd: number | null;
  readonly proveedorUsd: number | null;
}

const sumaOHueco = (xs: readonly (number | null)[]) => (xs.some((x) => x === null) ? null : xs.reduce<number>((n, x) => n + x!, 0));

export function gastoPorIntento(filas: readonly FilaGasto[], taskId: string): IntentoGasto[] {
  const de = filas.filter((f) => f.task_id === taskId);
  return [...new Set(de.map((f) => f.intento))].sort((a, b) => a - b).map((intento) => {
    const xs = de.filter((f) => f.intento === intento);
    return { intento, llamadas: xs.length, usd: sumaOHueco(xs.map((f) => f.costoUsd)), proveedorUsd: sumaOHueco(xs.map((f) => f.costoProveedorUsd ?? null)) };
  });
}

export function gastoDeTareas(libro: LibroDeGasto, supuestoSinDatoUsd: number) {
  return async (inquilino: string, taskIds: readonly string[]): Promise<number> => {
    const ids = new Set(taskIds);
    return paraTope(libro.filas().filter((f) => f.inquilino === inquilino && ids.has(f.task_id)), supuestoSinDatoUsd);
  };
}

export interface Clave { readonly inquilino: string; readonly taskId: string }

/** ¿Se puede gastar? Devuelve el motivo del primer tope alcanzado, o `null` si hay margen. */
export function motivoSinMargen(filas: readonly FilaGasto[], t: Topes, c: Clave, ahora: number): string | null {
  const s = t.supuestoSinDatoUsd;
  const delInquilino = filas.filter((f) => f.inquilino === c.inquilino);
  const total = paraTope(filas, s);
  if (total >= t.totalUsd) return `tope total alcanzado: US$${total.toFixed(4)} de US$${t.totalUsd}`;
  const inq = paraTope(delInquilino, s);
  const topeInquilino = t.porInquilino?.[c.inquilino] ?? t.porInquilinoUsd;
  if (inq >= topeInquilino) return `tope del inquilino alcanzado: US$${inq.toFixed(4)} de US$${topeInquilino}`;
  const ventana = paraTope(filas.filter((f) => ahora - Date.parse(f.cuando) < t.ventana.ms), s);
  if (ventana >= t.ventana.usd) return `techo de la ventana alcanzado: US$${ventana.toFixed(4)} de US$${t.ventana.usd}`;
  const tarea = paraTope(delInquilino.filter((f) => f.task_id === c.taskId), s);
  if (tarea >= t.porTareaUsd) return `tope por tarea alcanzado: US$${tarea.toFixed(4)} de US$${t.porTareaUsd}`;
  return null;
}

/** Lo que recibe el motor: pregunta antes de llamar y anota al terminar. */
export interface Medidor {
  antes(): void;
  anota(llamada: { clase: string; modelo: string; uso: UsoDeModelo | null; costoUsd: number | null; costoProveedorUsd?: number | null }): void;
}

export function creaMedidor(libro: LibroDeGasto, topes: Topes, c: Clave & { intento: number }, reloj: () => number): Medidor {
  return {
    antes(): void {
      const motivo = motivoSinMargen(libro.filas(), topes, c, reloj());
      if (motivo) throw new TopeAlcanzado(motivo);
    },
    anota(l): void {
      libro.anota({
        cuando: new Date(reloj()).toISOString(), inquilino: c.inquilino, task_id: c.taskId, intento: c.intento,
        clase: l.clase, modelo: l.modelo, uso: l.uso, costoUsd: l.costoUsd, costoProveedorUsd: l.costoProveedorUsd ?? null,
      });
    },
  };
}
