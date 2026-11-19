import type { Caso, Simulacion } from '../../../../tools/estratega-360/dist/index.js';
import type { Estrategia } from '../../../../tools/estratega-360/dist/estrategia/index.js';

export type { Caso, Simulacion, Estrategia };

export interface DatosLaboratorio {
  casos: Caso[];
  estrategias: Estrategia[];
  versionReglas: string | null;
}

export type Vista = 'entrevista' | 'relojes' | 'propuestas' | 'estructura' | 'tablero' | 'cumplimiento';
export const VISTAS: { id: Vista; nombre: string }[] = [
  { id: 'entrevista', nombre: 'Entrevista' },
  { id: 'relojes', nombre: 'Tres relojes' },
  { id: 'propuestas', nombre: 'Propuestas' },
  { id: 'estructura', nombre: 'Estructura' },
  { id: 'tablero', nombre: 'Tablero' },
  { id: 'cumplimiento', nombre: 'Cumplimiento' },
];
