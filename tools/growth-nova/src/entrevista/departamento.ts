/**
 * La entrevista de descubrimiento como `Departamento` del trío (`tools/trio`): `pide` abre la tarea con la primera
 * pregunta (INPUT_REQUIRED) y cada `responde` llega a la MISMA tarea. Nada de A2A se reimplementa aquí: el
 * Orquestador del trío guarda la solicitud y el servicio la sirve; este departamento solo decide el siguiente paso.
 *
 *  - Cada pregunta sale de un hueco del expediente (el primero, en el orden del catálogo); nunca de algo ya sabido.
 *  - Cada respuesta entra con su pregunta, su tarea y su huella; «no sé» queda ausente y no se repregunta.
 *  - Tras cada respuesta se rehacen los casos de uso; la tarea lleva el antes y el después.
 *  - Cierra con el pre-mortem, su confirmación, los pesos y el tope, y la elección entre las opciones del Estratega:
 *    quien decide escoge con su cita textual. El agente no elige.
 */
import type { Departamento, PasoDepartamento, Solicitud } from '../../../trio/dist/index.js';
import { z } from 'zod';
import { CAMPOS, campo as campoDe, type Eslabon, type SegmentoDeclarado } from '../expediente/campos.js';
import { anota, ausentes, deRespuesta, esNoSe, lee, type Expediente } from '../expediente/expediente.js';
import { conMarca, type InquilinoGrowth, type RegistroDeInquilinos } from '../marca/inquilinos.js';
import { casosDeUso, diferencia, type CasosDelInquilino, type ContextoDeReunion } from '../casos-uso/casos.js';
import { leePremortem, textoDeConfirmacion, type LecturaPremortem } from '../escenarios/premortem.js';
import { escenariosDe, presentaOpciones, registraLaEleccion, revisaPesos, textoDeOpciones, type Presentacion } from '../eleccion/eleccion.js';
import type { InsightCitado } from '../hechos/piezas.js';
import type { PlantillaDeSupuestos } from '../terminos/caso.js';
import type { CatalogoRangos } from '../../../estratega-360/dist/index.js';
import type { AlmacenDeExpedientes, AlmacenDeDecisiones } from './almacenes.js';

/** El redactor con modelo, si algún día se cablea (es CDC): solo ve el campo ausente y hechos seudonimizados. */
export type RedactorDePregunta = (e: { readonly campo: string; readonly origen: string; readonly marca: string; readonly contexto: readonly string[] }) => Promise<string>;

export interface DependenciasEntrevista {
  readonly expedientes: AlmacenDeExpedientes;
  readonly decisiones: AlmacenDeDecisiones;
  readonly inquilinos: RegistroDeInquilinos;
  readonly insights: (inquilino: string) => readonly InsightCitado[];
  readonly cuentaDe: (inquilino: string) => (reunion: string) => ContextoDeReunion;
  readonly plantilla: PlantillaDeSupuestos;
  readonly rangos: CatalogoRangos | null;
  readonly hoy: () => string;
  readonly redactor?: RedactorDePregunta | null;
}

const REINTENTOS_MAX = 3;
const esquemaRespuesta = z.strictObject({ respuesta: z.strictObject({ texto: z.string().min(1).max(4000), valor: z.unknown().optional() }) });
const esquemaEleccion = z.strictObject({ eleccion: z.strictObject({ opcion: z.string().min(1), cita: z.string().min(1).max(1000) }) });

/** Lo que una tarea guarda entre turnos (en `Solicitud.datos`): todo serializable. */
interface Estado {
  readonly campo: string | null;
  readonly hechas: number;
  readonly reintentos: number;
  readonly huecosAlAbrir: number;
  readonly lectura?: LecturaPremortem;
  readonly presentacion?: Presentacion;
  readonly casos: CasosDelInquilino['casos'];
  readonly casosHuella: string;
  readonly ultimaDiferencia?: { nuevos: string[]; idos: string[]; iguales: boolean } | null;
  readonly registro?: unknown;
}

const preguntables = (e: Expediente) => {
  const orden = new Map(CAMPOS.map((c) => [c.id, c.orden]));
  return ausentes(e).sort((a, b) => orden.get(a)! - orden.get(b)!);
};

