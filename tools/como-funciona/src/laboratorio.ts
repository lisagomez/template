/**
 * El trío del departamento en un solo proceso: Orquestador con el departamento, un grupo de Ejecutores con el motor
 * (los exploradores corren en paralelo, como en pstack) y el Supervisor con los chequeos. `explica` conduce las fases
 * hasta `lista` y devuelve el informe: qué se aprobó, qué se escaló, dónde quedó cada artefacto y cuánto costó.
 *
 * Aquí no hay aprobación por huella: una explicación no se concreta en nada. Lo que el Supervisor aprobó es lo que se
 * presenta, y el juicio sobre una crítica sigue siendo de quien lidera y del laboratorio.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AlmacenMemoria, LibroDeGasto, creaEjecutor, creaOrquestador, creaSupervisor, resumen, validaReglas,
  type Ejecutor, type EstadoEjecucion, type Orquestador, type PuertoEjecutor, type PuertoSupervisor, type ResumenGasto, type Topes, type VistaSolicitud,
} from '../../trio/dist/index.js';
import type { Agente, Uso } from './agente.js';
import { CHEQUEOS, EXIGIDAS, creaChequeos } from './chequeos.js';
import { ARCHIVOS, tipoDeTarea } from './contrato.js';
import { DEPARTAMENTO, departamentoComoFunciona } from './departamento.js';
import { motorComoFunciona, type OpcionesMotor } from './motor.js';

export const RUTA_REGLAS = join(dirname(fileURLToPath(import.meta.url)), '..', 'reglas', 'como-funciona.json');

/** En USD equivalentes de API. Una pregunta con críticos cabe; un bucle de rechazos no. */
export const TOPES_DEFAULT: Topes = { porTareaUsd: 4, porInquilinoUsd: 20, totalUsd: 20, ventana: { ms: 3_600_000, usd: 20 }, supuestoSinDatoUsd: 1 };
export const PARALELO_DEFAULT = 4;
const FASES_MAX = 5;

export interface OpcionesTrio {
  /** La raíz del repo que se explica: ahí lee el agente y ahí comprueba el Supervisor. */
  readonly repo: string;
  /** Carpeta de trabajo de esta corrida: volumen, gasto y fallos. */
  readonly raiz: string;
  readonly agente: Agente;
  readonly modelo: OpcionesMotor['modelo'];
  readonly costea: (clase: string, uso: Uso) => number | null;
  readonly trabajador: string;
  readonly presupuestos?: OpcionesMotor['presupuestos'];
  readonly topes?: Topes;
  readonly paralelo?: number;
  readonly dormir?: (ms: number) => Promise<void>;
}

export interface TrioComoFunciona {
  readonly orq: Orquestador;
  readonly volumen: string;
  readonly libro: LibroDeGasto;
}

export function cargaReglasComoFunciona() {
  const texto = readFileSync(RUTA_REGLAS, 'utf8');
  return validaReglas(JSON.parse(texto), { chequeos: new Set(CHEQUEOS), exigidas: { [DEPARTAMENTO]: [...EXIGIDAS] } });
}

/** Varios Ejecutores tras un solo puerto. Cada tarea vuelve siempre al mismo: su estado vive ahí. */
export function grupoDeEjecutores(ejecutores: readonly Ejecutor[]): PuertoEjecutor {
  const de = new Map<string, Ejecutor>();
  let siguiente = 0;
  return {
    async encarga(t) {
      let e = de.get(t.task_id);
      if (!e) { e = ejecutores[siguiente % ejecutores.length]!; siguiente += 1; de.set(t.task_id, e); }
      e.encola(t);
    },
    async estado(inquilino, taskId, intento): Promise<EstadoEjecucion> {
      return de.get(taskId)?.estado(inquilino, taskId, intento) ?? { estado: 'desconocido' };
    },
  };
}

