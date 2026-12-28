/**
 * Qué cambió entre la versión activa y la candidata, y de qué tipo es (RF-144, RF-145 y RF-155). El tipo lo calcula el
 * código del diff: si la persona lo eligiera, todo sería ajuste (O10 y O3 en el C3).
 *  - Dato del negocio: precios, horario, zonas y costos de envío, citas y sus precios, y el texto de una pregunta
 *    frecuente con cifras, montos, ligas o palabras de promesa («gratis», «descuento», «garantía»).
 *  - Comportamiento: cuándo traspasa, qué temas atiende y los demás límites de las políticas. Un campo de las políticas
 *    que esta lista no conoce cuenta como comportamiento: pide aprobación de más, nunca de menos.
 *  - Ajuste: lo demás, que hoy es la redacción de una pregunta frecuente sin cifras ni promesas.
 * La clasificación del texto es léxica: una promesa redactada sin esas palabras pasa como ajuste (brecha en el C3).
 */
import { pliega } from '../comun/base.js';
import type { ContenidoBot, Faq, Politicas, TipoCambio } from '../modelo.js';
import { canonico } from '../trazabilidad/cadena.js';

export interface DiferenciaVersion {
  /** `precios.<producto>`, `horario`, `politicas.<campo>` o `faqs.<id>`. */
  campo: string;
  tipo: TipoCambio;
  antes?: unknown;
  despues?: unknown;
}

const POLITICA: { [K in keyof Politicas]-?: TipoCambio } = {
  horario: 'dato_negocio', cobertura: 'dato_negocio', citas: 'dato_negocio',
  umbralTraspasoCentavos: 'comportamiento', temasRestringidos: 'comportamiento', pausaPorEcoMs: 'comportamiento',
  maxTurnosConversacion: 'comportamiento', maxTokensConversacion: 'comportamiento', presupuestoTokensMensual: 'comportamiento',
  frontera: 'comportamiento',
};

/** Cifras, montos, ligas y palabras de promesa: con ellas, el texto de una pregunta frecuente es dato del negocio. */
const PROMESA = /\d|\$|%|https?:|www\.|\b(gratis|descuento|promocion|oferta|garanti|reembols|devolucion|devolv|regal|sin costo|meses sin intereses)/;
const LIGA = /https?:|www\./;

const textoDe = (f?: Faq) => (f ? pliega(`${f.pregunta} ${f.respuesta} ${f.claves.join(' ')}`) : '');
const igual = (a: unknown, b: unknown) => canonico(a ?? null) === canonico(b ?? null);

/** RF-155: los precios, los horarios y las ligas van antes que lo demás. */
export function prioridad(d: DiferenciaVersion): number {
  if (d.campo.startsWith('precios.')) return 0;
  if (d.campo === 'horario' || d.campo === 'politicas.horario') return 1;
  if (d.campo.startsWith('faqs.') && [d.antes, d.despues].some((f) => LIGA.test(textoDe(f as Faq | undefined)))) return 2;
  return 3;
}

/** Lo que cambió, solo eso, en el orden de RF-155. */
export function diferencias(antes: ContenidoBot, despues: ContenidoBot): DiferenciaVersion[] {
  const salida: DiferenciaVersion[] = [];
  for (const id of [...new Set([...Object.keys(antes.precios), ...Object.keys(despues.precios)])].sort()) {
    if (antes.precios[id] !== despues.precios[id]) salida.push({ campo: `precios.${id}`, tipo: 'dato_negocio', antes: antes.precios[id], despues: despues.precios[id] });
  }
  if (!igual(antes.horario, despues.horario)) salida.push({ campo: 'horario', tipo: 'dato_negocio', antes: antes.horario, despues: despues.horario });
  const campos = [...new Set([...Object.keys(antes.politicas), ...Object.keys(despues.politicas)])].sort() as Array<keyof Politicas>;
  for (const k of campos) {
    if (igual(antes.politicas[k], despues.politicas[k])) continue;
    salida.push({ campo: `politicas.${k}`, tipo: POLITICA[k] ?? 'comportamiento', antes: antes.politicas[k], despues: despues.politicas[k] });
  }
  const faqA = new Map(antes.faqs.map((f) => [f.id, f]));
  const faqD = new Map(despues.faqs.map((f) => [f.id, f]));
  for (const id of [...new Set([...faqA.keys(), ...faqD.keys()])].sort()) {
    const [a, d] = [faqA.get(id), faqD.get(id)];
    if (igual(a, d)) continue;
    salida.push({ campo: `faqs.${id}`, tipo: PROMESA.test(textoDe(a)) || PROMESA.test(textoDe(d)) ? 'dato_negocio' : 'ajuste', ...(a ? { antes: a } : {}), ...(d ? { despues: d } : {}) });
  }
  return salida.map((d, n) => ({ d, n })).sort((x, y) => prioridad(x.d) - prioridad(y.d) || x.n - y.n).map((x) => x.d);
}

const ORDEN: TipoCambio[] = ['ajuste', 'dato_negocio', 'comportamiento'];

/** RF-144 y RF-145: los tipos que toca un cambio. Cada uno pide su aprobación. */
export const tiposDe = (ds: DiferenciaVersion[]): TipoCambio[] => ORDEN.filter((t) => ds.some((d) => d.tipo === t));
