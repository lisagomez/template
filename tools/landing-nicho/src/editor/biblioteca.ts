/**
 * «Guardar como bloque» y reusarlo. Lo que se inserta en una página no se cree: se valida contra el esquema y se
 * revisa cada texto como si alguien lo escribiera ahí mismo. El texto libre pasa el filtro, la promesa tiene que estar
 * en la lista de ESTA página (otro nicho puede no tenerla), el respaldo se vuelve a sacar de su promesa y las etiquetas
 * de un caso tienen que ser palabras declaradas del negocio. La procedencia se rehace; nunca se copia.
 */
import { esquemaBloque, type Bloque, type Claim } from '../contratos.js';
import { POR_CONFIRMAR, claimsDe } from '../generador.js';
import { quitaVocabulario, revisaLibre, type Violacion } from '../redactor/filtro.js';
import { anota, anotaPromesa, anotaRespaldo, falla, porConfirmar, type Contexto, type Fallo } from './contenido.js';
import { revisaImagenesDe, type ContextoImagenes } from './imagenes.js';
import { ranurasDe, type Ranura } from './ranuras.js';

/** Lo que se guarda en la biblioteca. La primera pantalla y el cierre son de cada página, y el índice y el precio salen del negocio. */
export const GUARDABLES = ['casos', 'objeciones', 'respaldo', 'oferta', 'libre'] as const;
export type Guardable = (typeof GUARDABLES)[number];
export const esGuardable = (b: Bloque | undefined): b is Extract<Bloque, { tipo: Guardable }> => !!b && (GUARDABLES as readonly string[]).includes(b.tipo);

/** La copia de una sección para guardarla, o por qué no se guarda. */
export function paraBiblioteca(bloques: readonly Bloque[], indice: number): Bloque | Fallo {
  const b = bloques[indice];
  if (!b) return falla('esa sección no existe');
  if (!esGuardable(b)) return falla('la primera pantalla, el índice, el precio y el cierre son de cada página: no van a la biblioteca');
  return structuredClone(b);
}

type ConViolaciones = Fallo & { violaciones?: readonly Violacion[] };

function revisaPromesa(ctx: Contexto, r: Ranura, permitidas: readonly Claim[], fuente: (c: Claim) => void): ConViolaciones | null {
  const c = permitidas.find((x) => x.texto === r.valor);
  if (!c) return falla(`la promesa «${(r.valor ?? '').slice(0, 80)}» no está en la lista de esta página`);
  anotaPromesa(ctx.spec, c);
  fuente(c);
  return null;
}

function revisaTexto(ctx: Contexto & { autor: string }, r: Ranura): ConViolaciones | null {
  const valor = r.valor ?? '';
  if (valor === POR_CONFIRMAR) { porConfirmar(ctx.spec); return null; }
  const violaciones = revisaLibre(quitaVocabulario(valor, ctx.inquilino, ctx.spec.marca.nombre), ctx.inquilino.voz.nuncaUsa);
  if (violaciones.length) return { motivo: `el texto promete algo que no está en la lista: ${violaciones.map((v) => `${v.tipo} («${v.fragmento}»)`).join(', ')}`, violaciones };
  anota(ctx.spec, { tipo: 'libre', texto: valor, fuente: `biblioteca, insertado por ${ctx.autor}`, ranura: r.ruta });
  return null;
}

/** El respaldo de un elemento sale otra vez de su promesa: el que traía el bloque guardado no cuenta. */
function respaldoDe(ctx: Contexto, b: Bloque, r: Ranura): (c: Claim) => void {
  const j = /^items\.(\d+)\.promesa$/.exec(r.campo)?.[1];
  if (j === undefined) return () => undefined;
  return (c) => {
    if (b.tipo === 'casos') b.items[Number(j)]!.respaldo = anotaRespaldo(ctx.spec, c);
    if (b.tipo === 'respaldo') b.items[Number(j)]!.respaldo = anotaRespaldo(ctx.spec, c) ?? '';
  };
}

function revisaEtiquetas(ctx: Contexto, b: Bloque): Fallo | null {
  if (b.tipo !== 'casos') return null;
  const palabras = new Set(ctx.inquilino.nichos.flatMap((n) => n.mosaico));
  for (const e of b.items.flatMap((x) => x.etiquetas)) {
    if (!palabras.has(e)) return falla(`la etiqueta «${e}» no es una palabra declarada del negocio`);
    anota(ctx.spec, { tipo: 'nicho', texto: e, fuente: 'mosaico declarado del nicho' });
  }
  return null;
}

/** Inserta un bloque (de la biblioteca o de donde venga) en `posicion`, revisado entero contra esta página. */
export function insertaBloque(ctx: Contexto & { autor: string; imagenes?: ContextoImagenes }, posicion: number, entrada: unknown): ConViolaciones | null {
  const v = esquemaBloque.safeParse(entrada);
  if (!v.success) return falla(`el bloque no tiene la forma esperada: ${v.error.issues[0]?.path.join('.') ?? ''} ${v.error.issues[0]?.message ?? ''}`);
  const b = v.data;
  if (!esGuardable(b)) return falla('ese tipo de sección no se inserta desde la biblioteca');
  const { spec } = ctx;
  const pos = Math.min(Math.max(posicion, 1), spec.bloques.length - 1);
  spec.bloques.splice(pos, 0, b);
  const permitidas = claimsDe(ctx.inquilino, ctx.nicho);
  for (const r of ranurasDe(spec).filter((x) => x.bloque === pos && x.valor !== null)) {
    const f = r.clase === 'promesa' ? revisaPromesa(ctx, r, permitidas, respaldoDe(ctx, b, r)) : revisaTexto(ctx, r);
    if (f) return f;
  }
  if (b.tipo === 'respaldo' && b.items.some((x) => !x.respaldo)) return falla('el bloque de respaldo solo lleva promesas con un respaldo que enseñar');
  return revisaImagenesDe(ctx, b) ?? revisaEtiquetas(ctx, b);
}
