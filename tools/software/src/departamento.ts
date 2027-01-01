/**
 * El departamento visto desde el Orquestador: sin modelo. El «Hermes» de esta casa es quien conversa con el
 * laboratorio (la sesión, con la skill `/software`): entiende, escribe el objetivo y los criterios y, si la tarea tiene
 * fases, las parte en sub-tareas. Aquí solo se valida y se arma el plan:
 *
 *   una tarea                       implementar
 *   varias, con dependencias        implementar ×n (cada una sobre lo aprobado de las suyas)
 *                                   └─► integrar (sin modelo), si al final quedan varias ramas sueltas
 *
 * El plan dice `detiene`: construir encima de una dependencia que no pasó no tiene sentido. La entrega es la última
 * tarea (la integración, o la única rama final), y su parche cuenta desde la base, así que trae todo.
 *
 * Toda tarea lleva un criterio de prueba aunque no lo pidan (Hermes rechazó una feature con todo verde porque nadie lo
 * pidió), su clase del routing (C8) y su alcance: las herramientas que puede tocar.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { enjambreDe, EJES_DEI, type Departamento, type PasoDepartamento, type Solicitud, type SubTareaNueva, type FilaTarea } from '../../trio/dist/index.js';
import type { ContextoTarea, Tipo } from './contrato.js';

export const DEPARTAMENTO = 'software';
export const FASE = 'en_enjambre';
export const CLASE_DEFAULT = 'implementar-feature';
export const SUB_TAREAS_MAX = 6;
/** USD equivalentes de API para el plan entero. */
export const PRESUPUESTO_DEFAULT = 15;
export const PRESUPUESTO_MAX = 40;
export const CRITERIO_PRUEBA = 'Incluye al menos una prueba que cubra lo que se construyó, junto a las pruebas de esa herramienta';

const slug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,19}$/, 'id: minúsculas, dígitos y guiones, hasta 20');
const criterios = z.array(z.string().trim().min(3).max(500)).min(1).max(12);

export const esquemaEntrada = z.strictObject({
  objetivo: z.string().trim().min(8).max(2000),
  criterios_aceptacion: criterios,
  /** Las herramientas de `tools/` que el plan puede tocar: su alcance. */
  herramientas: z.array(z.string().regex(/^[a-z0-9][a-z0-9-]*$/)).min(1).max(4),
  notas: z.string().max(6000).default(''),
  /** El commit del que sale todo. Lo resuelve quien pide, una vez. */
  base: z.string().regex(/^[0-9a-f]{40}$/, 'base: un commit de 40 caracteres'),
  clase: z.string().min(1).default(CLASE_DEFAULT),
  sub_tareas: z.array(z.strictObject({
    id: slug,
    objetivo: z.string().trim().min(8).max(2000),
    criterios_aceptacion: criterios,
    clase: z.string().min(1).optional(),
    depende_de: z.array(slug).max(SUB_TAREAS_MAX).default([]),
    notas: z.string().max(4000).default(''),
    /** Un alcance más angosto que el de la entrada: un subconjunto de sus herramientas. */
    herramientas: z.array(z.string().regex(/^[a-z0-9][a-z0-9-]*$/)).min(1).max(4).optional(),
  })).max(SUB_TAREAS_MAX).default([]),
  /** Revisar y arreglar las debilidades CWE de las herramientas: el Supervisor las busca en todo su código. */
  revision_cwe: z.boolean().default(false),
  intentos_max: z.int().min(1).max(3).default(3),
  presupuesto_usd: z.number().positive().max(PRESUPUESTO_MAX).default(PRESUPUESTO_DEFAULT),
  clasificacion: z.strictObject({ eje_dei: z.enum(EJES_DEI), vendible: z.boolean() }).default({ eje_dei: 'desarrollo', vendible: false }),
});
export type Entrada = z.output<typeof esquemaEntrada>;

export interface OpcionesDepartamento {
  /** El repo de la base: ahí se mira que cada herramienta exista. */
  readonly repo: string;
  readonly lee: (inquilino: string, taskId: string) => Promise<FilaTarea | null>;
  readonly fanOut?: number;
}

const corto = (solicitud: string) => solicitud.replace(/[^A-Za-z0-9]/g, '').slice(-12);
export const idDe = (tipo: Tipo, solicitud: string, parte: string) => `sw-${tipo}-${corto(solicitud)}-${parte}`;

const conPrueba = (xs: readonly string[]) => (xs.some((x) => /prueba|test/i.test(x)) ? [...xs] : [...xs, CRITERIO_PRUEBA]);

function sub(s: Solicitud, e: Entrada, tipo: Tipo, parte: string, d: { objetivo: string; criterios: readonly string[]; clase: string; notas: string; depende: readonly string[]; herramientas?: readonly string[] }): SubTareaNueva {
  const contexto: Omit<ContextoTarea, 'dependencias'> = {
    tipo, clase: d.clase, base: e.base, alcance: (d.herramientas ?? e.herramientas).map((h) => `tools/${h}/`), notas: d.notas, revision: e.revision_cwe,
  };
  return {
    task_id: idDe(tipo, s.id, parte),
    objetivo: d.objetivo,
    criterios_aceptacion: tipo === 'implementar' ? conPrueba(d.criterios) : [...d.criterios],
    contexto,
    limites: { intentos_max: tipo === 'integrar' ? 1 : e.intentos_max, clase: d.clase },
    clasificacion: e.clasificacion,
    depende_de: [...d.depende],
  };
}

