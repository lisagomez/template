/**
 * La COLA HIL: lo irreversible (publicar, enviar, cobrar) espera una aprobación humana con sesión y huella, sobre la
 * sala de `tools/sala-a2a` (no se reimplementa): encolar es `publica` con un bloque aprobar/rechazar atado al sha256
 * del artefacto; decidir es `registraAprobacion`, que solo acepta un principal humano participante; ejecutar exige
 * `aprobado(taskId, sha256)` con la MISMA huella. Una huella distinta no encuentra nada que aprobar.
 *
 * Se opera desde Claude Code Remote Control con el CLI (`cola`, `aprueba <huella>`): no es un bot de chat externo.
 * Aprobar no es ejecutar: en este goal todo sigue en dry-run (nada se envía, cobra ni publica).
 */
import { agregaParticipante, aprobado, creaCanal, publica, registraAprobacion, salaVacia, type EstadoSala } from '../../../sala-a2a/dist/index.js';
import { huella } from '../comun/huella.js';

export type ReglaHumana = 'irreversible:publicar' | 'irreversible:enviar' | 'irreversible:cobrar' | 'firma' | 'dato-de-tercero';
export const REGLAS_HUMANAS: readonly ReglaHumana[] = ['irreversible:publicar', 'irreversible:enviar', 'irreversible:cobrar', 'firma', 'dato-de-tercero'];

export interface PendienteHil {
  readonly mensaje: string;
  readonly taskId: string;
  readonly paso: string;
  readonly regla: ReglaHumana;
  readonly huella: string;
  readonly resumen: string;
  readonly encolado: string;
}

export interface ColaHil {
  readonly inquilino: string;
  readonly sala: EstadoSala;
  readonly pendientes: readonly PendienteHil[];
  readonly decisiones: readonly { readonly huella: string; readonly accion: 'aprobar' | 'rechazar'; readonly persona: string; readonly cuando: string }[];
}

export function colaNueva(inquilino: string, aprobadores: readonly string[]): ColaHil {
  let s = creaCanal(salaVacia(), { id: `hil-${inquilino}`, tenant: inquilino, slug: 'hil', nombre: 'Aprobaciones', departamento: null });
  for (const a of aprobadores) s = agregaParticipante(s, inquilino, a);
  s = agregaParticipante(s, inquilino, 'growth-nova');
  return { inquilino, sala: s, pendientes: [], decisiones: [] };
}

const hex = (h: string) => h.replace(/^sha256:/, '');

/** Encola un paso irreversible con la huella de su artefacto. El agente publica; no puede aprobar. */
export function encola(c: ColaHil, paso: { taskId: string; paso: string; regla: ReglaHumana; artefacto: unknown; resumen: string; cuando: string }): ColaHil {
  const h = huella(paso.artefacto);
  const mensaje = `hil-${c.pendientes.length + 1}-${hex(h).slice(0, 8)}`;
  const sala = publica(c.sala, {
    id: mensaje, canal: `hil-${c.inquilino}`, autor: { tipo: 'agente', id: 'growth-nova' }, departamento: 'growth-nova', cuerpo: `${paso.paso}: ${paso.resumen} (regla ${paso.regla})`,
    bloques: [{ tipo: 'acciones', acciones: ['aprobar', 'rechazar'], sha256: hex(h), taskId: paso.taskId }], creado: paso.cuando,
  });
  return { ...c, sala, pendientes: [...c.pendientes, { mensaje, taskId: paso.taskId, paso: paso.paso, regla: paso.regla, huella: h, resumen: paso.resumen, encolado: paso.cuando }] };
}

export class HuellaSinPendiente extends Error {}

/** Una persona decide por huella exacta. Una huella que no está en la cola se rechaza: nada que aprobar. */
export function decideHil(c: ColaHil, persona: string, huellaPedida: string, accion: 'aprobar' | 'rechazar', cuando: string): ColaHil {
  const p = c.pendientes.find((x) => x.huella === huellaPedida);
  if (!p) throw new HuellaSinPendiente(`ninguna acción pendiente de ${c.inquilino} tiene la huella ${huellaPedida}`);
  if (c.decisiones.some((d) => d.huella === huellaPedida)) throw new HuellaSinPendiente(`ya se decidió sobre ${huellaPedida}`);
  const sala = registraAprobacion(c.sala, { principal: { tipo: 'humano', id: persona } }, { id: `dec-${p.mensaje}`, mensaje: p.mensaje, accion, decidida: cuando });
  return { ...c, sala, decisiones: [...c.decisiones, { huella: huellaPedida, accion, persona, cuando }] };
}

/** Lo que sigue sin decidir. */
export const pendientesSinDecidir = (c: ColaHil) => c.pendientes.filter((p) => !c.decisiones.some((d) => d.huella === p.huella));

/** ¿Se puede ejecutar? Solo con una aprobación humana sobre ESA tarea y ESA huella. Aun así, aquí todo es dry-run. */
export function puedeEjecutar(c: ColaHil, taskId: string, h: string): boolean {
  return aprobado(c.sala, taskId, hex(h)) !== null;
}
