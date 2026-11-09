/**
 * Las rutas del editor visual en la galería del laboratorio: abrir una landing, guardar un cambio y servir el lienzo.
 * El lienzo es el mismo render del paquete con las marcas de bloque (`{ marcas: true }`), servido como archivos para que
 * su hoja de estilo y sus fuentes carguen por la CSP del propio paquete (`'self'`): no hay un segundo render.
 *
 * En el laboratorio no hay sesión: quien edita es la persona frente a esta máquina, y así queda como autor.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname } from 'node:path';
import { leeRecursos, renderiza, type Archivos, type Inquilino } from '../dist/index.js';
import { z } from 'zod';
import { ConflictoDeVersion, guarda, paraBiblioteca, vistaEditor, type Version } from '../dist/editor/index.js';
import { ErrorAlmacen, type PuertoAlmacen } from '../dist/almacen/index.js';
import { leeJson, responde } from './http.ts';

export const AUTOR_LABORATORIO = 'el laboratorio';

const TIPOS: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};
const RUTA = /^\/api\/landings\/([a-z0-9-]{1,64})\/([0-9a-f-]{36})(?:\/lienzo\/(.+)|\/(biblioteca))?$/;
const esquemaParaGuardar = z.strictObject({ bloque: z.number().int().min(0).max(99), nombre: z.string().trim().min(1).max(80) });
const GUARDADOS = 16;

export interface OpcionesEditor {
  readonly almacen: PuertoAlmacen;
  readonly negocios: ReadonlyMap<string, Inquilino>;
  readonly repo: string;
  readonly reloj?: () => Date;
}

export interface EditorDeLaboratorio {
  /** Atiende si la ruta es suya; si no, devuelve `false` y no toca la respuesta. */
  atiende(req: IncomingMessage, res: ServerResponse, ruta: string): Promise<boolean>;
}

export function creaEditor(o: OpcionesEditor): EditorDeLaboratorio {
  const reloj = o.reloj ?? (() => new Date());
  const lienzos = new Map<string, Archivos>();

  /** Un render por versión: la hoja y las fuentes que pide el lienzo salen del mismo. */
  function lienzoDe(id: string, v: Version): Archivos {
    const clave = `${id}@${v.numero}`;
    const hecho = lienzos.get(clave);
    if (hecho) return hecho;
    const a = renderiza(v.especificacion, leeRecursos(v.especificacion, o.repo), { marcas: true });
    lienzos.set(clave, a);
    if (lienzos.size > GUARDADOS) lienzos.delete(lienzos.keys().next().value!);
    return a;
  }

  async function sirveLienzo(res: ServerResponse, id: string, h: readonly Version[], archivo: string): Promise<void> {
    const contenido = lienzoDe(id, h[h.length - 1]!).get(`sitio/${archivo}`);
    if (contenido === undefined) { responde(res, 404, { error: 'ese archivo no es del lienzo' }); return; }
    res.statusCode = 200;
    res.setHeader('content-type', TIPOS[extname(archivo)] ?? 'application/octet-stream');
    res.setHeader('cache-control', 'no-store');
    res.setHeader('x-content-type-options', 'nosniff');
    res.end(contenido);
  }

  async function guardaCambio(req: IncomingMessage, res: ServerResponse, negocio: Inquilino, id: string, h: readonly Version[]): Promise<Version | null> {
    const r = guarda(h, negocio, await leeJson(req), AUTOR_LABORATORIO, reloj().toISOString());
    if (!r.ok) {
      responde(res, r.tipo === 'conflicto' ? 409 : 422, r.tipo === 'conflicto' ? { error: r.motivo, actual: r.actual } : { error: r.motivo });
      return null;
    }
    try {
      await o.almacen.versiones(negocio.slug).agrega(id, r.version);
      return r.version;
    } catch (e) {
      if (e instanceof ConflictoDeVersion) { responde(res, 409, { error: e.message, actual: e.actual }); return null; }
      if (e instanceof ErrorAlmacen) { responde(res, 422, { error: e.message }); return null; }
      throw e;
    }
  }

  /** Guarda en la biblioteca del negocio una sección de la versión actual. La landing no cambia. */
  async function guardaEnBiblioteca(req: IncomingMessage, res: ServerResponse, negocio: Inquilino, h: readonly Version[]): Promise<boolean> {
    const p = esquemaParaGuardar.safeParse(await leeJson(req));
    if (!p.success) { responde(res, 422, { error: 'Ponle un nombre de hasta 80 caracteres a la sección.' }); return false; }
    const b = paraBiblioteca(h[h.length - 1]!.especificacion.bloques, p.data.bloque);
    if ('motivo' in b) { responde(res, 422, { error: b.motivo }); return false; }
    await o.almacen.biblioteca(negocio.slug).guarda({ nombre: p.data.nombre, bloque: b, autor: AUTOR_LABORATORIO, cuando: reloj().toISOString() });
    return true;
  }

  const vista = async (landing: Parameters<typeof vistaEditor>[0], h: readonly Version[], negocio: Inquilino) =>
    vistaEditor(landing, h, negocio, await o.almacen.biblioteca(negocio.slug).lista());

  return {
    async atiende(req, res, ruta) {
      const m = RUTA.exec(ruta);
      if (!m) return false;
      const [, slug, id, archivo, biblioteca] = m as unknown as [string, string, string, string | undefined, string | undefined];
      const negocio = o.negocios.get(slug);
      const landing = negocio ? await o.almacen.lee(slug, id) : null;
      if (!negocio || !landing) { responde(res, 404, { error: 'Esa landing no existe.' }); return true; }
      const h = await o.almacen.versiones(slug).lee(id);
      if (archivo !== undefined && req.method === 'GET') { await sirveLienzo(res, id, h, archivo); return true; }
      if (biblioteca && req.method === 'POST') {
        if (await guardaEnBiblioteca(req, res, negocio, h)) responde(res, 200, await vista(landing, h, negocio));
        return true;
      }
      if (archivo === undefined && !biblioteca && req.method === 'GET') { responde(res, 200, await vista(landing, h, negocio)); return true; }
      if (archivo === undefined && !biblioteca && req.method === 'POST') {
        const nueva = await guardaCambio(req, res, negocio, id, h);
        if (nueva) responde(res, 200, await vista(landing, [...h, nueva], negocio));
        return true;
      }
      responde(res, 405, { error: 'método no permitido' });
      return true;
    },
  };
}
