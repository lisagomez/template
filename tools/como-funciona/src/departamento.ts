/**
 * El departamento visto desde el Orquestador: sin modelo, por fases. Es el «quien reparte» de pstack.
 *
 *   nueva ──► explorando ──► explicando ──► criticando ──► lista
 *     │           (una tarea      (una tarea:     (dos críticos,
 *     │            por ángulo)     el explicador)   si se pidió)
 *     └─ sin ángulos: directo a explicando (la pregunta simple de pstack)
 *
 * Cada fase avanza cuando quien conduce llama a `responde` con las tareas de la anterior ya quietas. Lo aprobado por
 * el Supervisor se lee del volumen y entra al encargo de la fase siguiente; lo escalado se nombra y no entra.
 *
 * El modelo de cada tarea sale de su clase en `routing-modelos.json` (C8). Si el subsistema decide sobre riesgo, los
 * dos críticos van en `decision-de-gobernanza`: eso no se abarata. Al crítico no le llega la opinión de quien pide: la
 * entrada no tiene dónde ponerla.
 */
import { z } from 'zod';
import type { Departamento, FilaTarea, PasoDepartamento, Solicitud, TareaNueva } from '../../trio/dist/index.js';
import { leeArtefacto } from './chequeos.js';
import type { Explicacion, Hallazgos, Tipo } from './contrato.js';

export const DEPARTAMENTO = 'como-funciona';

export const CLASES = {
  explorar: 'busqueda-y-exploracion',
  explicar: 'diseno-de-arquitectura',
  criticar: ['diseno-de-arquitectura', 'revision-de-codigo'],
  criticarConRiesgo: ['decision-de-gobernanza', 'decision-de-gobernanza'],
} as const;

export const ANGULOS_MAX = 4;
const RUTAS_MAX = 60;

export const esquemaEntrada = z.strictObject({
  pregunta: z.string().trim().min(8).max(2000),
  angulos: z.array(z.string().trim().min(3).max(400)).max(ANGULOS_MAX).default([]),
  modo: z.enum(['explicar', 'criticar']).default('explicar'),
  riesgo: z.boolean().default(false),
  intentos_max: z.int().min(1).max(3).default(3),
});
export type Entrada = z.output<typeof esquemaEntrada>;

export interface OpcionesDepartamento {
  /** Raíz del volumen del trío: de ahí se leen los artefactos aprobados. */
  readonly volumen: string;
  readonly lee: (inquilino: string, taskId: string) => Promise<FilaTarea | null>;
}

export const idDe = (tipo: Tipo, solicitud: string, n: number) => `cf-${tipo}-${solicitud.replace(/[^A-Za-z0-9]/g, '').slice(-12)}-${n}`;

const CRITERIOS: Readonly<Record<Tipo, string[]>> = {
  explorar: [
    'hallazgos.json cumple el contrato de hallazgos, y nada más en el workspace',
    'cada cita apunta a un archivo del repo y su literal está en esa línea',
    'toda afirmación «medido» lleva al menos una cita',
  ],
  explicar: [
    'explicacion.md trae Resumen y Cómo funciona; afirmaciones.json cumple el contrato',
    'cada cita apunta a un archivo del repo y su literal está en esa línea',
    'toda afirmación «medido» lleva al menos una cita',
  ],
  criticar: [
    'critica.json cumple el contrato de crítica',
    'cada hallazgo trae evidencia, y cada cita se sostiene en el repo',
    'una crítica «sana» no trae hallazgos',
  ],
};

function tarea(tipo: Tipo, s: Solicitud, n: number, e: Entrada, contexto: Record<string, unknown>): TareaNueva {
  return {
    task_id: idDe(tipo, s.id, n),
    objetivo: tipo === 'explorar' ? `Explorar «${String(contexto.angulo)}» para responder: ${e.pregunta}` : `${tipo === 'explicar' ? 'Explicar' : 'Criticar la arquitectura de'}: ${e.pregunta}`,
    criterios_aceptacion: CRITERIOS[tipo],
    contexto: { pregunta: e.pregunta, ...contexto },
    limites: { intentos_max: e.intentos_max },
    clasificacion: { eje_dei: 'investigacion', vendible: false },
  };
}

/** Las filas de la solicitud de un tipo, con su artefacto si el Supervisor lo aprobó. */
async function delTipo(o: OpcionesDepartamento, s: Solicitud, tipo: Tipo) {
  const filas = await Promise.all(s.tareas.filter((id) => id.startsWith(`cf-${tipo}-`)).map((id) => o.lee(s.inquilino, id)));
  return filas.filter((f): f is FilaTarea => f !== null).map((f) => {
    const a = f.estado === 'aprobada' && f.resultado ? leeArtefacto(`${o.volumen}/${f.resultado.worktree}`, tipo) : null;
    return { fila: f, dato: a?.ok ? a.dato : null, markdown: a?.ok ? a.markdown : null };
  });
}

