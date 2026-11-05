/**
 * El Orquestador: entiende, reparte, lleva el estado y el reintento. No escribe el trabajo, no
 * aprueba y no toca credenciales. Es el único escritor del estado.
 *
 * Reglas que vienen de la autopsia:
 *  - la corrida no vive en ninguna petición: `encarga` responde y la corrida sigue por su cuenta;
 *  - un timeout no significa «caído». Sin estado confirmado se dice eso y se escala a una persona;
 *  - tope de intentos: al llegar, escala. Un hallazgo que pide a una persona escala sin reintentar;
 *  - aprobar es de una persona, sobre la huella exacta, y aprobar no es publicar.
 */
import { randomUUID } from 'node:crypto';
import { SIN_ESTADO_CONFIRMADO, SinEstadoConfirmado } from '../errores.js';
import { transicionValida, validarTarea, type Estado, type Hallazgo, type Resultado, type Tarea, type Veredicto } from '../contrato.js';
import type { EstadoEjecucion } from '../ejecutor/ejecutor.js';
import type { AlmacenTrio, FilaTarea, Solicitud } from './almacen.js';

export interface PuertoEjecutor {
  encarga(tarea: Tarea): Promise<void>;
  estado(inquilino: string, taskId: string, intento: number): Promise<EstadoEjecucion>;
}

export interface PuertoSupervisor {
  juzga(inquilino: string, resultado: Resultado): Promise<Veredicto>;
  huella(inquilino: string, worktree: string): Promise<string | null>;
}

export type PasoDepartamento =
  | { readonly tipo: 'pregunta'; readonly fase: string; readonly pregunta: string; readonly vistaPrevia?: unknown; readonly datos: Record<string, unknown> }
  | { readonly tipo: 'tareas'; readonly fase: string; readonly datos: Record<string, unknown>; readonly tareas: readonly TareaNueva[] }
  | { readonly tipo: 'rechazo'; readonly motivo: string };

export type TareaNueva = Omit<Partial<Tarea>, 'task_id' | 'inquilino' | 'intento'> & { readonly task_id?: string; readonly objetivo: string; readonly criterios_aceptacion: readonly string[] };

/** Un departamento le dice al Orquestador cuál es el siguiente paso. Sin modelo. */
export interface Departamento {
  readonly nombre: string;
  avanza(s: Solicitud, entrada: Record<string, unknown>): Promise<PasoDepartamento>;
}

export interface OpcionesOrquestador {
  readonly almacen: AlmacenTrio;
  readonly ejecutor: PuertoEjecutor;
  readonly supervisor: PuertoSupervisor;
  readonly departamentos: readonly Departamento[];
  readonly reloj?: () => number;
  readonly dormir?: (ms: number) => Promise<void>;
  readonly pausaMs?: number;
  /** Cuánto se espera un resultado antes de decir que no hay estado confirmado. */
  readonly plazoMs?: number;
  /** Fallos seguidos de consulta que se toleran antes de escalar. */
  readonly sinEstadoMax?: number;
}

export type RespuestaAprobacion = { readonly ok: true; readonly huella: string } | { readonly ok: false; readonly motivo: string };

export interface VistaSolicitud {
  readonly id: string;
  readonly fase: string;
  readonly pregunta: string | null;
  readonly vista_previa: unknown;
  readonly rechazo: string | null;
  readonly tareas: readonly { task_id: string; estado: Estado; intentos: number; huella: string | null; motivo: string | null; objetivo: string }[];
}

export interface Orquestador {
  pide(inquilino: string, departamento: string, entrada: Record<string, unknown>, id?: string): Promise<VistaSolicitud>;
  responde(inquilino: string, id: string, entrada: Record<string, unknown>): Promise<VistaSolicitud | null>;
  vista(inquilino: string, id: string): Promise<VistaSolicitud | null>;
  encarga(inquilino: string, t: TareaNueva, solicitudId?: string | null): Promise<FilaTarea>;
  lee(inquilino: string, taskId: string): Promise<FilaTarea | null>;
  traza(inquilino: string, taskId: string): Promise<{ tipo: string; detalle: Record<string, unknown>; cuando: string }[]>;
  aprueba(inquilino: string, taskId: string, huella: string, persona: string): Promise<RespuestaAprobacion>;
  vigencia(inquilino: string, taskId: string): Promise<'vigente' | 'revocada' | 'sin_aprobar'>;
  relanza(inquilino: string, taskId: string): Promise<boolean>;
  cancela(inquilino: string, taskId: string): Promise<boolean>;
  recuperaHuerfanas(inquilinos: readonly string[]): Promise<string[]>;
  /** Espera las corridas en vuelo. Para pruebas y para apagar limpio. */
  quietas(): Promise<void>;
}

