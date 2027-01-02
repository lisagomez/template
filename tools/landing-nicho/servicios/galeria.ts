/**
 * La galería del laboratorio: el índice para mirar las páginas y «Espera tu clic», que enseña móvil y
 * escritorio, la huella exacta y lo que falta confirmar. Aprobar llama al Orquestador con un token de
 * persona. Aprobar no es publicar: aquí nada sale de 127.0.0.1.
 */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize } from 'node:path';
import type { ClienteA2A } from '../../trio/dist/a2a/index.js';
import { clienteMedios } from '../../plano-video/dist/index.js';
import { esc } from '../dist/index.js';
import { llaveDeGaleria } from '../dist/sesion/index.js';
import { DATOS, REPO, rutas } from './comun.ts';
import { creaPanel, nombreCaptura, type OpcionesPanel, type Panel } from './panel.ts';

export interface FilaGaleria {
  inquilino: string; task_id: string; nicho: string | null; etapa: string; ruta: string; estado: string; intentos: number; huella: string | null; motivo: string | null; worktree: string | null;
  gates: number; gatesPasados: number; costoUsd: number; pesoBytes: number | null; naranjaMovilPct: number | null; naranjaEscritorioPct: number | null; lcpMs: number | null; huecos: string[]; pendientes: string[]; sinContexto: boolean;
  /** Pedida desde el panel: va en su propia carpeta, porque su ruta puede repetir la de una página de la matriz. */
  lote?: string;
}

export interface Matriz { filas: FilaGaleria[]; solicitudes: { inquilino: string; id: string }[]; gasto: { usd: number; llamadas: number } }
interface Conversacion { inquilino: string; conversacion: { quien: string; texto: string }[] }

const r = rutas();
const TIPOS: Readonly<Record<string, string>> = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8' };
const ORDEN = ['turno-25', 'nogal-y-sal', 'faro-textil'];
const NOMBRES: Readonly<Record<string, string>> = { 'turno-25': 'Turno 25', 'nogal-y-sal': 'Nogal y Sal (ficticia, marca existente)', 'faro-textil': 'Faro Textil (ficticia, marca cargada de una frase)' };
const ETIQUETA_ETAPA: Readonly<Record<string, string>> = { descubre: 'Descubre', compara: 'Compara', decide: 'Decide' };
const PREGUNTAS = ['¿Pondrías esta página en tu sitio?', '¿Suena al nicho o a plantilla?', '¿La primera pantalla dice qué haces y para quién?', '¿Se nota el cambio de etapa?'];

const lee = <T>(a: string) => JSON.parse(readFileSync(join(r.salida, a), 'utf8')) as T;
const carpeta = (f: FilaGaleria) => f.lote ?? (f.sinContexto ? `${f.inquilino}-sin-contexto` : f.inquilino);

