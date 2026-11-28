/**
 * Lo que el banco le pide a un proveedor y lo que espera de vuelta. Los reales (RunPod, Workers AI a
 * través de AI Gateway) y los simulados cumplen lo mismo: las pruebas corren contra simulados y la
 * corrida contra reales, con el mismo motor, el mismo Supervisor y el mismo registro.
 */
import type { Costo, Toma } from '../tipos.js';

export interface PeticionClip {
  readonly taskId: string;
  readonly intento: number;
  readonly toma: Toma;
  readonly prompt: string;
  /** El fotograma aprobado (RF-3, RF-38); `null` solo donde el motor no admite fotograma (RF-9). */
  readonly fotograma: { readonly ruta: string; readonly sha256: string } | null;
  readonly ancho: number;
  readonly alto: number;
  readonly duracionS: number;
  readonly semilla: number;
  readonly parametros: Readonly<Record<string, unknown>>;
}

/** Lo que el proveedor dice que pasó. El clip ya quedó en `destino`, traído y con su huella medida aquí. */
export interface RespuestaClip {
  readonly refOrigen: string | null;
  readonly sha256Origen: string | null;
  readonly gpuSegundos: number | null;
  readonly vramMaxMb: number | null;
  readonly esperaS: number | null;
  readonly costo: Costo;
  readonly parametrosEfectivos?: Readonly<Record<string, unknown>>;
  /** La forma de la respuesta del proveedor (claves y tipos, sin valores), cuando es JSON: evidencia, no dato. */
  readonly formaRespuesta?: string;
}

/** Un proveedor que falló. Todo fallo es un intento fallido con su costo (RF-16): ninguno es «gratis». */
export class FalloProveedor extends Error {
  override readonly name = 'FalloProveedor';
  readonly costo: Costo;
  readonly refOrigen: string | null;
  readonly gpuSegundos: number | null;
  constructor(motivo: string, o: { costo: Costo; refOrigen?: string | null; gpuSegundos?: number | null }) {
    super(motivo);
    this.costo = o.costo;
    this.refOrigen = o.refOrigen ?? null;
    this.gpuSegundos = o.gpuSegundos ?? null;
  }
}

export interface MotorVideo {
  readonly id: string;
  readonly aceptaFotograma: boolean;
  /** Genera y TRAE el clip a `destino`. Lanza `FalloProveedor` (o cualquier error) si no lo logra. */
  genera(p: PeticionClip, destino: string): Promise<RespuestaClip>;
}

export interface PeticionImagen {
  readonly escena: string;
  readonly formato: 'h' | 'v';
  readonly prompt: string;
  readonly ancho: number;
  readonly alto: number;
  readonly semilla: number;
}

export interface RespuestaImagen {
  readonly modelo: string;
  readonly refOrigen: string | null;
  readonly costo: Costo;
}

export interface GeneradorImagen {
  readonly modelo: string;
  genera(p: PeticionImagen, destino: string): Promise<RespuestaImagen>;
}

/**
 * Un archivo que vive en la nube de la prueba (pesos o clips), con su huella de origen. Un clip la
 * trae siempre; un archivo de pesos, `null` si el pod no llegó a medirlo (la limpieza lo borra igual).
 */
export interface ArchivoRemoto { readonly ruta: string; readonly sha256: string | null; readonly clase: 'pesos' | 'clip' }

export type EstadoPod = 'creando' | 'encendido' | 'apagado' | 'error' | 'borrado';

/** Lo que dice el catálogo de una GPU en Secure Cloud. `existencias`: NONE, LOW, MEDIUM o HIGH; `null` si no lo dijo. */
export interface Disponibilidad {
  readonly secure: boolean;
  readonly community: boolean;
  readonly existencias: string | null;
  readonly tarifaUsdHora: number | null;
}

/** El ciclo de la GPU, FUERA del trío (punto 3 del plan): encender, armar el vigilante, apagar y borrar. */
/** Una línea del registro del pod: del contenedor (su salida) o del host (lo que hizo la nube con él). */
export interface LineaRegistro { readonly ts: string; readonly fuente: string; readonly linea: string }

export interface NubeGpu {
  /** RF-39: si la GPU solo está en Community Cloud, esto lo dice y no se crea nada. */
  disponibilidad(gpu: string): Promise<Disponibilidad>;
  crea(o: { nombre: string; gpu: string; env: Readonly<Record<string, string>> }): Promise<{ id: string; nube: string; gpu: string; tarifaUsdHora: number | null }>;
  estado(id: string): Promise<EstadoPod>;
  apaga(id: string): Promise<void>;
  borra(id: string): Promise<void>;
  archivos(id: string): Promise<ArchivoRemoto[]>;
  borraArchivo(id: string, ruta: string): Promise<void>;
  /** Lo cobrado por el pod hasta ahora, según la facturación del proveedor; `null` si no lo da. */
  cobrado(id: string): Promise<number | null>;
  /** Lo que queda de la prueba en la nube: tiene que dar 0 y 0 al terminar (RF-24). */
  inventario(prefijo: string): Promise<{ pods: number; volumenes: number }>;
  /** El registro del pod, también apagado; se pierde al terminarlo. Si la nube no lo da, no está. */
  registro?(id: string): Promise<LineaRegistro[]>;
}
