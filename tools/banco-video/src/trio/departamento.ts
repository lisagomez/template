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
/**
 * La lista entera, o una vuelta que REHACE solo los fotogramas nombrados sobre una lista anterior (con
 * su huella: los que no se nombran se copian byte a byte). Rehacer es para lo que el laboratorio vio
 * mal antes del gate 2; la vuelta cambia la semilla, que con la misma daría la misma imagen.
 */
export const rehaceLista = z.object({
  rehace: z.array(z.string().regex(/^e(0[1-9]|10)-[hv]$/)).min(1),
  previa: z.object({ dir: z.string().min(1), huella: z.string().regex(/^[0-9a-f]{64}$/) }),
  vuelta: z.number().int().min(1),
});
export type RehaceLista = z.infer<typeof rehaceLista>;
const entradaLista = z.object({ task_id: z.string().min(1) }).and(rehaceLista.partial());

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
    const { task_id, ...resto } = e.data;
    const r = rehaceLista.safeParse(resto);
    if (Object.keys(resto).length > 0 && !r.success) return rechazo('rehacer exige rehace, previa y vuelta juntos');
    return {
      tipo: 'tareas', fase: 'en_trio', datos: {},
      tareas: [{
        task_id,
        objetivo: r.success
          ? `lista de la prueba, vuelta ${r.data.vuelta}: rehace ${r.data.rehace.join(', ')} y copia los demás de la anterior (gate 2, RF-3)`
          : 'lista completa de la prueba: 10 escenas y sus 13 fotogramas (gate 2, RF-3)',
        criterios_aceptacion: ['10 escenas con su declaración RF-2', '13 fotogramas a 1280x720 y 720x1280', 'modelo @cf/ alojado por Cloudflare'],
        contexto: r.success ? r.data : {},
        limites: { intentos_max: INTENTOS_POR_TOMA },
      }],
    };
  },
};
