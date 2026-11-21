/**
 * Dónde vive cada cosa de una corrida. Todo fuera del repo (por omisión `~/.banco-video/<corrida>`):
 * los clips no van a git, y la correspondencia sellada vive aparte del paquete que ve el evaluador.
 */
import { homedir } from 'node:os';
import { join } from 'node:path';

export interface Rutas {
  readonly raiz: string;
  /** El volumen del trío: un directorio por inquilino, tarea e intento. */
  readonly volumen: string;
  readonly ejecutor: string;
  readonly gasto: string;
  readonly registro: string;
  /** Lo que el conductor encargó, escrito ANTES de encargarlo: la referencia del Supervisor. */
  readonly encargos: string;
  readonly paquete: string;
  readonly sellado: string;
  readonly estado: string;
}

export const INQUILINO = 'laboratorio';
export const DEPARTAMENTO_CLIPS = 'prueba-video';
export const DEPARTAMENTO_LISTA = 'prueba-video-lista';

export function rutasDe(raiz: string): Rutas {
  return {
    raiz,
    volumen: join(raiz, 'volumen'),
    ejecutor: join(raiz, 'ejecutor'),
    gasto: join(raiz, 'gasto.jsonl'),
    registro: join(raiz, 'registro.jsonl'),
    encargos: join(raiz, 'encargos.jsonl'),
    paquete: join(raiz, 'paquete-ciego'),
    sellado: join(raiz, 'sellado'),
    estado: join(raiz, 'estado'),
  };
}

export const raizPorOmision = (corrida: string) => process.env.BANCO_VIDEO_DATOS ?? join(homedir(), '.banco-video', corrida);
