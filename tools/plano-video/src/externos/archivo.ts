/**
 * La bitácora y la caché de los servicios externos en archivos del proceso que tiene las llaves:
 *
 *   <dir>/bitacora.jsonl                         una línea por pedido, con su resultado y su costo (sin contenido)
 *   <dir>/cache/<negocio>/<servicio>/<huella>    lo que devolvió el servicio, por la huella del pedido (RF-82)
 *
 * La caché va por negocio: la misma frase de dos negocios son dos pedidos y dos archivos.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { LISTA_EXTERNOS, type IdExterno } from './fichas.js';
import type { CacheExterna, LibroExterno, LineaBitacora } from './puerta.js';

const SLUG = /^[a-z0-9][a-z0-9-]{0,62}$/;
const HUELLA = /^[0-9a-f]{64}$/;

const esquemaLinea = z.object({
  cuando: z.string(), inquilino: z.string().regex(SLUG), servicio: z.enum(LISTA_EXTERNOS),
  huella: z.string().regex(HUELLA).nullable(), resultado: z.enum(['ok', 'cache', 'apagado', 'no-sale', 'tope', 'sin-llave', 'fallo']),
  costeUsd: z.number().nonnegative().nullable(), estimadoUsd: z.number().nonnegative(),
});

export function libroArchivo(dir: string): LibroExterno & { todas(): LineaBitacora[] } {
  const ruta = join(dir, 'bitacora.jsonl');
  const todas = (): LineaBitacora[] => (existsSync(ruta) ? readFileSync(ruta, 'utf8').split('\n').filter(Boolean).map((l) => esquemaLinea.parse(JSON.parse(l))) : []);
  return {
    anota(l) {
      mkdirSync(dir, { recursive: true });
      appendFileSync(ruta, `${JSON.stringify(esquemaLinea.parse(l))}\n`);
      return Promise.resolve();
    },
    lineas: (inquilino, servicio, mes) => Promise.resolve(todas().filter((l) => l.inquilino === inquilino && l.servicio === servicio && l.cuando.startsWith(mes))),
    todas,
  };
}

export function cacheArchivo(dir: string): CacheExterna {
  const ruta = (inquilino: string, servicio: IdExterno, huella: string) => {
    if (!SLUG.test(inquilino) || !HUELLA.test(huella) || !(LISTA_EXTERNOS as readonly string[]).includes(servicio)) throw new Error('pedido de caché inválido');
    return join(dir, 'cache', inquilino, servicio, huella);
  };
  return {
    lee(inquilino, servicio, huella) {
      const r = ruta(inquilino, servicio, huella);
      return Promise.resolve(existsSync(r) ? new Uint8Array(readFileSync(r)) : null);
    },
    guarda(inquilino, servicio, huella, bytes) {
      const r = ruta(inquilino, servicio, huella);
      mkdirSync(dirname(r), { recursive: true });
      writeFileSync(`${r}.parcial`, bytes);
      renameSync(`${r}.parcial`, r);
      return Promise.resolve();
    },
  };
}
