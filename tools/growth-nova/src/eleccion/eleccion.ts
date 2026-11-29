/**
 * La ELECCIÓN de la estrategia (fase 8): el motor de escenarios del Estratega 360 (`estrategiaEnEscenarios`, spec 017
 * RF-44 a RF-69, en `main` desde el #356) corre sobre el caso derivado del expediente con los pesos y el tope de caja
 * de quien decide. Aquí solo se presenta y se registra: el agente NO elige.
 *
 *  - Con pesos, el Estratega ordena por pérdida esperada de equilibrio dentro del tope; sin pesos, solo recomienda la
 *    que domina, o ninguna. Ningún peso se inventa ni se reparte igual: «no sé» deja los pesos ausentes.
 *  - Una opción que deja a un eslabón fuera de la mesa bajo su piso viene marcada por el Estratega y no es recomendable.
 *  - La elección se registra con `registraEleccion` del Estratega: sin cita textual no hay registro.
 */
import { estrategiaEnEscenarios, registraEleccion, type Eleccion, type Registro } from '../../../estratega-360/dist/estrategia/index.js';
import type { CatalogoRangos } from '../../../estratega-360/dist/index.js';
import { lee, type Expediente } from '../expediente/expediente.js';
import { derivaCaso, type PlantillaDeSupuestos, type Supuesto } from '../terminos/caso.js';
import type { ChoqueCitadoDato } from '../expediente/campos.js';

export interface EscenarioPresentado { readonly id: string; readonly tipos: readonly string[]; readonly citas: readonly string[] }

export interface OpcionPresentada {
  readonly id: string;
  readonly nombre: string;
  readonly recomendable: boolean;
  readonly porQueNo: readonly string[];
  readonly marcas: readonly { readonly eslabon: string; readonly escenario: string | null; readonly motivo: string }[];
  readonly esperadaEquilibrio: number | null;
  readonly peor: { readonly escenario: string; readonly perdidaEquilibrio: number; readonly perdidaCaja: number };
  readonly porEscenario: readonly { readonly escenario: string; readonly perdidaEquilibrio: number; readonly perdidaCaja: number; readonly enBanda: number; readonly partes: number }[];
  /** Los términos de la opción (lo que ajusta sobre el caso): de aquí sale el rev share para el unit economics. */
  readonly ajustes: unknown;
}

export interface Presentacion {
  readonly escenarios: readonly EscenarioPresentado[];
  readonly pesos: Readonly<Record<string, number>> | null;
  readonly topeCajaPesos: number | null;
  readonly opciones: readonly OpcionPresentada[];
  readonly recomendada: string | null;
  readonly porque: string;
  readonly supuestos: readonly Supuesto[];
  readonly busqueda: { readonly corridas: number; readonly cortada: boolean };
  /** La elección del Estratega tal cual: la necesita `registraEleccion`. */
  readonly eleccion: Eleccion;
}

export type ResultadoPresentacion = { readonly estado: 'lista'; readonly presentacion: Presentacion } | { readonly estado: 'falta'; readonly faltan: readonly string[] } | { readonly estado: 'invalido'; readonly problemas: readonly string[] };

/** Los escenarios que verá quien decide antes de pesarlos: el base y uno por choque confirmado del pre-mortem. */
export function escenariosDe(e: Expediente): EscenarioPresentado[] {
  const choques = lee<ChoqueCitadoDato[]>(e, 'escenarios.choques') ?? [];
  const ids = [...new Set(choques.map((c) => c.escenario))];
  return [{ id: 'base', tipos: [], citas: [] }, ...ids.map((id) => ({ id, tipos: choques.filter((c) => c.escenario === id).map((c) => c.choque.tipo), citas: choques.filter((c) => c.escenario === id).map((c) => c.cita) }))];
}

