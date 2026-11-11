/**
 * Une cada rol con A2A: el manejador del lado servidor y el puerto del lado Orquestador. El núcleo
 * no sabe de A2A: se le inyectan estos puertos.
 */
import { ContratoInvalido, validarResultado, validarVeredicto, type Resultado, type Veredicto } from '../contrato.js';
import { SinEstadoConfirmado } from '../errores.js';
import type { Ejecutor, EstadoEjecucion, TipoFallo } from '../ejecutor/ejecutor.js';
import type { Orquestador, PuertoEjecutor, PuertoSupervisor, VistaSolicitud } from '../orquestador/orquestador.js';
import type { Supervisor } from '../supervisor/motor.js';
import { NoExiste, type ClienteA2A } from './cliente.js';
import type { ManejadorA2A, PeticionA2A, RespuestaA2A } from './servicio.js';

const AJENO = 'tarea o recurso no encontrado';
const dormirDe = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });

function deEjecucion(e: EstadoEjecucion): RespuestaA2A {
  if (e.estado === 'listo') return { estado: 'completada', artefactos: [{ nombre: 'resultado', datos: e.resultado as unknown as Record<string, unknown> }] };
  if (e.estado === 'fallo') return { estado: 'fallida', motivo: e.motivo, artefactos: [{ nombre: 'fallo', datos: { tipo: e.tipo, motivo: e.motivo } }] };
  return { estado: 'trabajando' };
}

export function manejadorEjecutor(ej: Ejecutor): ManejadorA2A {
  const tareas = new Map<string, { inquilino: string; taskId: string; intento: number }>();
  return {
    async atiende(p: PeticionA2A): Promise<RespuestaA2A> {
      const tarea = p.datos.tarea as { inquilino?: string; task_id?: string; intento?: number } | undefined;
      if (p.skill !== 'ejecuta' || !tarea) throw new ContratoInvalido('envía una TAREA');
      if (tarea.inquilino !== p.inquilino) throw new ContratoInvalido(AJENO);
      const e = ej.encola(tarea);
      tareas.set(p.taskId, { inquilino: p.inquilino, taskId: String(tarea.task_id), intento: Number(tarea.intento ?? 1) });
      return deEjecucion(e);
    },
    async vista(inquilino, id) {
      const t = tareas.get(id);
      return t && t.inquilino === inquilino ? deEjecucion(ej.estado(t.inquilino, t.taskId, t.intento)) : null;
    },
  };
}

export function puertoEjecutorA2A(cliente: ClienteA2A): PuertoEjecutor {
  const ids = new Map<string, string>();
  const k = (i: string, t: string, n: number) => `${i}/${t}/${n}`;
  return {
    async encarga(tarea) {
      const v = await cliente.envia(tarea.inquilino ?? '', 'ejecuta', { tarea });
      if (v.estado === 'rechazada') throw new Error(v.motivo ?? 'el Ejecutor rechazó la tarea');
      ids.set(k(tarea.inquilino ?? '', tarea.task_id, tarea.intento), v.id);
    },
    async estado(inquilino, taskId, intento): Promise<EstadoEjecucion> {
      const id = ids.get(k(inquilino, taskId, intento));
      if (!id) return { estado: 'desconocido' };
      try {
        const v = await cliente.lee(inquilino, id);
        if (v.estado === 'completada') return { estado: 'listo', resultado: validarResultado(v.artefactos.resultado) };
        if (v.estado === 'fallida') {
          const f = v.artefactos.fallo as { tipo?: TipoFallo; motivo?: string } | undefined;
          return { estado: 'fallo', tipo: f?.tipo ?? 'definitivo', motivo: f?.motivo ?? v.motivo ?? 'sin motivo' };
        }
        return { estado: 'trabajando' };
      } catch (e) {
        if (e instanceof NoExiste) return { estado: 'desconocido' };
        throw e;
      }
    },
  };
}

/** Un juicio lleva su inquilino: la ruta tiene que ser suya, o no existe para él. */
const delInquilino = (inquilino: string, ruta: string) => ruta === inquilino || ruta.startsWith(`${inquilino}/`);

export function manejadorSupervisor(s: Supervisor): ManejadorA2A {
  const juicios = new Map<string, { inquilino: string; respuesta: RespuestaA2A }>();
  return {
    async atiende(p: PeticionA2A): Promise<RespuestaA2A> {
      if (p.skill === 'huella') {
        const ruta = String(p.datos.worktree ?? '');
        const huella = delInquilino(p.inquilino, ruta) ? s.huella(ruta) : null;
        return { estado: 'completada', artefactos: [{ nombre: 'huella', datos: { huella } }] };
      }
      if (p.skill !== 'juzga') throw new ContratoInvalido('skill desconocida');
      const r = validarResultado(p.datos.resultado);
      if (r.inquilino !== p.inquilino || !delInquilino(p.inquilino, r.worktree)) throw new ContratoInvalido(AJENO);
      const juicio = { inquilino: p.inquilino, respuesta: { estado: 'trabajando' } as RespuestaA2A };
      juicios.set(p.taskId, juicio);
      s.juzga(r).then(
        (v: Veredicto) => { juicio.respuesta = { estado: 'completada', artefactos: [{ nombre: 'veredicto', datos: v as unknown as Record<string, unknown> }] }; },
        (e: unknown) => { const motivo = e instanceof Error ? e.message : String(e); console.error(`[supervisor] no se pudo juzgar ${r.task_id}: ${motivo}`); juicio.respuesta = { estado: 'fallida', motivo }; },
      );
      return juicio.respuesta;
    },
    async vista(inquilino, id) {
      const j = juicios.get(id);
      return j && j.inquilino === inquilino ? j.respuesta : null;
    },
  };
}

