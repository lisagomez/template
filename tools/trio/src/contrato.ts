/**
 * El vocabulario del trío Orquestador → Ejecutor → Supervisor: tres payloads y el ciclo de estados.
 *
 *   TAREA      Orquestador → Ejecutor     objetivo, contexto, criterios, límites
 *   RESULTADO  Ejecutor → Supervisor      dónde quedó el artefacto, más afirmaciones que no cuentan
 *   VEREDICTO  Supervisor → Orquestador   aprobado o rechazado, con hallazgos y evidencia
 *
 * Reconstruido de `trio-contrato/contrato.py` (hermes-os-a2a@97d9f9e), en paridad medida: los
 * fixtures de `pruebas/fixtures/paridad-contrato.json` los genera el propio contrato.py. Aquí se
 * añaden campos, ninguno se quita: `inquilino`, `intento`, `huella`, `escalar` y `reglas_huella`.
 *
 * Un departamento no es una lista cerrada: se inyecta. Dar de alta uno nuevo es configuración.
 */
import { z } from 'zod';

export const ESTADOS = ['recibida', 'en_ejecucion', 'en_revision', 'aprobada', 'rechazada', 'escalada', 'concretada', 'cancelada'] as const;
export type Estado = (typeof ESTADOS)[number];

/** Quien escribe el estado las respeta. Volver a `recibida` es volver a la fila, nunca un atajo. */
export const TRANSICIONES: Readonly<Record<Estado, readonly Estado[]>> = {
  recibida: ['en_ejecucion', 'cancelada'],
  en_ejecucion: ['en_revision', 'escalada', 'cancelada', 'recibida'],
  en_revision: ['aprobada', 'rechazada', 'recibida', 'escalada'],
  rechazada: ['en_ejecucion', 'recibida', 'escalada', 'cancelada'],
  aprobada: ['concretada', 'cancelada'],
  escalada: ['en_ejecucion', 'recibida', 'cancelada'],
  concretada: [],
  cancelada: [],
};

export const VEREDICTOS = ['aprobado', 'rechazado'] as const;
export const GATE_ESTADOS = ['paso', 'fallo', 'no_ejecutable'] as const;
export type GateEstado = (typeof GATE_ESTADOS)[number];
export const EJES_DEI = ['investigacion', 'desarrollo', 'operacion'] as const;
export const INTENTOS_MAX_DEFAULT = 3;

const RE_TASK_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const RE_INQUILINO = /^[a-z0-9][a-z0-9-]{0,62}$/;

export class ContratoInvalido extends Error {
  override readonly name = 'ContratoInvalido';
}

export function transicionValida(desde: string, hacia: string): boolean {
  return (TRANSICIONES as Readonly<Record<string, readonly string[]>>)[desde]?.includes(hacia) ?? false;
}

export interface OpcionesContrato {
  /** Los departamentos con reglas cargadas. Sin lista, vale cualquier nombre con forma de slug. */
  readonly departamentos?: readonly string[];
}

const noVacio = z.string().refine((s) => s.trim() !== '', 'vacío');
const taskId = z.string().regex(RE_TASK_ID, 'task_id inválido: 1-64 caracteres [A-Za-z0-9._-], empieza alfanumérico');
const listaDeTexto = z.array(noVacio);
const inquilino = z.string().regex(RE_INQUILINO, 'inquilino inválido').nullable().default(null);
const objeto = z.record(z.string(), z.unknown());

function departamento(o: OpcionesContrato) {
  const lista = o.departamentos;
  return z.string().default('software').refine((d) => (lista ? lista.includes(d) : /^[a-z][a-z0-9_-]{0,40}$/.test(d)), 'departamento desconocido');
}

const clasificacion = z.object({
  eje_dei: z.enum(EJES_DEI).default('operacion'),
  vendible: z.boolean().default(false),
}).refine((c) => !(c.vendible && c.eje_dei === 'operacion'), 'clasificación contradictoria: lo vendible exige investigación o desarrollo');

