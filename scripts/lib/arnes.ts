/**
 * La clase del routing (C8) → el modelo en el arnés, y el costo de un uso por las tarifas del routing. Lo usan los
 * departamentos del trío que corren `claude -p` (`como-funciona`, `software`): una sola traducción, no una por CLI.
 *
 * El nivel de la clase da el modelo del catálogo, y el bloque `arnes` de `routing-modelos.json` da su identificador en
 * Claude Code. Una clase sin modelo en el arnés no corre: no hereda un default caro.
 */
import catalogo from '../../.claude/routing-modelos.json' with { type: 'json' };
import type { Uso } from '../../tools/trio/dist/agente/index.js';
import { costeUsd, modeloPara, type ClaseDeTarea } from '../../src/lib/ai/routing.ts';

export function modeloArnes(clase: string): string {
  if (!Object.hasOwn(catalogo.tareas, clase) || clase.startsWith('_')) throw new Error(`clase sin asignar en routing-modelos.json: ${clase}`);
  const { modelo } = modeloPara(clase as ClaseDeTarea);
  const id = Object.entries(catalogo.arnes.modelos).find(([, m]) => (m as { catalogo?: string }).catalogo === modelo)?.[0];
  if (!id) throw new Error(`la clase ${clase} usa ${modelo}, que no tiene identificador en el bloque arnes de routing-modelos.json`);
  return id;
}

/** El costo por las tarifas del routing. No cobra aparte la escritura al caché: queda algo por debajo del de `claude`. */
export const costeaUso = (clase: string, u: Uso) => costeUsd(clase as ClaseDeTarea, { entrada: u.entrada, salida: u.salida, cacheados: u.cacheLeida });