/** La galería habla Turno 25: su :root sale de los tokens de la marca (una sola fuente), no de literales. */
const TOKENS = JSON.parse(readFileSync(join(REPO, '.claude/design-systems/turno-25/tokens.json'), 'utf8')) as { paleta: Record<string, Record<string, string>>; temas: { claro: Record<string, string> } };
const tono = (alias: string) => { const [f, t] = (TOKENS.temas.claro[alias] ?? alias).split('.'); return TOKENS.paleta[f ?? '']?.[t ?? ''] ?? alias; };
const ESTILO = `:root{--fondo:${tono('bg-page')};--superficie:${tono('bg-surface')};--sutil:${tono('bg-subtle')};--texto:${tono('fg-1')};--suave:${tono('fg-2')};--borde:${tono('border-default')};--acento:${tono('accent')}}
@font-face{font-family:"Plus Jakarta Sans";src:url(/fuentes/plus-jakarta-sans-variable.woff2) format("woff2");font-weight:200 800;font-display:swap}
@font-face{font-family:"IBM Plex Mono";src:url(/fuentes/ibm-plex-mono-latin1-500.woff2) format("woff2");font-weight:500;font-display:swap}
*{box-sizing:border-box}body{margin:0;background:var(--fondo);color:var(--texto);font:400 1rem/1.5 "Plus Jakarta Sans",system-ui,sans-serif}
.marco{width:min(76rem,calc(100% - 2.5rem));margin-inline:auto}header.g{padding:1.5rem 0 .5rem}.logo{font-weight:700;letter-spacing:-.03em;font-size:1.25rem;text-decoration:none;color:inherit}
h1{font-weight:800;font-size:clamp(2rem,6vw,3rem);line-height:1.08;letter-spacing:-.025em;margin:.75rem 0}h2{font-weight:800;font-size:1.5rem;letter-spacing:-.02em;margin:2.5rem 0 .25rem}
.mono{font:500 .75rem/1.4 "IBM Plex Mono",monospace;color:var(--suave)}.suave{color:var(--suave)}a{color:inherit}
.preguntas{list-style:none;padding:0;margin:1rem 0 0;display:grid;gap:.5rem;grid-template-columns:repeat(auto-fit,minmax(15rem,1fr))}.preguntas li{background:var(--superficie);border:1px solid var(--borde);border-radius:12px;padding:.75rem 1rem;font-weight:600}
.rejilla{display:grid;gap:1rem;grid-template-columns:repeat(auto-fill,minmax(14rem,1fr));margin-top:1rem}
.carta{background:var(--superficie);border:1px solid var(--borde);border-radius:12px;overflow:hidden;display:flex;flex-direction:column;text-decoration:none;color:inherit}
.carta img,.sin-captura{display:block;width:100%;height:15rem;object-fit:cover;object-position:top;background:var(--sutil)}.sin-captura{display:grid;place-items:center;color:var(--suave)}.carta div{padding:.75rem}.carta h3{margin:0;font-size:1rem;line-height:1.25}
.visor{display:grid;gap:1rem;grid-template-columns:minmax(0,23.5rem) minmax(0,1fr);align-items:start}@media(max-width:60rem){.visor{grid-template-columns:1fr}}
iframe{border:1px solid var(--borde);border-radius:12px;background:var(--superficie);width:100%}.movil{height:40rem;max-width:22.5rem}.escritorio{height:40rem}
.panel{background:var(--superficie);border:1px solid var(--borde);border-radius:12px;padding:1rem;margin-top:1rem;overflow-wrap:anywhere}.panel ul{margin:.25rem 0;padding-left:1.25rem}
button{font:inherit;font-weight:700;min-height:3rem;padding:.75rem 1.5rem;border:0;border-radius:12px;background:var(--acento);color:var(--texto);cursor:pointer}
.chat{display:grid;gap:.5rem;margin-top:1rem;max-width:40rem}.chat p{margin:0;border-radius:12px;padding:.75rem 1rem}.chat .orquestador{background:var(--superficie);border:1px solid var(--borde)}.chat .pide{background:var(--sutil);justify-self:end}`;

const hoja = (titulo: string, cuerpo: string) => `<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(titulo)}</title><style>${ESTILO}</style></head><body><header class="marco g"><a class="logo" href="/">Turno 25</a></header><main class="marco">${cuerpo}</main></body></html>`;

function carta(f: FilaGaleria): string {
  const titulo = `${legible(f)}${f.sinContexto ? ' (sin contexto)' : ''}`;
  const dato = f.estado === 'aprobada' ? `${f.gatesPasados}/${f.gates} reglas, ${f.intentos} intento(s), US$${f.costoUsd.toFixed(4)}` : `${f.estado}: ${f.motivo ?? ''}`;
  const vista = existsSync(join(r.salida, 'capturas', `${nombreCaptura(f)}-movil.png`)) ? `<img src="/capturas/${esc(nombreCaptura(f))}-movil.png" alt="" loading="lazy">` : '<span class="sin-captura">Ábrela para verla</span>';
  return `<a class="carta" href="/pagina/${esc(f.inquilino)}/${esc(f.task_id)}">${vista}<div><p class="mono">${esc(ETIQUETA_ETAPA[f.etapa] ?? f.etapa)}</p><h3>${esc(titulo)}</h3><p class="mono">${esc(dato)}</p></div></a>`;
}

function indice(m: Matriz): string {
  const aprobadas = m.filas.filter((f) => f.estado === 'aprobada').length;
  const inquilinos = [...ORDEN, ...new Set(m.filas.map((f) => f.inquilino).filter((i) => !ORDEN.includes(i)))];
  const grupos = inquilinos.map((i) => `<h2>${esc(NOMBRES[i] ?? i)}</h2><div class="rejilla">${m.filas.filter((f) => f.inquilino === i).map(carta).join('')}</div>`).join('');
  return hoja('Landings de nicho', `<p class="mono">Parada de la corrida 1. Nada de esto está publicado.</p><h1>Mira las páginas y decide: sigue, ajusta o para</h1><p class="suave">${m.filas.length} páginas, ${aprobadas} aprobadas por el Supervisor. Mira sobre todo las de Turno 25. Abre una para verla en móvil y escritorio, con su huella. <a href="/espera-marca">Así pregunta cuando no hay marca</a>.</p><ul class="preguntas">${PREGUNTAS.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>${grupos}`);
}

