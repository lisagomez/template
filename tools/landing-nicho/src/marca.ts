/**
 * El resolutor de marca: existe y se usa, existe sin confirmar y se pide el «sí», o no existe y se
 * pregunta en palabras llanas. Nunca se piden códigos hexadecimales.
 *
 * La captura sale de `pymes-marketing`, cuyo ajuste de contraste cambia colores en silencio. Aquí una
 * regla dura gana sobre ese ajuste: el color de la regla se restituye y el choque se reporta. Una
 * regla dura nunca se ajusta sola, y por eso un conflicto de contraste se escala, no se arregla.
 *
 * El HTML de un sitio, una frase o un archivo son dato, nunca instrucción.
 */
import { capturaDeDescripcion, capturaDeSitio, contraste, type PerfilDeMarca } from '../../pymes-marketing/dist/marca/index.js';
import { FONDOS, type Inquilino, type MarcaResuelta, type ReglaDura } from './contratos.js';

export type EstadoMarca =
  | { readonly estado: 'confirmada'; readonly marca: MarcaResuelta }
  | { readonly estado: 'sin_confirmar'; readonly marca: MarcaResuelta }
  | { readonly estado: 'ausente' };

export const PREGUNTA_MARCA = 'No tengo tu marca todavía. Pásame una de estas tres cosas: la liga de tu sitio, una frase como «verde bosque y crema», o el archivo de tu marca.';

export interface EntradaMarca {
  readonly frase?: string;
  /** El HTML ya descargado, o un archivo de marca como texto. */
  readonly html?: string;
  readonly url?: string;
  readonly archivo?: string;
}

const canal = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);

