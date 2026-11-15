/**
 * Lo que el editor visual necesita de una landing, y cómo se guarda un cambio. Sin red ni disco: lo usan la galería
 * del laboratorio (almacén en archivo) y, cuando exista, la app con Supabase. Guardar exige la versión sobre la que se
 * editó (`base`): si otra pestaña ya guardó encima, se devuelve el conflicto en vez de pisarla.
 */
import { z } from 'zod';
import { DISENOS, FIGURAS, type Ajustes, type Bloque, type Especificacion, type Inquilino, type MarcaResuelta } from '../contratos.js';
import { POR_CONFIRMAR, claimsDe } from '../generador.js';
import type { Aprobacion, BloqueGuardado, Comentario, Landing, Permiso } from '../almacen/puerto.js';
import { historialDe, type EntradaHistorial } from './historial.js';
import { porConfirmarDe, type PorConfirmar, type Revision } from './revision.js';
import { esGuardable } from './biblioteca.js';
import { esReescribible, type TrabajoReescritura } from './reescritura.js';
import { catalogoPara } from './ajustes.js';
import { AGREGABLES, CON_ELEMENTOS, MAX_ELEMENTOS } from './contenido.js';
import type { ContextoImagenes } from './imagenes.js';
import { ranurasDe, type Ranura } from './ranuras.js';
import { deshaz, edita, rehaz, vuelveA, type Movimiento, type ResultadoVersion, type Version } from './versiones.js';

export const esquemaAccion = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('parche'), parche: z.unknown() }),
  z.strictObject({ tipo: z.literal('deshaz') }),
  z.strictObject({ tipo: z.literal('rehaz') }),
  z.strictObject({ tipo: z.literal('vuelve'), a: z.number().int().min(1) }),
]);
export type Accion = z.output<typeof esquemaAccion>;

/** Lo que manda el editor al guardar: la versión que tenía delante y lo que hizo. */
export const esquemaGuardado = z.strictObject({ base: z.number().int().min(1), accion: esquemaAccion });
export type Guardado = z.output<typeof esquemaGuardado>;

export const NOMBRES_DE_BLOQUE: Readonly<Record<Bloque['tipo'], string>> = {
  hero: 'Primera pantalla', casos: 'Casos', objeciones: 'Preguntas', respaldo: 'Respaldo', precio: 'Precio',
  oferta: 'Oferta', indice: 'Índice de nichos', cierre: 'Cierre', libre: 'Sección libre',
};

const QUE: Readonly<Record<Movimiento['op'], string>> = {
  inicio: 'Primera versión', texto: 'Cambió un texto', promesa: 'Eligió una promesa', 'quita-promesa': 'Quitó una promesa',
  'mueve-bloque': 'Movió una sección', 'quita-bloque': 'Quitó una sección', 'agrega-bloque': 'Agregó una sección',
  'agrega-elemento': 'Agregó un elemento', 'quita-elemento': 'Quitó un elemento', 'mueve-elemento': 'Movió un elemento',
  figura: 'Cambió una figura', diseno: 'Cambió el diseño', ajustes: 'Ajustó el diseño de una sección',
  libre: 'Cambió la sección libre', 'inserta-bloque': 'Insertó un bloque de la biblioteca', reescritura: 'Reescribió una sección con IA',
  imagen: 'Puso una foto', 'quita-imagen': 'Quitó la foto de la primera pantalla', 'confirma-alt': 'Confirmó el texto alternativo de una foto',
  deshaz: 'Deshizo un cambio', rehaz: 'Rehizo un cambio', vuelve: 'Volvió a una versión anterior',
};

export const queHizo = (m: Movimiento): string => (m.op === 'vuelve' ? `Volvió a la versión ${m.a}` : QUE[m.op]);

export interface VistaBloque {
  readonly indice: number;
  readonly tipo: Bloque['tipo'];
  readonly nombre: string;
  /** La primera pantalla y el cierre no se mueven ni se quitan. */
  readonly fijo: boolean;
  /** Lo que admite este tipo, con sus valores posibles. */
  readonly catalogo: Readonly<Partial<Record<keyof Ajustes, readonly (string | number)[]>>>;
  readonly ajustes: Ajustes;
  /** Cuántos elementos lleva su lista, o `null` si el tipo no tiene una que se edite. */
  readonly elementos: number | null;
  readonly maxElementos: number;
  /** Si sus elementos llevan figura que se elige. */
  readonly conFigura: boolean;
  /** Si se puede guardar en la biblioteca del negocio. */
  readonly guardable: boolean;
  /** Si el trío puede reescribir sus textos libres. */
  readonly reescribible: boolean;
}

