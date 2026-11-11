/**
 * Las clases de fallo del trío. La diferencia importa: un fallo del proveedor no es culpa de la
 * tarea y no gasta un intento; un timeout no prueba nada, y se dice así.
 *
 * Reconstruye el criterio de `errores_proveedor.py`: solo es transitorio lo inequívoco, y ante la
 * duda es definitivo y escala.
 */
export const SIN_ESTADO_CONFIRMADO = 'aún no tengo estado confirmado';

/** Fallo del proveedor: reintentar sin consumir intento. */
export class ErrorTransitorio extends Error {
  override readonly name = 'ErrorTransitorio';
  readonly esperaMs: number | null;
  constructor(mensaje: string, esperaMs: number | null = null) {
    super(mensaje);
    this.esperaMs = esperaMs;
  }
}

/** El tope de gasto se alcanzó antes de llamar: no se reintenta, escala. */
export class TopeAlcanzado extends Error {
  override readonly name = 'TopeAlcanzado';
}

/** Se agotó el plazo o se cayó la conexión: eso no dice si el otro lado está caído. */
export class SinEstadoConfirmado extends Error {
  override readonly name = 'SinEstadoConfirmado';
  constructor(detalle = '') {
    super(detalle ? `${SIN_ESTADO_CONFIRMADO} (${detalle})` : SIN_ESTADO_CONFIRMADO);
  }
}

export const STATUS_TRANSITORIOS: ReadonlySet<number> = new Set([429, 500, 502, 503, 504, 529]);

/** Un `Retry-After` en segundos, si vino. */
const esperaDe = (cabecera: string | null): number | null => {
  const n = Number(cabecera);
  return cabecera && Number.isFinite(n) && n >= 0 ? n * 1000 : null;
};

/** Traduce una respuesta HTTP mala de un proveedor. Lo que no es transitorio seguro es un `Error` simple. */
export function errorDeProveedor(status: number, retryAfter: string | null = null): Error {
  if (STATUS_TRANSITORIOS.has(status)) return new ErrorTransitorio(`el proveedor respondió ${status}`, esperaDe(retryAfter));
  return new Error(`el proveedor respondió ${status}`);
}
