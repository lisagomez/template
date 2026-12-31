/**
 * El departamento visto desde el Orquestador: sin modelo. Es el «quien reparte» de pstack, y reparte con el enjambre
 * del trío: pide un PLAN y el Orquestador lo lleva.
 *
 *   explorar ×0..4 ──► explicar ──► criticar ×2 (si se pidió)
 *   (en paralelo)       (cuando terminan     (cuando hay explicación;
 *                        los exploradores)    reciben también los hallazgos)
 *
 * Sin ángulos, el plan es solo el explicador: la pregunta simple de pstack. El plan dice `sigue`: un explorador que no
 * pasa no detiene a los demás, y el explicador trabaja con lo que el Supervisor aprobó, como en pstack. Lo que una
 * tarea necesita y no llegó lo frena el motor, sin gastar. Al cerrar el plan, el departamento mira si hay explicación
 * aprobada: con ella, `lista`; sin ella, rechazo con el motivo.
 *
 * El modelo de cada tarea sale de su clase en `routing-modelos.json` (C8), que va también en `limites.clase`: el
 * enjambre no acepta una sub-tarea sin clase. Si el subsistema decide sobre riesgo, los dos críticos van en
 * `decision-de-gobernanza`: eso no se abarata. Al crítico no le llega la opinión de quien pide: la entrada no tiene
 * dónde ponerla.
 */
import { z } from 'zod';
import { enjambreDe, type Departamento, type FilaTarea, type PasoDepartamento, type Solicitud, type SubTareaNueva } from '../../trio/dist/index.js';
import { leeArtefacto } from './chequeos.js';
import type { Tipo } from './contrato.js';

export const DEPARTAMENTO = 'como-funciona';

export const CLASES = {
  explorar: 'busqueda-y-exploracion',
  explicar: 'diseno-de-arquitectura',
  criticar: ['diseno-de-arquitectura', 'revision-de-codigo'],
  criticarConRiesgo: ['decision-de-gobernanza', 'decision-de-gobernanza'],
} as const;

export const ANGULOS_MAX = 4;
/** USD equivalentes de API para el plan entero. La corrida 4 (dos ángulos, sin críticos) costó 2,60; con críticos, 6,21. */
export const PRESUPUESTO_DEFAULT = 10;
export const PRESUPUESTO_MAX = 20;
export const FASE = 'en_enjambre';

export const esquemaEntrada = z.strictObject({
  pregunta: z.string().trim().min(8).max(2000),
  angulos: z.array(z.string().trim().min(3).max(400)).max(ANGULOS_MAX).default([]),
  modo: z.enum(['explicar', 'criticar']).default('explicar'),
  riesgo: z.boolean().default(false),
  intentos_max: z.int().min(1).max(3).default(3),
  presupuesto_usd: z.number().positive().max(PRESUPUESTO_MAX).default(PRESUPUESTO_DEFAULT),
});
export type Entrada = z.output<typeof esquemaEntrada>;

