/**
 * Los datos del laboratorio, del lado del servidor: los tres casos FICTICIOS como datos y la estrategia que el
 * estratega determina para cada uno (determinista, sin modelo de lenguaje, con las reglas citadas de
 * `tools/conocimiento` en la versión que trae el template). Se calcula una vez por proceso.
 */
import ceiba from '../../../../tools/estratega-360/laboratorio/casos/ceiba.json';
import dental from '../../../../tools/estratega-360/laboratorio/casos/red-dental.json';
import taller from '../../../../tools/estratega-360/laboratorio/casos/taller-cocinas.json';
import conocimiento from '../../../../tools/conocimiento/dist/index.js';
import { validaCaso } from '../../../../tools/estratega-360/dist/index.js';
import { determina, reglasDeConocimiento } from '../../../../tools/estratega-360/dist/estrategia/index.js';
import type { DatosLaboratorio } from '../types';

let cache: DatosLaboratorio | null = null;

export function datosLaboratorio(): DatosLaboratorio {
  if (cache) return cache;
  const reglas = reglasDeConocimiento(conocimiento);
  const casos = [ceiba, dental, taller].map((x) => {
    const r = validaCaso(x);
    if (!r.ok) throw new Error(`caso inválido: ${r.problemas.join('; ')}`);
    return r.caso;
  });
  cache = { casos, estrategias: casos.map((c) => determina(c, reglas)), versionReglas: reglas?.version ?? null };
  return cache;
}