export interface VistaEditor {
  readonly landing: Landing;
  readonly negocio: string;
  readonly version: { readonly numero: number; readonly autor: string; readonly cuando: string; readonly puedeDeshacer: boolean; readonly puedeRehacer: boolean };
  /** Todas las versiones, la última primero, con su veredicto y si se aprobó (spec 016, RF-24). */
  readonly historial: readonly EntradaHistorial[];
  /** Los comentarios de la landing, los abiertos primero (RF-27). */
  readonly comentarios: readonly Comentario[];
  /** Quién mira, para decir «tú». `null` fuera de la galería. */
  readonly yo: string | null;
  /** La versión actual espera al Supervisor en su cola (spec 016, RF-20): el veredicto llega solo. */
  readonly revisionEnCola: boolean;
  readonly especificacion: Especificacion;
  readonly bloques: readonly VistaBloque[];
  readonly ranuras: readonly Ranura[];
  /** Las promesas que se pueden elegir en esta página, de la lista aprobada. */
  readonly promesas: readonly { readonly id: string; readonly texto: string }[];
  /** Las secciones guardadas del negocio, para insertarlas aquí. Al insertarse se revisan contra esta página. */
  readonly biblioteca: readonly { readonly id: string; readonly nombre: string; readonly tipo: string; readonly bloque: Bloque }[];
  /** La última revisión del Supervisor, si es de la versión actual. Una de otra versión ya no dice nada de esta. */
  readonly revision: Revision | null;
  /** Lo que la página dice que falta, y las ranuras que siguen POR CONFIRMAR. */
  readonly porConfirmar: PorConfirmar;
  /** La última aprobación. `vigente` solo si es de la versión actual: editar la deja revocada. */
  readonly aprobacion: (Aprobacion & { readonly vigente: boolean }) | null;
  /** La reescritura con IA pedida al trío para esta landing, si hay una. `vigente` si la página no cambió desde que se pidió. */
  readonly reescritura: (TrabajoReescritura & { readonly vigente: boolean }) | null;
  /** Lo que la persona puede en este negocio además de editar (spec 016): sin `aprueba`, la pantalla no ofrece aprobar. */
  readonly permisos: readonly Permiso[];
  readonly catalogo: {
    readonly disenos: readonly string[];
    readonly agregables: readonly { readonly tipo: string; readonly nombre: string }[];
    readonly figuras: readonly string[];
    /** El texto que marca lo que falta escribir o confirmar. */
    readonly porConfirmar: string;
  };
}

const ultima = (h: readonly Version[]): Version => {
  const v = h[h.length - 1];
  if (!v) throw new Error('la landing no tiene versiones');
  return v;
};

function vistaBloque(b: Bloque, indice: number, marca: MarcaResuelta): VistaBloque {
  const conLista = (CON_ELEMENTOS as readonly string[]).includes(b.tipo) && 'items' in b;
  return {
    indice, tipo: b.tipo, nombre: NOMBRES_DE_BLOQUE[b.tipo], fijo: b.tipo === 'hero' || b.tipo === 'cierre', catalogo: catalogoPara(b.tipo, marca),
    ajustes: b.ajustes ?? {}, elementos: conLista ? (b.items as readonly unknown[]).length : null, maxElementos: MAX_ELEMENTOS,
    conFigura: b.tipo === 'casos' || b.tipo === 'indice', guardable: esGuardable(b), reescribible: esReescribible(b),
  };
}

/** Todo lo que pinta el editor, de la última versión del historial. */
/** Lo que la vista suma del almacén y del Supervisor, cuando lo hay. */
export interface ExtraVista {
  readonly biblioteca?: readonly BloqueGuardado[];
  readonly aprobaciones?: readonly Aprobacion[];
  readonly revision?: Revision | null;
  readonly reescritura?: TrabajoReescritura | null;
  readonly permisos?: readonly Permiso[];
  /** Todas las revisiones guardadas, para el veredicto de cada versión del historial. */
  readonly revisiones?: readonly Revision[];
  readonly comentarios?: readonly Comentario[];
  readonly yo?: string | null;
  readonly revisionEnCola?: boolean;
}

