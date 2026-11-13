/**
 * La estación 8 de la lámina (spec 016, RF-84): la cola de entrega. Con el video, lo que necesita quien lo sube: título,
 * descripción y miniatura. Sale de los hechos, sin modelo, para que no diga nada que la página no diga. Plano no lo sube a
 * ninguna red: una persona lo hace con esto en la mano.
 *
 * Si la voz es de ElevenLabs o lleva un avatar de HeyGen, la descripción termina diciéndolo (AISIA de los servicios
 * externos, decisión 1, firmada el 2026-11-13). Esa línea no se corta nunca: se recorta el resto.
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

/** Lo que el video lleva generado por un servicio externo. */
export interface Sintetico {
  readonly voz: boolean;
  readonly avatar: boolean;
}

/** La línea que dice qué se generó con IA, o `null` si nada vino de un servicio externo. */
export function avisoSintetico(s: Sintetico): string | null {
  if (s.avatar) return 'La voz y el presentador de este video se generaron con IA.';
  return s.voz ? 'La voz de este video se generó con IA.' : null;
}

const corta = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…`);

export function colaDe(marca: string, g: Guion, hechos: readonly Hecho[], inicios: readonly number[], sintetico: Sintetico = { voz: false, avatar: false }): Cola {
  const porId = new Map(hechos.map((h) => [h.id, h.texto]));
  const primera = g.frases[0]!;
  const titular = primera.pantalla ? porId.get(`v:${primera.pantalla}`) ?? primera.texto : primera.texto;
  const cuerpo = g.frases.slice(1).map((f) => (f.pantalla ? porId.get(`v:${f.pantalla}`) : null)).filter((t): t is string => !!t);
  const accion = porId.get(ACCION);
  const aviso = avisoSintetico(sintetico);
  const resto = corta([...cuerpo, ...(accion ? [accion] : [])].join('\n\n'), MAXIMO_DESCRIPCION - (aviso ? aviso.length + 2 : 0));
  const segundaEscena = inicios[1] ?? 2;
  return {
    titulo: corta(`${titular} · ${marca}`, MAXIMO_TITULO),
    descripcion: [resto, aviso].filter((x): x is string => !!x).join('\n\n'),
    segundoMiniatura: Math.min(1, Math.max(0, segundaEscena - 0.1)),
  };
}