const limites = z.looseObject({
  intentos_max: z.number().int().min(1).default(INTENTOS_MAX_DEFAULT),
  modelo_pref: noVacio.optional(),
});

function esquemaTarea(o: OpcionesContrato) {
  return z.object({
    task_id: taskId,
    departamento: departamento(o),
    inquilino,
    objetivo: noVacio.transform((s) => s.trim()),
    contexto: objeto.default({}),
    criterios_aceptacion: listaDeTexto.min(1, 'criterios_aceptacion: el Orquestador siempre entrega criterios explícitos'),
    limites: limites.default({ intentos_max: INTENTOS_MAX_DEFAULT }),
    observaciones: listaDeTexto.default([]),
    clasificacion: clasificacion.default({ eje_dei: 'operacion', vendible: false }),
    intento: z.number().int().min(1).default(1),
  });
}

function esquemaResultado(o: OpcionesContrato) {
  return z.object({
    task_id: taskId,
    departamento: departamento(o),
    inquilino,
    worktree: z.string().refine((s) => s.trim() !== '' && !s.includes('..'), 'worktree: ruta relativa al volumen, sin «..»').transform((s) => s.trim()),
    diff: z.string().default(''),
    archivos: listaDeTexto.default([]),
    artefactos: objeto.default({}),
    notas: z.string().default(''),
    intento: z.number().int().min(1).default(1),
  });
}

const esquemaGate = z.object({ regla: noVacio, estado: z.enum(GATE_ESTADOS), evidencia: noVacio });

const esquemaHallazgo = z.object({
  regla: noVacio,
  evidencia: noVacio,
  archivo: z.string().nullish().transform((a) => a ?? undefined),
  escalar: z.boolean().optional(),
}).transform((h) => ({
  regla: h.regla,
  evidencia: h.evidencia,
  ...(h.archivo !== undefined ? { archivo: h.archivo } : {}),
  ...(h.escalar ? { escalar: true } : {}),
}));

const esquemaVeredicto = z.object({
  task_id: taskId,
  veredicto: z.enum(VEREDICTOS),
  gates: z.array(esquemaGate).min(1),
  hallazgos: z.array(esquemaHallazgo).default([]),
  huella: z.string().regex(/^[0-9a-f]{64}$/).optional(),
  reglas_huella: z.string().regex(/^[0-9a-f]{64}$/).optional(),
  inactivos: z.array(z.string()).optional(),
}).superRefine((v, ctx) => {
  if (v.veredicto === 'rechazado' && v.hallazgos.length === 0) {
    ctx.addIssue({ code: 'custom', message: 'rechazado sin hallazgos: prohibido' });
  }
  const noPasados = v.gates.filter((g) => g.estado !== 'paso').map((g) => g.regla);
  if (v.veredicto === 'aprobado' && noPasados.length > 0) {
    ctx.addIssue({ code: 'custom', message: `aprobado con gates no pasados ${noPasados.join(', ')}: contradicción` });
  }
});

export type Tarea = z.output<ReturnType<typeof esquemaTarea>>;
export type Resultado = z.output<ReturnType<typeof esquemaResultado>>;
export type Veredicto = z.output<typeof esquemaVeredicto>;
export type Hallazgo = z.output<typeof esquemaHallazgo>;

function valida<S extends z.ZodType>(esquema: S, d: unknown, que: string): z.output<S> {
  const r = esquema.safeParse(d);
  if (r.success) return r.data;
  const primero = r.error.issues[0];
  throw new ContratoInvalido(`${que}: ${primero?.path.join('.') || 'raíz'}: ${primero?.message ?? 'inválido'}`);
}

export const validarTarea = (d: unknown, o: OpcionesContrato = {}): Tarea => valida(esquemaTarea(o), d, 'tarea');
export const validarResultado = (d: unknown, o: OpcionesContrato = {}): Resultado => valida(esquemaResultado(o), d, 'resultado');
export const validarVeredicto = (d: unknown): Veredicto => valida(esquemaVeredicto, d, 'veredicto');
