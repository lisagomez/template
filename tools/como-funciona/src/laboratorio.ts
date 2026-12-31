/**
 * El trío del departamento en un solo proceso: Orquestador con el departamento y el enjambre, un grupo de Ejecutores
 * con el motor (tantas tareas a la vez como Ejecutores, como los exploradores de pstack) y el Supervisor con los
 * chequeos. `explica` pide, espera a que el plan cierre y devuelve el informe: qué se aprobó, qué se escaló, dónde quedó
 * cada artefacto y cuánto costó cada intento.
 *
 * Aquí no hay aprobación por huella: una explicación no se concreta en nada. Lo que el Supervisor aprobó es lo que se
 * presenta, y el juicio sobre una crítica sigue siendo de quien lidera y del laboratorio.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AlmacenMemoria, LibroDeGasto, creaEjecutor, creaOrquestador, creaSupervisor, gastoDeTareas, grupoDeEjecutores, resumen, validaReglas,
  type FilaGasto, type Orquestador, type PuertoSupervisor, type ResumenEnjambre, type ResumenGasto, type Topes, type VistaSolicitud,
} from '../../trio/dist/index.js';
import type { Agente, Uso } from '../../trio/dist/agente/index.js';
import { CHEQUEOS, EXIGIDAS, creaChequeos } from './chequeos.js';
import { ARCHIVOS, tipoDeTarea } from './contrato.js';
import { DEPARTAMENTO, departamentoComoFunciona } from './departamento.js';
import { motorComoFunciona, type OpcionesMotor } from './motor.js';

export const RUTA_REGLAS = join(dirname(fileURLToPath(import.meta.url)), '..', 'reglas', 'como-funciona.json');

/** En USD equivalentes de API. Una pregunta con críticos cabe; un bucle de rechazos no. */
export const TOPES_DEFAULT: Topes = { porTareaUsd: 4, porInquilinoUsd: 20, totalUsd: 20, ventana: { ms: 3_600_000, usd: 20 }, supuestoSinDatoUsd: 1 };
export const PARALELO_DEFAULT = 4;
/**
 * Encendido: medido en una exploración real (corrida 5, 2026-12-31), cada reintento retomado costó unos 0,04 USD
 * contra 0,19 a 0,30 de un intento desde cero, y los dos pasaron el Supervisor.
 */
export const RETOMAR_DEFAULT = true;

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
  /** Retomar la conversación tras un rechazo (ver `OpcionesMotor.retomar`). Por defecto, `RETOMAR_DEFAULT`. */
  readonly retomar?: boolean;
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

export function armaTrio(o: OpcionesTrio): TrioComoFunciona {
  const volumen = join(o.raiz, 'volumen');
  const libro = new LibroDeGasto(join(o.raiz, 'gasto.jsonl'));
  const motor = motorComoFunciona({
    agente: o.agente, modelo: o.modelo, costea: o.costea, trabajador: o.trabajador, repo: o.repo, volumen, retomar: o.retomar ?? RETOMAR_DEFAULT,
    ...(o.presupuestos ? { presupuestos: o.presupuestos } : {}),
  });
  const topes = o.topes ?? TOPES_DEFAULT;
  const paralelo = Math.max(1, o.paralelo ?? PARALELO_DEFAULT);
  const ejecutores = Array.from({ length: paralelo }, (_, i) =>
    creaEjecutor({ motor, volumen, datos: join(o.raiz, `ejecutor-${i + 1}`), libro, topes, departamentos: [DEPARTAMENTO], ...(o.dormir ? { dormir: o.dormir } : {}) }));
  const supervisor = creaSupervisor({ reglas: new Map([[DEPARTAMENTO, cargaReglasComoFunciona()]]), chequeos: creaChequeos(), volumen, referencia: () => ({ repo: o.repo }) });
  const puertoS: PuertoSupervisor = { async juzga(_i, r) { return supervisor.juzga(r); }, async huella(_i, w) { return supervisor.huella(w); } };
  const almacen = new AlmacenMemoria();
  let orq: Orquestador | null = null;
  const departamento = departamentoComoFunciona({ volumen, lee: (inq, id) => orq!.lee(inq, id), fanOut: paralelo });
  orq = creaOrquestador({
    almacen, ejecutor: grupoDeEjecutores(ejecutores), supervisor: puertoS, departamentos: [departamento], pausaMs: 200,
    gasto: gastoDeTareas(libro, topes.supuestoSinDatoUsd), ...(o.dormir ? { dormir: o.dormir } : {}),
  });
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
  /** Lo que costó cada intento. Un intento con dos llamadas es uno que quiso retomar y empezó de cero. */
  readonly intentosGasto: readonly IntentoGasto[];
}