const enVuelo = (filas: readonly { fila: FilaTarea }[]) => filas.some((x) => !['aprobada', 'escalada', 'cancelada', 'concretada'].includes(x.fila.estado));

/**
 * «Todavía no»: la fase sigue y la solicitud no se rechaza. El trío no tiene un paso «espera»; `pregunta` deja la fase
 * como estaba y quien conduce vuelve a llamar con las tareas quietas (lo señaló la crítica del 2026-12-30).
 */
function todaviaNo(s: Solicitud, quien: string): PasoDepartamento {
  return { tipo: 'pregunta', fase: s.fase, pregunta: `${quien}: todavía en vuelo; vuelve a llamar con las tareas quietas`, datos: s.datos };
}

function explicar(s: Solicitud, e: Entrada, hallazgos: Hallazgos[], escaladas: string[]): PasoDepartamento {
  return { tipo: 'tareas', fase: 'explicando', datos: { ...s.datos, escaladas }, tareas: [tarea('explicar', s, 1, e, { clase: CLASES.explicar, hallazgos })] };
}

export function departamentoComoFunciona(o: OpcionesDepartamento): Departamento {
  return {
    nombre: DEPARTAMENTO,
    async avanza(s, crudo): Promise<PasoDepartamento> {
      if (s.fase === 'nueva') {
        const r = esquemaEntrada.safeParse(crudo);
        if (!r.success) return { tipo: 'rechazo', motivo: `entrada inválida: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message ?? ''}`.trim() };
        const e = r.data;
        const base = { ...s, datos: { entrada: e } };
        if (!e.angulos.length) return explicar(base, e, [], []);
        return { tipo: 'tareas', fase: 'explorando', datos: { entrada: e }, tareas: e.angulos.map((angulo, i) => tarea('explorar', s, i + 1, e, { clase: CLASES.explorar, angulo })) };
      }
      const e = esquemaEntrada.parse(s.datos.entrada);
      if (s.fase === 'explorando') {
        const x = await delTipo(o, s, 'explorar');
        if (enVuelo(x)) return todaviaNo(s, 'los exploradores');
        const aprobados = x.filter((y) => y.dato).map((y) => y.dato as Hallazgos);
        const escaladas = x.filter((y) => !y.dato).map((y) => `${y.fila.task_id}: ${y.fila.motivo ?? y.fila.estado}`);
        if (!aprobados.length) return { tipo: 'rechazo', motivo: `ningún explorador pasó el Supervisor. ${escaladas.join(' · ')}` };
        return explicar(s, e, aprobados, escaladas);
      }
      if (s.fase === 'explicando') {
        const [x] = await delTipo(o, s, 'explicar');
        if (!x || enVuelo([x])) return todaviaNo(s, 'el explicador');
        if (!x.dato || x.markdown === null) return { tipo: 'rechazo', motivo: `el explicador no pasó el Supervisor: ${x.fila.motivo ?? x.fila.estado}` };
        if (e.modo === 'explicar') return { tipo: 'tareas', fase: 'lista', datos: { ...s.datos, explicacion: x.fila.task_id }, tareas: [] };
        const explicacion = x.dato as Explicacion;
        const hallazgos = (await delTipo(o, s, 'explorar')).map((y) => y.dato as Hallazgos | null).filter((h): h is Hallazgos => h !== null);
        const rutas = [...new Set([...explicacion.afirmaciones.flatMap((a) => a.citas.map((c) => c.archivo)), ...hallazgos.flatMap((h) => h.archivos_leidos)])].slice(0, RUTAS_MAX);
        const clases = e.riesgo ? CLASES.criticarConRiesgo : CLASES.criticar;
        return {
          tipo: 'tareas', fase: 'criticando', datos: { ...s.datos, explicacion: x.fila.task_id },
          tareas: clases.map((clase, i) => tarea('criticar', s, i + 1, e, { clase, explicacion: x.markdown, rutas })),
        };
      }
      if (s.fase === 'criticando') {
        const x = await delTipo(o, s, 'criticar');
        if (enVuelo(x)) return todaviaNo(s, 'los críticos');
        return { tipo: 'tareas', fase: 'lista', datos: { ...s.datos, criticas: x.filter((y) => y.dato).map((y) => y.fila.task_id) }, tareas: [] };
      }
      return { tipo: 'rechazo', motivo: `la solicitud ya está en ${s.fase}: nada que avanzar` };
    },
  };
}
