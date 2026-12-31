/**
 * Varios Ejecutores tras un solo puerto: el fan-out del enjambre. Cada Ejecutor sigue con concurrencia 1, estructural;
 * el paralelo sale de tener varios. Una tarea vuelve siempre al mismo Ejecutor, en todos sus intentos: su estado
 * vive ahí. Cuántas vuelan a la vez lo decide el plan (`fan_out_max`), no el grupo.
 */
import type { PuertoEjecutor } from '../orquestador/orquestador.js';
import type { Ejecutor, EstadoEjecucion } from './ejecutor.js';

export function grupoDeEjecutores(ejecutores: readonly Ejecutor[]): PuertoEjecutor {
  if (ejecutores.length === 0) throw new Error('un grupo sin Ejecutores no ejecuta nada');
  const de = new Map<string, Ejecutor>();
  let siguiente = 0;
  return {
    async encarga(t) {
      const clave = `${t.inquilino ?? ''}/${t.task_id}`;
      let e = de.get(clave);
      if (!e) { e = ejecutores[siguiente % ejecutores.length]!; siguiente += 1; de.set(clave, e); }
      e.encola(t);
    },
    async estado(inquilino, taskId, intento): Promise<EstadoEjecucion> {
      return de.get(`${inquilino}/${taskId}`)?.estado(inquilino, taskId, intento) ?? { estado: 'desconocido' };
    },
  };
}
