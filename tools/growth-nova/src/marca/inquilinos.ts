/**
 * Marca blanca por inquilino. El inquilino sale SIEMPRE del token (lo verifica el servicio A2A del trío y llega como
 * `inquilino`); este registro solo traduce ese id a su marca y sus textos. Un id que no está registrado no cae en
 * ninguna marca por omisión: es un error, porque mostrar la marca de otro es fuga entre inquilinos.
 *
 * La marca valida con `esquemaMarca` de landing-nicho: la misma forma que usan sus páginas, sin copiarla.
 */
import { z } from 'zod';
import { esquemaMarca, type MarcaResuelta } from '../../../landing-nicho/dist/contratos.js';

const slug = z.string().regex(/^[a-z0-9-]+$/);

export const esquemaInquilinoGrowth = z.strictObject({
  _comentario: z.string().optional(),
  /** El workspace: el inquilino que nombra el token. Un id opaco, que no se deriva del nombre del cliente (D-6). */
  id: slug,
  /** La agencia (el tenant) a la que pertenece el workspace. La casa se atiende a sí misma: su agencia es ella. */
  agencia: slug,
  nombre: z.string().min(1),
  ficticio: z.boolean(),
  /** Una agencia que revende a sus clientes con su marca; la casa se atiende a sí misma. */
  revende: z.boolean(),
  cliente: z.strictObject({ id: slug, nombre: z.string().min(1), ficticio: z.boolean() }),
  marca: esquemaMarca,
  textos: z.strictObject({
    presentacion: z.string().min(1),
    cierreEntrevista: z.string().min(1),
    firma: z.string().min(1),
  }),
});
export type InquilinoGrowth = z.output<typeof esquemaInquilinoGrowth>;
export type { MarcaResuelta };

export class InquilinoDesconocido extends Error {
  constructor(id: string) {
    super(`inquilino sin registrar: ${id}`);
    this.name = 'InquilinoDesconocido';
  }
}

export interface RegistroDeInquilinos {
  /** El inquilino del token. Lanza si no existe: nunca devuelve la marca de otro. */
  de(inquilinoDelToken: string): InquilinoGrowth;
  ids(): readonly string[];
}

export function registroDeInquilinos(lista: readonly unknown[]): RegistroDeInquilinos {
  const mapa = new Map<string, InquilinoGrowth>();
  for (const crudo of lista) {
    const i = esquemaInquilinoGrowth.parse(crudo);
    if (mapa.has(i.id)) throw new Error(`inquilino repetido: ${i.id}`);
    mapa.set(i.id, i);
  }
  return {
    de(id) {
      const i = mapa.get(id);
      if (!i) throw new InquilinoDesconocido(id);
      return i;
    },
    ids: () => [...mapa.keys()].sort(),
  };
}

/** Los dos niveles de un workspace (PRP-024): la agencia, que es el tenant, y el workspace, que es el inquilino. */
export interface Ambito { readonly agencia: string; readonly espacio: string }
export const ambitoDe = (i: InquilinoGrowth): Ambito => ({ agencia: i.agencia, espacio: i.id });

/**
 * El registro con los inquilinos reales, que viven fuera del repo (D-6). En el repo solo hay ficticios: uno real ahí es
 * error. Un id que aparece en el repo y en la carpeta también, porque un workspace no puede tener dos agencias.
 */
export function registroConReales(delRepo: readonly unknown[], deLaCarpeta: readonly unknown[]): RegistroDeInquilinos {
  const reales = delRepo.map((x) => esquemaInquilinoGrowth.parse(x)).filter((i) => !i.ficticio || !i.cliente.ficticio);
  if (reales.length) throw new Error(`inquilino real dentro del repo: ${reales.map((i) => i.id).join(', ')}`);
  return registroDeInquilinos([...delRepo, ...deLaCarpeta]);
}

/** Rellena `{marca}`, `{cliente}` y `{firma}` en un texto de plantilla, con los datos del inquilino. */
export function conMarca(i: InquilinoGrowth, plantilla: string): string {
  return plantilla.replaceAll('{marca}', i.marca.nombre).replaceAll('{cliente}', i.cliente.nombre).replaceAll('{firma}', i.textos.firma);
}

/**
 * Turno 25 desde el corpus de landing-nicho (`cargaInquilinos`): la casa, con su marca confirmada de la guía. Se
 * atiende a sí misma: el cliente es ella.
 */
export function inquilinoDeLaCasa(landing: { slug: string; nombre: string; ficticia: boolean; marca: MarcaResuelta }): InquilinoGrowth {
  return esquemaInquilinoGrowth.parse({
    id: landing.slug, agencia: landing.slug, nombre: landing.nombre, ficticio: landing.ficticia, revende: false,
    cliente: { id: landing.slug, nombre: landing.nombre, ficticio: landing.ficticia },
    marca: landing.marca,
    textos: {
      presentacion: 'Soy el asistente de growth de {marca}. Te pregunto solo lo que todavía no sé de tu negocio.',
      cierreEntrevista: 'Con esto tengo lo que necesito. Lo que dijiste «no sé» queda como hueco, no como cero.',
      firma: 'Equipo {marca}',
    },
  });
}
