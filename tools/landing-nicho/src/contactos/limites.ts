/**
 * El límite por IP de la app (C3 T-8): 5 envíos por hora, lo firmado. La IP no se guarda: la llave es su SHA-256 con
 * una sal al azar que vive solo en la memoria de este proceso, y cada llave se olvida al pasar su hora. Detrás de un
 * proxy, `x-forwarded-for` es falsificable: el límite que vale va en el borde, y este es el segundo.
 */
import { createHash, randomBytes } from 'node:crypto';

export const ENVIOS_POR_HORA = 5;
const HORA_MS = 60 * 60 * 1000;

export interface Limites {
  /** `true` y cuenta el envío si a esa IP le quedan; `false` si ya llegó al tope de la hora. */
  admite(ip: string): boolean;
}

export function creaLimites(o: { readonly porHora?: number; readonly reloj?: () => Date } = {}): Limites {
  const porHora = o.porHora ?? ENVIOS_POR_HORA;
  const reloj = o.reloj ?? (() => new Date());
  const sal = randomBytes(32);
  const vistos = new Map<string, number[]>();
  return {
    admite(ip) {
      const ahora = reloj().getTime();
      for (const [k, v] of vistos) if (v.every((t) => ahora - t >= HORA_MS)) vistos.delete(k);
      const llave = createHash('sha256').update(sal).update(ip).digest('hex');
      const recientes = (vistos.get(llave) ?? []).filter((t) => ahora - t < HORA_MS);
      if (recientes.length >= porHora) return false;
      vistos.set(llave, [...recientes, ahora]);
      return true;
    },
  };
}
