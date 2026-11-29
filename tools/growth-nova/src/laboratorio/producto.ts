/**
 * Lo que el producto calcula para un inquilino con su expediente (cerrado o no): hechos con procedencia, casos de
 * uso, kernel de adquisición, unit economics, términos de la red, diagnóstico NOVA y la estrategia. Todo
 * determinista con la semilla dicha; con el expediente incompleto, lo que falta sale «no medido» o como hueco.
 */
import { lee, type Expediente } from '../expediente/expediente.js';
import type { CanalObservado } from '../expediente/campos.js';
import { hechosDeReglas, hechosDeRespuestas, type LectorDeReglas } from '../hechos/piezas.js';
import { hecho, type Hecho } from '../hechos/hecho.js';
import { casosDeUso, type CasosDelInquilino } from '../casos-uso/casos.js';
import { decideCanales, estimaCanales, metaDeClientes, posterioresDe, type EstimacionDeCanal } from '../bayes/canales.js';
import type { Decision, PosteriorDeCanal } from '../bayes/decision.js';
import { unitEconomics, verificaDerivaciones, type CostoDeAgentes, type UnitEconomics } from '../finanzas/unidad.js';
import { derivaCaso, type DerivacionDelCaso } from '../terminos/caso.js';
import type { Presentacion } from '../eleccion/eleccion.js';
import { diagnostica, type DiagnosticoNova } from '../diagnostico/nova.js';
import { redactaEstrategia, type Estrategia, type TerminosDeLaEstrategia } from '../estrategia/estrategia.js';
import type { InquilinoGrowth } from '../marca/inquilinos.js';
import type { Mundo } from './mundo.js';

export interface EleccionRegistrada { readonly registro: { opcion: string; cita: string; huella: string }; readonly presentacion: Presentacion }

export interface Producto {
  readonly inquilino: InquilinoGrowth;
  readonly e: Expediente;
  readonly hechos: readonly Hecho[];
  readonly casos: CasosDelInquilino;
  readonly posteriores: readonly PosteriorDeCanal[] | null;
  readonly canales: readonly EstimacionDeCanal[];
  readonly decision: Decision | null;
  readonly meta: { readonly p05: number; readonly mediana: number; readonly p95: number } | null;
  readonly unidad: UnitEconomics;
  readonly fallosFinanzas: readonly { id: string; motivo: string }[];
  readonly caso: DerivacionDelCaso;
  readonly terminos: TerminosDeLaEstrategia;
  readonly diagnostico: DiagnosticoNova;
  readonly estrategia: Estrategia;
}

function terminosDe(caso: DerivacionDelCaso, el: EleccionRegistrada | null): TerminosDeLaEstrategia {
  if (el) {
    const o = el.presentacion.opciones.find((x) => x.id === el.registro.opcion);
    return { estado: 'escogida', opcion: el.registro.opcion, nombre: o?.nombre ?? el.registro.opcion, cita: el.registro.cita, huellaRegistro: el.registro.huella };
  }
  if (caso.estado === 'falta') return { estado: 'sin-opciones', porque: `faltan ${caso.faltan.length} datos del expediente para probar opciones` };
  if (caso.estado === 'invalido') return { estado: 'sin-opciones', porque: 'el caso derivado no valida' };
  return { estado: 'propuestos', opciones: [], porque: 'quien decide todavía no escoge' };
}

/** El rev share que entra al unit economics: el de la opción escogida; si no, el que la red cobra hoy. */
function revShareDe(caso: DerivacionDelCaso, el: EleccionRegistrada | null): Record<string, number> {
  const hoy = caso.estado === 'derivado' ? Object.fromEntries(caso.caso.segmentos.map((s) => [s.id, s.revShare])) : {};
  const o = el?.presentacion.opciones.find((x) => x.id === el.registro.opcion);
  const ajustados = ((o?.ajustes ?? {}) as { segmentos?: Record<string, { revShare?: number }> }).segmentos ?? {};
  return { ...hoy, ...Object.fromEntries(Object.entries(ajustados).flatMap(([k, v]) => (v.revShare === undefined ? [] : [[k, v.revShare]]))) };
}

export interface OpcionesProducto {
  readonly semilla: number;
  readonly agentes: CostoDeAgentes;
  readonly eleccion: EleccionRegistrada | null;
  readonly lectorDeReglas: LectorDeReglas | null;
  readonly posteriores?: readonly PosteriorDeCanal[];
}

export function calculaProducto(m: Mundo, e: Expediente, o: OpcionesProducto): Producto {
  const inquilino = m.inquilinos.de(e.inquilino);
  const esPyme = e.inquilino === m.agencia.id;
  const hechos: Hecho[] = [
    ...e.fuentes.map((f) => hecho(e.inquilino, 'inventario', f.id, f.afirma, null, { ruta: f.ruta, huella: f.huella })),
    ...(esPyme ? m.cfdi.hechos : []), ...(m.insights[e.inquilino] ?? []).map((i) => i.hecho),
    ...(esPyme ? hechosDeReglas(e.inquilino, m.paquete.raiz, m.paquete, o.lectorDeReglas) : []), ...hechosDeRespuestas(e),
  ];
  const casos = casosDeUso(e, m.insights[e.inquilino] ?? [], m.cuentaDe(e.inquilino));
  const observados = lee<CanalObservado[]>(e, 'adquisicion.canales');
  const posteriores = o.posteriores ? [...o.posteriores] : observados ? posterioresDe(observados) : null;
  const presupuesto = observados ? Math.floor(observados.reduce((a, c) => a + c.gastoCentavos, 0) / 3) : null;
  const decision = posteriores && presupuesto !== null ? decideCanales(posteriores, presupuesto, o.semilla) : null;
  const meta = posteriores && decision ? metaDeClientes(posteriores, decision.filas, o.semilla + 1) : null;
  const caso = derivaCaso(e, m.plantilla);
  const unidad = unitEconomics(e, revShareDe(caso, o.eleccion), o.agentes);
  const terminos = terminosDe(caso, o.eleccion);
  const resumenTerminos = terminos.estado === 'escogida' ? [`términos de la red: «${terminos.opcion}», escogida por quien decide`] : terminos.estado === 'propuestos' ? ['términos de la red: propuestos, sin escoger'] : [];
  const canales = posteriores ? estimaCanales(posteriores) : [];
  const diagnostico = diagnostica({ e, inquilino, hechos, casos, canales, decision, unidad, terminos: resumenTerminos });
  const estrategia = redactaEstrategia({ e, inquilino, diagnostico, casos, decision, meta, unidad, terminos });
  return { inquilino, e, hechos, casos, posteriores, canales, decision, meta, unidad, fallosFinanzas: verificaDerivaciones(unidad.derivaciones), caso, terminos, diagnostico, estrategia };
}
