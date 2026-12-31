/**
 * El Orquestador: entiende, reparte, lleva el estado y el reintento. No escribe el trabajo, no
 * aprueba y no toca credenciales. Es el único escritor del estado.
 *
 * Reglas que vienen de la autopsia:
 *  - la corrida no vive en ninguna petición: `encarga` responde y la corrida sigue por su cuenta;
 *  - un timeout no significa «caído». Sin estado confirmado se dice eso y se escala a una persona;
 *  - tope de intentos: al llegar, escala. Un hallazgo que pide a una persona escala sin reintentar;
 *  - aprobar es de una persona, sobre la huella exacta, y aprobar no es publicar.
 *
 * Un departamento también puede pedir un PLAN: el enjambre (`./enjambre.ts`). Mientras corre, el departamento no
 * avanza por `responde`; al cerrar, el Orquestador le dice cómo quedó y el departamento decide el siguiente paso.
 */
import { randomUUID } from 'node:crypto';
import { SIN_ESTADO_CONFIRMADO, SinEstadoConfirmado } from '../errores.js';
import { ContratoInvalido, transicionValida, validarTarea, type Estado, type Hallazgo, type Resultado, type Tarea, type Veredicto } from '../contrato.js';
import type { EstadoEjecucion } from '../ejecutor/ejecutor.js';
import type { AlmacenTrio, CambiosTarea, FilaTarea, Solicitud } from './almacen.js';
import { aceptaPlan, decide, enjambreDe, resumenDe, tareaDeSub, type EstadoEnjambre, type EstadoSub, type PlanPedido, type ResumenEnjambre } from './enjambre.js';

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
  | { readonly tipo: 'plan'; readonly fase: string; readonly datos: Record<string, unknown>; readonly plan: PlanPedido }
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
  /** Lo gastado por esas tareas del inquilino. Sin él, un plan no arranca: su presupuesto no se podría leer. */
  readonly gasto?: (inquilino: string, taskIds: readonly string[]) => Promise<number>;
}

export type RespuestaAprobacion = { readonly ok: true; readonly huella: string } | { readonly ok: false; readonly motivo: string };

export interface VistaSolicitud {
  readonly id: string;
  readonly fase: string;
  readonly pregunta: string | null;
  readonly vista_previa: unknown;
  readonly rechazo: string | null;
  readonly tareas: readonly { task_id: string; estado: Estado; intentos: number; huella: string | null; motivo: string | null; objetivo: string }[];
  readonly enjambre: ResumenEnjambre | null;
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
  /** Vuelve a mirar el plan de una solicitud: tras reiniciar, o tras relanzar una sub-tarea escalada. */
  reanuda(inquilino: string, solicitudId: string): Promise<VistaSolicitud | null>;
  /** Espera las corridas en vuelo. Para pruebas y para apagar limpio. */
  quietas(): Promise<void>;
}

const OBSERVACIONES_MAX = 20;
const dormirDe = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });

type Espera = Extract<EstadoEjecucion, { estado: 'listo' | 'fallo' }> | { estado: 'sin_confirmar'; detalle: string };

const observaciones = (hallazgos: readonly Hallazgo[]) => hallazgos.slice(0, OBSERVACIONES_MAX)
  .map((h) => `${h.regla}: ${h.evidencia}${h.archivo ? ` (${h.archivo})` : ''}`);

class OrquestadorTrio implements Orquestador {
  private readonly o: OpcionesOrquestador;
  private readonly a: AlmacenTrio;
  private readonly reloj: () => number;
  private readonly dormir: (ms: number) => Promise<void>;
  private readonly pausaMs: number;
  private readonly plazoMs: number;
  private readonly sinEstadoMax: number;
  private readonly corridas = new Map<string, Promise<void>>();
  /** Un reparto por solicitud a la vez: dos sub-tareas que terminan juntas no lanzan dos veces la siguiente. */
  private readonly repartos = new Map<string, Promise<void>>();
  private readonly nombres: readonly string[];