export interface IntentoGasto {
  readonly intento: number;
  readonly llamadas: number;
  readonly usd: number | null;
  readonly proveedorUsd: number | null;
}

const suma = (xs: readonly (number | null)[]) => (xs.some((x) => x === null) ? null : xs.reduce<number>((n, x) => n + x!, 0));

function porIntento(filas: readonly FilaGasto[], taskId: string): IntentoGasto[] {
  const de = filas.filter((f) => f.task_id === taskId);
  return [...new Set(de.map((f) => f.intento))].sort((a, b) => a - b).map((intento) => {
    const xs = de.filter((f) => f.intento === intento);
    return { intento, llamadas: xs.length, usd: suma(xs.map((f) => f.costoUsd)), proveedorUsd: suma(xs.map((f) => f.costoProveedorUsd ?? null)) };
  });
}

export interface Informe {
  readonly solicitud: string;
  readonly fase: string;
  readonly rechazo: string | null;
  readonly tareas: readonly TareaInforme[];
  /** La explicación aprobada, si la hay. */
  readonly explicacion: string | null;
  /** Cómo cerró el plan: completo o escalado, con su motivo (un presupuesto agotado, por ejemplo). */
  readonly enjambre: ResumenEnjambre | null;
  readonly gasto: ResumenGasto & { readonly proveedorUsd: number };
}

export const INQUILINO = 'laboratorio';

export async function informe(t: TrioComoFunciona, v: VistaSolicitud): Promise<Informe> {
  const tareas: TareaInforme[] = [];
  const filas = t.libro.filas();
  for (const x of v.tareas) {
    const f = await t.orq.lee(INQUILINO, x.task_id);
    const tipo = tipoDeTarea(x.task_id);
    const archivos = f?.estado === 'aprobada' && f.resultado && tipo ? ARCHIVOS[tipo].map((a) => join(t.volumen, f.resultado!.worktree, a)) : [];
    tareas.push({ task_id: x.task_id, tipo: tipo ?? '?', estado: x.estado, intentos: x.intentos, motivo: x.motivo, archivos, intentosGasto: porIntento(filas, x.task_id) });
  }
  const explicacion = tareas.find((x) => x.tipo === 'explicar' && x.archivos.length)?.archivos.find((a) => a.endsWith('.md')) ?? null;
  return {
    solicitud: v.id, fase: v.fase, rechazo: v.rechazo, tareas, explicacion, enjambre: v.enjambre,
    gasto: { ...resumen(filas), proveedorUsd: filas.reduce((n, f) => n + (f.costoProveedorUsd ?? 0), 0) },
  };
}

/**
 * Pide y espera a que el plan cierre. No hay fases que empujar: el Orquestador lanza cada tarea cuando terminaron las
 * suyas y, al cerrar, el departamento deja la solicitud en `lista` o la rechaza.
 */
export async function explica(t: TrioComoFunciona, entrada: Record<string, unknown>): Promise<Informe> {
  const pedida = await t.orq.pide(INQUILINO, DEPARTAMENTO, entrada);
  await t.orq.quietas();
  const v = await t.orq.vista(INQUILINO, pedida.id);
  if (!v) throw new Error('la solicitud desapareció del almacén');
  return informe(t, v);
}
