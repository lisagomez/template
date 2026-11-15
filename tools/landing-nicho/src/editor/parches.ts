/**
 * Editar = aplicar parches a la especificación, como en `tools/estudio-dashboards`. Cada parche se valida con su
 * esquema, contra el catálogo y contra las reglas de la página; uno que no pasa se rechaza entero y la
 * especificación queda como estaba. Lo editado a mano pasa el mismo filtro de lo libre que el redactor, y las
 * promesas se eligen de la lista: no hay vía para escribirlas.
 *
 * La procedencia se mantiene al día: lo escrito queda como `libre` con quien lo editó, lo elegido como `promesa`
 * con su id, y lo que ya no está en la página deja de tener entrada.
 */
import { z } from 'zod';
import { DISENOS, FIGURAS, conVideo, esquemaEspecificacion, type Bloque, type Especificacion, type Inquilino } from '../contratos.js';
import { POR_CONFIRMAR, PENDIENTE_VIDEO, ROTULO_VIDEO, claimsDe } from '../generador.js';
import { quitaVocabulario, revisaLibre, type Violacion } from '../redactor/filtro.js';
import { revisaAjustes } from './ajustes.js';
import { insertaBloque } from './biblioteca.js';
import { aplicaLibre, esquemaAccionLibre, libreNueva } from './libre.js';
import {
  AGREGABLES, CON_ELEMENTOS, MAX_ELEMENTOS, PENDIENTE_TEXTOS, anota, anotaPromesa, anotaRespaldo, bloqueNuevo, elementoNuevo, esFallo, falla,
  type ConElementos, type Contexto, type Fallo,
} from './contenido.js';
import { colocaImagen, confirmaAlt, esRutaDeAlt, marcaAltEscrito, pendienteDeAlt, quitaImagen, type ContextoImagenes } from './imagenes.js';
import { escribe, ranura, ranurasDe, textosDe } from './ranuras.js';

const indice = z.number().int().min(0).max(99);
const ruta = z.string().min(1).max(80);
const huella = z.string().regex(/^sha256:[0-9a-f]{64}$/);

export const esquemaParche = z.discriminatedUnion('op', [
  z.strictObject({ op: z.literal('texto'), ruta, texto: z.string().max(400) }),
  z.strictObject({ op: z.literal('promesa'), ruta, claim: z.string().min(1).max(80) }),
  z.strictObject({ op: z.literal('quita-promesa'), ruta }),
  z.strictObject({ op: z.literal('mueve-bloque'), desde: indice, hasta: indice }),
  z.strictObject({ op: z.literal('quita-bloque'), bloque: indice }),
  z.strictObject({ op: z.literal('agrega-bloque'), tipo: z.enum(AGREGABLES), posicion: indice }),
  z.strictObject({ op: z.literal('agrega-elemento'), bloque: indice }),
  z.strictObject({ op: z.literal('quita-elemento'), bloque: indice, elemento: indice }),
  z.strictObject({ op: z.literal('mueve-elemento'), bloque: indice, desde: indice, hasta: indice }),
  z.strictObject({ op: z.literal('figura'), bloque: indice, elemento: indice, figura: z.enum(FIGURAS) }),
  z.strictObject({ op: z.literal('diseno'), diseno: z.enum(DISENOS) }),
  z.strictObject({ op: z.literal('ajustes'), bloque: indice, ajustes: z.unknown() }),
  z.strictObject({ op: z.literal('libre'), bloque: indice, accion: esquemaAccionLibre }),
  /** Los textos libres de una sección, reescritos con IA y aceptados por una persona: cada uno pasa el mismo filtro. */
  z.strictObject({
    op: z.literal('reescritura'), bloque: indice, tarea: z.string().min(1).max(80),
    cambios: z.array(z.strictObject({ ruta, texto: z.string().max(400) })).min(1).max(40),
  }),
  /** Un bloque entero, de la biblioteca: se revisa como si se escribiera aquí (`editor/biblioteca.ts`). */
  z.strictObject({ op: z.literal('inserta-bloque'), posicion: indice, bloque: z.unknown() }),
  /** Una imagen del negocio en la primera pantalla o en una sección libre (`editor/imagenes.ts`). */
  z.strictObject({ op: z.literal('imagen'), bloque: indice, huella, fila: indice.optional(), columna: indice.optional(), elemento: indice.optional() }),
  z.strictObject({ op: z.literal('quita-imagen'), bloque: indice }),
  /** Una persona deja el texto alternativo propuesto tal como está. */
  z.strictObject({ op: z.literal('confirma-alt'), ruta }),
]);
export type Parche = z.output<typeof esquemaParche>;