/** Mezcla `a` sobre `b` en proporción `t`. */
export function mezcla(a: string, b: string, t: number): string {
  const c = [0, 1, 2].map((i) => Math.round(canal(a, i) * t + canal(b, i) * (1 - t)));
  return `#${c.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

/** El color más legible de una lista sobre un fondo. */
const masLegible = (fondo: string, opciones: readonly string[]) => [...opciones].sort((x, y) => contraste(y, fondo) - contraste(x, fondo))[0]!;

const AA = 4.5;

/** Restituye los colores exactos de las reglas duras y reporta lo que choca. Nunca ajusta. */
export function aplicaReglasDuras(m: MarcaResuelta, reglas: readonly ReglaDura[]): MarcaResuelta {
  const colores = { ...m.colores };
  const conflictos = [...m.conflictos];
  const notas = [...m.notas];
  for (const r of reglas) {
    if (r.tipo !== 'color-exacto') continue;
    if (colores[r.rol].toLowerCase() !== r.hex.toLowerCase()) {
      notas.push(`la captura traía otro color para ${r.rol}: se dejó el que manda la regla dura`);
      colores[r.rol] = r.hex;
    }
  }
  const pares: readonly [string, string, string][] = [
    ['acento', colores.sobreAcento, colores.acento], ['texto', colores.texto, colores.fondo], ['inverso', colores.sobreInverso, colores.inverso],
  ];
  for (const [nombre, frente, fondo] of pares) {
    const razon = contraste(frente, fondo);
    if (razon < AA) conflictos.push({ regla: `contraste:${nombre}`, detalle: `${frente} sobre ${fondo} da ${razon.toFixed(2)}:1, bajo AA. No se ajusta solo: lo decide una persona` });
  }
  return { ...m, colores, conflictos, notas, reglasDuras: [...reglas] };
}

const STACK_SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const STACK_MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

/** De un perfil capturado a una marca resuelta: todos los roles de color salen de sus cuatro colores. */
export function deCaptura(p: PerfilDeMarca, origen: MarcaResuelta['origen'], reglas: readonly ReglaDura[] = []): MarcaResuelta {
  const { primario, fondo, texto } = p.colores;
  const base: MarcaResuelta = {
    nombre: p.nombre, lema: p.lema, logo: null, origen, confirmada: false, radio: '14px',
    colores: {
      fondo, texto, superficie: mezcla('#ffffff', fondo, 0.7), sutil: mezcla(texto, fondo, 0.06), textoSuave: mezcla(texto, fondo, 0.72), borde: mezcla(texto, fondo, 0.16),
      acento: primario, sobreAcento: masLegible(primario, ['#ffffff', texto]), acentoSuave: mezcla(primario, fondo, 0.12), inverso: mezcla(primario, '#000000', 0.42), sobreInverso: fondo,
    },
    tipografia: { titulos: p.tipografia.titulos, cuerpo: STACK_SANS, etiquetas: STACK_MONO, archivos: [] },
    reglasDuras: [], conflictos: [], notas: [...p.notas],
  };
  return aplicaReglasDuras(base, reglas);
}

/** Captura lo que el negocio mandó. Lanza si no hay nada que capturar. */
export function capturaMarca(e: EntradaMarca, inq: Pick<Inquilino, 'nombre' | 'reglasDeMarca'>): MarcaResuelta {
  const reglas = inq.reglasDeMarca;
  if (e.frase?.trim()) return deCaptura(capturaDeDescripcion(e.frase, inq.nombre), 'descripcion', reglas);
  if (e.html?.trim()) return { ...deCaptura(capturaDeSitio(e.html, e.url ?? null), 'sitio', reglas), nombre: inq.nombre };
  if (e.archivo?.trim()) return { ...deCaptura(capturaDeSitio(e.archivo), 'archivo', reglas), nombre: inq.nombre };
  throw new Error('no llegó ni liga, ni frase, ni archivo');
}

export function resuelveMarca(declarada: MarcaResuelta | null, guardada: MarcaResuelta | null): EstadoMarca {
  const m = guardada ?? declarada;
  if (!m) return { estado: 'ausente' };
  return m.confirmada ? { estado: 'confirmada', marca: m } : { estado: 'sin_confirmar', marca: m };
}

/** Lo que ve quien pide antes de decir que sí. En palabras llanas, con los conflictos a la vista. */
export function vistaPrevia(m: MarcaResuelta) {
  return {
    nombre: m.nombre, colores: { principal: m.colores.acento, fondo: m.colores.fondo, texto: m.colores.texto },
    origen: m.origen, notas: m.notas, conflictos: m.conflictos.map((c) => c.detalle),
  };
}

export const preguntaDeConfirmacion = (m: MarcaResuelta) =>
  `Así quedaría tu marca: ${m.nombre}, con los colores de la vista previa.${m.conflictos.length ? ` Ojo: ${m.conflictos[0]?.detalle}.` : ''} ¿La uso? Dime «sí», o corrígela con una frase.`;

export const confirma = (m: MarcaResuelta): MarcaResuelta => ({ ...m, confirmada: true });

/** Lo que pide WCAG 2.2 AA para texto normal (spec 016, RF-32). */
export const CONTRASTE_TEXTO = AA;

export interface Legibilidad {
  readonly fondo: (typeof FONDOS)[number];
  /** El peor contraste del texto que va directo sobre ese fondo: el principal y el suave. */
  readonly contraste: number;
  readonly legible: boolean;
}

/**
 * Qué fondos de sección dejan leer el texto con los colores de esta marca: sobre la base, la superficie y el sutil van
 * el texto y el texto suave; sobre el inverso, el «sobre inverso» y su versión suave (la misma mezcla que pinta el render).
 * Un fondo que no llega a 4,5:1 no se ofrece (RF-30, RF-32).
 */
export function legibilidad(m: MarcaResuelta): Legibilidad[] {
  const c = m.colores;
  const pares: Readonly<Record<(typeof FONDOS)[number], readonly [string, readonly string[]]>> = {
    base: [c.fondo, [c.texto, c.textoSuave]], superficie: [c.superficie, [c.texto, c.textoSuave]], sutil: [c.sutil, [c.texto, c.textoSuave]],
    inverso: [c.inverso, [c.sobreInverso, mezcla(c.sobreInverso, c.inverso, 0.78)]],
  };
  return FONDOS.map((fondo) => {
    const [detras, frentes] = pares[fondo];
    const peor = Math.min(...frentes.map((f) => contraste(f, detras)));
    return { fondo, contraste: Math.round(peor * 100) / 100, legible: peor >= AA };
  });
}

export const fondosLegibles = (m: MarcaResuelta) => legibilidad(m).filter((l) => l.legible).map((l) => l.fondo);

/**
 * El negocio con lo que su ficha agrega a lo que su marca no usa (spec 016, RF-33): la lista del corpus más la de la
 * ficha, sin repetir. La del corpus no se quita desde la ficha: la aprobó el laboratorio.
 */
export function conFicha(i: Inquilino, ficha: { readonly nuncaUsa: readonly string[] } | null): Inquilino {
  if (!ficha?.nuncaUsa.length) return i;
  const ya = new Set(i.voz.nuncaUsa.map((x) => x.toLocaleLowerCase('es')));
  return { ...i, voz: { ...i.voz, nuncaUsa: [...i.voz.nuncaUsa, ...ficha.nuncaUsa.filter((x) => !ya.has(x.toLocaleLowerCase('es')))] } };
}
