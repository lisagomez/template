/**
 * El motor del Ejecutor: copy → especificación → paquete. Escribe solo en su workspace. Sin shell y
 * sin agente de código: darle eso es un CDC aparte.
 */
import { z } from 'zod';
import type { EntradaMotor, Motor, SalidaMotor } from '../../trio/dist/index.js';
import { DISENOS, esquemaInquilino, esquemaMarca } from './contratos.js';
import type { ContextoFunnel } from './contexto.js';
import { ETAPAS } from './etapas.js';
import { generaEspecificacion, peticionDeCopy } from './generador.js';
import type { Redactor } from './redactor/redactor.js';
import { escribePaquete, leeRecursos, renderiza } from './render/paquete.js';

const esquemaContexto = z.looseObject({ inquilino: esquemaInquilino, marca: esquemaMarca, nicho: z.string().nullable(), etapa: z.enum(ETAPAS), diseno: z.enum(DISENOS).default('mosaico'), funnel: z.looseObject({ objeciones: z.array(z.string()) }) });

export interface OpcionesMotor {
  readonly redactor: Redactor;
  /** Raíz desde la que se leen las fuentes de una marca. */
  readonly repo: string;
}

export function motorLanding(o: OpcionesMotor): Motor {
  return {
    nombre: `landing:${o.redactor.nombre}`,
    async corre({ tarea, dir, medidor }: EntradaMotor): Promise<SalidaMotor> {
      const c = esquemaContexto.parse(tarea.contexto);
      const nicho = c.nicho ? c.inquilino.nichos.find((n) => n.slug === c.nicho) ?? null : null;
      if (c.nicho && !nicho) throw new Error(`nicho desconocido: ${c.nicho}`);
      const funnel = c.funnel as unknown as ContextoFunnel;
      const copy = await o.redactor.redacta(peticionDeCopy(c.inquilino, nicho, c.etapa, c.marca, funnel, tarea.observaciones), medidor);
      const spec = generaEspecificacion({ inquilino: c.inquilino, marca: c.marca, nicho, etapa: c.etapa, contexto: funnel, copy, diseno: c.diseno });
      escribePaquete(dir, renderiza(spec, leeRecursos(spec, o.repo)));
      return { artefactos: { redactor: o.redactor.nombre, pendientes: spec.pendientes, huecos: spec.huecos }, notas: `${spec.url.ruta} en ${spec.etapa}, diseño ${spec.diseno}` };
    },
  };
}