  constructor(o: OpcionesOrquestador) {
    this.o = o;
    this.a = o.almacen;
    this.reloj = o.reloj ?? Date.now;
    this.dormir = o.dormir ?? dormirDe;
    this.pausaMs = o.pausaMs ?? 250;
    this.plazoMs = o.plazoMs ?? 900_000;
    this.sinEstadoMax = o.sinEstadoMax ?? 5;
    this.nombres = o.departamentos.map((d) => d.nombre);
  }

  private anota(inq: string, taskId: string, tipo: string, detalle: Record<string, unknown> = {}): Promise<void> {
    return this.a.anotaEvento(inq, { task_id: taskId, tipo, detalle, cuando: new Date(this.reloj()).toISOString() });
  }

  private async pasa(f: FilaTarea, hacia: Estado, cambios: CambiosTarea = {}): Promise<FilaTarea> {
    const actual = await this.a.leeTarea(f.inquilino, f.task_id);
    if (!actual) throw new Error(`tarea desaparecida: ${f.task_id}`);
    if (!transicionValida(actual.estado, hacia)) throw new Error(`transición inválida: ${actual.estado} → ${hacia}`);
    await this.a.cambiaTarea(f.inquilino, f.task_id, { ...cambios, estado: hacia });
    await this.anota(f.inquilino, f.task_id, 'estado', { de: actual.estado, a: hacia });
    return { ...actual, ...cambios, estado: hacia };
  }

  private async escala(f: FilaTarea, motivo: string): Promise<void> {
    await this.anota(f.inquilino, f.task_id, 'escala', { motivo });
    await this.pasa(f, 'escalada', { motivo });
  }

  private async esperaResultado(f: FilaTarea, intento: number): Promise<Espera> {
    const limite = this.reloj() + this.plazoMs;
    let fallos = 0;
    for (;;) {
      try {
        const e = await this.o.ejecutor.estado(f.inquilino, f.task_id, intento);
        if (e.estado === 'listo' || e.estado === 'fallo') return e;
        fallos = e.estado === 'desconocido' ? fallos + 1 : 0;
      } catch (err) {
        if (!(err instanceof SinEstadoConfirmado)) throw err;
        fallos += 1;
        await this.anota(f.inquilino, f.task_id, 'sin_estado', { intento, detalle: err.message });
      }
      if (fallos > this.sinEstadoMax) return { estado: 'sin_confirmar', detalle: `${fallos} consultas sin respuesta` };
      if (this.reloj() > limite) return { estado: 'sin_confirmar', detalle: `plazo de ${this.plazoMs} ms agotado` };
      await this.dormir(this.pausaMs);
    }
  }

  private async juzga(f: FilaTarea, r: Resultado): Promise<Veredicto | null> {
    for (let i = 0; i <= this.sinEstadoMax; i += 1) {
      try {
        return await this.o.supervisor.juzga(f.inquilino, r);
      } catch (err) {
        if (!(err instanceof SinEstadoConfirmado)) throw err;
        await this.anota(f.inquilino, f.task_id, 'sin_estado', { detalle: err.message });
        await this.dormir(this.pausaMs);
      }
    }
    return null;
  }

  /** Decide qué sigue tras un veredicto. Devuelve la fila si toca otro intento. */
  private async trasVeredicto(fila: FilaTarea, v: Veredicto, n: number, max: number): Promise<FilaTarea | null> {
    if (v.veredicto === 'aprobado') {
      await this.pasa(fila, 'aprobada', { veredicto: v, huella: v.huella ?? null, motivo: null });
      await this.anota(fila.inquilino, fila.task_id, 'espera_persona', { huella: v.huella ?? null });
      return null;
    }
    const f = await this.pasa(fila, 'rechazada', { veredicto: v, tarea: { ...fila.tarea, observaciones: observaciones(v.hallazgos) } });
    const paraPersona = v.hallazgos.find((h) => h.escalar);
    if (paraPersona) { await this.escala(f, `sin veredicto: ${paraPersona.evidencia}`); return null; }
    if (n >= max) { await this.escala(f, `${n} intentos sin pasar el Supervisor`); return null; }
    return f;
  }