export function armaTrio(o: OpcionesTrio): TrioComoFunciona {
  const volumen = join(o.raiz, 'volumen');
  const libro = new LibroDeGasto(join(o.raiz, 'gasto.jsonl'));
  const motor = motorComoFunciona({ agente: o.agente, modelo: o.modelo, costea: o.costea, trabajador: o.trabajador, repo: o.repo, ...(o.presupuestos ? { presupuestos: o.presupuestos } : {}) });
  const topes = o.topes ?? TOPES_DEFAULT;
  const ejecutores = Array.from({ length: Math.max(1, o.paralelo ?? PARALELO_DEFAULT) }, (_, i) =>
    creaEjecutor({ motor, volumen, datos: join(o.raiz, `ejecutor-${i + 1}`), libro, topes, departamentos: [DEPARTAMENTO], ...(o.dormir ? { dormir: o.dormir } : {}) }));
  const supervisor = creaSupervisor({ reglas: new Map([[DEPARTAMENTO, cargaReglasComoFunciona()]]), chequeos: creaChequeos(), volumen, referencia: () => ({ repo: o.repo }) });
  const puertoS: PuertoSupervisor = { async juzga(_i, r) { return supervisor.juzga(r); }, async huella(_i, w) { return supervisor.huella(w); } };
  const almacen = new AlmacenMemoria();
  let orq: Orquestador | null = null;
  const departamento = departamentoComoFunciona({ volumen, lee: (inq, id) => orq!.lee(inq, id) });
  orq = creaOrquestador({ almacen, ejecutor: grupoDeEjecutores(ejecutores), supervisor: puertoS, departamentos: [departamento], pausaMs: 200, ...(o.dormir ? { dormir: o.dormir } : {}) });
  return { orq, volumen, libro };
}

export interface TareaInforme {
  readonly task_id: string;
  readonly tipo: string;
  readonly estado: string;
  readonly intentos: number;
  readonly motivo: string | null;
  /** Los archivos del artefacto aprobado; vacío si no se aprobó. */
  readonly archivos: readonly string[];
}

export interface Informe {
  readonly solicitud: string;
  readonly fase: string;
  readonly rechazo: string | null;
  readonly tareas: readonly TareaInforme[];
  /** La explicación aprobada, si la hay. */
  readonly explicacion: string | null;
  readonly gasto: ResumenGasto & { readonly proveedorUsd: number };
}

export const INQUILINO = 'laboratorio';

export async function informe(t: TrioComoFunciona, v: VistaSolicitud): Promise<Informe> {
  const tareas: TareaInforme[] = [];
  for (const x of v.tareas) {
    const f = await t.orq.lee(INQUILINO, x.task_id);
    const tipo = tipoDeTarea(x.task_id);
    const archivos = f?.estado === 'aprobada' && f.resultado && tipo ? ARCHIVOS[tipo].map((a) => join(t.volumen, f.resultado!.worktree, a)) : [];
    tareas.push({ task_id: x.task_id, tipo: tipo ?? '?', estado: x.estado, intentos: x.intentos, motivo: x.motivo, archivos });
  }
  const explicacion = tareas.find((x) => x.tipo === 'explicar' && x.archivos.length)?.archivos.find((a) => a.endsWith('.md')) ?? null;
  const filas = t.libro.filas();
  return {
    solicitud: v.id, fase: v.fase, rechazo: v.rechazo, tareas, explicacion,
    gasto: { ...resumen(filas), proveedorUsd: filas.reduce((n, f) => n + (f.costoProveedorUsd ?? 0), 0) },
  };
}

/** Pide, espera cada fase y avanza hasta `lista` (o hasta que una fase se rechace). */
export async function explica(t: TrioComoFunciona, entrada: Record<string, unknown>): Promise<Informe> {
  let v: VistaSolicitud | null = await t.orq.pide(INQUILINO, DEPARTAMENTO, entrada);
  for (let i = 0; v && v.fase !== 'lista' && v.fase !== 'rechazada' && i < FASES_MAX; i += 1) {
    await t.orq.quietas();
    v = await t.orq.responde(INQUILINO, v.id, {});
  }
  if (!v) throw new Error('la solicitud desapareció del almacén');
  return informe(t, v);
}
