/**
 * Las imágenes de cada negocio en la galería (spec 016, fase 5): subir, listar y servir una variante.
 *
 * - Subir es de una persona miembro del negocio (un agente recibe 403) y trae su declaración en `x-plano-personas`:
 *   `ninguna` (no se reconoce a nadie) o `con-permiso` (tiene el permiso de quien sale para páginas y videos de ese
 *   negocio). Sin ella, 422 antes de leer el archivo (RF-70, decisión del laboratorio del 2026-11-12).
 * - El cuerpo son los bytes del archivo, hasta 15 MB. Lo que no es JPEG, PNG o WebP por su firma, o no se deja leer,
 *   se rechaza sin guardarse (RF-39). Lo que se guarda son las variantes WebP sin metadatos (RF-38); el original no.
 * - Lo de otro negocio responde 404, como en el resto de la galería (RF-37).
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import sharp from 'sharp';
import { MAXIMO_SUBIDA, preparaImagen, type FabricaImagen } from '../dist/imagenes/index.js';
import { ErrorAlmacen, PERSONAS_EN_IMAGEN, type PersonasEnImagen, type PuertoAlmacen } from '../dist/almacen/index.js';
import { responde } from './http.ts';
import { exige, type Quien } from './quien.ts';

const RUTA = /^\/api\/imagenes\/([a-z0-9-]{1,64})(?:\/([0-9a-f]{64})\/(\d{2,4}))?$/;
export const CABECERA_PERSONAS = 'x-plano-personas';
const fabricaSharp: FabricaImagen = (b, o) => sharp(b, o);

/** El cuerpo crudo, o `null` si pasa del tope. */
async function leeBytes(req: IncomingMessage, tope: number): Promise<Uint8Array | null> {
  const partes: Buffer[] = [];
  let largo = 0;
  for await (const p of req) {
    largo += (p as Buffer).length;
    if (largo > tope) return null;
    partes.push(p as Buffer);
  }
  return new Uint8Array(Buffer.concat(partes));
}

export interface OpcionesImagenes {
  readonly almacen: PuertoAlmacen;
  /** ¿Existe ese negocio en la galería? */
  readonly existe: (slug: string) => boolean;
  readonly reloj?: () => Date;
  /** `sharp` por defecto; las pruebas lo pueden cambiar. */
  readonly sharp?: FabricaImagen;
}

export function creaImagenes(o: OpcionesImagenes) {
  const reloj = o.reloj ?? (() => new Date());

  async function sirve(res: ServerResponse, slug: string, hex: string, ancho: number): Promise<void> {
    const b = await o.almacen.imagenes(slug).bytes(`sha256:${hex}`, ancho);
    if (!b) { responde(res, 404, { error: 'Esa imagen no existe.' }); return; }
    res.statusCode = 200;
    res.setHeader('content-type', 'image/webp');
    res.setHeader('cache-control', 'private, max-age=31536000, immutable');
    res.setHeader('x-content-type-options', 'nosniff');
    res.end(b);
  }

  async function sube(req: IncomingMessage, res: ServerResponse, slug: string, quien: Quien): Promise<void> {
    if (quien.agente) { responde(res, 403, { error: 'Subir una foto, y declarar el permiso de quien sale en ella, lo hace una persona.' }); return; }
    const personas = req.headers[CABECERA_PERSONAS];
    if (typeof personas !== 'string' || !(PERSONAS_EN_IMAGEN as readonly string[]).includes(personas)) {
      responde(res, 422, { error: 'Antes de subirla, di si en la foto se reconoce a alguien y, si es así, que tienes su permiso para usarla en páginas y videos de este negocio.' });
      return;
    }
    const bytes = await leeBytes(req, MAXIMO_SUBIDA);
    if (!bytes) { responde(res, 413, { error: 'La foto pesa más de 15 MB.' }); return; }
    const p = await preparaImagen(o.sharp ?? fabricaSharp, bytes);
    if (!p.ok) { responde(res, 422, { error: `La foto no se subió: ${p.motivo}.` }); return; }
    const { huella, formato, ancho, alto, variantes } = p.imagen;
    try {
      const imagen = await o.almacen.imagenes(slug).sube({ huella, formato, ancho, alto, personas: personas as PersonasEnImagen, variantes }, quien.usuario, reloj().toISOString());
      responde(res, 201, { imagen });
    } catch (e) {
      if (!(e instanceof ErrorAlmacen)) throw e;
      responde(res, e.codigo === 'sin-permiso' ? 403 : 422, { error: e.message });
    }
  }

  return {
    async atiende(req: IncomingMessage, res: ServerResponse, ruta: string, quien: Quien): Promise<boolean> {
      const m = RUTA.exec(ruta);
      if (!m) return false;
      const slug = m[1]!;
      if (!o.existe(slug)) { responde(res, 404, { error: 'Ese negocio no existe.' }); return true; }
      if (!(await exige(res, quien, slug, undefined, 'Ese negocio no existe.'))) return true;
      if (m[2]) {
        if (req.method !== 'GET') { responde(res, 405, { error: 'Método no permitido.' }); return true; }
        await sirve(res, slug, m[2], Number(m[3]));
        return true;
      }
      if (req.method === 'GET') { responde(res, 200, { imagenes: await o.almacen.imagenes(slug).lista() }); return true; }
      if (req.method !== 'POST') { responde(res, 405, { error: 'Método no permitido.' }); return true; }
      await sube(req, res, slug, quien);
      return true;
    },
  };
}
