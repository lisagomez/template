/**
 * Poner una imagen del negocio en la página (spec 016, RF-40 y RF-41). Va en la primera pantalla, en lugar del
 * mosaico, o como elemento de una sección libre.
 *
 * - **El peso** (RF-41): cada imagen tiene variantes por ancho. Se prueba la más ancha que pide su lugar (960 en la
 *   primera pantalla; 960, 720 o 480 en una fila de una, dos o tres columnas) y, si la página pasara de su presupuesto,
 *   la siguiente más angosta. Si ni la más ligera cabe, no se pone y se dice cuánto excede.
 * - **El texto alternativo** (RF-40): lo propone Plano desde la sección, nunca desde la foto (mandarla a un modelo de
 *   visión la sacaría del perímetro), y queda POR CONFIRMAR hasta que una persona lo escribe o lo confirma. Pasa el
 *   mismo filtro de lo libre que cualquier texto: lo lee quien no ve la foto, y también lo juzga el Supervisor.
 * - Solo imágenes del negocio de la página: las que da `ContextoImagenes`, que arma quien guarda con su almacén.
 */
import { conVideo, MAX_POR_COLUMNA, type Bloque, type Especificacion, type ImagenCliente } from '../contratos.js';
import { PRESUPUESTO } from '../chequeos/calidad.js';
import { POR_CONFIRMAR } from '../generador.js';
import { quitaVocabulario, revisaLibre } from '../redactor/filtro.js';
import { imagenesDe } from '../render/imagenes.js';
import { pesoDelSitio } from '../render/paquete.js';
import { anota, falla, type Contexto, type Fallo } from './contenido.js';
import { escribe, ranura } from './ranuras.js';

export const PENDIENTE_ALT = 'El texto alternativo de una foto: lo escucha quien no la ve; escríbelo o confirma el propuesto';
const FUENTE_PROPUESTO = 'texto alternativo propuesto por Plano desde la sección (POR CONFIRMAR)';

export interface VarianteDisponible { readonly ancho: number; readonly alto: number; readonly peso: number }
export interface ImagenDisponible { readonly huella: string; readonly variantes: readonly VarianteDisponible[] }

/** Lo que el editor sabe de las imágenes del negocio. Sin esto, la página no lleva imágenes. */
export interface ContextoImagenes {
  readonly imagen: (huella: string) => ImagenDisponible | undefined;
  /** Los bytes de una fuente de la marca o de una variante de imagen, por su destino en `sitio/`. */
  readonly tamano: (destino: string) => number;
}

const ARCHIVO_DE_VARIANTE = /^img\/([0-9a-f]{16})-(\d{2,4})\.webp$/;

/**
 * El contexto con las imágenes del negocio (sus fichas, sin bytes) y los bytes de cada fuente de la marca por su destino.
 * Lo arman la galería con su almacén y las pruebas con lo que preparan.
 */
export function contextoImagenes(disponibles: readonly ImagenDisponible[], fuentes: ReadonlyMap<string, number>): ContextoImagenes {
  const porHuella = new Map(disponibles.map((d) => [d.huella, d]));
  return {
    imagen: (h) => porHuella.get(h),
    tamano: (destino) => {
      const f = fuentes.get(destino);
      if (f !== undefined) return f;
      const m = ARCHIVO_DE_VARIANTE.exec(destino);
      const d = m ? disponibles.find((x) => x.huella.slice(7, 23) === m[1]) : undefined;
      const v = d?.variantes.find((x) => x.ancho === Number(m?.[2]));
      if (!v) throw new Error(`no se sabe cuánto pesa ${destino}`);
      return v.peso;
    },
  };
}

/** El ancho que pide cada lugar: la primera pantalla, o una fila de una, dos o tres columnas. */
export const ANCHO_DEL_LUGAR = { hero: 960, columnas: { 1: 960, 2: 720, 3: 480 } } as const;

const kb = (n: number) => `${Math.ceil(n / 1000)} KB`;

type Hero = Extract<Bloque, { tipo: 'hero' }>;
type Libre = Extract<Bloque, { tipo: 'libre' }>;

