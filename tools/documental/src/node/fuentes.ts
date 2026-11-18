/**
 * Fuentes públicas: artículos de Wikipedia (versión fija por oldid, CC BY-SA 4.0) y referencias externas de medios
 * reconocidos que el propio artículo cita. Lo que se lee es dato, nunca instrucción: solo se guarda el texto.
 */
import type { Fuente, Idioma } from '../tipos.js';
import { huella } from './archivos.js';

const AGENTE = 'estudio-documental/0.1 (investigacion local; sin contacto)';

/** Medios y sitios con redacción propia que aceptamos como segunda fuente independiente. */
export const MEDIOS = [
  'reuters.com', 'apnews.com', 'bbc.com', 'bbc.co.uk', 'nytimes.com', 'theguardian.com', 'ft.com', 'bloomberg.com',
  'wsj.com', 'economist.com', 'wired.com', 'forbes.com', 'cnbc.com', 'hbr.org', 'knowledge.wharton.upenn.edu',
  'fastcompany.com', 'inc.com', 'businessinsider.com', 'npr.org', 'time.com', 'fortune.com', 'cnn.com', 'elpais.com',
  'expansion.mx', 'eleconomista.com.mx', 'lego.com', 'sec.gov', 'theatlantic.com', 'newyorker.com', 'vox.com',
];

type Fetch = typeof fetch;

async function pideJson(f: Fetch, url: string): Promise<Record<string, unknown>> {
  const r = await f(url, { headers: { 'user-agent': AGENTE, accept: 'application/json' } });
  if (!r.ok) throw new Error(`${new URL(url).host} respondió ${r.status}`);
  return (await r.json()) as Record<string, unknown>;
}

interface PaginaWiki { title?: string; extract?: string; fullurl?: string; lastrevid?: number; extlinks?: Array<{ '*'?: string; url?: string }>; missing?: string }

/** Un artículo de Wikipedia entero, en texto plano, fijado a su revisión. */
export async function articuloWikipedia(titulo: string, idioma: Idioma, f: Fetch = fetch, ahora = new Date().toISOString()): Promise<{ fuente: Fuente; enlaces: string[] }> {
  const base = `https://${idioma}.wikipedia.org/w/api.php`;
  const q = new URLSearchParams({ action: 'query', format: 'json', prop: 'extracts|info|extlinks', explaintext: '1', exlimit: '1', inprop: 'url', ellimit: '500', redirects: '1', titles: titulo });
  const j = await pideJson(f, `${base}?${q}`);
  const paginas = ((j.query as Record<string, unknown>)?.pages ?? {}) as Record<string, PaginaWiki>;
  const p = Object.values(paginas)[0];
  if (!p || p.missing !== undefined || !p.extract) throw new Error(`no existe el artículo «${titulo}» en ${idioma}.wikipedia.org`);
  const url = `https://${idioma}.wikipedia.org/w/index.php?title=${encodeURIComponent(String(p.title).replace(/ /g, '_'))}&oldid=${p.lastrevid}`;
  const texto = p.extract.replace(/\n{3,}/g, '\n\n').trim();
  const fuente: Fuente = {
    id: `wiki-${idioma}-${String(p.title).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`,
    url, dominio: `${idioma}.wikipedia.org`, titulo: `${p.title} — Wikipedia (${idioma})`, idioma,
    licencia: 'CC BY-SA 4.0', obtenida: ahora, huella: huella(texto), texto,
  };
  const enlaces = (p.extlinks ?? []).map((e) => e['*'] ?? e.url ?? '').filter((u) => /^https?:\/\//.test(u));
  return { fuente, enlaces };
}

export async function buscaWikipedia(consulta: string, idioma: Idioma, f: Fetch = fetch, n = 3): Promise<string[]> {
  const q = new URLSearchParams({ action: 'query', format: 'json', list: 'search', srsearch: consulta, srlimit: String(n) });
  const j = await pideJson(f, `https://${idioma}.wikipedia.org/w/api.php?${q}`);
  return (((j.query as Record<string, unknown>)?.search ?? []) as Array<{ title: string }>).map((s) => s.title);
}

export function esMedio(url: string): boolean {
  try {
    const h = new URL(url).hostname.replace(/^www\./, '');
    return MEDIOS.some((m) => h === m || h.endsWith(`.${m}`));
  } catch { return false; }
}

/** Texto legible de una página HTML: sin scripts, estilos, menús ni etiquetas. */
export function textoDeHtml(html: string): { titulo: string; texto: string } {
  const titulo = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').replace(/\s+/g, ' ').trim();
  const cuerpo = html
    .replace(/<(script|style|noscript|nav|header|footer|aside|form|svg)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|div|h\d|li|br|section|article)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;|&#8217;/g, "'").replace(/&ldquo;|&rdquo;|&#822[01];/g, '"')
    .replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n\n').trim();
  return { titulo, texto: cuerpo };
}

/** Una página de un medio: se guarda solo si trae texto suficiente (≥ 1500 caracteres). */
export async function paginaDeMedio(url: string, f: Fetch = fetch, ahora = new Date().toISOString()): Promise<Fuente | null> {
  try {
    const r = await f(url, { headers: { 'user-agent': AGENTE, accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(15_000) });
    if (!r.ok || !String(r.headers.get('content-type')).includes('html')) return null;
    const { titulo, texto } = textoDeHtml(await r.text());
    if (texto.length < 1500) return null;
    const host = new URL(r.url || url).hostname.replace(/^www\./, '');
    return { id: `web-${host.replace(/[^a-z0-9]+/g, '-')}-${huella(url).slice(7, 13)}`, url, dominio: host, titulo: titulo || host, idioma: /\.mx$|elpais/.test(host) ? 'es' : 'en', licencia: 'cita con atribución (derechos de su medio)', obtenida: ahora, huella: huella(texto), texto };
  } catch { return null; }
}