export interface ContextoEdicion {
  readonly inquilino: Inquilino;
  /** Quien edita: queda en la procedencia de lo que escribe. */
  readonly autor: string;
  /** Las imágenes del negocio y el peso de lo que lleva la página. Sin esto, no se ponen imágenes. */
  readonly imagenes?: ContextoImagenes;
}

export type Resultado =
  | { readonly ok: true; readonly spec: Especificacion }
  | { readonly ok: false; readonly motivo: string; readonly violaciones?: readonly Violacion[] };

type Salida = Fallo | (Fallo & { violaciones: readonly Violacion[] }) | null;
type Ctx = Contexto & { autor: string; imagenes?: ContextoImagenes };
type Op<K extends Parche['op']> = (ctx: Ctx, p: Extract<Parche, { op: K }>) => Salida;

const normaliza = (t: string) => {
  const s = t.replace(/\s+/g, ' ').trim();
  return s.startsWith('¿') && !s.endsWith('?') ? `${s}?` : s;
};

const deTitularPromesa = (b: Bloque, inq: Inquilino) => b.tipo === 'hero' && inq.claims.some((c) => c.texto === b.titular);

/** Escribe un texto libre: pasa el filtro del redactor y queda con su procedencia. Lo comparten `texto` y `reescritura`. */
function escribeLibre(ctx: Ctx, ruta: string, crudo: string, fuente: string): Salida {
  const { spec, inquilino: inq } = ctx;
  const r = ranura(spec, ruta);
  if (!r) return falla(`«${ruta}» no es un texto editable`);
  if (r.clase === 'promesa') return falla('aquí va una promesa de la lista: se elige, no se escribe');
  const t = normaliza(crudo);
  if (!t) return falla('un texto no se queda vacío');
  const violaciones = revisaLibre(quitaVocabulario(t, inq, spec.marca.nombre), inq.voz.nuncaUsa);
  if (violaciones.length) return { motivo: `el texto promete algo que no está en la lista: ${violaciones.map((v) => `${v.tipo} («${v.fragmento}»)`).join(', ')}`, violaciones };
  const b = r.bloque === null ? null : spec.bloques[r.bloque]!;
  if (b?.tipo === 'hero' && r.campo === 'titular' && b.promesa === null) b.respaldo = null;
  escribe(spec, ruta, t);
  anota(spec, { tipo: 'libre', texto: t, fuente, ranura: ruta });
  return null;
}

/** Escribir el alternativo de una foto lo deja confirmado: lo escribió una persona. */
const texto: Op<'texto'> = (ctx, p) => {
  const f = escribeLibre(ctx, p.ruta, p.texto, `edición de ${ctx.autor}`);
  if (!f) marcaAltEscrito(ctx.spec, p.ruta);
  return f;
};

/** Todos los cambios son de la misma sección; uno que no pasa tumba el parche entero y dice cuál. */
const reescritura: Op<'reescritura'> = (ctx, p) => {
  if (!ctx.spec.bloques[p.bloque]) return falla('esa sección no existe');
  for (const c of p.cambios) {
    if (ranura(ctx.spec, c.ruta)?.bloque !== p.bloque) return falla(`«${c.ruta}» no es un texto de esa sección`);
    if (esRutaDeAlt(c.ruta)) return falla('el texto alternativo de una foto lo escribe una persona que la ve, no la IA');
    const f = escribeLibre(ctx, c.ruta, c.texto, `reescritura con IA (${p.tarea}), aceptada por ${ctx.autor}`);
    if (f) return { ...f, motivo: `${c.ruta}: ${f.motivo}` };
  }
  return null;
};

const promesa: Op<'promesa'> = (ctx, p) => {
  const { spec, inquilino: inq, nicho } = ctx;
  const r = ranura(spec, p.ruta);
  if (!r || r.bloque === null) return falla(`«${p.ruta}» no es un texto editable`);
  if (r.clase === 'libre') return falla('esta ranura es de texto libre: aquí no va una promesa');
  const c = claimsDe(inq, nicho).find((x) => x.id === p.claim);
  if (!c) return falla(`la promesa ${p.claim} no está en la lista de esta página`);
  const b = spec.bloques[r.bloque]!;
  const j = Number(r.campo.split('.')[1]);
  if (b.tipo === 'respaldo') {
    const rv = anotaRespaldo(spec, c);
    if (!rv) return falla('el bloque de respaldo solo lleva promesas con un respaldo que enseñar');
    b.items[j]!.respaldo = rv;
  }
  if (b.tipo === 'casos') b.items[j]!.respaldo = anotaRespaldo(spec, c);
  if (b.tipo === 'hero' && (r.campo === 'promesa' || b.promesa === null)) b.respaldo = anotaRespaldo(spec, c);
  escribe(spec, p.ruta, anotaPromesa(spec, c));
  return null;
};

