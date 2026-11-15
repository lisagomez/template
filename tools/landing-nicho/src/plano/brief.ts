/**
 * El brief de Plano (spec 016, RF-7, RF-8 y RF-13): un formulario estructurado que se traduce, **sin modelo**, al pedido
 * que el trío ya entiende. Trae todo lo que el trío preguntaba en la conversación (las páginas y los nichos), así que el
 * pedido va directo a generar: sin «¿esta es tu marca?» ni «¿este es el mapa?». Sin marca confirmada no se genera.
 *
 * Lo que la persona o el agente escriben a mano (de dónde llega la gente, qué hace al final, las preguntas que frenan)
 * es dato, no instrucción. Si trae una cifra, una promesa o un testimonio, no pasa al pedido: queda POR CONFIRMAR, a la
 * vista, hasta que tenga fuente. Interpretar texto libre con un modelo sería un CDC (decisión 9 del PRP-015).
 */
import { z } from 'zod';
import { RE_PRUEBA } from '../chequeos/promesas.js';
import { DISENOS, type Inquilino } from '../contratos.js';
import { revisaLibre } from '../redactor/filtro.js';

const texto = (max: number) => z.string().trim().max(max);
const slug = z.string().regex(/^[a-z0-9-]{1,64}$/);

export const ETAPAS_DEL_BRIEF = ['descubre', 'compara', 'decide'] as const;

export const esquemaBrief = z.strictObject({
  inquilino: slug,
  /** La página madre, que lleva a cada nicho. */
  madre: z.boolean(),
  /** Los nichos que se generan: lo que antes se confirmaba en el mapa. */
  nichos: z.array(slug).max(12),
  etapas: z.array(z.enum(ETAPAS_DEL_BRIEF)).min(1).max(3),
  diseno: z.enum(DISENOS).default('mosaico'),
  contexto: z.strictObject({ origen: texto(200), conversion: texto(200), objeciones: z.array(texto(200).min(1)).max(8) }),
});
export type Brief = z.output<typeof esquemaBrief>;

export type ResultadoBrief =
  | { readonly ok: true; readonly entrada: Record<string, unknown>; readonly porConfirmar: readonly string[] }
  | { readonly ok: false; readonly motivo: string };

type Contexto = Brief['contexto'];

/**
 * La entrada del trío para unas etapas y un contexto. Sin nada del funnel y solo `descubre` va sin contexto: la página
 * neutra, que dice qué le faltó. Otra etapa hay que declararla. (La usa también el alta conversada del panel.)
 */
export function entradaDeContexto(etapas: readonly string[], madre: boolean, diseno: string, c: Contexto): Record<string, unknown> {
  const sinFunnel = !c.origen && !c.conversion && c.objeciones.length === 0 && etapas.join() === 'descubre';
  if (sinFunnel) return { madre, diseno };
  const declarado = (etapa: string) => ({ tipo: 'declarado', etapa, ...(c.origen ? { origen: c.origen } : {}), ...(c.conversion ? { conversion: c.conversion } : {}), objeciones: c.objeciones });
  return { madre, diseno, etapas, contextos: Object.fromEntries(etapas.map((e) => [e, declarado(e)])) };
}

/** Por qué un texto del brief no puede usarse tal cual, o `null` si puede. */
function sinFuente(t: string, i: Inquilino): string | null {
  const v = revisaLibre(t, i.voz.nuncaUsa)[0];
  if (v) return v.tipo === 'prohibido' ? `dice «${v.fragmento}», que ${i.nombre} no usa` : `trae ${v.tipo === 'cifra' ? 'una cifra' : `algo que promete (${v.tipo})`}: «${v.fragmento}»`;
  if (RE_PRUEBA.test(t)) return 'parece un testimonio, un caso o una prueba';
  if (/\d/.test(t)) return 'trae una cifra';
  return null;
}

/** El brief, traducido al pedido del trío, con lo que queda POR CONFIRMAR. */
export function pedidoDeBrief(b: Brief, i: Inquilino): ResultadoBrief {
  if (b.inquilino !== i.slug) return { ok: false, motivo: 'El brief es de otro negocio.' };
  if (!b.madre && b.nichos.length === 0) return { ok: false, motivo: 'Elige la página madre o al menos un nicho.' };
  const ajenos = b.nichos.filter((n) => !i.nichos.some((x) => x.slug === n));
  if (ajenos.length) return { ok: false, motivo: `${i.nombre} no tiene ${ajenos.length === 1 ? 'el nicho' : 'los nichos'} ${ajenos.join(', ')}.` };
  const porConfirmar: string[] = [];
  const usa = (campo: string) => (t: string) => {
    const razon = t ? sinFuente(t, i) : null;
    if (razon) porConfirmar.push(`${campo}: «${t}» ${razon}. Queda POR CONFIRMAR y no se usa hasta que tenga fuente.`);
    return razon ? '' : t;
  };
  const contexto: Contexto = {
    origen: usa('De dónde llega la gente')(b.contexto.origen),
    conversion: usa('Qué hace al final')(b.contexto.conversion),
    objeciones: b.contexto.objeciones.map(usa('Una pregunta que frena')).filter(Boolean),
  };
  return { ok: true, entrada: { ...entradaDeContexto(b.etapas, b.madre, b.diseno, contexto), brief: { nichos: [...b.nichos] } }, porConfirmar };
}
