/**
 * RF-156: si un texto toca un tema frenado, aunque venga con otras palabras. Cada tema trae sus formas de nombrarlo, y
 * se compara palabra por palabra: sin acentos, sin plural, sin la terminación del verbo y en cualquier orden. Una forma
 * de varias palabras pide todas. Atrapa de más a propósito: pasar al cliente una conversación que no era del tema
 * cuesta poco; que el bot conteste lo que la agencia frenó, no.
 */
import { pliega } from '../comun/base.js';
import type { Tarea } from './a2a-modelo.js';
import type { TemaFrenado } from '../modelo.js';

export const MAX_FORMAS = 10;

const VACIAS = new Set(['del', 'las', 'los', 'una', 'unos', 'unas', 'para', 'por', 'con', 'sin', 'que', 'mis', 'tus', 'sus', 'les', 'nos']);

/**
 * La parte que no cambia de una palabra ya plegada: «envíos», «envío» y «enviar» dan «envi»; «luz» y «luces», «luc»;
 * «pasteles» y «pastel», «pastel». Las dos puntas pasan por aquí, así que basta con que sea la misma para las dos.
 */
export function raiz(palabra: string): string {
  let w = palabra.endsWith('z') ? `${palabra.slice(0, -1)}c` : palabra;
  if (w.length > 4 && /[^aeiouc]es$/.test(w)) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s')) w = w.slice(0, -1);
  if (w.length > 4 && /(ar|er|ir)$/.test(w)) return w.slice(0, -2);
  if (w.length > 4 && /[aeiou]$/.test(w)) return w.slice(0, -1);
  return w;
}

/** Las raíces de las palabras con contenido: tres letras o más y fuera de la lista de vacías. */
export const raices = (texto: string) => pliega(texto).split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 3 && !VACIAS.has(w)).map(raiz);

/** La palabra del mensaje casa con la de la forma si es la misma o la alarga: «envi» atrapa «enviamos» y «envian». */
const casa = (r: string, w: string) => r === w || (r.length >= 4 && w.startsWith(r));

/** El tema frenado que toca el texto, si toca alguno. */
export function temaQueToca(texto: string, temas: TemaFrenado[]): TemaFrenado | undefined {
  const palabras = raices(texto);
  return temas.find((t) => [t.tema, ...t.formas].some((f) => {
    const rs = raices(f);
    return rs.length > 0 && rs.every((r) => palabras.some((w) => casa(r, w)));
  }));
}

/** Lo que el bot va a usar para contestar: la pregunta frecuente y los productos que le dieron las herramientas. */
export function textoDeTareas(tareas: Tarea[]): string {
  const partes: string[] = [];
  for (const t of tareas) for (const a of t.artefactos) {
    for (const k of ['pregunta', 'respuesta']) if (typeof a.datos[k] === 'string') partes.push(a.datos[k] as string);
    for (const p of (a.datos.productos as Array<{ nombre?: string }> | undefined) ?? []) if (p.nombre) partes.push(p.nombre);
  }
  return partes.join(' ');
}
