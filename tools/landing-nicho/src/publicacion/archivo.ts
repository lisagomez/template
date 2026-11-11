/**
 * Dominios y publicaciones del laboratorio, en un archivo (`<raíz>/registro.json`): el mismo contrato que la base. Un
 * dominio es de un solo negocio y nace sin verificar; una ruta de un dominio tiene una sola publicación activa; nada se
 * borra de la historia. Un solo proceso escribe: las escrituras van en fila y cada una se renombra entera.
 */
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import {
  ErrorPublicacion, HOSTNAME, SLUG, UUID, esquemaDominio, esquemaNuevaPublicacion, esquemaPublicacion,
  type Dominio, type Dominios, type NuevaPublicacion, type Publicacion, type PuertoPublicacion,
} from './puerto.js';

const esquemaRegistro = z.strictObject({ dominios: z.array(esquemaDominio), publicaciones: z.array(esquemaPublicacion) });
type Registro = z.output<typeof esquemaRegistro>;

export function publicacionArchivo(raiz: string): PuertoPublicacion {
  const archivo = join(raiz, 'registro.json');
  let fila: Promise<unknown> = Promise.resolve();
  const enFila = <T>(f: () => T): Promise<T> => {
    const r = fila.then(f);
    fila = r.catch(() => undefined);
    return r;
  };
  const lee = (): Registro => (existsSync(archivo) ? esquemaRegistro.parse(JSON.parse(readFileSync(archivo, 'utf8'))) : { dominios: [], publicaciones: [] });
  const escribe = (r: Registro) => {
    mkdirSync(raiz, { recursive: true });
    const tmp = `${archivo}.${randomUUID()}.tmp`;
    writeFileSync(tmp, `${JSON.stringify(r, null, 2)}\n`, { flag: 'wx' });
    renameSync(tmp, archivo);
  };
  const host = (h: string) => {
    if (!HOSTNAME.test(h)) throw new ErrorPublicacion('invalida', 'el dominio no es válido');
    return h;
  };
  const negocio = (s: string) => {
    if (!SLUG.test(s)) throw new ErrorPublicacion('invalida', 'el negocio no es válido');
    return s;
  };
  const recientes = (ps: readonly Publicacion[]) => [...ps].sort((a, b) => b.cuando.localeCompare(a.cuando));

  const dominios = (inquilino: string): Dominios => ({
    lista: async () => lee().dominios.filter((d) => d.inquilino === negocio(inquilino)),
    registra: (hostname, _autor, cuando) => enFila(() => {
      const r = lee();
      const ya = r.dominios.find((d) => d.hostname === host(hostname));
      if (ya && ya.inquilino !== negocio(inquilino)) throw new ErrorPublicacion('ocupado', 'ese dominio ya es de otro negocio');
      if (ya) return ya;
      const d: Dominio = { hostname, inquilino, verificado: false, token: randomBytes(16).toString('hex'), creado: cuando, verificadoEn: null };
      escribe({ ...r, dominios: [...r.dominios, d] });
      return d;
    }),
  });

  function registra(entrada: NuevaPublicacion): Promise<Publicacion> {
    const n = esquemaNuevaPublicacion.parse(entrada);
    return enFila(() => {
      const r = lee();
      const d = r.dominios.find((x) => x.hostname === n.dominio);
      if (!d || d.inquilino !== n.inquilino) throw new ErrorPublicacion('no-existe', 'ese dominio no es de este negocio');
      if (!d.verificado) throw new ErrorPublicacion('sin-verificar', 'el dominio no está verificado');
      const activa = r.publicaciones.find((p) => p.dominio === n.dominio && p.ruta === n.ruta && !p.retiro);
      if (activa && !n.reemplaza) throw new ErrorPublicacion('ruta-ocupada', 'esa ruta ya tiene una publicación activa');
      const nueva: Publicacion = {
        id: randomUUID(), inquilino: n.inquilino, dominio: n.dominio, ruta: n.ruta, landing: n.landing, version: n.version, huella: n.huella,
        promesas: n.promesas, autor: n.autor, cuando: n.cuando, retiro: null,
      };
      const publicaciones = r.publicaciones.map((p) => (p === activa ? { ...p, retiro: { motivo: 'reemplazada' as const, autor: null, cuando: n.cuando } } : p));
      escribe({ ...r, publicaciones: [...publicaciones, nueva] });
      return nueva;
    });
  }

  return {
    dominios,
    registra,
    verifica: (hostname, cuando) => enFila(() => {
      const r = lee();
      const d = r.dominios.find((x) => x.hostname === host(hostname));
      if (!d) throw new ErrorPublicacion('no-existe', 'ese dominio no está dado de alta');
      if (d.verificado) return d;
      const v: Dominio = { ...d, verificado: true, verificadoEn: cuando };
      escribe({ ...r, dominios: r.dominios.map((x) => (x === d ? v : x)) });
      return v;
    }),
    permitido: async (hostname) => HOSTNAME.test(hostname) && lee().dominios.some((d) => d.hostname === hostname && d.verificado),
    dominio: async (hostname) => lee().dominios.find((d) => d.hostname === host(hostname)) ?? null,
    publicaciones: async (inquilino) => recientes(lee().publicaciones.filter((p) => p.inquilino === negocio(inquilino))),
    activas: async (hostname) => recientes(lee().publicaciones.filter((p) => p.dominio === host(hostname) && !p.retiro)),
    retira: (inquilino, id, autor, cuando) => enFila(() => {
      const r = lee();
      const p = r.publicaciones.find((x) => x.id === id && x.inquilino === negocio(inquilino));
      if (!UUID.test(id) || !p || p.retiro) return null;
      const retirada: Publicacion = { ...p, retiro: { motivo: 'despublicada', autor, cuando } };
      escribe({ ...r, publicaciones: r.publicaciones.map((x) => (x === p ? retirada : x)) });
      return retirada;
    }),
  };
}
