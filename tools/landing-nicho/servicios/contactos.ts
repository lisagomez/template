/**
 * El formulario y los contactos en la galería del laboratorio (PRP-014, fase 8, tras la firma de C3 y AISIA).
 *
 * **La vista de laboratorio** hace las veces del dominio publicado de la fase 9 sin publicar nada: cada landing
 * aprobada se abre en su propio origen local, `http://<negocio>--<landing>.localhost:<puerto>/`, con su última versión
 * aprobada en la raíz. Así el formulario (`/formulario`) y el aviso (`/aviso-de-privacidad/`) son rutas de la misma
 * página, igual que en un dominio, y la CSP `'self'` los cubre. Solo escucha en 127.0.0.1.
 *
 * **La recepción** (C3 T-8 a T-11): tope de 4 KB, 5 envíos por IP por hora (la IP no se guarda), campo trampa,
 * casilla obligatoria, solo los campos de la página y la versión aprobada que se sirvió. La respuesta no repite lo
 * escrito y el cuerpo nunca va a un log. Si no se guardó, la página lo dice y da otra vía de contacto.
 * En el laboratorio guarda en archivo, con contactos de prueba. Guardar contactos reales va por la base, con su rol
 * dedicado y detrás de `LANDINGS_CAPTURA_REAL` (ver `src/contactos/gate.ts`): esta galería nunca lo abre.
 *
 * **El panel** (C3 T-12, T-13): lista, exportación CSV neutralizada que queda en la bitácora y borrado a petición con
 * constancia. La retención corre al arrancar y antes de cada lista.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { renderiza, type Archivos, type Especificacion, type Inquilino } from '../dist/index.js';
import type { PuertoAlmacen } from '../dist/almacen/index.js';
import {
  ErrorContactos, TOPE_BYTES, aCsv, contactosArchivo, creaLimites, leeEnvio, utmDe, type CampoDeclarado, type ContactosDeArchivo, type EstadoDeVersion,
} from '../dist/contactos/index.js';
import { responde } from './http.ts';
import { exige, type Quien } from './quien.ts';
import { recursosDe } from './recursos.ts';

const HOST = /^([a-z0-9-]{1,64})--([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.localhost(?::\d+)?$/;
const API = /^\/api\/contactos\/([a-z0-9-]{1,64})(?:\/(exporta)|\/([0-9a-f-]{36}))?$/;
const TIPOS: Readonly<Record<string, string>> = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.webp': 'image/webp' };
/** El aviso de cada negocio que lo tiene redactado. Hoy solo Turno 25, y es el BORRADOR para el abogado. */
const AVISOS: Readonly<Record<string, string>> = { 'turno-25': 'docs/goals/landing-nicho-aviso-privacidad.md' };

export interface OpcionesContactos {
  readonly almacen: PuertoAlmacen;
  readonly negocios: ReadonlyMap<string, Inquilino>;
  readonly repo: string;
  readonly raiz: string;
  /** El puerto de la galería, para armar la liga de la vista de laboratorio. */
  readonly puerto: number;
  readonly reloj?: () => Date;
  readonly porHora?: number;
}

