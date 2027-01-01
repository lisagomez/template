/**
 * El trío del departamento en un solo proceso: Orquestador con el departamento y el enjambre, un grupo de Ejecutores
 * con el motor de escritura y el Supervisor con sus chequeos y su banco aislado. `construye` pide, espera a que el plan
 * cierre y devuelve el informe: la entrega con su huella, qué se escaló y cuánto costó cada intento.
 *
 * Aprobado por el Supervisor no es concretado. La entrega queda como paquete (base y parche) con su huella; concretarla
 * en una rama es de una persona, con esa huella (`concreta`). Nada aquí hace push, abre un PR ni toca la rama actual.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AlmacenMemoria, LibroDeGasto, creaEjecutor, creaOrquestador, creaSupervisor, gastoDeTareas, gastoPorIntento, grupoDeEjecutores, resumen, validaReglas,
  type AlmacenTrio, type IntentoGasto, type Orquestador, type PuertoSupervisor, type ResumenEnjambre, type ResumenGasto, type Topes, type VistaSolicitud,
} from '../../trio/dist/index.js';
import type { Agente, Uso } from '../../trio/dist/agente/index.js';
import type { Ejecuta } from './aislado.js';
import { cierraArbol, leeParche } from './arbol.js';
import type { ReferenciaSoftware } from './banco.js';
import { CHEQUEOS, EXIGIDAS, creaChequeos } from './chequeos.js';
import { esquemaContexto, tipoDeTarea } from './contrato.js';
import { DEPARTAMENTO, departamentoSoftware } from './departamento.js';
import { motorSoftware, type OpcionesMotor } from './motor.js';

export const RUTA_REGLAS = join(dirname(fileURLToPath(import.meta.url)), '..', 'reglas', 'software.json');
export const INQUILINO = 'laboratorio';
/** En USD equivalentes de API. Una feature con dos reintentos cabe; un bucle de rechazos no. */
export const TOPES_DEFAULT: Topes = { porTareaUsd: 10, porInquilinoUsd: 40, totalUsd: 40, ventana: { ms: 3_600_000, usd: 40 }, supuestoSinDatoUsd: 2 };
/** Dos a la vez: cada parte abre su árbol, y el Supervisor juzga de a uno. */
export const PARALELO_DEFAULT = 2;

export interface OpcionesTrio {
  readonly repo: string;
  /** Carpeta de esta corrida: volumen, árboles, gasto y fallos. */
  readonly raiz: string;
  /** El agente con superficie `escritura`. */
  readonly agente: Agente;
  readonly modelo: OpcionesMotor['modelo'];
  readonly costea: (clase: string, uso: Uso) => number | null;
  /** La ruta, relativa al repo, de `trabajador.md`: el agente la lee en su árbol. */
  readonly trabajador: string;
  /** El aislamiento del Supervisor; `null` si no hay, y entonces nada de lo escrito por el modelo corre ni se aprueba. */
  readonly ejecuta: Ejecuta | null;
  readonly retomar?: boolean;
  readonly topes?: Topes;
  readonly paralelo?: number;
  readonly dormir?: (ms: number) => Promise<void>;
  readonly plazos?: ReferenciaSoftware['plazos'];
}

export interface TrioSoftware {
  readonly orq: Orquestador;
  /** Para leer la solicitud entera (la vista no trae sus datos). Solo lectura: el único que escribe es el Orquestador. */
  readonly almacen: AlmacenTrio;
  readonly volumen: string;
  readonly libro: LibroDeGasto;
  readonly arboles: string;
  readonly repo: string;
}

export function cargaReglasSoftware() {
  return validaReglas(JSON.parse(readFileSync(RUTA_REGLAS, 'utf8')), { chequeos: new Set(CHEQUEOS), exigidas: { [DEPARTAMENTO]: [...EXIGIDAS] } });
}

export function armaTrio(o: OpcionesTrio): TrioSoftware {
  const volumen = join(o.raiz, 'volumen');
  const arboles = join(o.raiz, 'arboles');
  const libro = new LibroDeGasto(join(o.raiz, 'gasto.jsonl'));
  const motor = motorSoftware({ agente: o.agente, modelo: o.modelo, costea: o.costea, trabajador: o.trabajador, repo: o.repo, volumen, arboles, retomar: o.retomar ?? true });
  const topes = o.topes ?? TOPES_DEFAULT;
  const paralelo = Math.max(1, o.paralelo ?? PARALELO_DEFAULT);
  const ejecutores = Array.from({ length: paralelo }, (_, i) =>
    creaEjecutor({ motor, volumen, datos: join(o.raiz, `ejecutor-${i + 1}`), libro, topes, departamentos: [DEPARTAMENTO], ...(o.dormir ? { dormir: o.dormir } : {}) }));
  let orq: Orquestador | null = null;
  const referencia: ReferenciaSoftware = {
    repo: o.repo, arboles: join(o.raiz, 'juicio'), ejecuta: o.ejecuta, ...(o.plazos ? { plazos: o.plazos } : {}),
    async declarado(inq, taskId) {
      const c = esquemaContexto.safeParse((await orq!.lee(inq ?? INQUILINO, taskId))?.tarea.contexto);
      return c.success ? { base: c.data.base, alcance: c.data.alcance, revision: c.data.revision } : null;
    },
  };
  const supervisor = creaSupervisor({ reglas: new Map([[DEPARTAMENTO, cargaReglasSoftware()]]), chequeos: creaChequeos(), volumen, referencia: () => referencia });
  const puertoS: PuertoSupervisor = { async juzga(_i, r) { return supervisor.juzga(r); }, async huella(_i, w) { return supervisor.huella(w); } };
  const departamento = departamentoSoftware({ repo: o.repo, lee: (inq, id) => orq!.lee(inq, id), fanOut: paralelo });
  const almacen = new AlmacenMemoria();
  orq = creaOrquestador({
    almacen, ejecutor: grupoDeEjecutores(ejecutores), supervisor: puertoS, departamentos: [departamento], pausaMs: 200,
    gasto: gastoDeTareas(libro, topes.supuestoSinDatoUsd), ...(o.dormir ? { dormir: o.dormir } : {}),
  });
  return { orq, almacen, volumen, libro, arboles, repo: o.repo };
}

