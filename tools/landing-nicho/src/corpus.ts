/**
 * Los inquilinos: dos marcas ficticias con sus reglas, una ficticia de giro regulado y Turno 25, el
 * primer cliente real. Dar de alta un cliente es declarar su marca, sus claims y su funnel: un
 * archivo en `corpus/`, sin código.
 *
 * Turno 25 entra por un adaptador: promesas, nichos, lo prohibido y `aprobada` salen del archivo que
 * firmó el laboratorio. Una regla dura escrita ahí sin su versión comprobable es un error, no se tira.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { esquemaInquilino, esquemaMarca, type Inquilino, type MarcaResuelta, type ReglaDura } from './contratos.js';
import { aplicaReglasDuras } from './marca.js';

const DIR_CORPUS = new URL('../corpus/', import.meta.url);

interface Tokens {
  paleta: Record<string, Record<string, string>>;
  temas: { claro: Record<string, string> };
  tipografia: { sans: string[]; mono: string[] };
  radio: Record<string, string>;
}

interface Casa {
  inquilino: string; aprobada: boolean; prohibido: string[];
  marca: { fuente: string; lema: string; logo: string | null; reglasDuras: string[] };
  funnel: { perfil: string; accion: string };
  claims: { id: string; texto: string; fuente: string; respaldo: string }[];
  nichos: { slug: string; nombre: string; situacion: string; claims: string[]; nota?: string }[];
}

interface Extra {
  dominio: string | null; voz: Inquilino['voz']; cifrasDeEjemplo: string[]; destino: Inquilino['destino']; privacidad: Inquilino['privacidad']; clasificacion: Inquilino['clasificacion'];
  nichos: Record<string, { mosaico: string[]; figura: string }>;
  reglas: ReglaDura[];
  fuentes: MarcaResuelta['tipografia']['archivos'];
}

const lee = <T>(ruta: string | URL) => JSON.parse(readFileSync(ruta, 'utf8')) as T;

/** Resuelve «gris.950» contra la paleta de los tokens. */
function color(t: Tokens, alias: string): string {
  const [familia, tono] = (t.temas.claro[alias] ?? alias).split('.');
  const hex = t.paleta[familia ?? '']?.[tono ?? ''];
  if (!hex) throw new Error(`token sin resolver: ${alias}`);
  return hex;
}

const pila = (fuentes: readonly string[]) => fuentes.map((f) => (f.includes(' ') && !f.includes('-') ? `"${f}"` : f)).join(', ');

function marcaDeTokens(t: Tokens, casa: Casa, extra: Extra): MarcaResuelta {
  const c = (a: string) => color(t, a);
  const base: MarcaResuelta = esquemaMarca.parse({
    nombre: 'Turno 25', lema: casa.marca.lema, logo: casa.marca.logo, origen: 'guia', confirmada: true, radio: t.radio.lg, reglasDuras: [], conflictos: [], notas: [],
    colores: {
      fondo: c('bg-page'), superficie: c('bg-surface'), sutil: c('bg-subtle'), texto: c('fg-1'), textoSuave: c('fg-2'), borde: c('border-default'),
      acento: c('accent'), sobreAcento: c('accent-fg'), acentoSuave: c('accent-subtle'), inverso: c('bg-inverse'), sobreInverso: c('gris.50'),
    },
    tipografia: { titulos: pila(t.tipografia.sans), cuerpo: pila(t.tipografia.sans), etiquetas: pila(t.tipografia.mono), archivos: extra.fuentes },
  });
  return aplicaReglasDuras(base, extra.reglas);
}

/** Cada regla dura del laboratorio tiene su versión comprobable: un merge no tira una fuente en silencio. */
function exigeReglas(casa: Casa, extra: Extra): void {
  const conVersion = new Set(extra.reglas.map((r) => r.texto));
  const sueltas = casa.marca.reglasDuras.filter((r) => !conVersion.has(r));
  if (sueltas.length) throw new Error(`regla dura de Turno 25 sin versión comprobable: ${sueltas.join('; ')}`);
}

export function deCasa(casa: Casa, tokens: Tokens, extra: Extra): Inquilino {
  exigeReglas(casa, extra);
  return esquemaInquilino.parse({
    slug: casa.inquilino, nombre: 'Turno 25', ficticia: false, aprobada: casa.aprobada, dominio: extra.dominio, giro: 'general',
    marca: marcaDeTokens(tokens, casa, extra), funnel: { perfil: casa.funnel.perfil, accion: casa.funnel.accion }, voz: extra.voz, claims: casa.claims, prohibido: casa.prohibido, cifrasDeEjemplo: extra.cifrasDeEjemplo,
    nichos: casa.nichos.map((n) => ({ ...n, ...(extra.nichos[n.slug] ?? {}) })), precio: null, destino: extra.destino, privacidad: extra.privacidad, clasificacion: extra.clasificacion,
  });
}

export interface RutasCorpus {
  /** Raíz del repo: de ahí salen el archivo del laboratorio y los tokens. */
  readonly repo: string;
  readonly dir?: URL;
}

export function cargaInquilinos(o: RutasCorpus): Map<string, Inquilino> {
  const dir = o.dir ?? DIR_CORPUS;
  const por = new Map<string, Inquilino>();
  for (const a of readdirSync(dir).filter((x) => x.endsWith('.json') && !x.startsWith('_')).sort()) {
    const i = esquemaInquilino.parse(lee(new URL(a, dir)));
    por.set(i.slug, i);
  }
  const casa = lee<Casa>(join(o.repo, 'docs/goals/landing-nicho-casa.json'));
  const tokens = lee<Tokens>(join(o.repo, casa.marca.fuente));
  const t25 = deCasa(casa, tokens, lee<Extra>(new URL('_turno-25.extra.json', dir)));
  por.set(t25.slug, t25);
  return por;
}

/** Lo que no puede aparecer en el paquete de un inquilino: los demás, con su nombre y su slug. */
export function ajenosDe(inquilinos: ReadonlyMap<string, Inquilino>, slug: string): string[] {
  return [...inquilinos.values()].filter((i) => i.slug !== slug).flatMap((i) => [i.nombre, i.slug]);
}
