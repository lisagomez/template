/**
 * Las ocho etapas canónicas y los perfiles de funnel. Las diez de Hermes empiezan cuando el lead ya
 * existe, y una landing trabaja sobre todo antes: de ahí `descubre`, `compara` y `decide`.
 *
 * Tres reglas. La etapa describe a una audiencia, no a una persona: una landing es pública. Un perfil
 * es dato: uno nuevo es un archivo en `datos/perfiles/`, sin tocar código. Y la landing lee etapas,
 * nunca las escribe: este módulo no exporta nada que escriba.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { z } from 'zod';

export const ETAPAS = ['descubre', 'compara', 'decide', 'conversa', 'evalua', 'arranca', 'recompra', 'retoma'] as const;
export type Etapa = (typeof ETAPAS)[number];

export interface DefinicionEtapa {
  readonly quien: string;
  readonly trabajo: string;
  readonly conversion: string;
  /** La ruta bajo el nicho. La etapa de entrada vive en la raíz del nicho. */
  readonly ruta: string;
  readonly indexable: boolean;
}

export const DEFINICIONES: Readonly<Record<Etapa, DefinicionEtapa>> = {
  descubre: { quien: 'Frío: buscador, contenido, anuncio amplio', trabajo: 'Nombrar su situación en el lenguaje del nicho y enseñar ejemplos', conversion: 'Microcompromiso: ver más, guía, guardar', ruta: '', indexable: true },
  compara: { quien: 'Tibio: conoce el problema y mira opciones', trabajo: 'Resolver objeciones, dar prueba y precio orientativo si está confirmado', conversion: 'Dejar contacto o abrir conversación', ruta: 'comparar', indexable: true },
  decide: { quien: 'Caliente: oferta, referido, anuncio de intención', trabajo: 'Una oferta, una acción, cero distracción', conversion: 'WhatsApp, agenda o formulario corto', ruta: 'empezar', indexable: false },
  conversa: { quien: 'Ya es lead', trabajo: 'Cumplir la promesa del primer contacto', conversion: 'Agendar el siguiente paso', ruta: 'siguiente-paso', indexable: false },
  evalua: { quien: 'En trato', trabajo: 'Material para quien decide, sin datos del trato', conversion: 'Agendar o pedir ajuste', ruta: 'para-decidir', indexable: false },
  arranca: { quien: 'Ya compró', trabajo: 'Qué sigue, sin vender', conversion: 'Completar el alta', ruta: 'que-sigue', indexable: false },
  recompra: { quien: 'Cliente', trabajo: 'Referir o volver a comprar', conversion: 'Referido o recompra', ruta: 'de-nuevo', indexable: false },
  retoma: { quien: 'Se fue', trabajo: 'Volver a hablar, sin presión y solo con consentimiento', conversion: 'Reabrir conversación', ruta: 'retomar', indexable: false },
};

const esquemaPerfil = z.strictObject({
  perfil: z.string().regex(/^[a-z][a-z0-9-]{1,40}$/),
  fuente: z.string().min(1),
  descripcion: z.string().min(1),
  etapas: z.array(z.strictObject({ id: z.string().min(1), canonica: z.enum(ETAPAS), nota: z.string().optional() })).min(1),
});

export type Perfil = z.output<typeof esquemaPerfil>;

/**
 * Sin `new URL(rel, import.meta.url)`: Turbopack toma esa forma por un módulo y no compila cuando una página de Next
 * importa esto (la vista del cerebro de anuncios llega aquí por la marca de Growth NOVA, PRP-025 fase 7). La misma URL.
 */
const DIR_PERFILES = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), '../datos/perfiles/'));

/** Cada etapa de un perfil cae en exactamente una canónica: repetir una etapa no se acepta. */
export function validaPerfil(crudo: unknown): Perfil {
  const p = esquemaPerfil.parse(crudo);
  const vistas = new Set<string>();
  for (const e of p.etapas) {
    if (vistas.has(e.id)) throw new Error(`perfil ${p.perfil}: la etapa ${e.id} cae dos veces`);
    vistas.add(e.id);
  }
  return p;
}

export function cargaPerfiles(dir: URL = DIR_PERFILES): Map<string, Perfil> {
  const por = new Map<string, Perfil>();
  for (const archivo of readdirSync(dir).filter((a) => a.endsWith('.json')).sort()) {
    const p = validaPerfil(JSON.parse(readFileSync(new URL(archivo, dir), 'utf8')));
    if (por.has(p.perfil)) throw new Error(`perfil duplicado: ${p.perfil}`);
    por.set(p.perfil, p);
  }
  return por;
}

/** La canónica de una etapa de un perfil, o `null`: una etapa que no conoce el perfil no se adivina. */
export function canonicaDe(p: Perfil, etapa: string): Etapa | null {
  return p.etapas.find((e) => e.id === etapa)?.canonica ?? null;
}