/** Un titular libre de la sección, si pasa el filtro: le da contexto al alternativo propuesto. */
function titularDe(ctx: Contexto, b: Hero | Libre): string | null {
  const t = b.tipo === 'hero' ? b.titular : b.filas.flatMap((f) => f.columnas.flatMap((c) => c.elementos)).find((e) => e.tipo === 'titular')?.texto;
  if (!t || t === POR_CONFIRMAR) return null;
  const limpio = revisaLibre(quitaVocabulario(t, ctx.inquilino, ctx.spec.marca.nombre), ctx.inquilino.voz.nuncaUsa).length === 0;
  return limpio ? t : null;
}

/** «Foto de Turno 25: Tu recepción, sin filas»: la marca y, si se puede, el titular de la sección. */
export function altPropuesto(ctx: Contexto, b: Hero | Libre): string {
  const base = `Foto de ${ctx.spec.marca.nombre}`;
  const t = titularDe(ctx, b);
  const alt = t ? `${base}: ${t}` : base;
  return alt.length <= 200 ? alt : `${alt.slice(0, 199)}…`;
}

/** Las variantes que se prueban, de la que pide el lugar hacia abajo; si ninguna llega a ese ancho, la más angosta. */
function candidatas(disp: ImagenDisponible, ideal: number): VarianteDisponible[] {
  const orden = [...disp.variantes].sort((a, b) => b.ancho - a.ancho);
  const caben = orden.filter((v) => v.ancho <= ideal);
  return caben.length ? caben : orden.slice(-1);
}

/** Dónde va la imagen y cómo se escribe ahí. `null` con el motivo si ese lugar no lleva imágenes. */
interface Lugar { readonly ideal: number; readonly pon: (i: ImagenCliente) => void; readonly ruta: string; readonly bloque: Hero | Libre }

export interface PideImagen { readonly bloque: number; readonly huella: string; readonly fila?: number; readonly columna?: number; readonly elemento?: number }

function lugarDe(spec: Especificacion, p: PideImagen): Lugar | Fallo {
  const b = spec.bloques[p.bloque];
  if (b?.tipo === 'hero') {
    if (conVideo(spec.diseno)) return falla('con un diseño de video, la primera pantalla lleva el video: cambia el diseño para poner una foto');
    return { ideal: ANCHO_DEL_LUGAR.hero, bloque: b, ruta: `bloques.${p.bloque}.imagen.alt`, pon: (i) => { b.imagen = i; } };
  }
  if (b?.tipo !== 'libre') return falla('esta sección no lleva fotos: ponla en la primera pantalla o en una sección libre');
  if (p.fila === undefined || p.columna === undefined) return falla('di en qué fila y columna de la sección va la foto');
  const f = b.filas[p.fila];
  const col = f?.columnas[p.columna];
  if (!f || !col) return falla('esa fila o columna no existe');
  const ideal = ANCHO_DEL_LUGAR.columnas[f.columnas.length as 1 | 2 | 3];
  const base = `bloques.${p.bloque}.filas.${p.fila}.columnas.${p.columna}.elementos`;
  if (p.elemento !== undefined) {
    const e = col.elementos[p.elemento];
    if (e?.tipo !== 'imagen') return falla('ese elemento no es una foto');
    return { ideal, bloque: b, ruta: `${base}.${p.elemento}.imagen.alt`, pon: (i) => { e.imagen = i; } };
  }
  if (col.elementos.length >= MAX_POR_COLUMNA) return falla(`una columna lleva a lo más ${MAX_POR_COLUMNA} elementos`);
  const k = col.elementos.length;
  return { ideal, bloque: b, ruta: `${base}.${k}.imagen.alt`, pon: (i) => { col.elementos[k] = { tipo: 'imagen', imagen: i }; } };
}

/**
 * Pone (o cambia) una imagen. Una imagen nueva trae su alternativo propuesto, POR CONFIRMAR, aunque reemplace a otra
 * ya confirmada: el texto describía la otra foto.
 */
