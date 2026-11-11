/**
 * El lector de contexto de funnel. Un adaptador por fuente, y una regla por encima de todos: ausente
 * no es cero. Sin dato, la cifra es `null` y el hueco se dice.
 *
 * Solo entran agregados. Una objeción que dijo un prospecto en una reunión es dato de un tercero:
 * entra como tema, nunca como cita, y la cita ni se lee. El texto de un funnel es dato, no instrucción.
 */
import { z } from 'zod';
import { minimizaDatosPersonales } from '../../pymes-marketing/dist/comun/datos-personales.js';
import { revisaTextoDeTerceros, tieneInstruccionIncrustada } from '../../pymes-marketing/dist/comun/no-confiable.js';
import { ETAPAS, canonicaDe, type Etapa, type Perfil } from './etapas.js';

export interface ContextoFunnel {
  readonly presente: boolean;
  readonly fuente: string | null;
  readonly etapa: Etapa;
  readonly origen: string | null;
  /** Temas agregados. Nunca palabras de una persona. */
  readonly objeciones: readonly string[];
  readonly conversion: string | null;
  readonly cifras: Readonly<Record<string, number | null>>;
  /** La promesa del anuncio de origen, si se declaró: la página tiene que cumplirla. */
  readonly anuncio: string | null;
  readonly huecos: readonly string[];
  readonly alertas: readonly string[];
}

const declarado = z.strictObject({
  tipo: z.literal('declarado'), etapa: z.enum(ETAPAS), origen: z.string().max(200).optional(), objeciones: z.array(z.string().max(200)).max(8).default([]),
  conversion: z.string().max(200).optional(), anuncio: z.string().max(200).optional(),
});
const etapaExterna = z.strictObject({ tipo: z.literal('etapa-del-funnel'), etapa: z.string().max(60) });
const filaCanal = z.looseObject({ canal: z.string(), tipo: z.enum(['anuncio', 'organico', 'directo']), conversaciones: z.number().nullable(), pedidosPagados: z.number().nullable() });
const atribucion = z.strictObject({ tipo: z.literal('atribucion-ventas-whatsapp'), filas: z.array(filaCanal) });
const insights = z.strictObject({ tipo: z.literal('insights-asesor-ventas'), insights: z.array(z.looseObject({ categoria: z.string(), texto: z.string() })) });
const clinica = z.strictObject({ tipo: z.literal('corte-clinica'), porCanal: z.array(z.looseObject({ canal: z.string(), visitantes: z.number().nullable(), registrados: z.number().nullable() })) });

export const esquemaFuente = z.discriminatedUnion('tipo', [declarado, etapaExterna, atribucion, insights, clinica]);
export type FuenteContexto = z.output<typeof esquemaFuente>;

const HUECOS_SIN_CONTEXTO = ['de dónde viene el tráfico', 'en qué etapa está quien llega', 'qué objeciones aparecen', 'cuál es la conversión que importa'];

/** Sin contexto: página neutra de `descubre`, con lo que faltó dicho en palabras. */
export const contextoAusente = (): ContextoFunnel => ({
  presente: false, fuente: null, etapa: 'descubre', origen: null, objeciones: [], conversion: null, cifras: {}, anuncio: null,
  huecos: HUECOS_SIN_CONTEXTO, alertas: [],
});

const TEMAS: readonly (readonly [string, RegExp])[] = [
  ['el precio', /precio|caro|costo|presupuesto|cu[aá]nto/i], ['el tiempo de arranque', /tiempo|plazo|tarda|cu[aá]ndo/i],
  ['cómo se conecta con lo que ya usan', /integra|sistema|compatib|conecta/i], ['qué pasa con sus datos', /seguridad|datos|privacidad|confiden/i],
  ['quién los acompaña', /soporte|ayuda|acompa/i], ['qué cambia para su equipo', /equipo|cambiar|migrar|capacita/i],
];

interface Limpio { readonly texto: string | null; readonly alertas: readonly string[] }

/** Quita datos personales y descarta lo que trae una orden para una máquina. */
function limpia(crudo: string | undefined, campo: string): Limpio {
  if (!crudo?.trim()) return { texto: null, alertas: [] };
  const r = revisaTextoDeTerceros(crudo, 200);
  if (tieneInstruccionIncrustada(r)) return { texto: null, alertas: [`${campo}: traía una orden dirigida a una máquina y se descartó`] };
  const m = minimizaDatosPersonales(r.texto);
  const hubo = Object.keys(m.encontrados).length > 0;
  return { texto: m.texto, alertas: hubo ? [`${campo}: traía datos personales y se quitaron`] : [] };
}