export function puertoSupervisorA2A(cliente: ClienteA2A, o: { pausaMs?: number; plazoMs?: number } = {}): PuertoSupervisor {
  const pausaMs = o.pausaMs ?? 200;
  const plazoMs = o.plazoMs ?? 300_000;
  return {
    async juzga(inquilino: string, resultado: Resultado): Promise<Veredicto> {
      const inicio = Date.now();
      let v = await cliente.envia(inquilino, 'juzga', { resultado });
      while (v.estado === 'trabajando') {
        if (Date.now() - inicio > plazoMs) throw new SinEstadoConfirmado(`el juicio lleva más de ${plazoMs} ms`);
        await dormirDe(pausaMs);
        v = await cliente.lee(inquilino, v.id);
      }
      if (v.estado !== 'completada') throw new Error(v.motivo ?? 'el Supervisor no emitió veredicto');
      return validarVeredicto(v.artefactos.veredicto);
    },
    async huella(inquilino, worktree) {
      const v = await cliente.envia(inquilino, 'huella', { worktree });
      const h = v.artefactos.huella?.huella;
      return typeof h === 'string' ? h : null;
    },
  };
}

const TRABAJANDO = new Set(['recibida', 'en_ejecucion', 'en_revision', 'rechazada']);

/** La solicitud, vista desde afuera. Esperar a una persona es `espera`, en A2A `INPUT_REQUIRED`. */
export function deSolicitud(v: VistaSolicitud): RespuestaA2A {
  const artefactos = [{ nombre: 'solicitud', datos: v as unknown as Record<string, unknown> }];
  if (v.rechazo) return { estado: 'rechazada', motivo: v.rechazo, artefactos };
  if (v.pregunta) return { estado: 'espera', motivo: v.pregunta, artefactos };
  if (v.tareas.length === 0 || v.tareas.some((t) => TRABAJANDO.has(t.estado))) return { estado: 'trabajando', artefactos };
  if (v.tareas.some((t) => t.estado === 'aprobada' || t.estado === 'escalada')) return { estado: 'espera', motivo: 'espera a una persona', artefactos };
  return { estado: 'completada', artefactos };
}

function exigePersona(p: PeticionA2A): void {
  if (!p.persona) throw new ContratoInvalido(AJENO);
}

export function manejadorOrquestador(orq: Orquestador): ManejadorA2A {
  async function aprueba(p: PeticionA2A): Promise<RespuestaA2A> {
    exigePersona(p);
    const r = await orq.aprueba(p.inquilino, String(p.datos.task_id ?? ''), String(p.datos.huella ?? ''), String(p.datos.persona ?? 'una persona'));
    const v = await orq.vista(p.inquilino, p.taskId);
    if (!v) throw new ContratoInvalido(AJENO);
    const base = deSolicitud(v);
    return { ...base, artefactos: [...(base.artefactos ?? []), { nombre: 'aprobacion', datos: r as unknown as Record<string, unknown> }] };
  }
  async function decide(p: PeticionA2A): Promise<RespuestaA2A> {
    exigePersona(p);
    const id = String(p.datos.task_id ?? '');
    const ok = p.datos.accion === 'relanza' ? await orq.relanza(p.inquilino, id) : await orq.cancela(p.inquilino, id);
    const v = await orq.vista(p.inquilino, p.taskId);
    if (!v) throw new ContratoInvalido(AJENO);
    const base = deSolicitud(v);
    return { ...base, artefactos: [...(base.artefactos ?? []), { nombre: 'decision', datos: { ok } }] };
  }
  async function traza(p: PeticionA2A): Promise<RespuestaA2A> {
    const id = String(p.datos.task_id ?? '');
    const f = await orq.lee(p.inquilino, id);
    if (!f) throw new ContratoInvalido(AJENO);
    return { estado: 'completada', artefactos: [{ nombre: 'traza', datos: { eventos: await orq.traza(p.inquilino, id), fila: f, vigencia: await orq.vigencia(p.inquilino, id) } }] };
  }
  return {
    async atiende(p: PeticionA2A): Promise<RespuestaA2A> {
      if (p.skill === 'pide') return deSolicitud(await orq.pide(p.inquilino, String(p.datos.departamento ?? ''), (p.datos.entrada ?? {}) as Record<string, unknown>, p.taskId));
      if (p.skill === 'aprueba') return aprueba(p);
      if (p.skill === 'decide') return decide(p);
      if (p.skill === 'traza') return traza(p);
      if (p.skill !== 'responde') throw new ContratoInvalido('skill desconocida');
      const v = await orq.responde(p.inquilino, p.taskId, (p.datos.entrada ?? {}) as Record<string, unknown>);
      if (!v) throw new ContratoInvalido(AJENO);
      return deSolicitud(v);
    },
    async vista(inquilino, id) {
      const v = await orq.vista(inquilino, id);
      return v ? deSolicitud(v) : null;
    },
  };
}
