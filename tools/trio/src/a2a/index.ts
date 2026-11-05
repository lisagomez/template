/** Punto de entrada `./a2a`: aparte del núcleo porque necesita `@a2a-js/sdk` (peer opcional, pineado a 1.1.0). */
export * from './servicio.js';
export * from './cliente.js';
export * from './enlaces.js';
export * from './proceso.js';

export const SKILLS_EJECUTOR = [{ id: 'ejecuta', nombre: 'Ejecutar una tarea', descripcion: 'Hace una TAREA en un workspace aislado y entrega un RESULTADO. No decide alcance ni se aprueba.' }] as const;

export const SKILLS_SUPERVISOR = [
  { id: 'juzga', nombre: 'Juzgar un resultado', descripcion: 'Re-ejecuta las reglas del departamento sobre el artefacto y emite un VEREDICTO. Sin modelo. No construye ni arregla.' },
  { id: 'huella', nombre: 'Calcular la huella', descripcion: 'Devuelve la huella de un artefacto del inquilino.' },
] as const;

export const SKILLS_ORQUESTADOR = [
  { id: 'pide', nombre: 'Pedir un trabajo', descripcion: 'Recibe una solicitud para un departamento y dice qué le falta o la reparte.' },
  { id: 'responde', nombre: 'Responder una pregunta', descripcion: 'Contesta lo que la solicitud está esperando.' },
  { id: 'traza', nombre: 'Leer la traza', descripcion: 'Devuelve los eventos de una tarea del inquilino.' },
  { id: 'aprueba', nombre: 'Aprobar por huella', descripcion: 'Solo una persona. Aprobar no es publicar.' },
  { id: 'decide', nombre: 'Decidir lo escalado', descripcion: 'Solo una persona: relanzar o cancelar.' },
] as const;

export const SKILLS_DE_AGENTE = ['pide', 'responde', 'traza'] as const;
export const SKILLS_DE_PERSONA = ['pide', 'responde', 'traza', 'aprueba', 'decide'] as const;
