/**
 * El CONTRATO de Growth NOVA, con el tipo `Contrato` de `tools/plataforma` (T25): de este único esquema salen las
 * skills de la Agent Card (`aSkills`), el `tools/list` del MCP (`aToolsList`) y el `--help` del CLI (`aAyuda`). No se
 * escriben a mano. La aprobación HIL es solo CLI (`superficies: []`): se opera desde Claude Code Remote Control, nunca
 * desde un agente ajeno ni desde un canal de chat. Las lecturas (casos, estrategia, decisión) son solo A2A: el CLI no
 * anuncia un comando que no implementa (la prueba L15 lo vigila).
 */
import { z } from 'zod';
import { aAyuda, aSkills, aToolsList, huellaContrato, type Contrato } from '../../plataforma/dist/index.js';

const respuesta = z.strictObject({ respuesta: z.strictObject({ texto: z.string().min(1).max(4000), valor: z.unknown().optional() }) });
const eleccion = z.strictObject({ eleccion: z.strictObject({ opcion: z.string().min(1), cita: z.string().min(1).max(1000) }) });

export const ENTRADA_ENTREVISTA = z.union([z.strictObject({}), respuesta, eleccion]);

export const CONTRATO_GROWTH_NOVA: Contrato = {
  producto: 'growth-nova',
  version: '0.1.0',
  titulo: 'Growth NOVA',
  descripcion: 'Growth de marca blanca para empresas de 1 a 10 personas: entrevista lo que falta, casos de uso citados, NOVA bayesiano, elección en escenarios y operación con aprobación humana.',
  herramientas: [
    {
      nombre: 'entrevista', titulo: 'Entrevista de descubrimiento', efecto: 'escribe', permiso: 'growth-nova:entrevistar', cli: { comando: null }, superficies: ['a2a'],
      descripcion: 'Pregunta solo lo que el expediente no tiene. La tarea queda en INPUT_REQUIRED con la pregunta; la respuesta llega a la misma tarea. Cierra con el pre-mortem y la elección de quien decide.',
      entrada: ENTRADA_ENTREVISTA,
    },
    { nombre: 'casos_de_uso', titulo: 'Casos de uso del cliente', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: null }, superficies: ['a2a'], descripcion: 'Los casos de uso del inquilino, cada uno con su cita; se rehacen con cada respuesta.', entrada: z.strictObject({}) },
    { nombre: 'estrategia', titulo: 'Estrategia NOVA', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: null }, superficies: ['a2a'], descripcion: 'La estrategia NOVA + GTM del inquilino: números ⊆ hechos verificados, causas como hipótesis con experimento.', entrada: z.strictObject({}) },
    { nombre: 'siguiente_decision', titulo: 'Siguiente decisión', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: null }, superficies: ['a2a'], descripcion: 'El reparto del siguiente periodo por Thompson y la pérdida esperada: cambia cuando la evidencia cambia.', entrada: z.strictObject({}) },
    { nombre: 'cola_hil', titulo: 'Cola de aprobaciones', efecto: 'lee', permiso: 'growth-nova:aprobar', cli: { comando: 'cola' }, superficies: [], descripcion: 'Lo irreversible que espera aprobación, con su huella. Nada de esto se ejecutó.', entrada: z.strictObject({}) },
    {
      nombre: 'aprueba_hil', titulo: 'Aprobar o rechazar por huella', efecto: 'destructiva', permiso: 'growth-nova:aprobar', cli: { comando: 'aprueba', posicionales: ['huella'] }, superficies: [],
      descripcion: 'Una persona aprueba o rechaza un paso irreversible por su huella exacta. Una huella distinta se rechaza. Aprobar no es ejecutar: el envío sigue en dry-run hasta la firma del laboratorio.',
      entrada: z.strictObject({ huella: z.string().regex(/^sha256:[0-9a-f]{64}$/), accion: z.enum(['aprobar', 'rechazar']), persona: z.string().min(1) }),
    },
  ],
};

/** Las skills en la forma del servicio A2A del trío, generadas del contrato (no escritas a mano). */
export function skillsA2A(): { id: string; nombre: string; descripcion: string }[] {
  return aSkills(CONTRATO_GROWTH_NOVA).map((s) => ({ id: s.id, nombre: s.name, descripcion: s.description }));
}

export const superficiesDelContrato = () => ({
  skills: aSkills(CONTRATO_GROWTH_NOVA), toolsList: aToolsList(CONTRATO_GROWTH_NOVA), ayuda: aAyuda(CONTRATO_GROWTH_NOVA), huella: huellaContrato(CONTRATO_GROWTH_NOVA),
});
