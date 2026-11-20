/**
 * Tope de gasto (fail-closed, aviso al 80 %) y aprobación humana por huella.
 * El coste desconocido se guarda como null, nunca como cero; para decidir si se puede gastar se toma lo peor.
 */

export interface Gasto {
  readonly clase: string;
  readonly modelo: string;
  readonly costoUsd: number | null;
  readonly estimadoUsd: number;
  readonly cuando: string;
  /** Tokens de entrada y salida que informó el proveedor (para la contabilidad por clase). */
  readonly entrada?: number;
  readonly salida?: number;
  /** De la entrada, lo que se leyó de la caché del proveedor (0,1×) y lo que se escribió en ella (1,25×). */
  readonly cacheLeidos?: number;
  readonly cacheEscritos?: number;
  /** Respuesta servida desde la caché: no se pagó otra vez; aquí va lo que costó la primera vez. */
  readonly deCacheUsd?: number | null;
}

export class TopeExcedido extends Error {
  readonly gastado: number;
  readonly tope: number;
  constructor(gastado: number, tope: number, estimado: number) {
    super(`tope de gasto: van ${gastado.toFixed(4)} USD, la llamada podría costar ${estimado.toFixed(4)} y el tope es ${tope} USD`);
    this.name = 'TopeExcedido';
    this.gastado = gastado;
    this.tope = tope;
  }
}

export interface EstadoDeGasto {
  readonly gastadoUsd: number;
  readonly filasSinCosto: number;
  readonly topeUsd: number;
  readonly aviso: boolean;
  readonly agotado: boolean;
}

/** Gasto acumulado: lo conocido más, por cada fila sin coste, su estimación (lo peor). */
export function gastado(gastos: readonly Gasto[]): number {
  return gastos.reduce((n, g) => n + (g.costoUsd ?? g.estimadoUsd), 0);
}

export function estadoDeGasto(gastos: readonly Gasto[], topeUsd: number): EstadoDeGasto {
  const v = gastado(gastos);
  return { gastadoUsd: v, filasSinCosto: gastos.filter((g) => g.costoUsd === null).length, topeUsd, aviso: v >= topeUsd * 0.8, agotado: v >= topeUsd };
}

/** Antes de cada llamada: si lo gastado más lo que esta podría costar pasa del tope, no se llama. */
export function exigeMargen(gastos: readonly Gasto[], topeUsd: number, estimadoUsd: number): void {
  const v = gastado(gastos);
  if (v + estimadoUsd > topeUsd) throw new TopeExcedido(v, topeUsd, estimadoUsd);
}

export type Rol = 'persona' | 'agente' | 'servicio';

export interface Aprobacion {
  readonly tarea: string;
  readonly huella: string;
  readonly decision: 'aprobado' | 'rechazado';
  readonly persona: string;
  readonly cuando: string;
  readonly motivo?: string;
}

export class AprobacionNoHumana extends Error {
  constructor(rol: Rol) {
    super(`solo una persona aprueba: una credencial de ${rol} no puede decidir`);
    this.name = 'AprobacionNoHumana';
  }
}

/** Crea la decisión solo si quien decide es una persona y la huella es la del paquete que se revisó. */
export function decide(rol: Rol, persona: string, tarea: string, huellaVista: string, huellaActual: string, decision: Aprobacion['decision'], cuando: string, motivo?: string): Aprobacion {
  if (rol !== 'persona') throw new AprobacionNoHumana(rol);
  if (!/^sha256:[0-9a-f]{64}$/.test(huellaVista)) throw new Error('la aprobación exige la huella sha256 del paquete');
  if (huellaVista !== huellaActual) throw new Error('la huella no es la del paquete actual: hay que revisar la versión nueva');
  return { tarea, huella: huellaVista, decision, persona, cuando, ...(motivo ? { motivo } : {}) };
}

/** Una aprobación vale solo para los bytes exactos que se aprobaron. */
export function vigente(a: Aprobacion | null | undefined, huellaActual: string): boolean {
  return Boolean(a && a.decision === 'aprobado' && a.huella === huellaActual);
}
