/**
 * La única salida a la red de los proveedores reales, y su candado: sin la bandera explícita de gasto
 * no sale NADA, tampoco una lectura. Rentar una GPU o llamar a un modelo que cobra es un gate humano
 * (gate 1): el banco corre en dry-run por defecto y lo que mueve dinero no es el camino por omisión.
 *
 * La bandera viaja por el entorno a los procesos del trío (`BANCO_VIDEO_GASTO`), y la pone solo el
 * comando de la corrida cuando se le pasa `--gasto` después de citar la firma del gate.
 */
export const VARIABLE_GASTO = 'BANCO_VIDEO_GASTO';
export const VALOR_GASTO = 'autorizado-por-el-laboratorio';

export class SinPermisoDeGasto extends Error {
  override readonly name = 'SinPermisoDeGasto';
  constructor(destino: string) {
    super(`dry-run: sin la bandera de gasto no se llama a ${destino}. Gasto = gate humano (gate 1 firmado).`);
  }
}

export interface Red {
  readonly gasto: boolean;
  /** Lanza si esta red no puede llamar a `destino`. Los adaptadores lo llaman ANTES de leer una llave. */
  exige(destino: string): void;
  pide(destino: string, url: string, init?: RequestInit): Promise<Response>;
}

/** Lee la bandera del entorno. Cualquier valor que no sea el exacto es «sin permiso». */
export const gastoAutorizado = (env: Readonly<Record<string, string | undefined>> = process.env) => env[VARIABLE_GASTO] === VALOR_GASTO;

export function creaRed(o: { gasto: boolean; fetch?: typeof fetch; plazoMs?: number }): Red {
  const f = o.fetch ?? fetch;
  const plazoMs = o.plazoMs ?? 90_000;
  const exige = (destino: string) => { if (!o.gasto) throw new SinPermisoDeGasto(destino); };
  return {
    gasto: o.gasto,
    exige,
    async pide(destino, url, init = {}) {
      exige(destino);
      return f(url, { ...init, signal: init.signal ?? AbortSignal.timeout(plazoMs) });
    },
  };
}

/** Una llave presente se dice así: presente o ausente y su largo. Nunca el valor. */
export const enmascara = (v: string | undefined) => (v ? `presente (${v.length} caracteres)` : 'ausente');

export class FueraDeLaMaquina extends Error {
  override readonly name = 'FueraDeLaMaquina';
}

/**
 * La red de la simulación: solo `http://127.0.0.1`. Los simulados hablan el mismo protocolo que los
 * reales, pero esta red no puede llegar a internet aunque alguien le pase una URL de verdad.
 */
export function creaRedLocal(o: { fetch?: typeof fetch; plazoMs?: number } = {}): Red {
  const f = o.fetch ?? fetch;
  const plazoMs = o.plazoMs ?? 30_000;
  return {
    gasto: false,
    exige: () => {},
    async pide(destino, url, init = {}) {
      if (!/^http:\/\/127\.0\.0\.1(:\d+)?\//.test(url)) throw new FueraDeLaMaquina(`la simulación solo habla con 127.0.0.1, no con ${destino}`);
      return f(url, { ...init, signal: init.signal ?? AbortSignal.timeout(plazoMs) });
    },
  };
}