  /** Un intento: de la tarea al veredicto. Devuelve la fila, o `null` si la corrida ya terminó. */
  private async unIntento(fila: FilaTarea, n: number): Promise<FilaTarea | null> {
    let f = await this.pasa(fila, 'en_ejecucion', { intentos: n });
    const tarea: Tarea = { ...f.tarea, intento: n };
    await this.anota(f.inquilino, f.task_id, 'tarea', { intento: n, observaciones: tarea.observaciones });
    await this.o.ejecutor.encarga(tarea);
    const e = await this.esperaResultado(f, n);
    if (e.estado === 'sin_confirmar') { await this.escala(f, `${SIN_ESTADO_CONFIRMADO}: ${e.detalle}`); return null; }
    if (e.estado === 'fallo') { await this.escala(f, `${e.tipo}: ${e.motivo}`); return null; }
    await this.anota(f.inquilino, f.task_id, 'resultado', { intento: n, worktree: e.resultado.worktree, archivos: e.resultado.archivos.length, afirma: e.resultado.artefactos });
    f = await this.pasa(f, 'en_revision', { resultado: e.resultado });
    const v = await this.juzga(f, e.resultado);
    if (!v) { await this.escala(f, `${SIN_ESTADO_CONFIRMADO}: el Supervisor no respondió`); return null; }
    await this.anota(f.inquilino, f.task_id, 'veredicto', { intento: n, veredicto: v.veredicto, huella: v.huella ?? null, gates: v.gates.length, hallazgos: v.hallazgos });
    return this.trasVeredicto(f, v, n, tarea.limites.intentos_max);
  }

  private async corre(fila: FilaTarea): Promise<void> {
    let f: FilaTarea | null = fila;
    while (f) f = await this.unIntento(f, f.intentos + 1);
  }

  private async corridaCaida(f: FilaTarea, err: unknown): Promise<void> {
    const motivo = err instanceof Error ? err.message : String(err);
    console.error(`[orquestador] la corrida ${f.task_id} se detuvo: ${motivo}`);
    const actual = await this.a.leeTarea(f.inquilino, f.task_id);
    if (actual && transicionValida(actual.estado, 'escalada')) await this.escala(actual, motivo);
    else await this.anota(f.inquilino, f.task_id, 'fallo_de_corrida', { motivo });
  }

  private lanza(f: FilaTarea): void {
    const c = `${f.inquilino}/${f.task_id}`;
    const corrida = this.corre(f).catch((err: unknown) => this.corridaCaida(f, err))
      .then(() => (f.solicitud_id ? this.reparte(f.inquilino, f.solicitud_id) : undefined));
    this.corridas.set(c, corrida.finally(() => { this.corridas.delete(c); }));
  }

  async encarga(inquilino: string, t: TareaNueva, solicitudId: string | null = null): Promise<FilaTarea> {
    const tarea = validarTarea({ ...t, task_id: t.task_id ?? `t-${randomUUID().slice(0, 13)}`, inquilino }, { departamentos: this.nombres });
    const f: FilaTarea = {
      task_id: tarea.task_id, inquilino, solicitud_id: solicitudId, departamento: tarea.departamento, estado: 'recibida', intentos: 0,
      tarea, resultado: null, veredicto: null, huella: null, motivo: null,
    };
    await this.a.creaTarea(f);
    await this.anota(inquilino, f.task_id, 'recibida', { objetivo: tarea.objetivo });
    this.lanza(f);
    return f;
  }

  async vista(inquilino: string, id: string): Promise<VistaSolicitud | null> {
    const s = await this.a.leeSolicitud(inquilino, id);
    if (!s) return null;
    const filas = await Promise.all(s.tareas.map((t) => this.a.leeTarea(inquilino, t)));
    return {
      id: s.id, fase: s.fase, pregunta: s.pregunta, vista_previa: s.vista_previa, rechazo: s.rechazo,
      tareas: filas.filter((f): f is FilaTarea => f !== null).map((f) => ({
        task_id: f.task_id, estado: f.estado, intentos: f.intentos, huella: f.huella, motivo: f.motivo, objetivo: f.tarea.objetivo,
      })),
      enjambre: await this.resumen(s),
    };
  }

