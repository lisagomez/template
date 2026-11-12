/**
 * La marca de un negocio en la galería (spec 016, fase 3): sus colores con qué fondos dejan leer el texto, su escala de
 * espacios y lo que su marca no usa: lo del corpus (lo aprobó el laboratorio, no se quita aquí) y lo que agrega su ficha,
 * que edita una persona del negocio.
 *
 * Lo de la ficha llega al Supervisor por `revisorConFicha`: antes de cada revisión (en el editor y al publicar) se lee la
 * ficha y el negocio que ve el Supervisor lleva las dos listas. El trío, que corre aparte, genera con la del corpus: lo
 * que agregó la ficha lo caza la revisión del editor antes de aprobar.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import { capturaMarca, conFicha, confirma, legibilidad, preguntaDeConfirmacion, vistaPrevia, type Inquilino, type MarcaResuelta } from '../dist/index.js';
import { ErrorAlmacen, esquemaNuncaUsa, type PuertoAlmacen } from '../dist/almacen/index.js';
import { leeJson, responde } from './http.ts';
import { exige, type Quien } from './quien.ts';
import type { Revisor } from './revision.ts';

const RUTA = /^\/api\/marca\/([a-z0-9-]{1,64})$/;
const esquemaCambio = z.strictObject({ nuncaUsa: z.array(z.string()) });
const esquemaDefine = z.strictObject({ frase: z.string().trim().min(3).max(200), confirma: z.boolean().default(false) });

/** Antes de juzgar, el negocio que ve el Supervisor se pone al día con su ficha. */
export function revisorConFicha(revisor: Revisor, almacen: PuertoAlmacen, corpus: ReadonlyMap<string, Inquilino>, negocios: Map<string, Inquilino>): Revisor {
  return {
    ...revisor,
    async revisa(landing, version, spec) {
      const base = corpus.get(spec.inquilino);
      if (base) negocios.set(spec.inquilino, conFicha(base, await almacen.ficha(spec.inquilino).lee().catch(() => null)));
      return revisor.revisa(landing, version, spec);
    },
  };
}

export interface OpcionesMarca {
  readonly almacen: PuertoAlmacen;
  /** El corpus tal cual: lo que la ficha no puede quitar. */
  readonly corpus: ReadonlyMap<string, Inquilino>;
  /** Lo que usan los demás servicios: el corpus con la ficha de cada negocio. */
  readonly negocios: Map<string, Inquilino>;
  /** La marca resuelta de un negocio, o `null` si no está confirmada. */
  readonly marcaDe: (slug: string) => Inquilino['marca'];
  /** Guarda la marca confirmada del negocio (el expediente). Sin ella, aquí no se define una marca. */
  readonly guardaMarca?: (slug: string, m: MarcaResuelta) => void;
  readonly reloj?: () => Date;
}

export function creaMarca(o: OpcionesMarca) {
  const reloj = o.reloj ?? (() => new Date());

  async function vista(slug: string) {
    const base = o.corpus.get(slug)!;
    const ficha = await o.almacen.ficha(slug).lee();
    const marca = o.marcaDe(slug);
    return {
      negocio: base.nombre,
      marca: marca ? { nombre: marca.nombre, colores: marca.colores, legibilidad: legibilidad(marca), espacios: marca.espacios ?? null, tipografia: { titulos: marca.tipografia.titulos, cuerpo: marca.tipografia.cuerpo } } : null,
      nuncaUsa: { delCorpus: base.voz.nuncaUsa, deLaFicha: ficha?.nuncaUsa ?? [], autor: ficha?.autor ?? null, cuando: ficha?.cuando ?? null },
    };
  }

  /**
   * RF-8: sin marca confirmada un brief no genera, y aquí se define. Una frase («azul marino y arena») se captura sin
   * modelo y se enseña cómo quedaría; solo con `confirma` se guarda, y la confirma una persona. Una marca ya confirmada
   * no se cambia por aquí: cambiaría todas sus páginas.
   */
  async function defineMarca(res: ServerResponse, slug: string, quien: Quien, d: z.output<typeof esquemaDefine>): Promise<void> {
    if (!o.guardaMarca) { responde(res, 404, { error: 'Aquí no se define la marca.' }); return; }
    if (o.marcaDe(slug)) { responde(res, 409, { error: 'La marca de este negocio ya está confirmada: cambiarla es otro paso.' }); return; }
    if (d.confirma && quien.agente) { responde(res, 403, { error: 'Confirmar una marca lo hace una persona.' }); return; }
    const marca = capturaMarca({ frase: d.frase }, o.corpus.get(slug)!);
    if (d.confirma) o.guardaMarca(slug, confirma(marca));
    responde(res, 200, { ...(await vista(slug)), propuesta: d.confirma ? null : { ...vistaPrevia(marca), pregunta: preguntaDeConfirmacion(marca) } });
  }

  return {
    async atiende(req: IncomingMessage, res: ServerResponse, ruta: string, quien: Quien): Promise<boolean> {
      const m = RUTA.exec(ruta);
      if (!m) return false;
      const slug = m[1]!;
      if (!o.corpus.has(slug)) { responde(res, 404, { error: 'Ese negocio no existe.' }); return true; }
      if (!(await exige(res, quien, slug, undefined, 'Ese negocio no existe.'))) return true;
      if (req.method === 'POST') {
        const cuerpo = await leeJson(req);
        const define = esquemaDefine.safeParse(cuerpo);
        if (define.success) { await defineMarca(res, slug, quien, define.data); return true; }
        const c = esquemaCambio.safeParse(cuerpo);
        const lista = c.success ? esquemaNuncaUsa.safeParse(c.data.nuncaUsa.map((x) => x.trim()).filter(Boolean)) : null;
        if (!lista?.success) { responde(res, 422, { error: 'Hasta 100 palabras o frases, de 1 a 80 caracteres cada una y sin repetir.' }); return true; }
        try {
          const ficha = await o.almacen.ficha(slug).guarda(lista.data, quien.usuario, reloj().toISOString());
          o.negocios.set(slug, conFicha(o.corpus.get(slug)!, ficha));
        } catch (e) {
          if (!(e instanceof ErrorAlmacen)) throw e;
          responde(res, e.codigo === 'sin-permiso' ? 403 : 422, { error: e.message });
          return true;
        }
      } else if (req.method !== 'GET') { responde(res, 405, { error: 'Método no permitido.' }); return true; }
      responde(res, 200, await vista(slug));
      return true;
    },
  };
}
