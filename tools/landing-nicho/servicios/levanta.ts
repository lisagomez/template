/** Levanta los tres procesos del departamento. La llave llega por entorno solo al que la usa. */
import { join } from 'node:path';
import { levantaLaboratorio, type Laboratorio } from '../../trio/dist/a2a/index.js';
import { DATOS, leeLlave } from './comun.ts';

export interface OpcionesLevanta {
  readonly datos?: string;
  /** `plantillas` no gasta. Por defecto, modelo real. */
  readonly redactor?: 'modelo' | 'plantillas';
  readonly sitiosPermitidos?: readonly string[];
  readonly salida?: 'ignore' | 'inherit' | 'pipe';
}

const script = (n: string) => join(import.meta.dirname, `${n}.ts`);

export async function levantaLanding(o: OpcionesLevanta = {}): Promise<Laboratorio> {
  const llave = o.redactor === 'plantillas' ? null : leeLlave();
  if (o.redactor !== 'plantillas' && !llave) throw new Error('sin llave de OpenRouter: usa plantillas y dilo en la nota de la parada');
  return levantaLaboratorio({
    scripts: { ejecutor: script('ejecutor'), supervisor: script('supervisor'), orquestador: script('orquestador') },
    salida: o.salida ?? 'inherit',
    env: {
      LANDING_DATOS: o.datos ?? DATOS, LANDING_REDACTOR: o.redactor ?? 'modelo', LANDING_SITIOS_PERMITIDOS: (o.sitiosPermitidos ?? []).join(','),
      ...(llave ? { OPENROUTER_API_KEY: llave } : {}),
    },
  });
}