  private async estadosDe(inq: string, e: EstadoEnjambre): Promise<Map<string, EstadoSub>> {
    const filas = await Promise.all(e.plan.sub_tareas.map((x) => this.a.leeTarea(inq, x.task_id)));
    return new Map(e.plan.sub_tareas.map((x, i) => [x.task_id, filas[i]?.estado ?? 'pendiente']));
  }

  private async resumen(s: Solicitud): Promise<ResumenEnjambre | null> {
    const e = enjambreDe(s.datos);
    return e ? resumenDe(e, await this.estadosDe(s.inquilino, e)) : null;
  }

  /** Los datos que pide el departamento, con el enjambre que solo escribe el Orquestador. */
  private datosCon(s: Solicitud, datos: Record<string, unknown>, e: EstadoEnjambre | null = enjambreDe(s.datos)): Record<string, unknown> {
    const propios = { ...datos };
    delete propios.enjambre;
    return e ? { ...propios, enjambre: e } : propios;
  }

  private reparte(inq: string, id: string): Promise<void> {
    const k = `${inq}/${id}`;
    const turno = (this.repartos.get(k) ?? Promise.resolve()).then(() => this.reparteYa(inq, id)).catch((err: unknown) => {
      console.error(`[orquestador] el enjambre ${id} no pudo repartir: ${err instanceof Error ? err.message : String(err)}`);
    });
    this.repartos.set(k, turno);
    void turno.finally(() => { if (this.repartos.get(k) === turno) this.repartos.delete(k); });
    return turno;
  }

  /** El paso del enjambre. Solo corre dentro de `reparte`, uno por solicitud a la vez. */
  private async reparteYa(inq: string, id: string): Promise<void> {
    const s = await this.a.leeSolicitud(inq, id);
    const e = s ? enjambreDe(s.datos) : null;
    if (!s || !e || e.estado !== 'corriendo') return;
    const estados = await this.estadosDe(inq, e);
    const d = decide(e, estados);
    if (d.tipo === 'espera') return;
    if (d.tipo === 'cierra') { await this.cierraEnjambre(s, e, d.estado, d.motivo); return; }
    const sinMargen = await this.sinMargen(inq, e);
    if (sinMargen) { if (d.enVuelo === 0) await this.cierraEnjambre(s, e, 'escalado', sinMargen); return; }
    const ids: string[] = [];
    for (const tid of d.ids) {
      const sub = e.plan.sub_tareas.find((x) => x.task_id === tid)!;
      const dependencias = Object.fromEntries(await Promise.all(sub.depende_de.map(async (dep) => {
        const f = await this.a.leeTarea(inq, dep);
        return [dep, { estado: f?.estado ?? 'pendiente', worktree: f?.estado === 'aprobada' || f?.estado === 'concretada' ? f.resultado?.worktree ?? null : null }] as const;
      })));
      ids.push((await this.encarga(inq, { ...tareaDeSub(sub, dependencias), departamento: s.departamento }, s.id)).task_id);
    }
    const actual = (await this.a.leeSolicitud(inq, id)) ?? s;
    await this.a.guardaSolicitud({ ...actual, tareas: [...actual.tareas, ...ids] });
  }

  /** El presupuesto del plan, leído justo antes de lanzar. Un gasto que no se puede leer no deja lanzar. */
  private async sinMargen(inq: string, e: EstadoEnjambre): Promise<string | null> {
    try {
      const gastado = await this.o.gasto!(inq, e.plan.sub_tareas.map((x) => x.task_id));
      return gastado >= e.presupuesto_usd ? `presupuesto agotado (US$${gastado.toFixed(4)} de US$${e.presupuesto_usd.toFixed(4)})` : null;
    } catch (err) {
      return `no se pudo leer el gasto: ${err instanceof Error ? err.message : String(err)}`;
    }
  }