const quitaPromesa: Op<'quita-promesa'> = (ctx, p) => {
  const r = ranura(ctx.spec, p.ruta);
  const b = r?.bloque === null || !r ? null : ctx.spec.bloques[r.bloque]!;
  if (b?.tipo !== 'hero' || r?.campo !== 'promesa') return falla('solo la promesa de la primera pantalla se puede quitar; en una lista se quita el elemento');
  b.promesa = null;
  if (!deTitularPromesa(b, ctx.inquilino)) b.respaldo = null;
  return null;
};

const FIJOS_DE_LUGAR = new Set<Bloque['tipo']>(['hero', 'cierre']);

const mueveBloque: Op<'mueve-bloque'> = ({ spec }, p) => {
  const b = spec.bloques[p.desde];
  if (!b || p.hasta >= spec.bloques.length) return falla('posición fuera de la página');
  if (FIJOS_DE_LUGAR.has(b.tipo)) return falla('la primera pantalla va al principio y el cierre al final: no se mueven');
  spec.bloques.splice(p.desde, 1);
  spec.bloques.splice(p.hasta, 0, b);
  return null;
};

const quitaBloque: Op<'quita-bloque'> = ({ spec }, p) => {
  const b = spec.bloques[p.bloque];
  if (!b) return falla('ese bloque no existe');
  if (FIJOS_DE_LUGAR.has(b.tipo)) return falla('la primera pantalla y el cierre no se quitan');
  spec.bloques.splice(p.bloque, 1);
  return null;
};

const agregaBloque: Op<'agrega-bloque'> = (ctx, p) => {
  const b = p.tipo === 'libre' ? libreNueva(ctx) : bloqueNuevo(ctx, p.tipo);
  if (esFallo(b)) return b;
  const pos = Math.min(Math.max(p.posicion, 1), ctx.spec.bloques.length - 1);
  ctx.spec.bloques.splice(pos, 0, b);
  return null;
};

const conElementos = (b: Bloque | undefined): b is Extract<Bloque, { tipo: ConElementos }> => !!b && (CON_ELEMENTOS as readonly string[]).includes(b.tipo);

const agregaElemento: Op<'agrega-elemento'> = (ctx, p) => {
  const b = ctx.spec.bloques[p.bloque];
  if (!conElementos(b)) return falla('este bloque no tiene una lista a la que agregar');
  if (b.items.length >= MAX_ELEMENTOS) return falla(`un bloque lleva a lo más ${MAX_ELEMENTOS} elementos`);
  const e = elementoNuevo(ctx, b.tipo);
  if (esFallo(e)) return e;
  (b.items as unknown[]).push(e);
  return null;
};

const quitaElemento: Op<'quita-elemento'> = ({ spec }, p) => {
  const b = spec.bloques[p.bloque];
  if (!conElementos(b)) return falla('este bloque no tiene una lista de la que quitar');
  if (p.elemento >= b.items.length) return falla('ese elemento no existe');
  if (b.items.length === 1) return falla('un bloque no se queda vacío: quita el bloque entero');
  b.items.splice(p.elemento, 1);
  return null;
};

const mueveElemento: Op<'mueve-elemento'> = ({ spec }, p) => {
  const b = spec.bloques[p.bloque];
  if (!b || !('items' in b)) return falla('este bloque no tiene una lista que ordenar');
  const items = b.items as unknown[];
  if (p.desde >= items.length || p.hasta >= items.length) return falla('posición fuera de la lista');
  items.splice(p.hasta, 0, ...items.splice(p.desde, 1));
  return null;
};

const figura: Op<'figura'> = ({ spec }, p) => {
  const b = spec.bloques[p.bloque];
  if (b?.tipo !== 'casos' && b?.tipo !== 'indice') return falla('este bloque no lleva figuras que cambiar');
  const e = b.items[p.elemento];
  if (!e) return falla('ese elemento no existe');
  e.figura = p.figura;
  return null;
};

