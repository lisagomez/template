'use server';
/**
 * Lo que la vista del laboratorio escribe, siempre en su almacén de sintéticos: decidir una propuesta (el seco primero,
 * y aplicar solo al confirmar), simular que la clínica aplicó una orden en su Meta, y empezar la clínica de cero. Cada
 * pedido se valida con zod en la herramienta (`esquemaPedido`) o aquí. Quien confirma es el laboratorio, por su id.
 *
 * Ninguna de estas acciones es una intención del enrutador por voz o por texto: el enchufe solo declara abrir la vista.
 */
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { PERSONAS_DE_LA_VISTA } from '../../../../tools/growth-nova/dist/laboratorio/vista-cerebro.js';
import { mundo } from './servidor';

const RUTA = '/laboratorio-cerebro-anuncios';
const semilla = z.number().int().min(1).max(99_999);
const orden = z.string().regex(/^O-[0-9a-f]{12}$/);

export type ResultadoDeLaVista = { readonly ok: true; readonly texto: string } | { readonly ok: false; readonly codigo: string; readonly texto: string };

const invalido = (texto: string): ResultadoDeLaVista => ({ ok: false, codigo: 'pedido-invalido', texto });

/** Qué se registraría: el mismo seco que `anuncios-decide`. No escribe nada. */
export async function secoDeLaVista(pedido: unknown): Promise<ResultadoDeLaVista> {
  return (await mundo()).seco(pedido);
}

/** Registra la decisión, confirmada por el laboratorio: la misma escritura que `anuncios-decide --aplicar`. */
export async function aplicaEnLaVista(pedido: unknown): Promise<ResultadoDeLaVista> {
  const r = await (await mundo()).aplica(pedido, PERSONAS_DE_LA_VISTA.laboratorio);
  if (r.ok) revalidatePath(RUTA);
  return r;
}

/** La clínica sintética aplica una orden vigente en su Meta simulado: el export de la semana siguiente lo muestra. */
export async function simulaEnLaVista(s: unknown, o: unknown): Promise<ResultadoDeLaVista> {
  const x = z.tuple([semilla, orden]).safeParse([s, o]);
  if (!x.success) return invalido('la clínica es una semilla entera y la orden, un id O-…');
  const r = await (await mundo()).simulaAplicada(...x.data);
  if (r.ok) revalidatePath(RUTA);
  return r;
}

/** Empieza la clínica de cero: otro workspace sintético, sin decisiones ni órdenes. */
export async function reiniciaLaVista(s: unknown): Promise<ResultadoDeLaVista> {
  const x = semilla.safeParse(s);
  if (!x.success) return invalido('la clínica es una semilla entera');
  const r = await (await mundo()).reinicia(x.data);
  if (!r.ok) return r;
  revalidatePath(RUTA);
  return { ok: true, texto: 'La clínica empieza de cero.' };
}
