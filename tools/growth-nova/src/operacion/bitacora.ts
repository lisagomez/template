/**
 * La BITÁCORA de un ciclo de operación y el RATIO de automatización (lazo L13): pasos automáticos / pasos totales,
 * calculado sobre la bitácora, nunca declarado. Un paso humano es legítimo solo si una regla lo exige (irreversible,
 * firma, dato de un tercero); un paso humano sin regla es un DEFECTO del sistema y se reporta como tal.
 *
 * El ciclo empieza con el expediente cerrado: contestar la entrevista y escoger entre las opciones son entrada del
 * cliente, no operación, y no entran aquí (la entrevista se mide aparte: preguntas ≤ huecos, lazo L19).
 */
import { REGLAS_HUMANAS, type ReglaHumana } from './hil.js';

export interface FilaBitacora {
  readonly n: number;
  readonly paso: string;
  readonly pieza: string;
  readonly actor: 'agente' | 'humano';
  readonly regla: ReglaHumana | null;
  readonly estado: 'hecho' | 'en-cola-hil' | 'aprobado-sin-ejecutar' | 'rechazado' | 'no-medido';
  readonly dryRun: true;
  readonly salida: string;
  readonly nota: string;
}

export interface Ratio {
  readonly automaticos: number;
  readonly humanos: number;
  readonly total: number;
  readonly ratio: number;
  readonly humanosConRegla: readonly { readonly paso: string; readonly regla: ReglaHumana }[];
  readonly defectos: readonly string[];
}

export function ratioDeAutomatizacion(b: readonly FilaBitacora[]): Ratio {
  const humanos = b.filter((f) => f.actor === 'humano');
  const defectos = [
    ...humanos.filter((f) => !f.regla || !REGLAS_HUMANAS.includes(f.regla)).map((f) => `paso ${f.n} «${f.paso}»: humano sin regla que lo exija (defecto)`),
    ...b.filter((f) => f.actor === 'agente' && f.regla !== null).map((f) => `paso ${f.n} «${f.paso}»: un agente no hace un paso que exige persona (${f.regla})`),
    ...b.filter((f) => f.dryRun !== true).map((f) => `paso ${f.n} «${f.paso}»: fuera de dry-run`),
  ];
  const automaticos = b.length - humanos.length;
  return {
    automaticos, humanos: humanos.length, total: b.length, ratio: b.length ? automaticos / b.length : 0,
    humanosConRegla: humanos.filter((f) => f.regla).map((f) => ({ paso: f.paso, regla: f.regla! })), defectos,
  };
}
