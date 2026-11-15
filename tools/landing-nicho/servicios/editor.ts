/**
 * Las rutas del editor visual en la galería del laboratorio: abrir una landing, guardar un cambio, servir el lienzo,
 * guardar una sección en la biblioteca, revisar la versión actual con el Supervisor y aprobar su huella.
 * El lienzo es el mismo render del paquete con las marcas de bloque (`{ marcas: true }`), servido como archivos para que
 * su hoja de estilo y sus fuentes carguen por la CSP del propio paquete (`'self'`): no hay un segundo render.
 *
 * Quien edita es la persona que firmó la app (`quien`): queda como autor de cada versión y de cada aprobación. Lo de
 * otro negocio responde 404; aprobar sin el permiso, 403 (spec 016, RF-3 y RF-4). Cada revisión del Supervisor se
 * guarda en el almacén con su versión y su huella, así que un reinicio no la pierde (RF-6).
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname } from 'node:path';
import { renderiza, type Archivos, type Inquilino } from '../dist/index.js';
import { z } from 'zod';
import {
  ConflictoDeVersion, NOMBRES_DE_BLOQUE, comparaVersiones, esReescribible, esRutaDeAlt, esquemaGuardado, guarda, paraBiblioteca, porConfirmarDe, vistaEditor, type Revision, type Version,
} from '../dist/editor/index.js';
import { ErrorAlmacen, type Acceso, type PuertoAlmacen } from '../dist/almacen/index.js';
import { exige, type Quien } from './quien.ts';
import { leeJson, responde } from './http.ts';
import type { Reescritor } from './reescritura.ts';
import type { Revisor } from './revision.ts';
import { contextoDe, recursosDe } from './recursos.ts';

/** El autor de lo que la galería hace por su cuenta, sin persona (la reescritura que propone el trío). */
export const AUTOR_LABORATORIO = 'el laboratorio';

const TIPOS: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
  '.webp': 'image/webp',
};
const RUTA = /^\/api\/landings\/([a-z0-9-]{1,64})\/([0-9a-f-]{36})(?:\/lienzo\/(.+)|\/(biblioteca|revision|aprobacion|reescritura|comentarios)|\/comentarios\/([0-9a-f-]{36})\/cierre|\/compara\/(\d{1,6})\/(\d{1,6}))?$/;
const esquemaParaComentar = z.strictObject({ bloque: z.number().int().min(0).max(99).nullable(), texto: z.string().trim().min(1).max(2000) });
const esquemaParaGuardar = z.strictObject({ bloque: z.number().int().min(0).max(99), nombre: z.string().trim().min(1).max(80) });
const esquemaParaAprobar = z.strictObject({ version: z.number().int().min(1) });
const esquemaParaReescribir = z.union([z.strictObject({ bloque: z.number().int().min(0).max(99) }), z.strictObject({ descarta: z.literal(true) })]);
const GUARDADOS = 16;

export interface OpcionesEditor {
  readonly almacen: PuertoAlmacen;
  readonly negocios: ReadonlyMap<string, Inquilino>;
  readonly repo: string;
  /** El Supervisor del editor. Sin él, revisar y aprobar responden 503: nada se aprueba sin revisión. */
  readonly revisor?: Revisor;
  /** Pide al trío los textos de una sección. Sin él, reescribir responde 503. */
  readonly reescritor?: Reescritor;
  readonly reloj?: () => Date;
  /**
   * Plano (spec 016, RF-20): cada versión que se guarda pasa sola por el Supervisor, de una en una y la última primero,
   * después de esperar `esperaMs` sin cambios en esa landing. Sin esto, se revisa solo cuando alguien lo pide.
   */
  readonly revisaSola?: { readonly esperaMs: number };
}

export interface EditorDeLaboratorio {
  /** Atiende si la ruta es suya; si no, devuelve `false` y no toca la respuesta. */
  atiende(req: IncomingMessage, res: ServerResponse, ruta: string, quien: Quien): Promise<boolean>;
}

