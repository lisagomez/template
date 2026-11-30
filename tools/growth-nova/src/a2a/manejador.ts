/**
 * El manejador A2A de Growth NOVA sobre el servicio del trío (`creaServicioA2A`): el inquilino llega verificado del
 * token y cada skill es una herramienta del contrato. La entrevista es `pide`/`responde` del Orquestador del trío: la
 * primera llamada abre la tarea y las siguientes, con el mismo `taskId`, contestan en ella.
 *
 * Una solicitud en fase `cerrada` (entrevista terminada, elección registrada) se reporta como `completada`; el resto
 * lo traduce `deSolicitud` del trío tal cual (una pregunta pendiente es INPUT_REQUIRED).
 */
import { deSolicitud, type ManejadorA2A, type RespuestaA2A } from '../../../trio/dist/a2a/index.js';
import type { Orquestador, VistaSolicitud } from '../../../trio/dist/index.js';

export interface LectoresDelInquilino {
  casos(inquilino: string): Promise<Record<string, unknown> | null>;
  estrategia(inquilino: string): Promise<Record<string, unknown> | null>;
  decision(inquilino: string): Promise<Record<string, unknown> | null>;
}

export function deSolicitudGrowth(v: VistaSolicitud): RespuestaA2A {
  if (v.fase === 'cerrada' && !v.pregunta && !v.rechazo) return { estado: 'completada', artefactos: [{ nombre: 'solicitud', datos: v as unknown as Record<string, unknown> }] };
  return deSolicitud(v);
}

const lectura = async (nombre: string, f: () => Promise<Record<string, unknown> | null>): Promise<RespuestaA2A> => {
  const datos = await f();
  return datos ? { estado: 'completada', artefactos: [{ nombre, datos }] } : { estado: 'rechazada', motivo: `todavía no hay ${nombre} para este inquilino` };
};

export function manejadorGrowth(orq: Orquestador, lectores: LectoresDelInquilino): ManejadorA2A {
  return {
    async atiende(p) {
      switch (p.skill) {
        case 'growth-nova.entrevista': {
          const previa = await orq.vista(p.inquilino, p.taskId);
          const v = previa ? await orq.responde(p.inquilino, p.taskId, p.datos) : await orq.pide(p.inquilino, 'entrevista', p.datos, p.taskId);
          return v ? deSolicitudGrowth(v) : { estado: 'rechazada', motivo: 'la tarea no existe para este inquilino' };
        }
        case 'growth-nova.casos_de_uso': return lectura('casos', () => lectores.casos(p.inquilino));
        case 'growth-nova.estrategia': return lectura('estrategia', () => lectores.estrategia(p.inquilino));
        case 'growth-nova.siguiente_decision': return lectura('decision', () => lectores.decision(p.inquilino));
        default: return { estado: 'rechazada', motivo: `skill fuera del contrato: ${p.skill}` };
      }
    },
    async vista(inquilino, taskId) {
      const v = await orq.vista(inquilino, taskId);
      return v ? deSolicitudGrowth(v) : null;
    },
  };
}