export interface OpcionesDepartamento {
  /** Raíz del volumen del trío: de ahí se leen los artefactos aprobados. */
  readonly volumen: string;
  readonly lee: (inquilino: string, taskId: string) => Promise<FilaTarea | null>;
  /** Cuántas tareas a la vez: tantas como Ejecutores. */
  readonly fanOut?: number;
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

function sub(tipo: Tipo, s: Solicitud, n: number, e: Entrada, clase: string, dependeDe: readonly string[], contexto: Record<string, unknown> = {}): SubTareaNueva {
  return {
    task_id: idDe(tipo, s.id, n),
    objetivo: tipo === 'explorar' ? `Explorar «${String(contexto.angulo)}» para responder: ${e.pregunta}` : `${tipo === 'explicar' ? 'Explicar' : 'Criticar la arquitectura de'}: ${e.pregunta}`,
    criterios_aceptacion: CRITERIOS[tipo],
    contexto: { pregunta: e.pregunta, clase, ...contexto },
    limites: { intentos_max: e.intentos_max, clase },
    clasificacion: { eje_dei: 'investigacion', vendible: false },
    depende_de: dependeDe,
  };
}

/** El plan entero de una pregunta. Exportado para que las pruebas y el CLI lo lean. */
export function planDe(s: Solicitud, e: Entrada, fanOut = ANGULOS_MAX) {
  const exploradores = e.angulos.map((angulo, i) => sub('explorar', s, i + 1, e, CLASES.explorar, [], { angulo }));
  const exploran = exploradores.map((x) => x.task_id);
  const explicador = sub('explicar', s, 1, e, CLASES.explicar, exploran);
  const clases = e.riesgo ? CLASES.criticarConRiesgo : CLASES.criticar;
  // Los críticos dependen también de los exploradores: así reciben sus rutas sin que el explicador las copie.
  const criticos = e.modo === 'criticar' ? clases.map((clase, i) => sub('criticar', s, i + 1, e, clase, [...exploran, explicador.task_id])) : [];
  return { sub_tareas: [...exploradores, explicador, ...criticos], fan_out_max: fanOut, presupuesto_usd: e.presupuesto_usd, si_falla: 'sigue' as const };
}

/** Las filas de la solicitud de un tipo, con su artefacto si el Supervisor lo aprobó. */
async function delTipo(o: OpcionesDepartamento, s: Solicitud, tipo: Tipo) {
  const filas = await Promise.all(s.tareas.filter((id) => id.startsWith(`cf-${tipo}-`)).map((id) => o.lee(s.inquilino, id)));
  return filas.filter((f): f is FilaTarea => f !== null).map((f) => {
    const a = f.estado === 'aprobada' && f.resultado ? leeArtefacto(`${o.volumen}/${f.resultado.worktree}`, tipo) : null;
    return { fila: f, aprobado: Boolean(a?.ok) };
  });
}

/** Cierra el plan: con explicación aprobada, `lista`; sin ella, rechazo con el motivo. */
async function cierra(o: OpcionesDepartamento, s: Solicitud): Promise<PasoDepartamento> {
  const e = enjambreDe(s.datos);
  if (e?.estado === 'corriendo') {
    // El Orquestador no llama mientras el plan corre; si alguien llama, la fase sigue como estaba.
    return { tipo: 'pregunta', fase: s.fase, pregunta: 'el plan sigue corriendo; vuelve a llamar cuando cierre', datos: s.datos };
  }
  const todas = [...await delTipo(o, s, 'explorar'), ...await delTipo(o, s, 'explicar'), ...await delTipo(o, s, 'criticar')];
  const explicador = todas.find((x) => x.fila.task_id.startsWith('cf-explicar-'));
  const escaladas = todas.filter((x) => !x.aprobado && x !== explicador).map((x) => `${x.fila.task_id}: ${x.fila.motivo ?? x.fila.estado}`);
  if (!explicador?.aprobado) {
    const por = explicador ? `el explicador no pasó: ${explicador.fila.motivo ?? explicador.fila.estado}` : `el explicador no corrió: ${e?.motivo ?? 'sin motivo'}`;
    return { tipo: 'rechazo', motivo: [por, ...escaladas].join(' · ') };
  }
  const criticas = todas.filter((x) => x.aprobado && x.fila.task_id.startsWith('cf-criticar-')).map((x) => x.fila.task_id);
  return { tipo: 'tareas', fase: 'lista', datos: { ...s.datos, explicacion: explicador.fila.task_id, criticas, escaladas, cierre: e?.motivo ?? null }, tareas: [] };
}

export function departamentoComoFunciona(o: OpcionesDepartamento): Departamento {
  return {
    nombre: DEPARTAMENTO,
    async avanza(s, crudo): Promise<PasoDepartamento> {
      if (s.fase === 'nueva') {
        const r = esquemaEntrada.safeParse(crudo);
        if (!r.success) return { tipo: 'rechazo', motivo: `entrada inválida: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message ?? ''}`.trim() };
        return { tipo: 'plan', fase: FASE, datos: { entrada: r.data }, plan: planDe(s, r.data, o.fanOut) };
      }
      if (s.fase === FASE) return cierra(o, s);
      // Ya cerrada: llamar de nuevo no la cambia.
      if (s.fase === 'lista') return { tipo: 'tareas', fase: 'lista', datos: s.datos, tareas: [] };
      return { tipo: 'rechazo', motivo: s.rechazo ?? `la solicitud ya está en ${s.fase}: nada que avanzar` };
    },
  };
}