/** ¿El guardado confirma o escribe el texto alternativo de una foto? */
function tocaAlt(cuerpo: unknown): boolean {
  const g = esquemaGuardado.safeParse(cuerpo);
  if (!g.success || g.data.accion.tipo !== 'parche') return false;
  const p = g.data.accion.parche as { op?: unknown; ruta?: unknown };
  return p.op === 'confirma-alt' || (p.op === 'texto' && typeof p.ruta === 'string' && esRutaDeAlt(p.ruta));
}

export function creaEditor(o: OpcionesEditor): EditorDeLaboratorio {
  const reloj = o.reloj ?? (() => new Date());
  const lienzos = new Map<string, Archivos>();
  const cola = colaDeRevision(o);

  /** Un render por versión: la hoja, las fuentes y las imágenes que pide el lienzo salen del mismo (RF-19). */
  async function lienzoDe(id: string, v: Version): Promise<Archivos> {
    const clave = `${id}@${v.numero}`;
    const hecho = lienzos.get(clave);
    if (hecho) return hecho;
    const a = renderiza(v.especificacion, await recursosDe(v.especificacion, o.repo, o.almacen), { marcas: true });
    lienzos.set(clave, a);
    if (lienzos.size > GUARDADOS) lienzos.delete(lienzos.keys().next().value!);
    return a;
  }

  async function sirveLienzo(res: ServerResponse, id: string, h: readonly Version[], archivo: string): Promise<void> {
    const contenido = (await lienzoDe(id, h[h.length - 1]!)).get(`sitio/${archivo}`);
    if (contenido === undefined) { responde(res, 404, { error: 'ese archivo no es del lienzo' }); return; }
    res.statusCode = 200;
    res.setHeader('content-type', TIPOS[extname(archivo)] ?? 'application/octet-stream');
    res.setHeader('cache-control', 'no-store');
    res.setHeader('x-content-type-options', 'nosniff');
    res.end(contenido);
  }

  async function guardaCambio(req: IncomingMessage, res: ServerResponse, negocio: Inquilino, id: string, h: readonly Version[], autor: string, agente?: string): Promise<Version | null> {
    const cuerpo = await leeJson(req);
    // RF-40: el texto alternativo de una foto lo confirma o lo escribe una persona que la ve; un agente, no.
    if (agente && tocaAlt(cuerpo)) { responde(res, 403, { error: 'El texto alternativo de una foto lo confirma una persona que la ve.' }); return null; }
    const g = guarda(h, negocio, cuerpo, autor, reloj().toISOString(), await contextoDe(h[h.length - 1]!.especificacion, o.repo, o.almacen));
    // RF-17: la versión de un agente lo dice.
    const r = g.ok && agente ? { ...g, version: { ...g.version, agente } } : g;
    // RF-21: el segundo que guarda sobre la misma versión no pisa al primero; recibe qué cambió para revisarlo antes.
    if (!r.ok && r.tipo === 'conflicto') { responde(res, 409, { error: r.motivo, actual: r.actual, cambios: comparaVersiones(h, r.base, r.actual) }); return null; }
    if (!r.ok) { responde(res, 422, { error: r.motivo }); return null; }
    try {
      await o.almacen.versiones(negocio.slug).agrega(id, r.version);
      cola.encola(negocio.slug, id);
      return r.version;
    } catch (e) {
      if (e instanceof ConflictoDeVersion) {
        const ahora = await o.almacen.versiones(negocio.slug).lee(id);
        responde(res, 409, { error: e.message, actual: e.actual, cambios: comparaVersiones(ahora, r.version.numero - 1, e.actual) });
        return null;
      }
      if (e instanceof ErrorAlmacen) { responde(res, 422, { error: e.message }); return null; }
      throw e;
    }
  }

  /** Guarda en la biblioteca del negocio una sección de la versión actual. La landing no cambia. */
  async function guardaEnBiblioteca(req: IncomingMessage, res: ServerResponse, negocio: Inquilino, h: readonly Version[], autor: string): Promise<boolean> {
    const p = esquemaParaGuardar.safeParse(await leeJson(req));
    if (!p.success) { responde(res, 422, { error: 'Ponle un nombre de hasta 80 caracteres a la sección.' }); return false; }
    const b = paraBiblioteca(h[h.length - 1]!.especificacion.bloques, p.data.bloque);
    if ('motivo' in b) { responde(res, 422, { error: b.motivo }); return false; }
    await o.almacen.biblioteca(negocio.slug).guarda({ nombre: p.data.nombre, bloque: b, autor, cuando: reloj().toISOString() });
    return true;
  }

  /** La última revisión guardada de esa versión. Solo cuenta la de la versión actual: editar la deja vieja. */
  const revisionDe = async (c: Caso, numero: number): Promise<Revision | null> =>
    (await o.almacen.revisiones(c.negocio.slug).lee(c.id)).filter((r) => r.version === numero).at(-1) ?? null;

  const vista = async (c: Caso, h: readonly Version[] = c.h) => {
    const revisiones = await o.almacen.revisiones(c.negocio.slug).lee(c.id);
    const actual = h[h.length - 1]!.numero;
    return vistaEditor(c.landing, h, c.negocio, {
      biblioteca: await o.almacen.biblioteca(c.negocio.slug).lista(),
      aprobaciones: await o.almacen.aprobaciones(c.negocio.slug).lee(c.id),
      revision: revisiones.filter((r) => r.version === actual).at(-1) ?? null,
      revisiones,
      comentarios: await o.almacen.comentarios(c.negocio.slug).lista(c.id),
      reescritura: o.reescritor?.lee(c.id) ?? null,
      permisos: c.acceso.permisos,
      yo: c.autor,
      revisionEnCola: cola.espera(c.id),
    });
  };

  /** RF-27: un comentario sobre una sección de la versión actual (o la página), que ven el laboratorio y el cliente. */
  async function comenta(c: Caso, req: IncomingMessage, res: ServerResponse): Promise<void> {
    const p = esquemaParaComentar.safeParse(await leeJson(req));
    if (!p.success) { responde(res, 422, { error: 'Escribe el comentario, de hasta 2000 caracteres.' }); return; }
    const v = c.h[c.h.length - 1]!;
    const b = p.data.bloque === null ? null : v.especificacion.bloques[p.data.bloque];
    if (p.data.bloque !== null && !b) { responde(res, 422, { error: 'Esa sección no está en la página.' }); return; }
    await o.almacen.comentarios(c.negocio.slug).crea(c.id, {
      numero: v.numero, bloque: p.data.bloque, seccion: b ? NOMBRES_DE_BLOQUE[b.tipo] : null, texto: p.data.texto,
      autor: c.quien.agente ? null : c.autor, agente: c.quien.agente ? (c.quien.nombre ?? c.autor) : null, cuando: reloj().toISOString(),
    });
    responde(res, 200, await vista(c));
  }

  /** RF-28: cerrar un comentario lo hace una persona; un agente recibe 403. */
  async function cierra(c: Caso, comentario: string, res: ServerResponse): Promise<void> {
    if (c.quien.agente) { responde(res, 403, { error: 'Cerrar un comentario lo hace una persona.' }); return; }
    try {
      await o.almacen.comentarios(c.negocio.slug).cierra(c.id, comentario, c.autor, reloj().toISOString());
    } catch (e) {
      if (e instanceof ErrorAlmacen && e.codigo === 'no-existe') { responde(res, 404, { error: 'Ese comentario no existe.' }); return; }
      throw e;
    }
    responde(res, 200, await vista(c));
  }

  /** Empieza la reescritura de una sección (en segundo plano) o descarta la que hay. La vista dice cómo va. */
  async function reescribe(c: Caso, req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (!o.reescritor) { responde(res, 503, { error: 'El trío no está encendido en esta máquina.' }); return; }
    const p = esquemaParaReescribir.safeParse(await leeJson(req));
    if (!p.success) { responde(res, 422, { error: 'Falta la sección que se reescribe.' }); return; }
    if ('descarta' in p.data) { o.reescritor.descarta(c.id); responde(res, 200, await vista(c)); return; }
    const v = c.h[c.h.length - 1]!;
    const b = v.especificacion.bloques[p.data.bloque];
    if (!esReescribible(b)) { responde(res, 422, { error: 'Esta sección no tiene texto que el trío escriba: la sección libre se escribe a mano.' }); return; }
    o.reescritor.pide(c.id, p.data.bloque, v.numero, v.especificacion);
    responde(res, 200, await vista(c));
  }

  async function revisa(c: Caso, res: ServerResponse): Promise<void> {
    if (!o.revisor) { responde(res, 503, { error: 'El Supervisor del editor no está encendido en esta máquina.' }); return; }
    const v = c.h[c.h.length - 1]!;
    await o.almacen.revisiones(c.negocio.slug).guarda(c.id, await o.revisor.revisa(c.id, v.numero, v.especificacion));
    responde(res, 200, await vista(c));
  }

  /**
   * Aprobar exige la versión actual, sin textos POR CONFIRMAR, y su revisión aprobada con la huella que el Supervisor
   * juzgó todavía en disco. Lo que falta del negocio (dominio, logo, video, precio) no frena: queda a la vista.
   */
  async function aprueba(c: Caso, req: IncomingMessage, res: ServerResponse): Promise<void> {
    const p = esquemaParaAprobar.safeParse(await leeJson(req));
    if (!p.success) { responde(res, 422, { error: 'Falta la versión que se aprueba.' }); return; }
    const actual = c.h[c.h.length - 1]!.numero;
    if (p.data.version !== actual) { responde(res, 409, { error: `la página cambió: tenías la versión ${p.data.version} y ya va en la ${actual}`, actual }); return; }
    const faltan = porConfirmarDe(c.h[c.h.length - 1]!.especificacion).ranuras.length;
    if (faltan) { responde(res, 422, { error: `Faltan ${faltan} texto(s) por escribir: escríbelos antes de aprobar.` }); return; }
    const r = await revisionDe(c, actual);
    if (!o.revisor || !r || r.version !== actual || !r.huella) { responde(res, 422, { error: 'Revisa esta versión antes de aprobarla.' }); return; }
    if (r.veredicto !== 'aprobado') { responde(res, 422, { error: `La revisión encontró ${r.hallazgos.length} hallazgo(s): corrígelos y revisa otra vez.` }); return; }
    if (o.revisor.huella(c.negocio.slug, c.id, actual) !== r.huella) { responde(res, 409, { error: 'el paquete cambió después de revisarse: revisa otra vez' }); return; }
    try {
      await o.almacen.aprobaciones(c.negocio.slug).aprueba(c.id, { version: actual, huella: r.huella, reglasHuella: r.reglasHuella, gates: r.gates, autor: c.autor, cuando: reloj().toISOString() });
    } catch (e) {
      if (e instanceof ConflictoDeVersion) { responde(res, 409, { error: e.message, actual: e.actual }); return; }
      throw e;
    }
    responde(res, 200, await vista(c));
  }

  async function despacha(c: Caso, req: IncomingMessage, res: ServerResponse, m: Partes): Promise<void> {
    const { archivo, sub, comentario, a, b } = m;
    const metodo = req.method ?? 'GET';
    if (a && b) {
      const comparacion = metodo === 'GET' ? comparaVersiones(c.h, Number(a), Number(b)) : null;
      if (metodo !== 'GET') responde(res, 405, { error: 'método no permitido' });
      else if (!comparacion) responde(res, 404, { error: 'Una de esas versiones no existe.' });
      else responde(res, 200, comparacion);
      return;
    }
    if (comentario) { if (metodo === 'POST') await cierra(c, comentario, res); else responde(res, 405, { error: 'método no permitido' }); return; }
    if (archivo !== undefined && metodo === 'GET') { await sirveLienzo(res, c.id, c.h, archivo); return; }
    if (archivo !== undefined || (sub && metodo !== 'POST')) { responde(res, 405, { error: 'método no permitido' }); return; }
    if (sub === 'biblioteca') { if (await guardaEnBiblioteca(req, res, c.negocio, c.h, c.autor)) responde(res, 200, await vista(c)); return; }
    if (sub === 'revision') { await revisa(c, res); return; }
    // RF-14: aprobar lo hace una persona con el permiso. Un agente recibe 403 aunque traiga permisos.
    if (sub === 'aprobacion' && c.quien.agente) { responde(res, 403, { error: 'Aprobar lo hace una persona.' }); return; }
    if (sub === 'aprobacion') { if (await exige(res, c.quien, c.negocio.slug, 'aprueba')) await aprueba(c, req, res); return; }
    if (sub === 'reescritura') { await reescribe(c, req, res); return; }
    if (sub === 'comentarios') { await comenta(c, req, res); return; }
    if (metodo === 'GET') { responde(res, 200, await vista(c)); return; }
    if (metodo !== 'POST') { responde(res, 405, { error: 'método no permitido' }); return; }
    // RF-17: la versión de un agente lleva el nombre de su credencial; el autor es la credencial misma (`agente:<id>`).
    const nueva = await guardaCambio(req, res, c.negocio, c.id, c.h, c.autor, c.quien.agente ? (c.quien.nombre ?? c.autor) : undefined);
    if (nueva) responde(res, 200, await vista(c, [...c.h, nueva]));
  }

  return {
    async atiende(req, res, ruta, quien) {
      const m = RUTA.exec(ruta);
      if (!m) return false;
      const [, slug, id, archivo, sub, comentario, a, b] = m as unknown as [string, string, string, ...(string | undefined)[]];
      const negocio = o.negocios.get(slug);
      if (!negocio) { responde(res, 404, { error: 'Esa landing no existe.' }); return true; }
      if (!(await exige(res, quien, slug, undefined, 'Esa landing no existe.'))) return true;
      const landing = await o.almacen.lee(slug, id);
      if (!landing) { responde(res, 404, { error: 'Esa landing no existe.' }); return true; }
      const caso = { negocio, landing, id, h: await o.almacen.versiones(slug).lee(id), quien, acceso: await quien.acceso(slug), autor: quien.usuario };
      await despacha(caso, req, res, { archivo, sub, comentario, a, b });
      return true;
    },
  };
}

