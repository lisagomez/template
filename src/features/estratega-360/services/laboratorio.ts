/**
 * Los datos del laboratorio, del lado del servidor: los tres casos FICTICIOS como datos y la estrategia que el
 * estratega determina para cada uno (determinista, sin modelo de lenguaje, con las reglas citadas de
 * `tools/conocimiento` en la versión que trae el template). Se calcula una vez por proceso.
 */
import ceiba from '../../../../tools/estratega-360/laboratorio/casos/ceiba.json';
import dental from '../../../../tools/estratega-360/laboratorio/casos/red-dental.json';
import taller from '../../../../tools/estratega-360/laboratorio/casos/taller-cocinas.json';
import rangosJson from '../../../../tools/estratega-360/laboratorio/rangos.json';
import conocimiento from '../../../../tools/conocimiento/dist/index.js';
import { validaCaso, validaCatalogoRangos } from '../../../../tools/estratega-360/dist/index.js';
import { determina, reglasDeConocimiento } from '../../../../tools/estratega-360/dist/estrategia/index.js';
import type { DatosLaboratorio } from '../types';

let cache: DatosLaboratorio | null = null;

export function datosLaboratorio(): DatosLaboratorio {
  if (cache) return cache;
  const reglas = reglasDeConocimiento(conocimiento);
  // los rangos de las palancas que firma el laboratorio (TAR-11): sin rango en el catálogo, el supuesto del motor
  const cat = validaCatalogoRangos(rangosJson);
  if (!cat.ok) throw new Error(`catálogo de rangos inválido: ${cat.problemas.join('; ')}`);
  const rangos = cat.catalogo;
  const casos = [ceiba, dental, taller].map((x) => {
    const r = validaCaso(x);
    if (!r.ok) throw new Error(`caso inválido: ${r.problemas.join('; ')}`);
    return r.caso;
  });
  cache = { casos, estrategias: casos.map((c) => determina(c, reglas, rangos)), versionReglas: reglas?.version ?? null, rangos };
  return cache;
}
