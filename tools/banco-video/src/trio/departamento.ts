/**
 * Los dos departamentos DE PRUEBA del banco (RF-37: ninguno es el generador de tomas). Sin modelo:
 * cada solicitud trae una toma o la lista, ya decidida por el conductor, y sale como UNA tarea con un
 * solo reintento (RF-17). El `task_id` lo pone el conductor, que lo anotó antes en los encargos: es el
 * hilo del clip de punta a punta.
 */
import { z } from 'zod';
import type { Departamento, PasoDepartamento } from '../../../trio/dist/index.js';
import { DEPARTAMENTO_CLIPS, DEPARTAMENTO_LISTA } from '../rutas.js';
import { INTENTOS_POR_TOMA, claveToma, toma } from '../tipos.js';

const entradaClip = z.object({ task_id: z.string().min(1), toma, lista: z.object({ dir: z.string().min(1), huella: z.string().regex(/^[0-9a-f]{64}$/) }) });
const entradaLista = z.object({ task_id: z.string().min(1) });

const rechazo = (motivo: string): PasoDepartamento => ({ tipo: 'rechazo', motivo });

export const departamentoClips: Departamento = {
  nombre: DEPARTAMENTO_CLIPS,
  async avanza(_s, entrada) {
    const e = entradaClip.safeParse(entrada);
    if (!e.success) return rechazo(`solicitud de clip inválida: ${e.error.issues[0]?.message ?? ''}`);
    return {
      tipo: 'tareas', fase: 'en_trio', datos: {},
      tareas: [{
        task_id: e.data.task_id,
        objetivo: `clip ${claveToma(e.data.toma)} (prueba de motores, spec 018)`,
        criterios_aceptacion: ['clip.mp4 legible (RF-16)', 'duración a ±10 % de 5 s (RF-16)', 'registro.json con este task_id y la toma encargada', 'el fotograma que salió es el aprobado (RF-38)'],
        contexto: { toma: e.data.toma, lista: e.data.lista },
        limites: { intentos_max: INTENTOS_POR_TOMA },
      }],
    };
  },
};

export const departamentoLista: Departamento = {
  nombre: DEPARTAMENTO_LISTA,
  async avanza(_s, entrada) {
    const e = entradaLista.safeParse(entrada);
    if (!e.success) return rechazo('solicitud de lista inválida');
    return {
      tipo: 'tareas', fase: 'en_trio', datos: {},
      tareas: [{
        task_id: e.data.task_id,
        objetivo: 'lista completa de la prueba: 10 escenas y sus 13 fotogramas (gate 2, RF-3)',
        criterios_aceptacion: ['10 escenas con su declaración RF-2', '13 fotogramas a 1280x720 y 720x1280', 'modelo @cf/ alojado por Cloudflare'],
        contexto: {},
        limites: { intentos_max: INTENTOS_POR_TOMA },
      }],
    };
  },
};
