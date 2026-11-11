/**
 * «Reescribir con IA» una sección: el trío genera otra página del mismo negocio, nicho y etapa (el mismo redactor, el
 * mismo prompt, la misma clase de modelo y su tope de gasto), y de ella se toman SOLO los textos libres de la sección del
 * mismo tipo. Las promesas no se tocan: siguen siendo las de la lista. Cada texto nuevo pasa el filtro del editor antes
 * de proponerse, y lo que no pasa se descarta con su motivo. Nada se aplica sin que una persona lo acepte.
 */
import type { Bloque, Especificacion } from '../contratos.js';
import { POR_CONFIRMAR } from '../generador.js';
import { aplicaParche, type ContextoEdicion } from './parches.js';
import { ranura, ranurasDe } from './ranuras.js';

/** Las secciones con texto libre que el generador también escribe. La sección libre, el precio y la oferta no. */
export const REESCRIBIBLES: readonly Bloque['tipo'][] = ['hero', 'casos', 'objeciones', 'respaldo', 'indice', 'cierre'];
export const esReescribible = (b: Bloque | undefined) => !!b && REESCRIBIBLES.includes(b.tipo);

export interface CambioPropuesto { readonly ruta: string; readonly campo: string; readonly antes: string | null; readonly despues: string }
export interface Descartado { readonly campo: string; readonly despues: string; readonly motivo: string }

export interface Propuesta {
  readonly bloque: number;
  readonly tipo: Bloque['tipo'];
  readonly cambios: readonly CambioPropuesto[];
  readonly descartados: readonly Descartado[];
}

/** Los textos libres de la sección `bloque` de `actual`, tomados de la sección del mismo tipo de `generada`. */
export function propuestaDeReescritura(actual: Especificacion, generada: Especificacion, bloque: number, ctx: ContextoEdicion): Propuesta | { readonly motivo: string } {
  const b = actual.bloques[bloque];
  if (!b) return { motivo: 'esa sección no existe' };
  if (!esReescribible(b)) return { motivo: 'esta sección no tiene texto que el trío escriba: la sección libre se escribe a mano' };
  const gi = generada.bloques.findIndex((x) => x.tipo === b.tipo);
  if (gi < 0) return { motivo: 'la página nueva no trae una sección así' };
  const promesas = new Set(ctx.inquilino.claims.map((c) => c.texto));
  const cambios: CambioPropuesto[] = [];
  const descartados: Descartado[] = [];
  for (const r of ranurasDe(actual).filter((x) => x.bloque === bloque && x.clase !== 'promesa')) {
    if (r.clase === 'libre-o-promesa' && r.valor !== null && promesas.has(r.valor)) continue;
    const nueva = ranura(generada, `bloques.${gi}.${r.campo}`)?.valor;
    if (!nueva || nueva === r.valor || nueva === POR_CONFIRMAR) continue;
    const prueba = aplicaParche(actual, ctx, { op: 'texto', ruta: r.ruta, texto: nueva });
    if (prueba.ok) cambios.push({ ruta: r.ruta, campo: r.campo, antes: r.valor, despues: nueva });
    else descartados.push({ campo: r.campo, despues: nueva, motivo: prueba.motivo });
  }
  return { bloque, tipo: b.tipo, cambios, descartados };
}

/** El estado de una reescritura pedida al trío, como la ve el editor. */
export interface TrabajoReescritura {
  readonly bloque: number;
  /** La versión que se tenía al pedirla: si la página cambia antes de aceptarla, la propuesta ya no aplica. */
  readonly version: number;
  readonly estado: 'pidiendo' | 'generando' | 'lista' | 'fallo';
  readonly tarea: string | null;
  readonly motivo: string | null;
  readonly propuesta: Propuesta | null;
  readonly redactor: string | null;
  /** Del libro de gasto del Ejecutor, por la tarea: lo que costó, y cuántas llamadas quedaron sin costo conocido. */
  readonly gasto: { readonly llamadas: number; readonly usd: number; readonly sinCosto: number } | null;
  readonly desde: string;
  /** Una página madre no se pide sola: el trío genera también un nicho. */
  readonly conMadre: boolean;
}
