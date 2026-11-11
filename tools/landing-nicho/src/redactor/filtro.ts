/**
 * El filtro de lo libre. El modelo escribe solo en ranuras sin promesa: la situación del nicho,
 * preguntas y transiciones. Ahí se rechazan cifras, plazos, garantías, comparativos, superlativos y
 * promesas implícitas. Lo usan el Supervisor (que manda) y la prueba del redactor.
 *
 * LÍMITE, dicho de frente: esto no sabe si una frase libre es una promesa. Caza léxico. «Duermes
 * tranquilo» pasa. Por eso las promesas van en ranuras que se llenan textuales de la lista, y lo que
 * aun así se cuele lo ve la persona que aprueba.
 *
 * Los límites de palabra son Unicode a propósito: el `\b` de JavaScript no ve la «ú» y dejaba pasar
 * «único». Lo cazó una siembra.
 */
import type { Inquilino } from '../contratos.js';

export type TipoViolacion = 'cifra' | 'plazo' | 'garantia' | 'comparativo' | 'superlativo' | 'promesa-implicita' | 'estado-del-producto' | 'prohibido';

export interface Violacion { readonly tipo: TipoViolacion; readonly fragmento: string }

const palabra = (s: string) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${s})(?![\\p{L}\\p{N}])`, 'iu');
const L = '\\p{L}*';

const PATRONES: readonly (readonly [TipoViolacion, RegExp])[] = [
  ['cifra', /\d/],
  ['cifra', palabra('doble|triple|la mitad|cero|cien|mil|miles|millones?|dos veces|tres veces|cientos?')],
  ['plazo', palabra('(?:en|a los) (?:minutos|segundos|horas|d[ií]as|semanas|un d[ií]a|una semana|un mes|el acto)|de inmediato|inmediatamente|al instante|hoy mismo|al momento|ya mismo|desde el primer d[ií]a')],
  ['garantia', palabra(`garant[ií]${L}|asegur${L}|prometemos|sin riesgos?|sin fallas?|nunca falla|sin errores|cero errores|certificad${L}|comprobad${L}|demostrad${L}`)],
  ['comparativo', palabra(`mejor(?:es)?|peor(?:es)?|m[aá]s (?:r[aá]pid|barat|f[aá]cil|sencill|segur|econ[oó]mic|eficiente|preciso|confiable)${L}|menos (?:tiempo|costo|errores|trabajo|esfuerzo)|superior(?:es)?|que (?:la competencia|los dem[aá]s|otros)`)],
  ['superlativo', palabra(`(?:el|la|los|las) m[aá]s|[uú]nic[oa]s?|l[ií]der(?:es)?|n[uú]mero uno|perfect${L}|\\p{L}+[ií]sim[oa]s?|absolut${L}|totalmente|incre[ií]ble${L}|revolucion${L}`)],
  ['promesa-implicita', palabra(`ahorr${L}|reduc${L}|aument${L}|mejora${L}|incrementa${L}|multiplic${L}|duplic${L}|triplic${L}|elimin${L}|acaba con|olv[ií]date|sin esfuerzo|en autom[aá]tico|autom[aá]ticamente|te (?:hace|har[aá]s?|dar[aá]s?) (?:ganar|vender)|vende[sr]? m[aá]s|gana[sr]? m[aá]s|ya no (?:tienes|necesitas|pierdes|te)|no tienes que|dejas de|te olvidas`)],
  // Capacidad en segunda persona: «Sabes qué hay en cada rack». La pregunta y la negación son situación.
  ['promesa-implicita', /(?<![¿\p{L}])(?<!no )(?:sabes|ves|conoces) (?:qu[eé]|cu[aá]nto|cu[aá]l|d[oó]nde)(?![\p{L}])/iu],
  // Afirmar que algo ya corre. En laboratorio no es cierto, y nadie que lee puede saberlo.
  ['estado-del-producto', palabra(`ya (?:opera|operan|funciona|funcionan|corre|corren|se usa|lo usan)|list[oa]s? para (?:usar|usarse|operar|producci[oó]n)|en producci[oó]n|en operaci[oó]n|probad[oa]s? (?:con|en) (?:clientes|empresas)`)],
];

/** Todas las violaciones de un texto libre. Vacío si pasa. */
export function revisaLibre(texto: string, prohibidas: readonly string[] = []): Violacion[] {
  const salida: Violacion[] = [];
  for (const [tipo, re] of PATRONES) {
    const m = re.exec(texto);
    if (m) salida.push({ tipo, fragmento: m[0] });
  }
  for (const p of prohibidas) {
    if (texto.toLowerCase().includes(p.toLowerCase())) salida.push({ tipo: 'prohibido', fragmento: p });
  }
  return salida;
}

/**
 * El nombre de la marca y el vocabulario declarado del nicho pueden traer cifra («Turno 25», «GS1-128»): no son
 * datos, y se quitan antes de juzgar. Lo usan el Supervisor y el editor, con la misma lista.
 */
export function quitaVocabulario(texto: string, inq: Pick<Inquilino, 'nombre' | 'nichos'>, nombreMarca: string | null): string {
  const palabras = [nombreMarca ?? inq.nombre, ...inq.nichos.flatMap((n) => [n.nombre, ...n.mosaico])].sort((a, b) => b.length - a.length);
  return palabras.reduce((t, w) => t.split(w).join(' '), texto);
}
