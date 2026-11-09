/**
 * Plantillas: una landing nueva sin pedirle nada al trío ni gastar. La anatomía es la de la etapa, con la misma receta
 * del generador (qué secciones, en qué orden y qué promesas de la lista van en cada una), el diseño es el que se elige y
 * cada texto que escribe una persona nace POR CONFIRMAR, con su pendiente: nunca un relleno que pudiera publicarse sin
 * que nadie lo leyera. Duplicar copia la versión actual tal cual; la copia empieza su propia historia y no hereda la
 * aprobación.
 */
import { contextoAusente } from '../contexto.js';
import { esquemaEspecificacion, type Diseno, type Especificacion, type Inquilino, type MarcaResuelta } from '../contratos.js';
import { POR_CONFIRMAR, generaEspecificacion, ranurasDe } from '../generador.js';
import { PENDIENTE_TEXTOS } from './contenido.js';

/** Las etapas que se crean desde el panel. La página madre es de `descubre`: es la entrada. */
export const ETAPAS_DE_PLANTILLA = ['descubre', 'compara', 'decide'] as const;
export type EtapaDePlantilla = (typeof ETAPAS_DE_PLANTILLA)[number];

export interface PedidoDePlantilla {
  readonly inquilino: Inquilino;
  /** La marca confirmada del negocio. Sin ella no hay plantilla: los colores no se adivinan. */
  readonly marca: MarcaResuelta;
  /** `null` es la página madre. */
  readonly nicho: string | null;
  readonly etapa: EtapaDePlantilla;
  readonly diseno: Diseno;
}

/** La especificación de una plantilla, o el motivo por el que no se puede armar. */
export function especificacionDePlantilla(p: PedidoDePlantilla): Especificacion | { readonly motivo: string } {
  const { inquilino: inq, marca, etapa, diseno } = p;
  const nicho = p.nicho === null ? null : inq.nichos.find((n) => n.slug === p.nicho) ?? null;
  if (p.nicho !== null && !nicho) return { motivo: `${inq.nombre} no tiene ese nicho` };
  if (!nicho && etapa !== 'descubre') return { motivo: 'la página madre es la entrada: va en Descubre' };
  if (!marca.confirmada) return { motivo: `la marca de ${inq.nombre} no está confirmada: confírmala pidiendo una landing nueva` };
  const copy = Object.fromEntries(ranurasDe(inq, nicho, etapa, marca).map((r) => [r.id, POR_CONFIRMAR]));
  const spec = structuredClone(generaEspecificacion({ inquilino: inq, marca, nicho, etapa, contexto: contextoAusente(), copy, diseno }));
  // Nadie escribió esos textos: no son del redactor, son lo que falta confirmar.
  spec.procedencia = spec.procedencia.filter((x) => !(x.tipo === 'libre' && x.texto === POR_CONFIRMAR));
  if (!spec.procedencia.some((x) => x.tipo === 'fijo' && x.texto === POR_CONFIRMAR)) spec.procedencia.push({ tipo: 'fijo', texto: POR_CONFIRMAR, fuente: 'lo que falta confirmar' });
  spec.pendientes = [...spec.pendientes, PENDIENTE_TEXTOS];
  return esquemaEspecificacion.parse(spec);
}

/** Cómo se llama una landing nueva en el panel: el nicho, o «Página madre». */
export const tituloDePlantilla = (inq: Inquilino, nicho: string | null): string => inq.nichos.find((n) => n.slug === nicho)?.nombre ?? 'Página madre';

/**
 * El origen de una landing creada por una persona. El pedido es un identificador que pone quien crea (uno por
 * formulario): si el mismo pedido llega dos veces, cae en la misma landing y no se duplica sin querer.
 */
export const origenDePlantilla = (pedido: string) => `plantilla:${pedido}`;
export const origenDeCopia = (landing: string, version: number, pedido: string) => `copia:${landing}@${version}:${pedido}`;

/** De dónde salió una landing, leído de su origen. Las del trío vienen de una tarea; lo demás no se lista. */
export function claseDeOrigen(origen: string | null): 'trio' | 'plantilla' | 'copia' | null {
  if (origen?.startsWith('trio:')) return 'trio';
  if (origen?.startsWith('plantilla:')) return 'plantilla';
  return origen?.startsWith('copia:') ? 'copia' : null;
}
