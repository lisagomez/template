/**
 * La estación 8 de la lámina (spec 016, RF-84): la cola de entrega. Con el video, lo que necesita quien lo sube: título,
 * descripción y miniatura. Sale de los hechos, sin modelo, para que no diga nada que la página no diga. Plano no lo sube a
 * ninguna red: una persona lo hace con esto en la mano.
 *
 * La descripción termina diciendo qué se generó con IA (AISIA de los servicios externos, decisión 1 y su revisión 1,
 * firmadas el 2026-11-13): la voz siempre, sea la local o la de ElevenLabs; el presentador, si lleva avatar; y una
 * imagen, si lleva la del generador. Esa línea no se corta nunca: se recorta el resto.
 */
import { ACCION, type Guion, type Hecho } from './guion.js';

export const MAXIMO_TITULO = 100;
export const MAXIMO_DESCRIPCION = 1000;

export interface Cola {
  readonly titulo: string;
  readonly descripcion: string;
  /** El segundo del video que se usa de miniatura: la primera escena, con su texto ya quieto. */
  readonly segundoMiniatura: number;
}

/** Lo que el video lleva, además de la voz, generado con IA. La voz lo es siempre: la local también. */
export interface Sintetico {
  readonly avatar: boolean;
  readonly imagen: boolean;
}

/** La línea que dice qué se generó con IA. Todo video la lleva. */
export function avisoSintetico(s: Sintetico): string {
  const partes = ['la voz', ...(s.avatar ? ['el presentador'] : []), ...(s.imagen ? ['una imagen'] : [])];
  if (partes.length === 1) return 'La voz de este video se generó con IA.';
  const lista = `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`;
  return `${lista[0]!.toUpperCase()}${lista.slice(1)} de este video se generaron con IA.`;
}

const corta = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…`);

export function colaDe(marca: string, g: Guion, hechos: readonly Hecho[], inicios: readonly number[], sintetico: Sintetico = { avatar: false, imagen: false }): Cola {
  const porId = new Map(hechos.map((h) => [h.id, h.texto]));
  const primera = g.frases[0]!;
  const titular = primera.pantalla ? porId.get(`v:${primera.pantalla}`) ?? primera.texto : primera.texto;
  const cuerpo = g.frases.slice(1).map((f) => (f.pantalla ? porId.get(`v:${f.pantalla}`) : null)).filter((t): t is string => !!t);
  const accion = porId.get(ACCION);
  const aviso = avisoSintetico(sintetico);
  const resto = corta([...cuerpo, ...(accion ? [accion] : [])].join('\n\n'), MAXIMO_DESCRIPCION - aviso.length - 2);
  const segundaEscena = inicios[1] ?? 2;
  return {
    titulo: corta(`${titular} · ${marca}`, MAXIMO_TITULO),
    descripcion: resto ? `${resto}\n\n${aviso}` : aviso,
    segundoMiniatura: Math.min(1, Math.max(0, segundaEscena - 0.1)),
  };
}