const diseno: Op<'diseno'> = ({ spec }, p) => {
  spec.diseno = p.diseno;
  spec.pendientes = spec.pendientes.filter((x) => x !== PENDIENTE_VIDEO);
  spec.procedencia = spec.procedencia.filter((x) => x.texto !== ROTULO_VIDEO);
  if (conVideo(p.diseno)) {
    spec.pendientes.push(PENDIENTE_VIDEO);
    anota(spec, { tipo: 'fijo', texto: ROTULO_VIDEO, fuente: 'lo que falta confirmar' });
  }
  return null;
};

const ajustes: Op<'ajustes'> = ({ spec }, p) => {
  const b = spec.bloques[p.bloque];
  if (!b) return falla('ese bloque no existe');
  const r = revisaAjustes(b.tipo, p.ajustes, spec.marca);
  if (!r.ok) return falla(r.errores.join('; '));
  if (r.ajustes) b.ajustes = r.ajustes;
  else delete b.ajustes;
  return null;
};

const OPERACIONES: { readonly [K in Parche['op']]: Op<K> } = {
  texto, promesa, 'quita-promesa': quitaPromesa, 'mueve-bloque': mueveBloque, 'quita-bloque': quitaBloque, 'agrega-bloque': agregaBloque,
  'agrega-elemento': agregaElemento, 'quita-elemento': quitaElemento, 'mueve-elemento': mueveElemento, figura, diseno, ajustes,
  libre: (ctx, p) => aplicaLibre(ctx, p.bloque, p.accion), reescritura,
  'inserta-bloque': (ctx, p) => insertaBloque(ctx, p.posicion, p.bloque),
  imagen: (ctx, p) => colocaImagen(ctx, p),
  'quita-imagen': (ctx, p) => quitaImagen(ctx.spec, p.bloque),
  'confirma-alt': (ctx, p) => confirmaAlt(ctx.spec, p.ruta, ctx.autor),
};

/** La primera pantalla primero, el cierre al final, y uno de cada uno; a lo más un precio. */
function revisaForma(spec: Especificacion): string | null {
  const tipos = spec.bloques.map((b) => b.tipo);
  const cuenta = (t: Bloque['tipo']) => tipos.filter((x) => x === t).length;
  if (tipos.includes('hero') && tipos[0] !== 'hero') return 'la primera pantalla va al principio';
  if (tipos.includes('cierre') && tipos[tipos.length - 1] !== 'cierre') return 'el cierre va al final';
  if (cuenta('hero') > 1 || cuenta('cierre') > 1 || cuenta('precio') > 1) return 'una página lleva una sola primera pantalla, un solo cierre y a lo más un precio';
  return null;
}

/** Lo escrito, elegido o respaldado que ya no está en la página deja de tener procedencia. */
function limpia(spec: Especificacion): void {
  const textos = textosDe(spec);
  spec.procedencia = spec.procedencia.filter((x) => !['libre', 'promesa', 'respaldo'].includes(x.tipo) || textos.has(x.texto));
  const faltan = ranurasDe(spec).some((r) => r.clase !== 'promesa' && r.valor === POR_CONFIRMAR);
  if (!faltan) spec.pendientes = spec.pendientes.filter((x) => x !== PENDIENTE_TEXTOS);
  pendienteDeAlt(spec);
}

/** Aplica un parche. La especificación de entrada no se toca: sale una nueva, o el motivo del rechazo. */
export function aplicaParche(spec: Especificacion, ctx: ContextoEdicion, entrada: unknown): Resultado {
  const p = esquemaParche.safeParse(entrada);
  if (!p.success) return { ok: false, motivo: `parche inválido: ${p.error.issues.map((x) => `${x.path.join('.') || 'parche'} ${x.message}`).join('; ')}` };
  if (ctx.inquilino.slug !== spec.inquilino) return { ok: false, motivo: 'la página es de otro inquilino' };
  const copia = structuredClone(spec);
  const nicho = copia.nicho ? ctx.inquilino.nichos.find((n) => n.slug === copia.nicho) ?? null : null;
  const op = OPERACIONES[p.data.op] as Op<Parche['op']>;
  const fallo = op({ spec: copia, inquilino: ctx.inquilino, nicho, autor: ctx.autor, ...(ctx.imagenes ? { imagenes: ctx.imagenes } : {}) }, p.data);
  if (fallo) return { ok: false, ...fallo };
  const forma = revisaForma(copia);
  if (forma) return { ok: false, motivo: forma };
  limpia(copia);
  const v = esquemaEspecificacion.safeParse(copia);
  if (!v.success) return { ok: false, motivo: `la especificación no valida: ${v.error.issues.slice(0, 3).map((x) => `${x.path.join('.')} ${x.message}`).join('; ')}` };
  return { ok: true, spec: v.data };
}
