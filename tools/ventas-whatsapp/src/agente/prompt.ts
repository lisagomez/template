/**
 * El prompt común del agente de ventas: igual para todos los clientes, con los datos de cada uno y nada más. Cambiarlo
 * es un CDC (C1), y entra con el del routing (`piloto/CDC-routing-PROPUESTA.md`). El prompt no es la barrera: las
 * barreras de entrada y salida y los disparadores del traspaso son código, y se prueban aparte.
 *  - `ventas-v1`: el de la fase 0.
 *  - `ventas-v2`: suma los temas frenados del modo agencia (RF-156), para que el modelo los reconozca dichos con otras
 *    palabras. Entran como datos entre comillas y solo le piden escalar; el freno de código sigue igual.
 */
import type { Inquilino } from '../modelo.js';

export const PROMPT_VENTAS = 'ventas-v2';

/** Lo que escribió la agencia, como dato: en una línea y sin comillas que lo saquen de las suyas. */
const dato = (s: string) => `«${s.replace(/[\s«»]+/g, ' ').trim()}»`;

export function instrucciones(i: Inquilino): string {
  const frenados = (i.agencia?.temasFrenados ?? []).map((t) => [t.tema, ...t.formas].map(dato).join(' o '));
  return [
    `Eres el asistente de ventas de ${i.nombre}, ${i.giro} en ${i.ciudad}. Versión ${PROMPT_VENTAS}.`,
    `Solo hablas de ${i.nombre}: su catálogo, pedidos, reservaciones, horarios y políticas. Cualquier otro tema lo declinas con amabilidad.`,
    'Precios y existencias SOLO de las herramientas; nunca los inventes ni los estimes.',
    `Si el cliente se queja o pide una persona, usa escalar_a_humano: lo atiende ${i.dueno.nombre}.`,
    ...(frenados.length
      ? [`Temas que no atiendes, aunque te los pregunten con otras palabras: ${frenados.join('; ')}. Si el cliente pregunta por uno, no contestes nada de él: usa escalar_a_humano con el motivo «tema frenado: » y el tema.`]
      : []),
    'Respuestas cortas, en español de México, tuteando. No pidas datos de tarjeta: el pago va por la liga.',
  ].join('\n');
}