export interface TareaInforme {
  readonly task_id: string;
  readonly tipo: string;
  readonly estado: string;
  readonly intentos: number;
  readonly motivo: string | null;
  readonly intentosGasto: readonly IntentoGasto[];
  /**
   * Lo que rechazó el Supervisor en el último veredicto, si la tarea no se aprobó: con qué se escala (Hermes: «último
   * hallazgo: …»). Medido el 2026-12-31: sin esto, una tarea escalada solo decía «3 intentos sin pasar».
   */
  readonly ultimosHallazgos: readonly string[];
}

export interface Entrega {
  readonly task_id: string;
  /** La carpeta del paquete aprobado (base, parche y lo que el agente afirmó). */
  readonly paquete: string;
  readonly base: string;
  /** Lo que juzgó el Supervisor: concretar exige esta huella. */
  readonly huella: string;
  readonly archivos: readonly string[];
}

export interface Informe {
  readonly solicitud: string;
  readonly fase: string;
  readonly rechazo: string | null;
  readonly objetivo: string;
  readonly tareas: readonly TareaInforme[];
  /** La entrega aprobada, lista para la persona; `null` si no hay. */
  readonly entrega: Entrega | null;
  readonly enjambre: ResumenEnjambre | null;
  readonly gasto: ResumenGasto & { readonly proveedorUsd: number };
}

const HALLAZGOS_INFORME = 6;

async function ultimos(t: TrioSoftware, taskId: string): Promise<string[]> {
  const veredictos = (await t.orq.traza(INQUILINO, taskId)).filter((e) => e.tipo === 'veredicto');
  const hs = (veredictos.at(-1)?.detalle.hallazgos ?? []) as { regla?: string; evidencia?: string; archivo?: string }[];
  return hs.slice(0, HALLAZGOS_INFORME).map((h) => `${h.regla ?? '?'}${h.archivo ? ` (${h.archivo})` : ''}: ${String(h.evidencia ?? '').slice(0, 400)}`);
}

export async function informe(t: TrioSoftware, v: VistaSolicitud, objetivo: string): Promise<Informe> {
  const filas = t.libro.filas();
  const tareas: TareaInforme[] = [];
  for (const x of v.tareas) {
    tareas.push({
      task_id: x.task_id, tipo: tipoDeTarea(x.task_id) ?? '?', estado: x.estado, intentos: x.intentos, motivo: x.motivo,
      intentosGasto: gastoPorIntento(filas, x.task_id), ultimosHallazgos: x.estado === 'aprobada' ? [] : await ultimos(t, x.task_id),
    });
  }
  const id = v.fase === 'lista' ? String((await t.almacen.leeSolicitud(INQUILINO, v.id))?.datos.entrega ?? '') : '';
  const f = id ? await t.orq.lee(INQUILINO, id) : null;
  let entrega: Entrega | null = null;
  if (f?.estado === 'aprobada' && f.resultado && f.huella) {
    const paquete = join(t.volumen, f.resultado.worktree);
    const parche = readFileSync(join(paquete, 'cambio.patch'), 'utf8');
    entrega = { task_id: id, paquete, base: readFileSync(join(paquete, 'base'), 'utf8').trim(), huella: f.huella, archivos: leeParche(parche).map((c) => c.ruta) };
  }
  return {
    solicitud: v.id, fase: v.fase, rechazo: v.rechazo, objetivo, tareas, entrega, enjambre: v.enjambre,
    gasto: { ...resumen(filas), proveedorUsd: filas.reduce((n, x) => n + (x.costoProveedorUsd ?? 0), 0) },
  };
}

/** Quita los árboles de trabajo de la corrida. Los paquetes quedan en el volumen. */
export function cierraArboles(t: TrioSoftware): void {
  if (!existsSync(t.arboles)) return;
  for (const inq of readdirSync(t.arboles)) for (const tarea of readdirSync(join(t.arboles, inq))) cierraArbol(t.repo, join(t.arboles, inq, tarea));
}

/** Pide, espera a que el plan cierre y devuelve el informe. Los árboles de trabajo se quitan al final, pase lo que pase. */
export async function construye(t: TrioSoftware, entrada: Record<string, unknown>): Promise<Informe> {
  try {
    const pedida = await t.orq.pide(INQUILINO, DEPARTAMENTO, entrada);
    await t.orq.quietas();
    const v = await t.orq.vista(INQUILINO, pedida.id);
    if (!v) throw new Error('la solicitud desapareció del almacén');
    return await informe(t, v, String(entrada.objetivo ?? ''));
  } finally {
    cierraArboles(t);
  }
}