/** El contexto que podría ver un redactor con modelo: conteos y nombres de campo, nunca un literal del cliente. */
const contextoSeudonimizado = (e: Expediente): string[] => [`fuentes inventariadas: ${e.fuentes.length}`, `campos con dato: ${Object.keys(e.datos).length}`, `campos ausentes: ${ausentes(e).length}`];

export function departamentoEntrevista(d: DependenciasEntrevista): Departamento {
  const casosDe = (e: Expediente) => casosDeUso(e, d.insights(e.inquilino), d.cuentaDe(e.inquilino));

  async function pregunta(inq: InquilinoGrowth, e: Expediente, previo: Estado | null, cambio: Estado['ultimaDiferencia']): Promise<PasoDepartamento> {
    const casos = casosDe(e);
    const pendientes = preguntables(e);
    const base = { hechas: (previo?.hechas ?? 0) + 1, reintentos: previo?.reintentos ?? 0, huecosAlAbrir: previo?.huecosAlAbrir ?? pendientes.length, casos: casos.casos, casosHuella: casos.huella, ultimaDiferencia: cambio ?? null };
    const siguiente = pendientes[0];
    if (!siguiente) return eleccion(inq, e, { ...base, campo: null });
    const def = campoDe(siguiente);
    let texto = conMarca(inq, def.pregunta);
    let lectura: LecturaPremortem | undefined;
    if (siguiente === 'escenarios.choques') {
      const pm = e.datos['escenarios.premortem'];
      lectura = pm?.estado === 'presente' ? leePremortem(pm.texto, lee<Eslabon[]>(e, 'red.eslabones') ?? [], lee<SegmentoDeclarado[]>(e, 'nicho.segmentos') ?? []) : { choques: [], sinEstructurar: [] };
      texto = lectura.choques.length || lectura.sinEstructurar.length ? textoDeConfirmacion(lectura) : 'No salió ningún choque del pre-mortem. ¿Confirma que no quiere agregar ninguno?';
    } else if (siguiente === 'escenarios.pesos') {
      texto = `${texto} Escenarios: ${escenariosDe(e).map((x) => (x.citas.length ? `${x.id} («${x.citas.join(' / ')}»)` : x.id)).join(' · ')}.`;
    } else if (d.redactor) {
      texto = await d.redactor({ campo: siguiente, origen: def.origenPregunta, marca: inq.marca.nombre, contexto: contextoSeudonimizado(e) });
    }
    const estado: Estado = { ...base, campo: siguiente, ...(lectura ? { lectura } : {}) };
    const extra = siguiente === 'escenarios.pesos' ? { escenarios: escenariosDe(e) } : {};
    const publico = { hueco: siguiente, piezas: def.piezas, origenPregunta: def.origenPregunta, pendientes, saludo: conMarca(inq, inq.textos.presentacion), casos: casos.casos, dolores: casos.dolores.length, ultimaDiferencia: cambio ?? null, hechas: base.hechas, huecosAlAbrir: base.huecosAlAbrir, ...extra };
    return { tipo: 'pregunta', fase: 'pregunta', pregunta: texto, vistaPrevia: publico, datos: { ...estado, ...extra, hueco: siguiente, pendientes, publico } };
  }

  async function eleccion(inq: InquilinoGrowth, e: Expediente, estado: Estado): Promise<PasoDepartamento> {
    const r = presentaOpciones(e, d.plantilla, d.rangos);
    if (r.estado !== 'lista') {
      const motivo = r.estado === 'falta' ? `faltan datos para probar opciones: ${r.faltan.join(', ')}` : `el caso derivado no valida: ${r.problemas.slice(0, 3).join('; ')}`;
      return { tipo: 'tareas', fase: 'cerrada', datos: { ...estado, cierre: conMarca(inq, inq.textos.cierreEntrevista), sinEleccion: motivo }, tareas: [] };
    }
    const p = r.presentacion;
    const publico = { fase: 'eleccion', escenarios: p.escenarios, opciones: p.opciones, recomendada: p.recomendada, porque: p.porque, pesos: p.pesos, topeCajaPesos: p.topeCajaPesos, supuestos: p.supuestos, busqueda: p.busqueda, casos: estado.casos, hechas: estado.hechas, huecosAlAbrir: estado.huecosAlAbrir };
    return { tipo: 'pregunta', fase: 'eleccion', pregunta: textoDeOpciones(p), vistaPrevia: publico, datos: { ...estado, presentacion: p, publico } };
  }

  /** Una respuesta que no se puede guardar se repregunta con el motivo: es el mismo hueco, no una pregunta nueva. */
  function repregunta(s: Solicitud, motivo: string): PasoDepartamento {
    const est = s.datos as unknown as Estado & { seguidos?: number; publico?: Record<string, unknown> };
    const seguidos = (est.seguidos ?? 0) + 1;
    if (seguidos > REINTENTOS_MAX) return { tipo: 'tareas', fase: 'cerrada', datos: { ...s.datos, sinCerrar: `tres respuestas seguidas que no se pudieron guardar en «${est.campo ?? s.fase}»: ${motivo}` }, tareas: [] };
    const base = (s.pregunta ?? '').split('\n(No la pude guardar')[0];
    return { tipo: 'pregunta', fase: s.fase, pregunta: `${base}\n(No la pude guardar: ${motivo}.)`, vistaPrevia: { ...(est.publico ?? {}), motivo }, datos: { ...s.datos, reintentos: (est.reintentos ?? 0) + 1, seguidos } };
  }

  async function contesta(s: Solicitud, inq: InquilinoGrowth, e0: Expediente, entrada: Record<string, unknown>): Promise<PasoDepartamento> {
    const est = s.datos as unknown as Estado;
    const r = esquemaRespuesta.safeParse(entrada);
    if (!r.success || !est.campo) return repregunta(s, 'la respuesta va como { respuesta: { texto, valor } }');
    const { texto, valor } = r.data.respuesta;
    let v: unknown = valor ?? (campoDe(est.campo).valor instanceof z.ZodString ? texto : null);
    if (est.campo === 'escenarios.choques') {
      if (valor !== true) return repregunta(s, 'confirme con valor true, o corrija su pre-mortem con sus palabras');
      v = est.lectura?.choques ?? [];
    }
    if (est.campo === 'escenarios.pesos' && !esNoSe(texto)) {
      const motivo = v && typeof v === 'object' ? revisaPesos(v as Record<string, number>, escenariosDe(e0)) : 'los pesos van como { escenario: peso }';
      if (motivo) return repregunta(s, motivo);
    }
    let e: Expediente;
    try {
      e = anota(e0, est.campo, texto, esNoSe(texto) ? null : v, deRespuesta(s.pregunta ?? est.campo, s.id, texto, d.hoy()));
    } catch (err) {
      return repregunta(s, err instanceof Error ? err.message.slice(0, 200) : 'forma inválida');
    }
    await d.expedientes.guarda(e);
    const antes = { casos: est.casos, huella: est.casosHuella } as CasosDelInquilino;
    const despues = casosDe(e);
    return pregunta(inq, e, est, diferencia(antes, despues));
  }

  async function decide(s: Solicitud, inq: InquilinoGrowth, entrada: Record<string, unknown>): Promise<PasoDepartamento> {
    const est = s.datos as unknown as Estado;
    const r = esquemaEleccion.safeParse(entrada);
    if (!r.success || !est.presentacion) return repregunta(s, 'la elección va como { eleccion: { opcion, cita } }, con la cita textual de quien decide');
    try {
      const registro = registraLaEleccion(est.presentacion, r.data.eleccion.opcion, r.data.eleccion.cita, `quien decide en ${inq.cliente.nombre}`, d.hoy());
      await d.decisiones.guarda(s.inquilino, { taskId: s.id, registro, presentacion: est.presentacion });
      return { tipo: 'tareas', fase: 'cerrada', datos: { ...s.datos, registro, cierre: conMarca(inq, inq.textos.cierreEntrevista) }, tareas: [] };
    } catch (err) {
      return repregunta(s, err instanceof Error ? err.message : 'elección inválida');
    }
  }

  return {
    nombre: 'entrevista',
    async avanza(s, entrada) {
      const inq = d.inquilinos.de(s.inquilino);
      const e = await d.expedientes.lee(s.inquilino);
      if (!e) return { tipo: 'rechazo', motivo: 'sin expediente: primero se da de alta al cliente con su inventario' };
      if (s.fase === 'nueva') return pregunta(inq, e, null, null);
      if (s.fase === 'pregunta') return contesta(s, inq, e, entrada);
      if (s.fase === 'eleccion') return decide(s, inq, entrada);
      return { tipo: 'rechazo', motivo: `la entrevista ya está ${s.fase}` };
    },
  };
}