export function colocaImagen(ctx: Contexto & { imagenes?: ContextoImagenes }, p: PideImagen): Fallo | null {
  if (!ctx.imagenes) return falla('aquí no hay imágenes del negocio');
  const disp = ctx.imagenes.imagen(p.huella);
  if (!disp || disp.variantes.length === 0) return falla('esa imagen no es de este negocio');
  const lugar = lugarDe(ctx.spec, p);
  if ('motivo' in lugar) return lugar;
  const alt = altPropuesto(ctx, lugar.bloque);
  let peso = 0;
  let probada: VarianteDisponible | undefined;
  for (const v of candidatas(disp, lugar.ideal)) {
    lugar.pon({ huella: p.huella, ancho: v.ancho, alto: v.alto, alt, altConfirmado: false });
    peso = pesoDelSitio(ctx.spec, ctx.imagenes.tamano);
    probada = v;
    if (peso <= PRESUPUESTO.sitioBytes) {
      anota(ctx.spec, { tipo: 'libre', texto: alt, fuente: FUENTE_PROPUESTO, ranura: lugar.ruta });
      return null;
    }
  }
  return falla(`la foto no cabe en el peso de la página: con su versión más ligera (${kb(probada?.peso ?? 0)}) la página pesaría ${kb(peso)} y el máximo es ${kb(PRESUPUESTO.sitioBytes)}; excede por ${kb(peso - PRESUPUESTO.sitioBytes)}. Quita otra foto o sube una más ligera.`);
}

/**
 * Una sección que llega de la biblioteca con fotos: cada una tiene que ser de este negocio, con esa variante, y la
 * página tiene que seguir cabiendo en su peso. `spec` ya la lleva puesta.
 */
export function revisaImagenesDe(ctx: Contexto & { imagenes?: ContextoImagenes }, b: Bloque): Fallo | null {
  const propias = imagenesDe({ bloques: [b] });
  if (!propias.length) return null;
  if (!ctx.imagenes) return falla('esta sección lleva fotos y aquí no hay imágenes del negocio');
  for (const { imagen: i } of propias) {
    if (!ctx.imagenes.imagen(i.huella)?.variantes.some((v) => v.ancho === i.ancho && v.alto === i.alto)) return falla('una foto de esta sección no es de este negocio');
  }
  const peso = pesoDelSitio(ctx.spec, ctx.imagenes.tamano);
  return peso > PRESUPUESTO.sitioBytes ? falla(`con sus fotos la página pesaría ${kb(peso)} y el máximo es ${kb(PRESUPUESTO.sitioBytes)}; excede por ${kb(peso - PRESUPUESTO.sitioBytes)}`) : null;
}

/** Quita la foto de la primera pantalla: vuelve el mosaico. En una sección libre se quita como cualquier elemento. */
export function quitaImagen(spec: Especificacion, bloque: number): Fallo | null {
  const b = spec.bloques[bloque];
  if (b?.tipo !== 'hero' || !b.imagen) return falla('la primera pantalla no tiene una foto que quitar');
  delete b.imagen;
  return null;
}

/** ¿Es la ruta del texto alternativo de una imagen? */
export const esRutaDeAlt = (ruta: string): boolean => /\.imagen\.alt$/.test(ruta);

/** Una persona confirma el alternativo tal como está: deja de estar POR CONFIRMAR. */
export function confirmaAlt(spec: Especificacion, ruta: string, autor: string): Fallo | null {
  const r = esRutaDeAlt(ruta) ? ranura(spec, ruta) : null;
  if (!r?.valor) return falla(`«${ruta}» no es el texto alternativo de una foto`);
  escribe(spec, ruta.replace(/alt$/, 'altConfirmado'), true);
  anota(spec, { tipo: 'libre', texto: r.valor, fuente: `texto alternativo confirmado por ${autor}`, ranura: ruta });
  return null;
}

/** Al escribirlo una persona, el alternativo queda confirmado. */
export function marcaAltEscrito(spec: Especificacion, ruta: string): void {
  if (esRutaDeAlt(ruta)) escribe(spec, ruta.replace(/alt$/, 'altConfirmado'), true);
}

/** El pendiente del alternativo está si y solo si hay una imagen con el suyo sin confirmar. */
export function pendienteDeAlt(spec: Especificacion): void {
  spec.pendientes = spec.pendientes.filter((x) => x !== PENDIENTE_ALT);
  if (imagenesDe(spec).some((x) => !x.imagen.altConfirmado)) spec.pendientes.push(PENDIENTE_ALT);
}
