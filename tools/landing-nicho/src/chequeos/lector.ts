/**
 * Lo que el Supervisor lee del paquete, de cero y del disco. Un lector de HTML propio y chico: el
 * núcleo no carga dependencias y aquí no hace falta un DOM, solo etiquetas, atributos y texto.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { ContextoChequeo, Hallazgo } from '../../../trio/dist/index.js';
import type { Especificacion, Inquilino, MarcaResuelta, Procedencia, ReglaDura } from '../contratos.js';

export interface Elemento { readonly etiqueta: string; readonly attrs: Readonly<Record<string, string>> }
export interface Lectura {
  readonly elementos: readonly Elemento[];
  /** Texto visible del cuerpo, nodo por nodo. */
  readonly textos: readonly string[];
  readonly titulo: string;
  readonly comentarios: readonly string[];
  readonly bloquesLd: readonly string[];
}

const ENTIDADES: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export const decodifica = (s: string) => s.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
  if (e[0] === '#') return String.fromCodePoint(e[1]?.toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
  return ENTIDADES[e.toLowerCase()] ?? m;
});

const normaliza = (s: string) => decodifica(s).replace(/\s+/g, ' ').trim();

function atributos(crudo: string): Record<string, string> {
  const a: Record<string, string> = {};
  for (const m of crudo.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) a[m[1]!.toLowerCase()] = decodifica(m[2] ?? m[3] ?? m[4] ?? '');
  return a;
}

const TOKEN = /<!--([\s\S]*?)-->|<(script|style)\b([^>]*)>([\s\S]*?)<\/\2\s*>|<\/?([a-zA-Z][\w:-]*)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?)*)\s*\/?>|([^<]+)/g;

export function leeHtml(html: string): Lectura {
  const elementos: Elemento[] = [];
  const textos: string[] = [];
  const comentarios: string[] = [];
  const bloquesLd: string[] = [];
  let titulo = '';
  let enTitulo = false;
  let enCuerpo = false;
  for (const m of html.matchAll(TOKEN)) {
    if (m[1] !== undefined) { comentarios.push(m[1]); continue; }
    if (m[2]) {
      const attrs = atributos(m[3] ?? '');
      elementos.push({ etiqueta: m[2].toLowerCase(), attrs: { ...attrs, _contenido: m[4] ?? '' } });
      if (attrs.type === 'application/ld+json') bloquesLd.push(m[4] ?? '');
      continue;
    }
    if (m[7] !== undefined) {
      const t = normaliza(m[7]);
      if (enTitulo) titulo = t;
      else if (t && enCuerpo) textos.push(t);
      continue;
    }
    const nombre = m[5]?.toLowerCase() ?? '';
    const cierra = m[0].startsWith('</');
    if (nombre === 'title') enTitulo = !cierra;
    if (nombre === 'body') enCuerpo = !cierra;
    if (!cierra && nombre) elementos.push({ etiqueta: nombre, attrs: atributos(m[6] ?? '') });
  }
  return { elementos, textos, titulo, comentarios, bloquesLd };
}

export interface MedicionVista {
  readonly ancho: number;
  readonly alto: number;
  readonly desborde: boolean;
  /** Dónde termina la primera acción principal, en píxeles desde arriba. `null` si no hay. */
  readonly ctaFondoPx: number | null;
  readonly objetivosChicos: readonly string[];
  readonly bajoContraste: readonly { readonly texto: string; readonly razon: number; readonly minimo: number }[];
  readonly cubreContenido: readonly string[];
  /** Por regla de proporción de color: el porcentaje más alto de todas las pantallas. */
  readonly proporciones: Readonly<Record<string, number>>;
  readonly pantallas: number;
}

export interface Medicion {
  readonly movil: MedicionVista;
  readonly escritorio: MedicionVista;
  readonly externas: readonly string[];
  readonly errores: readonly string[];
  readonly lcpMs: number | null;
  readonly cls: number | null;
}

export type Medir = (raiz: string, reglas: readonly ReglaDura[]) => Promise<Medicion>;