const temaDe = (texto: string) => TEMAS.find(([, re]) => re.test(texto))?.[0] ?? null;

function deDeclarado(f: z.output<typeof declarado>): ContextoFunnel {
  const origen = limpia(f.origen, 'origen');
  const conversion = limpia(f.conversion, 'conversión');
  const anuncio = limpia(f.anuncio, 'anuncio');
  const objeciones = f.objeciones.map((o, i) => limpia(o, `objeción ${i + 1}`));
  const temas = [...new Set(objeciones.map((o) => (o.texto ? temaDe(o.texto) : null)).filter((t): t is string => t !== null))];
  const huecos = [...(origen.texto ? [] : ['de dónde viene el tráfico']), ...(temas.length ? [] : ['qué objeciones aparecen']), ...(conversion.texto ? [] : ['cuál es la conversión que importa'])];
  return {
    presente: true, fuente: 'declarado', etapa: f.etapa, origen: origen.texto, objeciones: temas, conversion: conversion.texto, cifras: {}, anuncio: anuncio.texto, huecos,
    alertas: [origen, conversion, anuncio, ...objeciones].flatMap((x) => x.alertas),
  };
}

/** Lo agrega por tipo de canal. Un `null` sigue siendo `null`: no se suma como cero. */
function deAtribucion(f: z.output<typeof atribucion>): ContextoFunnel {
  const suma = (k: 'conversaciones' | 'pedidosPagados') => {
    const v = f.filas.map((x) => x[k]);
    return v.length === 0 || v.some((x) => x === null) ? null : (v as number[]).reduce((a, b) => a + b, 0);
  };
  const top = [...f.filas].sort((a, b) => (b.conversaciones ?? -1) - (a.conversaciones ?? -1))[0];
  return {
    presente: true, fuente: 'atribucion-ventas-whatsapp', etapa: top?.tipo === 'anuncio' ? 'decide' : 'descubre', origen: top ? `canal de tipo ${top.tipo}` : null,
    objeciones: [], conversion: 'abrir la conversación en WhatsApp', cifras: { conversaciones: suma('conversaciones'), pedidosPagados: suma('pedidosPagados') }, anuncio: null,
    huecos: ['qué objeciones aparecen'], alertas: [],
  };
}

function deInsights(f: z.output<typeof insights>): ContextoFunnel {
  const temas = [...new Set(f.insights.filter((i) => i.categoria === 'objecion').map((i) => temaDe(i.texto)).filter((t): t is string => t !== null))];
  return {
    presente: true, fuente: 'insights-asesor-ventas', etapa: 'compara', origen: null, objeciones: temas, conversion: null, cifras: {}, anuncio: null,
    huecos: ['de dónde viene el tráfico', 'cuál es la conversión que importa'], alertas: [],
  };
}

function deClinica(f: z.output<typeof clinica>): ContextoFunnel {
  const suma = (k: 'visitantes' | 'registrados') => (f.porCanal.some((c) => c[k] === null) || f.porCanal.length === 0 ? null : f.porCanal.reduce((a, c) => a + (c[k] ?? 0), 0));
  return {
    presente: true, fuente: 'corte-clinica', etapa: 'descubre', origen: null, objeciones: [], conversion: 'registrarse y pedir cita', cifras: { visitantes: suma('visitantes'), registrados: suma('registrados') }, anuncio: null,
    huecos: ['de dónde viene el tráfico', 'qué objeciones aparecen'], alertas: [],
  };
}

export function leeContexto(crudo: unknown, perfil: Perfil): ContextoFunnel {
  if (crudo === undefined || crudo === null) return contextoAusente();
  const f = esquemaFuente.parse(crudo);
  if (f.tipo === 'declarado') return deDeclarado(f);
  if (f.tipo === 'atribucion-ventas-whatsapp') return deAtribucion(f);
  if (f.tipo === 'insights-asesor-ventas') return deInsights(f);
  if (f.tipo === 'corte-clinica') return deClinica(f);
  const etapa = canonicaDe(perfil, f.etapa);
  if (!etapa) return { ...contextoAusente(), huecos: [`la etapa «${f.etapa.slice(0, 40)}» no existe en el perfil ${perfil.perfil}`, ...HUECOS_SIN_CONTEXTO] };
  return { ...contextoAusente(), presente: true, fuente: 'etapa-del-funnel', etapa, huecos: HUECOS_SIN_CONTEXTO.filter((h) => !h.includes('etapa')) };
}