/**
 * La cola del Supervisor (RF-20, decisión 4 del PRP-015): cada landing con un cambio guardado espera su turno, la última
 * que cambió primero, y se revisa su versión más reciente si todavía no tiene veredicto. Una a la vez: Chromium es uno.
 * Un fallo de la revisión no tumba la galería: la versión se queda sin veredicto y se puede revisar a mano.
 */
function colaDeRevision(o: OpcionesEditor) {
  const pendientes = new Map<string, string>();
  let corriendo: string | null = null;
  let turno: ReturnType<typeof setTimeout> | null = null;

  async function corre(): Promise<void> {
    turno = null;
    const id = [...pendientes.keys()].at(-1);
    if (!id || !o.revisor) return;
    const slug = pendientes.get(id)!;
    pendientes.delete(id);
    corriendo = id;
    try {
      const v = (await o.almacen.versiones(slug).lee(id)).at(-1);
      const ya = v ? (await o.almacen.revisiones(slug).lee(id)).some((r) => r.version === v.numero) : true;
      if (v && !ya) await o.almacen.revisiones(slug).guarda(id, await o.revisor.revisa(id, v.numero, v.especificacion));
    } catch { /* sin veredicto: se revisa a mano */ } finally {
      corriendo = null;
      if (pendientes.size) programa();
    }
  }

  function programa(): void {
    if (!o.revisaSola || corriendo || turno) return;
    turno = setTimeout(() => { void corre(); }, o.revisaSola.esperaMs);
    turno.unref();
  }

  return {
    encola(slug: string, id: string): void {
      if (!o.revisaSola || !o.revisor) return;
      pendientes.delete(id);
      pendientes.set(id, slug);
      if (turno) { clearTimeout(turno); turno = null; }
      programa();
    },
    espera: (id: string) => pendientes.has(id) || corriendo === id,
  };
}

interface Partes { readonly archivo?: string; readonly sub?: string; readonly comentario?: string; readonly a?: string; readonly b?: string }

interface Caso {
  readonly negocio: Inquilino;
  readonly landing: Parameters<typeof vistaEditor>[0];
  readonly id: string;
  readonly h: readonly Version[];
  readonly quien: Quien;
  readonly acceso: Acceso;
  readonly autor: string;
}