export function vistaEditor(landing: Landing, historial: readonly Version[], inquilino: Inquilino, extra: ExtraVista = {}): VistaEditor {
  const { biblioteca = [], aprobaciones = [], revision = null, reescritura = null, permisos = [], revisiones = [], comentarios = [], yo = null, revisionEnCola = false } = extra;
  const ultimaAprobacion = aprobaciones[aprobaciones.length - 1];
  const v = ultima(historial);
  const spec = v.especificacion;
  const nicho = spec.nicho ? inquilino.nichos.find((n) => n.slug === spec.nicho) ?? null : null;
  return {
    landing: { ...landing, version: v.numero },
    negocio: inquilino.nombre,
    version: { numero: v.numero, autor: v.autor, cuando: v.cuando, puedeDeshacer: v.anterior !== null, puedeRehacer: v.deshecha !== null },
    historial: historialDe(historial, revisiones, aprobaciones),
    comentarios: [...comentarios].sort((x, y) => Number(x.cerrado !== null) - Number(y.cerrado !== null) || y.cuando.localeCompare(x.cuando)),
    yo,
    revisionEnCola,
    especificacion: spec,
    bloques: spec.bloques.map((b, i) => vistaBloque(b, i, spec.marca)),
    ranuras: ranurasDe(spec),
    promesas: claimsDe(inquilino, nicho).map((c) => ({ id: c.id, texto: c.texto })),
    biblioteca: biblioteca.map((g) => ({ id: g.id, nombre: g.nombre, tipo: NOMBRES_DE_BLOQUE[g.bloque.tipo], bloque: g.bloque })),
    revision: revision?.version === v.numero ? revision : null,
    porConfirmar: porConfirmarDe(spec),
    aprobacion: ultimaAprobacion ? { ...ultimaAprobacion, vigente: ultimaAprobacion.version === v.numero } : null,
    reescritura: reescritura ? { ...reescritura, vigente: reescritura.version === v.numero } : null,
    permisos,
    catalogo: { disenos: DISENOS, agregables: AGREGABLES.map((t) => ({ tipo: t, nombre: NOMBRES_DE_BLOQUE[t] })), figuras: FIGURAS, porConfirmar: POR_CONFIRMAR },
  };
}

/**
 * La versión nueva que produce una acción sobre el historial, o el motivo por el que no se puede. Con `imagenes`, los
 * parches pueden poner imágenes del negocio (`editor/imagenes.ts`).
 */
export function aplicaAccion(historial: readonly Version[], inquilino: Inquilino, accion: Accion, autor: string, cuando: string, imagenes?: ContextoImagenes): ResultadoVersion {
  switch (accion.tipo) {
    case 'parche': return edita(historial, { inquilino, autor, ...(imagenes ? { imagenes } : {}) }, accion.parche, cuando);
    case 'deshaz': return deshaz(historial, autor, cuando);
    case 'rehaz': return rehaz(historial, autor, cuando);
    case 'vuelve': return vuelveA(historial, accion.a, autor, cuando);
  }
}

export type Respuesta =
  | { readonly ok: true; readonly version: Version }
  | { readonly ok: false; readonly tipo: 'conflicto'; readonly base: number; readonly actual: number; readonly motivo: string }
  | { readonly ok: false; readonly tipo: 'rechazo'; readonly motivo: string };

/** Valida el guardado y lo aplica sobre la última versión, si es la que el editor tenía delante. */
export function guarda(historial: readonly Version[], inquilino: Inquilino, entrada: unknown, autor: string, cuando: string, imagenes?: ContextoImagenes): Respuesta {
  const g = esquemaGuardado.safeParse(entrada);
  if (!g.success) return { ok: false, tipo: 'rechazo', motivo: 'el cambio no trae la forma esperada' };
  const actual = ultima(historial).numero;
  if (g.data.base !== actual) return { ok: false, tipo: 'conflicto', base: g.data.base, actual, motivo: `la página cambió en otra pestaña: tenías la versión ${g.data.base} y ya va en la ${actual}` };
  const r = aplicaAccion(historial, inquilino, g.data.accion, autor, cuando, imagenes);
  return r.ok ? r : { ok: false, tipo: 'rechazo', motivo: r.motivo };
}
