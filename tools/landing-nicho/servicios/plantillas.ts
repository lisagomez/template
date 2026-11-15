/**
 * Crear una landing desde una plantilla o duplicando otra, en la galería del laboratorio. Ninguna de las dos le pide
 * nada al trío ni gasta: la plantilla es la anatomía de la etapa con los textos POR CONFIRMAR, y la copia es la versión
 * actual de otra landing del mismo negocio. Las dos empiezan su historia en la versión 1, sin aprobación, y se abren en
 * el editor. El panel las lista junto a las del trío.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import { DISENOS, type Diseno, type Especificacion, type Inquilino, type MarcaResuelta } from '../dist/index.js';
import { ETAPAS_DE_PLANTILLA, claseDeOrigen, especificacionDePlantilla, origenDeCopia, origenDePlantilla, tituloDePlantilla } from '../dist/editor/index.js';
import { ErrorAlmacen, type PuertoAlmacen } from '../dist/almacen/index.js';
import { exige, type Quien } from './quien.ts';
import { leeJson, responde } from './http.ts';

const pedido = z.uuid();
const esquemaPlantilla = z.strictObject({
  inquilino: z.string().regex(/^[a-z0-9-]{1,64}$/),
  nicho: z.string().regex(/^[a-z0-9-]{1,64}$/).nullable(),
  etapa: z.enum(ETAPAS_DE_PLANTILLA),
  diseno: z.enum(DISENOS),
  pedido,
});
const esquemaCopia = z.strictObject({ pedido });
const COPIA = /^\/api\/landings\/([a-z0-9-]{1,64})\/([0-9a-f-]{36})\/copia$/;

export interface OpcionesPlantillas {
  readonly almacen: PuertoAlmacen;
  readonly negocios: ReadonlyMap<string, Inquilino>;
  /** La marca confirmada del negocio, como la deja el Orquestador; `null` si todavía no la hay. */
  readonly marcaDe: (inquilino: string) => MarcaResuelta | null;
  readonly reloj?: () => Date;
}

/** Una landing que creó una persona, con lo que el panel necesita para su card. */
export interface LandingPropia {
  readonly inquilino: string;
  readonly id: string;
  readonly titulo: string;
  readonly origen: 'plantilla' | 'copia';
  readonly version: number;
  readonly creada: string;
  readonly especificacion: Especificacion;
  /** Si la versión actual tiene una aprobación. */
  readonly aprobada: boolean;
}

export interface Plantillas {
  /** Atiende si la ruta es suya; si no, devuelve `false` y no toca la respuesta. */
  atiende(req: IncomingMessage, res: ServerResponse, ruta: string, quien: Quien): Promise<boolean>;
  /** Las de plantilla y las copias de esos negocios, la más nueva primero. Las del trío las lista el panel por su tarea. */
  propias(negocios: readonly string[]): Promise<LandingPropia[]>;
}

export function creaPlantillas(o: OpcionesPlantillas): Plantillas {
  const reloj = o.reloj ?? (() => new Date());

  async function desdePlantilla(req: IncomingMessage, res: ServerResponse, quien: Quien): Promise<void> {
    const p = esquemaPlantilla.safeParse(await leeJson(req));
    if (!p.success) { responde(res, 422, { error: 'Elige el negocio, la página, la etapa y el diseño.' }); return; }
    const negocio = o.negocios.get(p.data.inquilino);
    if (!negocio) { responde(res, 404, { error: 'Ese negocio no está dado de alta.' }); return; }
    if (!(await exige(res, quien, negocio.slug, undefined, 'Ese negocio no está dado de alta.'))) return;
    const marca = o.marcaDe(negocio.slug);
    if (!marca) { responde(res, 409, { error: `La marca de ${negocio.nombre} no está confirmada: confírmala pidiendo una landing nueva al trío.` }); return; }
    const spec = especificacionDePlantilla({ inquilino: negocio, marca, nicho: p.data.nicho, etapa: p.data.etapa, diseno: p.data.diseno as Diseno });
    if ('motivo' in spec) { responde(res, 422, { error: spec.motivo }); return; }
    const titulo = tituloDePlantilla(negocio, p.data.nicho);
    const l = await o.almacen.crea({ inquilino: negocio.slug, titulo, origen: origenDePlantilla(p.data.pedido), especificacion: spec, autor: quien.usuario, cuando: reloj().toISOString() });
    responde(res, 201, { inquilino: l.inquilino, id: l.id, titulo: l.titulo });
  }

  /** La copia es de la versión actual y del mismo negocio: las promesas de un negocio no cruzan a otro. */
  async function duplica(req: IncomingMessage, res: ServerResponse, slug: string, id: string, quien: Quien): Promise<void> {
    const p = esquemaCopia.safeParse(await leeJson(req));
    if (!p.success) { responde(res, 422, { error: 'Falta el identificador del pedido.' }); return; }
    if (!o.negocios.has(slug)) { responde(res, 404, { error: 'Esa landing no existe.' }); return; }
    if (!(await exige(res, quien, slug, undefined, 'Esa landing no existe.'))) return;
    const original = await o.almacen.lee(slug, id);
    if (!original) { responde(res, 404, { error: 'Esa landing no existe.' }); return; }
    const h = await o.almacen.versiones(slug).lee(id);
    const actual = h[h.length - 1]!;
    const l = await o.almacen.crea({
      inquilino: slug, titulo: `Copia de ${original.titulo}`.slice(0, 200), origen: origenDeCopia(id, actual.numero, p.data.pedido),
      especificacion: actual.especificacion, autor: quien.usuario, cuando: reloj().toISOString(),
    });
    responde(res, 201, { inquilino: l.inquilino, id: l.id, titulo: l.titulo });
  }

  async function propiasDe(slug: string): Promise<LandingPropia[]> {
    const salida: LandingPropia[] = [];
    for (const l of await o.almacen.lista(slug)) {
      const origen = claseDeOrigen(l.origen);
      if (origen !== 'plantilla' && origen !== 'copia') continue;
      const h = await o.almacen.versiones(slug).lee(l.id);
      const v = h[h.length - 1]!;
      const aprobaciones = await o.almacen.aprobaciones(slug).lee(l.id);
      salida.push({ inquilino: slug, id: l.id, titulo: l.titulo, origen, version: v.numero, creada: l.creada, especificacion: v.especificacion, aprobada: aprobaciones.some((a) => a.version === v.numero) });
    }
    return salida;
  }

  return {
    async atiende(req, res, ruta, quien) {
      const copia = COPIA.exec(ruta);
      if (ruta !== '/api/landings/plantilla' && !copia) return false;
      if (req.method !== 'POST') { responde(res, 405, { error: 'método no permitido' }); return true; }
      try {
        if (copia) await duplica(req, res, copia[1]!, copia[2]!, quien);
        else await desdePlantilla(req, res, quien);
      } catch (e) {
        if (!(e instanceof ErrorAlmacen)) throw e;
        responde(res, 422, { error: e.message });
      }
      return true;
    },
    async propias(negocios) {
      return (await Promise.all(negocios.filter((n) => o.negocios.has(n)).map(propiasDe))).flat().sort((a, b) => b.creada.localeCompare(a.creada));
    },
  };
}