export interface ContactosDeLaboratorio {
  /** La vista de laboratorio, por el `Host`: es pública (la abre un visitante), así que va antes del candado del panel. */
  sitio(req: IncomingMessage, res: ServerResponse, ruta: string): Promise<boolean>;
  /** Las rutas del panel (`/api/contactos/…`); si no es suya devuelve `false` y no toca la respuesta. */
  atiende(req: IncomingMessage, res: ServerResponse, ruta: string, quien: Quien): Promise<boolean>;
  /** La liga de la vista de laboratorio de una landing aprobada. */
  vistaDe(inquilino: string, landing: string): string;
  readonly puerto: ContactosDeArchivo;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function hoja(titulo: string, cuerpo: string): string {
  return `<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(titulo)}</title><style>body{font:1.0625rem/1.6 system-ui,sans-serif;max-width:40rem;margin:3rem auto;padding:0 1rem;color:#141312;background:#faf8f5}.nota{padding:.75rem 1rem;border-left:4px solid #b4541a;background:#fff}a{color:inherit}</style></head><body>${cuerpo}</body></html>`;
}

/** El aviso en markdown, como página legible. Sin dependencias: títulos, citas, listas y párrafos. */
function avisoHtml(md: string): string {
  const linea = (l: string) => esc(l).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const html = md.split('\n').map((l) => {
    if (l.startsWith('## ')) return `<h2>${linea(l.slice(3))}</h2>`;
    if (l.startsWith('# ')) return `<h1>${linea(l.slice(2))}</h1>`;
    if (l.startsWith('> ')) return `<p class="nota">${linea(l.slice(2))}</p>`;
    if (l.startsWith('- ')) return `<li>${linea(l.slice(2))}</li>`;
    return l.trim() ? `<p>${linea(l)}</p>` : '';
  }).join('');
  return hoja('Aviso de privacidad (borrador)', `<p class="nota"><strong>Borrador no vigente, solo para el laboratorio.</strong> No se captan datos de personas reales con este aviso.</p>${html}`);
}

async function cuerpoConTope(req: IncomingMessage): Promise<string | null> {
  const partes: Buffer[] = [];
  let largo = 0;
  for await (const p of req) {
    largo += (p as Buffer).length;
    if (largo > TOPE_BYTES) return null;
    partes.push(p as Buffer);
  }
  return Buffer.concat(partes).toString('utf8');
}

interface Servida { readonly negocio: Inquilino; readonly landing: string; readonly version: number; readonly spec: Especificacion }

export function creaContactos(o: OpcionesContactos): ContactosDeLaboratorio {
  const reloj = o.reloj ?? (() => new Date());
  const limites = creaLimites({ porHora: o.porHora, reloj });
  const renders = new Map<string, Archivos>();

  /** La última versión aprobada de la landing: es la que se sirve y la única que recibe envíos. */
  async function aprobadaDe(inquilino: string, landing: string): Promise<Servida | null> {
    const negocio = o.negocios.get(inquilino);
    if (!negocio || !(await o.almacen.lee(inquilino, landing))) return null;
    const a = (await o.almacen.aprobaciones(inquilino).lee(landing)).at(-1);
    if (!a) return null;
    const v = (await o.almacen.versiones(inquilino).lee(landing)).find((x) => x.numero === a.version);
    return v ? { negocio, landing, version: v.numero, spec: v.especificacion } : null;
  }

  async function estado(inquilino: string, landing: string, version: number): Promise<EstadoDeVersion> {
    if (!(await o.almacen.lee(inquilino, landing))) return 'no-existe';
    const a = await o.almacen.aprobaciones(inquilino).lee(landing);
    return a.some((x) => x.version === version) ? 'aprobada' : 'sin-aprobar';
  }

  const puerto = contactosArchivo(o.raiz, { aprobada: estado, reloj });
  void puerto.purga(reloj());

  async function archivos(s: Servida): Promise<Archivos> {
    const clave = `${s.landing}@${s.version}`;
    const hecho = renders.get(clave);
    if (hecho) return hecho;
    const a = renderiza(s.spec, await recursosDe(s.spec, o.repo, o.almacen));
    renders.set(clave, a);
    if (renders.size > 16) renders.delete(renders.keys().next().value!);
    return a;
  }

  async function sirvePagina(res: ServerResponse, s: Servida, ruta: string): Promise<void> {
    const base = s.spec.url.ruta;
    if (!ruta.startsWith(base)) { res.statusCode = 302; res.setHeader('location', base); res.end(); return; }
    const archivo = ruta.slice(base.length) || 'index.html';
    const contenido = (await archivos(s)).get(`sitio/${archivo}`);
    if (contenido === undefined) { res.statusCode = 404; res.end('no encontrado'); return; }
    res.setHeader('content-type', TIPOS[extname(archivo)] ?? 'application/octet-stream');
    res.end(contenido);
  }

  const respuesta = (res: ServerResponse, status: number, titulo: string, cuerpo: string) => {
    res.statusCode = status;
    res.setHeader('content-type', TIPOS['.html']!);
    res.setHeader('cache-control', 'no-store');
    res.end(hoja(titulo, cuerpo));
  };
  const otraVia = (s: Servida) => `Escribe al contacto de privacidad de ${esc(s.negocio.privacidad.responsable)}, en su <a href="${esc(s.negocio.privacidad.avisoUrl ?? '/')}">aviso de privacidad</a>.`;

  async function recibe(req: IncomingMessage, res: ServerResponse, s: Servida): Promise<void> {
    const volver = `<p><a href="${esc(s.spec.url.ruta)}">Volver a la página</a></p>`;
    const form = s.spec.bloques.find((b) => b.tipo === 'cierre')?.formulario;
    const aviso = s.negocio.privacidad.version;
    if (!form || !aviso) { respuesta(res, 503, 'Formulario cerrado', `<h1>Esta página no recibe envíos</h1>${volver}`); return; }
    if (!limites.admite(req.socket.remoteAddress ?? 'desconocida')) {
      respuesta(res, 429, 'Demasiados envíos', `<h1>Recibimos varios envíos desde aquí</h1><p>Intenta de nuevo en una hora. ${otraVia(s)}</p>${volver}`); return;
    }
    const cuerpo = await cuerpoConTope(req);
    if (cuerpo === null) { respuesta(res, 413, 'Envío demasiado grande', `<h1>El envío es demasiado grande</h1>${volver}`); return; }
    const campos: CampoDeclarado[] = form.campos.map((c) => ({ nombre: c.nombre, requerido: c.requerido }));
    const l = leeEnvio(cuerpo, campos);
    const gracias = () => respuesta(res, 200, 'Recibido', `<h1>Recibido</h1><p>${esc(s.negocio.privacidad.responsable)} te contactará para ${esc(s.negocio.privacidad.finalidad)}.</p><p>Si quieres que borren tus datos, ${otraVia(s).charAt(0).toLowerCase()}${otraVia(s).slice(1)}</p>${volver}`);
    if (l.tipo === 'trampa') { gracias(); return; }
    if (l.tipo === 'rechazo') { respuesta(res, 422, 'Revisa el formulario', `<h1>No se envió</h1><p>${esc(l.motivo)}</p>${volver}`); return; }
    try {
      const r = await puerto.recepcion.recibe({
        inquilino: s.negocio.slug, landing: s.landing, version: s.version, datos: l.datos, clave: l.clave, utm: utmDe(req.headers.referer),
        aviso, finalidad: s.negocio.privacidad.finalidad, cuando: reloj().toISOString(),
      });
      if (r === 'tope') { respuesta(res, 429, 'No se guardó', `<h1>Hoy esta página recibió muchos envíos y el tuyo no se guardó</h1><p>${otraVia(s)}</p>${volver}`); return; }
      gracias();
    } catch (e) {
      const motivo = e instanceof ErrorContactos ? e.codigo : 'base';
      respuesta(res, 503, 'No se guardó', `<h1>Tu envío no se guardó</h1><p>Nadie lo recibió (${esc(motivo)}). ${otraVia(s)}</p>${volver}`);
    }
  }

  async function sitio(req: IncomingMessage, res: ServerResponse, inquilino: string, landing: string, ruta: string): Promise<void> {
    const s = await aprobadaDe(inquilino, landing);
    if (!s) { respuesta(res, 404, 'Sin versión aprobada', '<h1>Esta landing no tiene una versión aprobada</h1><p>Apruébala en el editor para verla aquí.</p>'); return; }
    if (ruta === '/formulario' && req.method === 'POST') { await recibe(req, res, s); return; }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; res.end(); return; }
    const aviso = ruta === s.negocio.privacidad.avisoUrl ? leeAviso(o.repo, inquilino) : null;
    if (aviso) { res.setHeader('content-type', TIPOS['.html']!); res.end(aviso); return; }
    await sirvePagina(res, s, ruta);
  }