const OBSERVACIONES_MAX = 20;
const dormirDe = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });

const observaciones = (hallazgos: readonly Hallazgo[]) => hallazgos.slice(0, OBSERVACIONES_MAX)
  .map((h) => `${h.regla}: ${h.evidencia}${h.archivo ? ` (${h.archivo})` : ''}`);

export function creaOrquestador(o: OpcionesOrquestador): Orquestador {
  const reloj = o.reloj ?? Date.now;
  const dormir = o.dormir ?? dormirDe;
  const pausaMs = o.pausaMs ?? 250;
  const plazoMs = o.plazoMs ?? 900_000;
  const sinEstadoMax = o.sinEstadoMax ?? 5;
  const corridas = new Map<string, Promise<void>>();
  const nombres = o.departamentos.map((d) => d.nombre);
  const a = o.almacen;

  const anota = (inq: string, taskId: string, tipo: string, detalle: Record<string, unknown> = {}) =>
    a.anotaEvento(inq, { task_id: taskId, tipo, detalle, cuando: new Date(reloj()).toISOString() });

  async function pasa(f: FilaTarea, hacia: Estado, cambios: Parameters<AlmacenTrio['cambiaTarea']>[2] = {}): Promise<FilaTarea> {
    const actual = await a.leeTarea(f.inquilino, f.task_id);
    if (!actual) throw new Error(`tarea desaparecida: ${f.task_id}`);
    if (!transicionValida(actual.estado, hacia)) throw new Error(`transición inválida: ${actual.estado} → ${hacia}`);
    await a.cambiaTarea(f.inquilino, f.task_id, { ...cambios, estado: hacia });
    await anota(f.inquilino, f.task_id, 'estado', { de: actual.estado, a: hacia });
    return { ...actual, ...cambios, estado: hacia };
  }

  async function escala(f: FilaTarea, motivo: string): Promise<void> {
    await anota(f.inquilino, f.task_id, 'escala', { motivo });
    await pasa(f, 'escalada', { motivo });
  }

  type Espera = Extract<EstadoEjecucion, { estado: 'listo' | 'fallo' }> | { estado: 'sin_confirmar'; detalle: string };

  async function esperaResultado(f: FilaTarea, intento: number): Promise<Espera> {
    const limite = reloj() + plazoMs;
    let fallos = 0;
    for (;;) {
      try {
        const e = await o.ejecutor.estado(f.inquilino, f.task_id, intento);
        if (e.estado === 'listo' || e.estado === 'fallo') return e;
        if (e.estado === 'desconocido') { fallos += 1; } else { fallos = 0; }
      } catch (err) {
        if (!(err instanceof SinEstadoConfirmado)) throw err;
        fallos += 1;
        await anota(f.inquilino, f.task_id, 'sin_estado', { intento, detalle: err.message });
      }
      if (fallos > sinEstadoMax) return { estado: 'sin_confirmar', detalle: `${fallos} consultas sin respuesta` };
      if (reloj() > limite) return { estado: 'sin_confirmar', detalle: `plazo de ${plazoMs} ms agotado` };
      await dormir(pausaMs);
    }
  }

  async function juzga(f: FilaTarea, r: Resultado): Promise<Veredicto | null> {
    for (let i = 0; i <= sinEstadoMax; i += 1) {
      try {
        return await o.supervisor.juzga(f.inquilino, r);
      } catch (err) {
        if (!(err instanceof SinEstadoConfirmado)) throw err;
        await anota(f.inquilino, f.task_id, 'sin_estado', { detalle: err.message });
        await dormir(pausaMs);
      }
    }
    return null;
  }

  /** Un intento: de la tarea al veredicto. Devuelve la fila, o `null` si la corrida ya terminó. */
  async function unIntento(fila: FilaTarea, n: number): Promise<FilaTarea | null> {
    let f = await pasa(fila, 'en_ejecucion', { intentos: n });
    const tarea: Tarea = { ...f.tarea, intento: n };
    await anota(f.inquilino, f.task_id, 'tarea', { intento: n, observaciones: tarea.observaciones });
    await o.ejecutor.encarga(tarea);
    const e = await esperaResultado(f, n);
    if (e.estado === 'sin_confirmar') { await escala(f, `${SIN_ESTADO_CONFIRMADO}: ${e.detalle}`); return null; }
    if (e.estado === 'fallo') { await escala(f, `${e.tipo}: ${e.motivo}`); return null; }
    await anota(f.inquilino, f.task_id, 'resultado', { intento: n, worktree: e.resultado.worktree, archivos: e.resultado.archivos.length, afirma: e.resultado.artefactos });
    f = await pasa(f, 'en_revision', { resultado: e.resultado });
    const v = await juzga(f, e.resultado);
    if (!v) { await escala(f, `${SIN_ESTADO_CONFIRMADO}: el Supervisor no respondió`); return null; }
    await anota(f.inquilino, f.task_id, 'veredicto', { intento: n, veredicto: v.veredicto, huella: v.huella ?? null, gates: v.gates.length, hallazgos: v.hallazgos });
    if (v.veredicto === 'aprobado') {
      await pasa(f, 'aprobada', { veredicto: v, huella: v.huella ?? null, motivo: null });
      await anota(f.inquilino, f.task_id, 'espera_persona', { huella: v.huella ?? null });
      return null;
    }
    f = await pasa(f, 'rechazada', { veredicto: v, tarea: { ...f.tarea, observaciones: observaciones(v.hallazgos) } });
    if (v.hallazgos.some((h) => h.escalar)) { await escala(f, `sin veredicto: ${v.hallazgos.find((h) => h.escalar)?.evidencia ?? ''}`); return null; }
    if (n >= tarea.limites.intentos_max) { await escala(f, `${n} intentos sin pasar el Supervisor`); return null; }
    return f;
  }

  async function corre(fila: FilaTarea): Promise<void> {
    let f: FilaTarea | null = fila;
    while (f) f = await unIntento(f, f.intentos + 1);
  }

  function lanza(f: FilaTarea): void {
    const c = `${f.inquilino}/${f.task_id}`;
    const corrida = corre(f).catch(async (err: unknown) => {
      const motivo = err instanceof Error ? err.message : String(err);
      console.error(`[orquestador] la corrida ${f.task_id} se detuvo: ${motivo}`);
      const actual = await a.leeTarea(f.inquilino, f.task_id);
      if (actual && transicionValida(actual.estado, 'escalada')) await escala(actual, motivo);
      else await anota(f.inquilino, f.task_id, 'fallo_de_corrida', { motivo });
    }).finally(() => { corridas.delete(c); });
    corridas.set(c, corrida);
  }

  async function encarga(inquilino: string, t: TareaNueva, solicitudId: string | null = null): Promise<FilaTarea> {
    const tarea = validarTarea({ ...t, task_id: t.task_id ?? `t-${randomUUID().slice(0, 13)}`, inquilino }, { departamentos: nombres });
    const f: FilaTarea = {
      task_id: tarea.task_id, inquilino, solicitud_id: solicitudId, departamento: tarea.departamento, estado: 'recibida', intentos: 0,
      tarea, resultado: null, veredicto: null, huella: null, motivo: null,
    };
    await a.creaTarea(f);
    await anota(inquilino, f.task_id, 'recibida', { objetivo: tarea.objetivo });
    lanza(f);
    return f;
  }

  async function vista(inquilino: string, id: string): Promise<VistaSolicitud | null> {
    const s = await a.leeSolicitud(inquilino, id);
    if (!s) return null;
    const filas = await Promise.all(s.tareas.map((t) => a.leeTarea(inquilino, t)));
    return {
      id: s.id, fase: s.fase, pregunta: s.pregunta, vista_previa: s.vista_previa, rechazo: s.rechazo,
      tareas: filas.filter((f): f is FilaTarea => f !== null).map((f) => ({
        task_id: f.task_id, estado: f.estado, intentos: f.intentos, huella: f.huella, motivo: f.motivo, objetivo: f.tarea.objetivo,
      })),
    };
  }

  async function aplica(s: Solicitud, paso: PasoDepartamento): Promise<VistaSolicitud | null> {
    if (paso.tipo === 'rechazo') {
      await a.guardaSolicitud({ ...s, fase: 'rechazada', pregunta: null, rechazo: paso.motivo });
    } else if (paso.tipo === 'pregunta') {
      await a.guardaSolicitud({ ...s, fase: paso.fase, pregunta: paso.pregunta, vista_previa: paso.vistaPrevia ?? null, datos: paso.datos });
    } else {
      const ids: string[] = [];
      await a.guardaSolicitud({ ...s, fase: paso.fase, pregunta: null, vista_previa: null, datos: paso.datos });
      for (const t of paso.tareas) ids.push((await encarga(s.inquilino, { ...t, departamento: s.departamento }, s.id)).task_id);
      await a.guardaSolicitud({ ...s, fase: paso.fase, pregunta: null, vista_previa: null, datos: paso.datos, tareas: [...s.tareas, ...ids] });
    }
    return vista(s.inquilino, s.id);
  }

  const departamento = (n: string) => o.departamentos.find((d) => d.nombre === n);

  return {
    async pide(inquilino, nombre, entrada, id = `s-${randomUUID().slice(0, 13)}`) {
      const d = departamento(nombre);
      if (!d) throw new Error(`departamento sin cargar: ${nombre}`);
      const s: Solicitud = { id, inquilino, departamento: nombre, fase: 'nueva', pregunta: null, vista_previa: null, datos: {}, tareas: [], rechazo: null };
      await a.guardaSolicitud(s);
      return (await aplica(s, await d.avanza(s, entrada)))!;
    },
    async responde(inquilino, id, entrada) {
      const s = await a.leeSolicitud(inquilino, id);
      if (!s) return null;
      const d = departamento(s.departamento);
      if (!d) throw new Error(`departamento sin cargar: ${s.departamento}`);
      return aplica(s, await d.avanza(s, entrada));
    },
    vista,
    encarga,
    lee: (inquilino, taskId) => a.leeTarea(inquilino, taskId),
    traza: (inquilino, taskId) => a.eventos(inquilino, taskId),
    async aprueba(inquilino, taskId, huella, persona) {
      const f = await a.leeTarea(inquilino, taskId);
      if (!f) return { ok: false, motivo: 'tarea o recurso no encontrado' };
      if (f.estado !== 'aprobada') return { ok: false, motivo: `la tarea no espera aprobación: está en ${f.estado}` };
      if (f.huella !== huella) return { ok: false, motivo: 'la huella no es la que juzgó el Supervisor' };
      const actual = f.resultado ? await o.supervisor.huella(inquilino, f.resultado.worktree) : null;
      if (actual !== huella) {
        await anota(inquilino, taskId, 'aprobacion_negada', { motivo: 'el paquete cambió después de juzgarse', huella, actual });
        return { ok: false, motivo: 'el paquete cambió después de juzgarse: hay que volver a revisarlo' };
      }
      const cuando = new Date(reloj()).toISOString();
      await a.guardaAprobacion(inquilino, { task_id: taskId, huella, persona, cuando });
      await pasa(f, 'concretada');
      await anota(inquilino, taskId, 'aprobada_por_persona', { huella, persona });
      return { ok: true, huella };
    },
    async vigencia(inquilino, taskId) {
      const ap = await a.aprobacion(inquilino, taskId);
      const f = await a.leeTarea(inquilino, taskId);
      if (!ap || !f?.resultado) return 'sin_aprobar';
      return (await o.supervisor.huella(inquilino, f.resultado.worktree)) === ap.huella ? 'vigente' : 'revocada';
    },
    async relanza(inquilino, taskId) {
      const f = await a.leeTarea(inquilino, taskId);
      if (!f || f.estado !== 'escalada') return false;
      lanza(await pasa(f, 'recibida', { motivo: null }));
      return true;
    },
    async cancela(inquilino, taskId) {
      const f = await a.leeTarea(inquilino, taskId);
      if (!f || !transicionValida(f.estado, 'cancelada')) return false;
      await pasa(f, 'cancelada');
      return true;
    },
    async recuperaHuerfanas(inquilinos) {
      const salida: string[] = [];
      for (const inq of inquilinos) {
        for (const f of await a.enVuelo(inq)) {
          if (f.intentos >= f.tarea.limites.intentos_max) { await escala(f, `${SIN_ESTADO_CONFIRMADO}: quedó en vuelo y sin intentos`); salida.push(`${f.task_id}→escalada`); continue; }
          lanza(await pasa(f, 'recibida'));
          salida.push(`${f.task_id}→recibida`);
        }
      }
      return salida;
    },
    async quietas() {
      while (corridas.size > 0) await Promise.all(corridas.values());
    },
  };
}