  private async cierraEnjambre(s: Solicitud, e: EstadoEnjambre, estado: 'completo' | 'escalado', motivo: string | null): Promise<void> {
    const actual = (await this.a.leeSolicitud(s.inquilino, s.id)) ?? s;
    const cerrada: Solicitud = { ...actual, datos: this.datosCon(actual, actual.datos, { ...e, estado, motivo }) };
    await this.a.guardaSolicitud(cerrada);
    const resumen = await this.resumen(cerrada);
    await this.aplica(cerrada, await this.departamento(s.departamento).avanza(cerrada, { enjambre: resumen }), true);
  }

  /** `dentro`: ya se está dentro del reparto de esta solicitud (al cerrar un enjambre), y esperarlo se trabaría. */
  private async aplica(s: Solicitud, paso: PasoDepartamento, dentro = false): Promise<VistaSolicitud | null> {
    if (paso.tipo === 'rechazo') {
      await this.a.guardaSolicitud({ ...s, fase: 'rechazada', pregunta: null, rechazo: paso.motivo });
    } else if (paso.tipo === 'pregunta') {
      await this.a.guardaSolicitud({ ...s, fase: paso.fase, pregunta: paso.pregunta, vista_previa: paso.vistaPrevia ?? null, datos: this.datosCon(s, paso.datos) });
    } else if (paso.tipo === 'plan') {
      const e = await this.aceptaPlan(s, paso.plan);
      if (typeof e === 'string') {
        await this.a.guardaSolicitud({ ...s, fase: 'rechazada', pregunta: null, rechazo: `plan inválido: ${e}` });
      } else {
        await this.a.guardaSolicitud({ ...s, fase: paso.fase, pregunta: null, vista_previa: null, datos: this.datosCon(s, paso.datos, e) });
        if (dentro) await this.reparteYa(s.inquilino, s.id);
        else await this.reparte(s.inquilino, s.id);
      }
    } else {
      const base = { ...s, fase: paso.fase, pregunta: null, vista_previa: null, datos: this.datosCon(s, paso.datos) };
      const ids: string[] = [];
      await this.a.guardaSolicitud(base);
      for (const t of paso.tareas) ids.push((await this.encarga(s.inquilino, { ...t, departamento: s.departamento }, s.id)).task_id);
      await this.a.guardaSolicitud({ ...base, tareas: [...s.tareas, ...ids] });
    }
    return this.vista(s.inquilino, s.id);
  }

  /** El plan aceptado, o el motivo por el que no arranca. */
  private async aceptaPlan(s: Solicitud, plan: PlanPedido): Promise<EstadoEnjambre | string> {
    try {
      const e = aceptaPlan(plan, { departamento: s.departamento, inquilino: s.inquilino, departamentos: this.nombres });
      if (!this.o.gasto) return 'el Orquestador no sabe leer el gasto, y un presupuesto que no se lee no es tope';
      for (const x of e.plan.sub_tareas) {
        if (await this.a.leeTarea(s.inquilino, x.task_id)) return `la sub-tarea ${x.task_id} ya existe en este inquilino`;
      }
      return e;
    } catch (err) {
      if (err instanceof ContratoInvalido) return err.message;
      throw err;
    }
  }

  private departamento(nombre: string): Departamento {
    const d = this.o.departamentos.find((x) => x.nombre === nombre);
    if (!d) throw new Error(`departamento sin cargar: ${nombre}`);
    return d;
  }

  async pide(inquilino: string, nombre: string, entrada: Record<string, unknown>, id = `s-${randomUUID().slice(0, 13)}`): Promise<VistaSolicitud> {
    const d = this.departamento(nombre);
    const s: Solicitud = { id, inquilino, departamento: nombre, fase: 'nueva', pregunta: null, vista_previa: null, datos: {}, tareas: [], rechazo: null };
    await this.a.guardaSolicitud(s);
    return (await this.aplica(s, await d.avanza(s, entrada)))!;
  }

  async responde(inquilino: string, id: string, entrada: Record<string, unknown>): Promise<VistaSolicitud | null> {
    const s = await this.a.leeSolicitud(inquilino, id);
    if (!s) return null;
    if (enjambreDe(s.datos)?.estado === 'corriendo') return this.vista(inquilino, id);
    return this.aplica(s, await this.departamento(s.departamento).avanza(s, entrada));
  }

