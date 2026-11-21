/**
 * El gasto de modelo: se anota llamada por llamada, en disco, antes de seguir. Si la corrida muere a
 * media faena el gasto ya quedó (autopsia del 12 de julio: «cero filas en token_usage»).
 *
 * Una llamada sin datos de uso se guarda con costo `null`, nunca como cero: el resumen dice cuántas
 * quedaron sin costear. Para el tope, en cambio, cuentan con un costo supuesto: un hueco no abre margen.
 *
 * Los topes se comprueban antes de cada llamada y fallan cerrado: por tarea, por ventana de tiempo,
 * por inquilino y en total. Sin el agregado, ocho tareas chicas son un gasto que no acota nadie (O4).
 *
 * Desde la 0.2.0 el tope también PREDICE: quien sabe cuánto cuesta lo que sigue (un clip de video,
 * según el anterior del mismo motor) lo dice en `antes({ usd })`, y la llamada no se hace si lo
 * gastado más eso pasaría un tope. Sin proyección, el tope solo mira lo gastado, como antes. Una
 * proyección desconocida (`usd: null`) cuenta con el supuesto: tampoco abre margen.
 *
 * Y cada fila puede decir de dónde sale su costo (`origen`) y cuál es la referencia de ese origen
 * (`ref`: el job del proveedor, el registro de su pasarela). Una estimación no es lo cobrado, y el
 * libro tiene dónde decirlo.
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
  /** De dónde sale `costoUsd` (p. ej. «cobrado», «tarifa», «registro de la pasarela»). Lo decide el departamento. */
  readonly origen?: string | null;
  /** La referencia de ese origen: el id del job o del registro donde se puede ir a comprobar. */
  readonly ref?: string | null;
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

export interface Clave { readonly inquilino: string; readonly taskId: string }

/** Lo que se espera que cueste la llamada que sigue. `null`: no se sabe, y cuenta el supuesto. */
export interface Proyeccion { readonly usd: number | null }

/**
 * Un tope: sin proyección, se alcanza cuando lo gastado llega a él; con proyección, cuando lo gastado
 * más lo que sigue lo pasaría. Llegar justo al tope con la siguiente llamada no lo pasa.
 */
function excede(nombre: string, gastado: number, tope: number, proximo: number | null): string | null {
  if (gastado >= tope) return `${nombre} alcanzado: US$${gastado.toFixed(4)} de US$${tope}`;
  return proximo !== null && gastado + proximo > tope
    ? `${nombre} se pasaría: US$${gastado.toFixed(4)} gastados + US$${proximo.toFixed(4)} de lo que sigue > US$${tope}`
    : null;
}

/** ¿Se puede gastar? Devuelve el motivo del primer tope alcanzado (o que se pasaría), o `null` si hay margen. */
export function motivoSinMargen(filas: readonly FilaGasto[], t: Topes, c: Clave, ahora: number, proximo?: Proyeccion): string | null {
  const s = t.supuestoSinDatoUsd;
  const p = proximo ? (proximo.usd ?? s) : null;
  const delInquilino = filas.filter((f) => f.inquilino === c.inquilino);
  const topeInquilino = t.porInquilino?.[c.inquilino] ?? t.porInquilinoUsd;
  return excede('tope total', paraTope(filas, s), t.totalUsd, p)
    ?? excede('tope del inquilino', paraTope(delInquilino, s), topeInquilino, p)
    ?? excede('techo de la ventana', paraTope(filas.filter((f) => ahora - Date.parse(f.cuando) < t.ventana.ms), s), t.ventana.usd, p)
    ?? excede('tope por tarea', paraTope(delInquilino.filter((f) => f.task_id === c.taskId), s), t.porTareaUsd, p);
}

export interface Llamada {
  readonly clase: string;
  readonly modelo: string;
  readonly uso: UsoDeModelo | null;
  readonly costoUsd: number | null;
  readonly costoProveedorUsd?: number | null;
  readonly origen?: string | null;
  readonly ref?: string | null;
}

/** Lo que recibe el motor: pregunta antes de llamar (con lo que cree que costará, si lo sabe) y anota al terminar. */
export interface Medidor {
  antes(proximo?: Proyeccion): void;
  anota(llamada: Llamada): void;
}

export function creaMedidor(libro: LibroDeGasto, topes: Topes, c: Clave & { intento: number }, reloj: () => number): Medidor {
  return {
    antes(proximo?: Proyeccion): void {
      const motivo = motivoSinMargen(libro.filas(), topes, c, reloj(), proximo);
      if (motivo) throw new TopeAlcanzado(motivo);
    },
    anota(l): void {
      libro.anota({
        cuando: new Date(reloj()).toISOString(), inquilino: c.inquilino, task_id: c.taskId, intento: c.intento,
        clase: l.clase, modelo: l.modelo, uso: l.uso, costoUsd: l.costoUsd, costoProveedorUsd: l.costoProveedorUsd ?? null,
        ...(l.origen !== undefined ? { origen: l.origen } : {}), ...(l.ref !== undefined ? { ref: l.ref } : {}),
      });
    },
  };
}
