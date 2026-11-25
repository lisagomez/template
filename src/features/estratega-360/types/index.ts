import type { Caso, CatalogoRangos, Simulacion } from '../../../../tools/estratega-360/dist/index.js';
import type { EnEscenarios, Estrategia, Preferencias } from '../../../../tools/estratega-360/dist/estrategia/index.js';

export type { Caso, CatalogoRangos, Simulacion, Estrategia, EnEscenarios, Preferencias };

export interface DatosLaboratorio {
  casos: Caso[];
  estrategias: Estrategia[];
  versionReglas: string | null;
  /** el catálogo de rangos firmado: la vista de escenarios lo manda al cálculo en el navegador */
  rangos: CatalogoRangos;
}

export type Vista = 'entrevista' | 'relojes' | 'propuestas' | 'escenarios' | 'estructura' | 'tablero' | 'cumplimiento';
export const VISTAS: { id: Vista; nombre: string }[] = [
  { id: 'entrevista', nombre: 'Entrevista' },
  { id: 'relojes', nombre: 'Tres relojes' },
  { id: 'propuestas', nombre: 'Propuestas' },
  { id: 'escenarios', nombre: 'Escenarios' },
  { id: 'estructura', nombre: 'Estructura' },
  { id: 'tablero', nombre: 'Tablero' },
  { id: 'cumplimiento', nombre: 'Cumplimiento' },
];
