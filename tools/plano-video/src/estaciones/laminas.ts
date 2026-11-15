/**
 * La estación 5 de la lámina (spec 016, RF-56 y RF-71): las láminas salen del guion, sin modelo. Una escena por frase,
 * del largo de su voz más un respiro, en cuadros enteros; en pantalla, el texto de la versión que la frase cita (o la
 * acción, o la foto), nunca un texto escrito para el video. La primera escena lleva el logo; la de la acción, el fondo
 * de acento. Si una frase no cabe en una escena (10 s) o el guion no cabe en 30 s, no hay láminas y se dice por qué: el
 * guion se acorta, no se acelera la voz.
 */
import { ACCION, type Guion } from './guion.js';
import { DURACION_MAXIMA_S, esquemaComposicion, FPS, type Composicion, type Elemento, type Escena, type Material } from '../composicion.js';

/** Lo que queda en pantalla después de que la voz termina, para leerlo. */
export const RESPIRO_S = 0.6;
export const MINIMO_ESCENA_S = 1.5;
export const MAXIMO_ESCENA_S = 10;

const aCuadros = (s: number) => Math.ceil(s * FPS - 1e-6) / FPS;

export type Laminas =
  | { readonly ok: true; readonly composicion: Composicion; readonly inicios: readonly number[] }
  | { readonly ok: false; readonly motivo: string };

export function laminasDe(g: Guion, segundosPorFrase: readonly number[], m: Pick<Material, 'logo' | 'imagenes' | 'textos'>): Laminas {
  if (segundosPorFrase.length !== g.frases.length) return { ok: false, motivo: 'cada frase necesita su voz grabada' };
  const foto = [...m.imagenes.keys()][0] ?? null;
  const escenas: Escena[] = [];
  const inicios: number[] = [];
  let inicio = 0;
  let fotoUsada = false;
  for (const [i, f] of g.frases.entries()) {
    const duracion = aCuadros(Math.max(MINIMO_ESCENA_S, segundosPorFrase[i]! + RESPIRO_S));
    if (duracion > MAXIMO_ESCENA_S) return { ok: false, motivo: `la frase ${i + 1} dura ${segundosPorFrase[i]!.toFixed(1)} s: una escena dura a lo más ${MAXIMO_ESCENA_S} s, hay que acortarla` };
    const esAccion = f.hechos.includes(ACCION) && f.pantalla === null;
    const elementos: Elemento[] = [];
    if (i === 0 && m.logo) elementos.push({ tipo: 'logo', entrada: 'aparece', retraso: 0 });
    if (!esAccion && !fotoUsada && foto && i > 0) {
      elementos.push({ tipo: 'imagen', huella: foto, ajuste: 'cubre', entrada: 'aparece', retraso: 0 });
      fotoUsada = true;
    }
    if (f.pantalla !== null) {
      if (!m.textos.has(f.pantalla)) return { ok: false, motivo: `la frase ${i + 1} pone en pantalla «${f.pantalla}», que no es un texto de la versión` };
      elementos.push({ tipo: 'texto', ruta: f.pantalla, estilo: i === 0 ? 'titular' : 'cuerpo', entrada: 'sube', retraso: 0 });
    }
    if (esAccion) elementos.push({ tipo: 'accion', entrada: 'sube', retraso: 0 });
    if (elementos.length === 0) {
      if (m.logo) elementos.push({ tipo: 'logo', entrada: 'aparece', retraso: 0 });
      else return { ok: false, motivo: `la frase ${i + 1} no tiene nada que mostrar: ni texto de la versión, ni acción, ni foto, ni logo` };
    }
    const fondo = esAccion ? 'acento' : i === 0 ? 'inverso' : i % 2 ? 'fondo' : 'superficie';
    escenas.push({ duracion, fondo, disposicion: 'centro', elementos });
    inicios.push(inicio);
    inicio = Math.round((inicio + duracion) * FPS) / FPS;
  }
  if (inicio > DURACION_MAXIMA_S + 1e-9) return { ok: false, motivo: `con sus respiros, el guion dura ${inicio.toFixed(1)} s: el video dura a lo más ${DURACION_MAXIMA_S} s, hay que acortarlo` };
  const c = esquemaComposicion.safeParse({ version: 1, escenas });
  if (!c.success) return { ok: false, motivo: `las láminas no cumplen el contrato: ${c.error.issues[0]?.message ?? 'sin detalle'}` };
  return { ok: true, composicion: c.data, inicios };
}