  async reanuda(inquilino: string, id: string): Promise<VistaSolicitud | null> {
    const s = await this.a.leeSolicitud(inquilino, id);
    const e = s ? enjambreDe(s.datos) : null;
    if (!s || !e) return null;
    if (e.estado === 'escalado') await this.a.guardaSolicitud({ ...s, datos: this.datosCon(s, s.datos, { ...e, estado: 'corriendo', motivo: null }) });
    await this.reparte(inquilino, id);
    return this.vista(inquilino, id);
  }

  lee(inquilino: string, taskId: string): Promise<FilaTarea | null> { return this.a.leeTarea(inquilino, taskId); }
  traza(inquilino: string, taskId: string) { return this.a.eventos(inquilino, taskId); }

  async aprueba(inquilino: string, taskId: string, huella: string, persona: string): Promise<RespuestaAprobacion> {
    const f = await this.a.leeTarea(inquilino, taskId);
    if (!f) return { ok: false, motivo: 'tarea o recurso no encontrado' };
    if (f.estado !== 'aprobada') return { ok: false, motivo: `la tarea no espera aprobación: está en ${f.estado}` };
    if (f.huella !== huella) return { ok: false, motivo: 'la huella no es la que juzgó el Supervisor' };
    const actual = f.resultado ? await this.o.supervisor.huella(inquilino, f.resultado.worktree) : null;
    if (actual !== huella) {
      await this.anota(inquilino, taskId, 'aprobacion_negada', { motivo: 'el paquete cambió después de juzgarse', huella, actual });
      return { ok: false, motivo: 'el paquete cambió después de juzgarse: hay que volver a revisarlo' };
    }
    await this.a.guardaAprobacion(inquilino, { task_id: taskId, huella, persona, cuando: new Date(this.reloj()).toISOString() });
    await this.pasa(f, 'concretada');
    await this.anota(inquilino, taskId, 'aprobada_por_persona', { huella, persona });
    return { ok: true, huella };
  }

  async vigencia(inquilino: string, taskId: string): Promise<'vigente' | 'revocada' | 'sin_aprobar'> {
    const ap = await this.a.aprobacion(inquilino, taskId);
    const f = await this.a.leeTarea(inquilino, taskId);
    if (!ap || !f?.resultado) return 'sin_aprobar';
    return (await this.o.supervisor.huella(inquilino, f.resultado.worktree)) === ap.huella ? 'vigente' : 'revocada';
  }

  async relanza(inquilino: string, taskId: string): Promise<boolean> {
    const f = await this.a.leeTarea(inquilino, taskId);
    if (!f || f.estado !== 'escalada') return false;
    this.lanza(await this.pasa(f, 'recibida', { motivo: null }));
    return true;
  }

  async cancela(inquilino: string, taskId: string): Promise<boolean> {
    const f = await this.a.leeTarea(inquilino, taskId);
    if (!f || !transicionValida(f.estado, 'cancelada')) return false;
    await this.pasa(f, 'cancelada');
    return true;
  }

  async recuperaHuerfanas(inquilinos: readonly string[]): Promise<string[]> {
    const salida: string[] = [];
    for (const inq of inquilinos) {
      for (const f of await this.a.enVuelo(inq)) {
        if (f.intentos >= f.tarea.limites.intentos_max) { await this.escala(f, `${SIN_ESTADO_CONFIRMADO}: quedó en vuelo y sin intentos`); salida.push(`${f.task_id}→escalada`); continue; }
        this.lanza(await this.pasa(f, 'recibida'));
        salida.push(`${f.task_id}→recibida`);
      }
    }
    return salida;
  }

  async quietas(): Promise<void> {
    while (this.corridas.size > 0 || this.repartos.size > 0) await Promise.all([...this.corridas.values(), ...this.repartos.values()]);
  }
}

export const creaOrquestador = (o: OpcionesOrquestador): Orquestador => new OrquestadorTrio(o);