/** Pesos completos o nada: el Estratega rechaza pesos a medias, y aquí no se completan. */
export function revisaPesos(pesos: Readonly<Record<string, number>>, escenarios: readonly EscenarioPresentado[]): string | null {
  const ids = escenarios.map((x) => x.id);
  const ajenos = Object.keys(pesos).filter((k) => !ids.includes(k));
  const faltan = ids.filter((k) => !(k in pesos));
  if (ajenos.length) return `estos escenarios no existen: ${ajenos.join(', ')}`;
  if (faltan.length) return `falta el peso de: ${faltan.join(', ')} (o diga «no sé» y no se pesa ninguno)`;
  if (Object.values(pesos).reduce((a, b) => a + b, 0) <= 0) return 'los pesos suman cero';
  return null;
}

export function presentaOpciones(e: Expediente, plantilla: PlantillaDeSupuestos, rangos: CatalogoRangos | null): ResultadoPresentacion {
  const d = derivaCaso(e, plantilla);
  if (d.estado === 'falta') return { estado: 'falta', faltan: d.faltan };
  if (d.estado === 'invalido') return { estado: 'invalido', problemas: d.problemas };
  const escenarios = escenariosDe(e);
  const pesos = lee<Record<string, number>>(e, 'escenarios.pesos');
  const tope = lee<number>(e, 'escenarios.topeCaja');
  const r = estrategiaEnEscenarios(d.caso, rangos, { ...(pesos ? { pesos } : {}), ...(tope !== null ? { topeCaja: tope / 100 } : {}) });
  const opciones: OpcionPresentada[] = r.eleccion.opciones.map((o) => ({
    id: o.id, nombre: o.nombre, recomendable: o.recomendable, porQueNo: o.porQueNo,
    marcas: o.marcas.map((m) => ({ eslabon: m.eslabon, escenario: m.escenario, motivo: m.motivo })),
    esperadaEquilibrio: o.esperadaEquilibrio,
    peor: { escenario: o.peor.escenario, perdidaEquilibrio: o.peor.perdidaEquilibrio, perdidaCaja: o.peor.perdidaCaja },
    porEscenario: o.porEscenario.map((x) => ({ escenario: x.escenario, perdidaEquilibrio: x.perdidaEquilibrio, perdidaCaja: x.perdidaCaja, enBanda: x.enBanda, partes: x.partes })),
    ajustes: r.tabla.find((t) => t.id === o.id)?.ajustes ?? {},
  }));
  return { estado: 'lista', presentacion: { escenarios, pesos, topeCajaPesos: tope === null ? null : tope / 100, opciones, recomendada: r.eleccion.recomendada, porque: r.eleccion.porque, supuestos: d.supuestos, busqueda: r.busqueda, eleccion: r.eleccion } };
}

const fmt = (x: number) => x.toLocaleString('es-MX', { maximumFractionDigits: 0 });

/** La pregunta de la elección: cada opción con sus dos pérdidas por escenario y su peor caso, siempre a la vista. */
export function textoDeOpciones(p: Presentacion): string {
  const lineas = p.opciones.map((o) => {
    const esc = o.porEscenario.map((x) => `${x.escenario}: equilibrio ${x.perdidaEquilibrio.toFixed(2)}, caja $${fmt(x.perdidaCaja)}`).join(' · ');
    const no = o.recomendable ? '' : ` — no recomendable: ${o.porQueNo[0] ?? 'ver detalle'}`;
    return `«${o.id}» ${o.nombre}. Peor escenario: ${o.peor.escenario}. ${esc}${no}`;
  });
  const pesos = p.pesos ? `con sus pesos (${Object.entries(p.pesos).map(([k, v]) => `${k} ${Math.round(v * 100)} %`).join(', ')}), que no son un pronóstico` : 'sin pesos: solo se recomienda la que domina';
  return [`Probé las opciones en todos sus escenarios, ${pesos}. Escoja una y diga por qué con sus palabras; yo no elijo por usted.`, ...lineas, `Lo que dice el motor: ${p.porque}`].join('\n');
}

export class EleccionSinCita extends Error {}

/** Registra lo que escoge quien decide, con su cita textual. Una opción que no se presentó o una cita vacía no entran. */
export function registraLaEleccion(p: Presentacion, opcion: string, cita: string, autor: string, fecha: string): Registro {
  if (!cita.trim()) throw new EleccionSinCita('sin cita textual no hay registro');
  return registraEleccion(p.eleccion, opcion, { cita, autor, fecha });
}