export interface ResultadoGiro { readonly estado: 'ok' | 'sin_veredicto'; readonly detalle: string }
export type ConsultaGiro = (giro: string, textos: readonly string[]) => ResultadoGiro;

export interface Pedido {
  readonly pagina: 'madre' | 'nicho';
  readonly nicho: string | null;
  readonly etapa: string;
  /** Los pedidos de antes no lo traen: eran mosaico. */
  readonly diseno?: string;
  readonly anuncio: string | null;
  /** Los nichos del mapa aprobado a los que esta página debe enlazar. */
  readonly hermanas: readonly string[];
}

/** La referencia de verdad. Sale del corpus y del expediente del Orquestador, nunca del paquete. */
export interface ReferenciaLanding {
  readonly inquilino: Inquilino;
  readonly marca: MarcaResuelta | null;
  /** Nombres que no pueden aparecer en este paquete. */
  readonly ajenos: readonly string[];
  readonly pedido: (taskId: string) => Pedido | null;
  readonly medir: Medir;
  readonly consultaGiro: ConsultaGiro;
}

export interface Paquete {
  readonly crudo: string;
  readonly html: Lectura;
  readonly css: string;
  readonly spec: Especificacion;
  readonly textos: readonly Procedencia[];
  readonly imagenes: readonly { ref: string; origen: string; licencia: string; fuente: string }[];
  readonly ref: ReferenciaLanding;
}

export class ReferenciaAusente extends Error {
  override readonly name = 'ReferenciaAusente';
}

/** Lo que un chequeo necesita. Sin referencia o sin archivo, lanza: y eso es `no_ejecutable`. */
export function leePaquete(ctx: ContextoChequeo): Paquete {
  const ref = ctx.referencia as ReferenciaLanding | null;
  if (!ref?.inquilino) throw new ReferenciaAusente(`sin referencia para el inquilino ${ctx.inquilino ?? '(ninguno)'}`);
  const lee = (a: string) => readFileSync(join(ctx.raiz, a), 'utf8');
  const crudo = lee('sitio/index.html');
  const procedencia = JSON.parse(lee('revision/procedencia.json')) as { textos: Procedencia[]; imagenes: Paquete['imagenes'] };
  return { crudo, html: leeHtml(crudo), css: lee('sitio/estilos.css'), spec: JSON.parse(lee('revision/especificacion.json')) as Especificacion, textos: procedencia.textos, imagenes: procedencia.imagenes, ref };
}

export const tamanoDe = (raiz: string, archivo: string) => (existsSync(join(raiz, archivo)) ? statSync(join(raiz, archivo)).size : 0);

export const ARCHIVO_HTML = 'sitio/index.html';

export const hallazgo = (regla: string, evidencia: string, archivo: string = ARCHIVO_HTML, escalar = false): Hallazgo => ({ regla, evidencia, archivo, ...(escalar ? { escalar: true } : {}) });

const conAtributosVisibles = (h: Lectura) => [...h.textos, h.titulo, ...h.elementos.flatMap((e) => [e.attrs.alt, e.attrs.title, e.attrs.placeholder, e.attrs['aria-label'], e.etiqueta === 'meta' && e.attrs.name === 'description' ? e.attrs.content : undefined])].filter((x): x is string => Boolean(x?.trim()));

/** Todo lo que una persona o un buscador lee, en el orden del documento. */
export const textosLegibles = (p: Paquete) => [...new Set(conAtributosVisibles(p.html).map((t) => t.replace(/\s+/g, ' ').trim()))];

/** Lo que ya tiene dueño por la referencia: no pasa por el filtro de lo libre. */
export function permitidos(p: Paquete): Set<string> {
  const { inquilino: i, marca } = p.ref;
  const nombre = marca?.nombre ?? i.nombre;
  return new Set([
    nombre, marca?.lema ?? '', i.funnel.accion, ...i.claims.map((c) => c.texto), ...i.claims.map((c) => c.respaldo),
    ...i.nichos.flatMap((n) => [n.nombre, ...n.mosaico]), i.precio?.confirmado ? i.precio.texto : '',
    `${i.privacidad.responsable} usa estos datos para ${i.privacidad.finalidad}.`,
  ].filter(Boolean));
}