/** El plan de una entrada, y cuál es la entrega. Exportado para que las pruebas y el CLI lo lean. */
export function planDe(s: Solicitud, e: Entrada, fanOut = 2) {
  const notas = (n: string) => [e.notas, n].filter(Boolean).join('\n\n');
  const partes = e.sub_tareas.length
    ? e.sub_tareas.map((x) => sub(s, e, 'implementar', x.id, {
      objetivo: x.objetivo, criterios: x.criterios_aceptacion, clase: x.clase ?? e.clase, notas: notas(x.notas),
      depende: x.depende_de.map((d) => idDe('implementar', s.id, d)), ...(x.herramientas ? { herramientas: x.herramientas } : {}),
    }))
    : [sub(s, e, 'implementar', '1', { objetivo: e.objetivo, criterios: e.criterios_aceptacion, clase: e.clase, notas: e.notas, depende: [] })];
  const dependidas = new Set(partes.flatMap((p) => p.depende_de ?? []));
  const finales = partes.filter((p) => !dependidas.has(p.task_id));
  // La integración no usa modelo; su clase es la de las partes, para que el gasto (nulo) se cuente igual.
  const integrar = finales.length > 1
    ? [sub(s, e, 'integrar', 'todo', { objetivo: `Integrar: ${e.objetivo}`, criterios: e.criterios_aceptacion, clase: e.clase, notas: '', depende: finales.map((p) => p.task_id) })]
    : [];
  const sub_tareas = [...partes, ...integrar];
  return {
    entrega: (integrar[0] ?? finales[0] ?? partes[0]!).task_id,
    plan: { sub_tareas, fan_out_max: fanOut, presupuesto_usd: e.presupuesto_usd, si_falla: 'detiene' as const },
  };
}

async function cierra(o: OpcionesDepartamento, s: Solicitud): Promise<PasoDepartamento> {
  const e = enjambreDe(s.datos);
  if (e?.estado === 'corriendo') return { tipo: 'pregunta', fase: s.fase, pregunta: 'el plan sigue corriendo; vuelve a llamar cuando cierre', datos: s.datos };
  const entrega = String(s.datos.entrega ?? '');
  const filas = (await Promise.all(s.tareas.map((id) => o.lee(s.inquilino, id)))).filter((f): f is FilaTarea => f !== null);
  const fila = filas.find((f) => f.task_id === entrega);
  const otras = filas.filter((f) => f.task_id !== entrega && f.estado !== 'aprobada').map((f) => `${f.task_id}: ${f.motivo ?? f.estado}`);
  if (fila?.estado !== 'aprobada') {
    const por = fila ? `la entrega no pasó: ${fila.motivo ?? fila.estado}` : `la entrega no corrió: ${e?.motivo ?? 'sin motivo'}`;
    return { tipo: 'rechazo', motivo: [por, ...otras].join(' · ') };
  }
  return { tipo: 'tareas', fase: 'lista', datos: { ...s.datos, huella: fila.huella, cierre: e?.motivo ?? null }, tareas: [] };
}

export function departamentoSoftware(o: OpcionesDepartamento): Departamento {
  return {
    nombre: DEPARTAMENTO,
    async avanza(s, crudo): Promise<PasoDepartamento> {
      if (s.fase === 'nueva') {
        const r = esquemaEntrada.safeParse(crudo);
        if (!r.success) return { tipo: 'rechazo', motivo: `entrada inválida: ${r.error.issues[0]?.path.join('.')} ${r.error.issues[0]?.message ?? ''}`.trim() };
        const ajenas = r.data.sub_tareas.flatMap((x) => (x.herramientas ?? []).filter((h) => !r.data.herramientas.includes(h)));
        if (ajenas.length) return { tipo: 'rechazo', motivo: `una parte pide herramientas fuera del alcance de la entrada: ${ajenas.join(', ')}` };
        const faltan = r.data.herramientas.filter((h) => !existsSync(join(o.repo, 'tools', h)));
        if (faltan.length) return { tipo: 'rechazo', motivo: `no existen en tools/: ${faltan.join(', ')} (una herramienta nueva la arranca una persona)` };
        const { plan, entrega } = planDe(s, r.data, o.fanOut);
        return { tipo: 'plan', fase: FASE, datos: { entrada: r.data, entrega }, plan };
      }
      if (s.fase === FASE) return cierra(o, s);
      if (s.fase === 'lista') return { tipo: 'tareas', fase: 'lista', datos: s.datos, tareas: [] };
      return { tipo: 'rechazo', motivo: s.rechazo ?? `la solicitud ya está en ${s.fase}: nada que avanzar` };
    },
  };
}