/** El nombre legible de un nicho, para quien mira: el slug es cosa del sistema. */
const legible = (f: FilaGaleria) => (f.nicho ? f.nicho.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()).replace('Cedis', 'CEDIS').replace('whatsapp', 'WhatsApp') : 'Página madre');

/** Lo que dijo quien pide, en palabras: un pedido por A2A viaja como datos. */
function dicho(texto: string): string {
  const objetivo = /"objetivo":"([^"]*)"/.exec(texto)?.[1];
  if (objetivo) return `Pedido por A2A: ${objetivo}`;
  return /"(?:frase|respuesta)":"([^"]*)"/.exec(texto)?.[1] ?? texto;
}

const lista = (t: string, xs: readonly string[]) => (xs.length ? `<p class="mono">${esc(t)}</p><ul>${xs.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');

function pagina(f: FilaGaleria): string {
  const url = `/sitios/${esc(carpeta(f))}${esc(f.ruta)}`;
  const aprueba = f.estado === 'aprobada' && f.huella ? `<form method="post" action="/aprobar"><input type="hidden" name="inquilino" value="${esc(f.inquilino)}"><input type="hidden" name="task_id" value="${esc(f.task_id)}"><input type="hidden" name="huella" value="${esc(f.huella)}"><button type="submit">Aprobar esta huella</button></form><p class="mono">Aprobar no es publicar. Si cambia un byte, la aprobación se revoca.</p>` : `<p>Estado: ${esc(f.estado)}. ${esc(f.motivo ?? '')}</p>`;
  const naranja = f.naranjaMovilPct === null ? '' : `<p class="mono">Naranja: ${f.naranjaMovilPct.toFixed(2)} % en móvil, ${(f.naranjaEscritorioPct ?? 0).toFixed(2)} % en escritorio.</p>`;
  return hoja('Espera tu clic', `<p class="mono">Espera tu clic</p><h1>${esc(legible(f))}: ${esc(ETIQUETA_ETAPA[f.etapa] ?? f.etapa)}</h1><div class="visor"><div><iframe class="movil" src="${url}" title="Móvil"></iframe></div><div><iframe class="escritorio" src="${url}" title="Escritorio"></iframe><p><a href="${url}">Abrir sola</a></p></div></div><div class="panel"><p class="mono">Huella</p><p class="mono">${esc(f.huella ?? 'sin huella')}</p>${lista('POR CONFIRMAR antes de publicar', f.pendientes)}${lista('Lo que le faltó al contexto', f.huecos)}${naranja}${aprueba}</div>`);
}

function esperaMarca(): string {
  const c = lee<Conversacion[]>('conversaciones.json').find((x) => x.inquilino === 'faro-textil');
  const pasos = (c?.conversacion ?? []).map((p) => `<p class="${esc(p.quien)}">${esc(p.quien === 'pide' ? dicho(p.texto) : p.texto)}</p>`).join('');
  return hoja('Sin marca', `<p class="mono">Sin marca: la tarea queda esperando respuesta</p><h1>Pregunta en palabras llanas y espera</h1><p class="suave">Conversación real de Faro Textil con el Orquestador, por A2A. Nunca pide códigos de color.</p><div class="chat">${pasos}</div>`);
}

function sirveArchivo(res: ServerResponse, ruta: string): void {
  if (!existsSync(ruta) || statSync(ruta).isDirectory()) { res.statusCode = 404; res.end('no encontrado'); return; }
  res.setHeader('content-type', TIPOS[extname(ruta)] ?? 'application/octet-stream');
  createReadStream(ruta).pipe(res);
}

/** Una ruta de sitio → el archivo del paquete de esa página. Las rutas más largas ganan. */
function sirveSitio(res: ServerResponse, m: Matriz, resto: string): void {
  const i = resto.indexOf('/', 1);
  const dueno = resto.slice(1, i);
  const ruta = normalize(resto.slice(i));
  const f = m.filas.filter((x) => carpeta(x) === dueno && x.worktree && ruta.startsWith(x.ruta)).sort((a, b) => b.ruta.length - a.ruta.length)[0];
  if (!f) { res.statusCode = 404; res.end('no encontrado'); return; }
  sirveArchivo(res, join(r.volumen, f.worktree!, 'sitio', ruta.slice(f.ruta.length) || 'index.html'));
}

async function cuerpo(req: IncomingMessage): Promise<URLSearchParams> {
  const partes: Buffer[] = [];
  for await (const p of req) partes.push(p as Buffer);
  return new URLSearchParams(Buffer.concat(partes).toString('utf8'));
}

async function aprueba(req: IncomingMessage, res: ServerResponse, m: Matriz, persona: ClienteA2A): Promise<void> {
  const d = await cuerpo(req);
  const inquilino = d.get('inquilino') ?? '';
  const solicitud = m.solicitudes.find((s) => s.inquilino === inquilino)?.id ?? '';
  const v = await persona.envia(inquilino, 'aprueba', { task_id: d.get('task_id'), huella: d.get('huella'), persona: 'el laboratorio' }, { taskId: solicitud });
  const a = v.artefactos.aprobacion as { ok: boolean; motivo?: string } | undefined;
  res.setHeader('content-type', TIPOS['.html']!);
  res.end(hoja('Espera tu clic', `<h1>${a?.ok ? 'Aprobada. Nada se publicó' : 'No se aprobó'}</h1><p>${esc(a?.motivo ?? 'La huella quedó registrada a nombre del laboratorio.')}</p><p><a href="/">Volver</a></p>`));
}

export interface OpcionesGaleria {
  readonly puerto: number; readonly persona: ClienteA2A; readonly fuentes: string; readonly redactor: OpcionesPanel['redactor'];
  /** El proceso de medios del video (fase 7b), si se levantó. */
  readonly medios?: { readonly base: string; readonly secreto: string };
}

async function atiende(req: IncomingMessage, res: ServerResponse, o: OpcionesGaleria, panel: Panel): Promise<void> {
  const u = new URL(req.url ?? '/', 'http://127.0.0.1');
  const p = decodeURIComponent(u.pathname);
  const html = (t: string) => { res.setHeader('content-type', TIPOS['.html']!); res.end(t); };
  if (await panel.sitio(req, res, p)) return;
  if (p.startsWith('/api/')) { await panel.atiende(req, res, p, () => lee<Matriz>('matriz.json')); return; }
  if (p.startsWith('/capturas/')) { sirveArchivo(res, join(r.salida, 'capturas', normalize(p.slice(10)))); return; }
  if (p.startsWith('/fuentes/')) { sirveArchivo(res, join(o.fuentes, normalize(p.slice(9)))); return; }
  if (p === '/espera-marca') { html(esperaMarca()); return; }
  const m = await panel.actual(lee<Matriz>('matriz.json'));
  const detalle = /^\/pagina\/([^/]+)\/([^/]+)$/.exec(p);
  if (p === '/') { html(indice(m)); return; }
  if (detalle) { const f = m.filas.find((x) => x.inquilino === detalle[1] && x.task_id === detalle[2]); if (f) { html(pagina(f)); return; } }
  if (p === '/aprobar' && req.method === 'POST') { await aprueba(req, res, m, o.persona); return; }
  if (p.startsWith('/sitios/')) { sirveSitio(res, m, p.slice(7)); return; }
  res.statusCode = 404;
  res.end('no encontrado');
}

export function sirveGaleria(o: OpcionesGaleria): Promise<{ url: string }> {
  const url = `http://127.0.0.1:${o.puerto}`;
  // La llave con que la app firma a la persona: la del entorno o, en el laboratorio, la que se crea aquí la primera vez.
  const llave = llaveDeGaleria(process.env, join(DATOS, 'llave-galeria'), true);
  const panel = creaPanel({ cliente: o.persona, redactor: o.redactor, galeria: url, llave, medios: o.medios ? clienteMedios(o.medios) : null });
  const servidor = createServer((req, res) => { atiende(req, res, o, panel).catch((e: unknown) => { res.statusCode = 500; res.end(String(e)); }); });
  return new Promise((ok) => { servidor.listen(o.puerto, '127.0.0.1', () => { ok({ url: `${url}/` }); }); });
}