  /** Los contactos los ve, exporta y borra solo quien tiene el permiso en ese negocio (spec 016, RF-67). */
  async function panel(req: IncomingMessage, res: ServerResponse, inquilino: string, accion: string | undefined, id: string | undefined, quien: Quien): Promise<void> {
    if (!o.negocios.has(inquilino)) { responde(res, 404, { error: 'Ese negocio no existe.' }); return; }
    if (!(await exige(res, quien, inquilino, 've_contactos', 'Ese negocio no existe.'))) return;
    const c = puerto.contactos(inquilino);
    if (!accion && !id && req.method === 'GET') {
      await puerto.purga(reloj());
      const n = o.negocios.get(inquilino)!;
      responde(res, 200, { negocio: n.nombre, contactos: await c.lista(), bitacora: await c.bitacora(), finalidad: n.privacidad.finalidad, aviso: n.privacidad.version });
      return;
    }
    if (accion === 'exporta' && req.method === 'POST') {
      const csv = aCsv(await c.exporta(quien.usuario));
      res.setHeader('content-type', 'text/csv; charset=utf-8');
      res.setHeader('content-disposition', `attachment; filename="contactos-${inquilino}-${reloj().toISOString().slice(0, 10)}.csv"`);
      res.setHeader('cache-control', 'no-store');
      res.end(csv);
      return;
    }
    if (id && req.method === 'DELETE') {
      const ok = await c.borra(id, quien.usuario);
      responde(res, ok ? 200 : 404, ok ? { borrado: true } : { error: 'Ese contacto ya no existe.' });
      return;
    }
    responde(res, 405, { error: 'Método no permitido.' });
  }

  return {
    puerto,
    vistaDe: (inquilino, landing) => `http://${inquilino}--${landing}.localhost:${o.puerto}/`,
    async sitio(req, res, ruta) {
      const h = HOST.exec(req.headers.host ?? '');
      if (!h) return false;
      await sitio(req, res, h[1]!, h[2]!, ruta);
      return true;
    },
    async atiende(req, res, ruta, quien) {
      const m = API.exec(ruta);
      if (!m) return false;
      // RF-65: ningún agente ve los datos que dejan los visitantes, tenga lo que tenga (la entrada ya lo cierra).
      if (quien.agente) { responde(res, 403, { error: 'Un agente no ve los datos que dejan los visitantes.' }); return true; }
      await panel(req, res, m[1]!, m[2], m[3], quien);
      return true;
    },
  };
}

/** Para las pruebas: el aviso como página, a partir del archivo del repo. */
export function leeAviso(repo: string, inquilino: string): string | null {
  const f = AVISOS[inquilino];
  return f ? avisoHtml(readFileSync(join(repo, f), 'utf8')) : null;
}
