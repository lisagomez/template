/**
 * Los contactos del laboratorio, en archivo: `<raíz>/<negocio>.json`, con contactos de PRUEBA (los que deja la evidencia
 * o quien prueba frente a esta máquina). El mismo contrato que la base: la recepción solo guarda y valida que la
 * versión esté aprobada; borrar deja una constancia sin datos personales; exportar y borrar quedan en la bitácora; los
 * consentimientos no se editan. Un solo proceso escribe: las escrituras van en fila y cada una se renombra entera.
 */
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import {
  ErrorContactos, SLUG, TOPE_POR_LANDING_AL_DIA, UUID, esquemaContacto, esquemaEntrada, esquemaEnvio, vencimiento,
  type Contacto, type Contactos, type EntradaBitacora, type Envio, type Recepcion,
} from './puerto.js';

export type EstadoDeVersion = 'aprobada' | 'sin-aprobar' | 'no-existe';

export interface OpcionesArchivo {
  /** Si la versión de esa landing del negocio tiene aprobación (en el laboratorio, la del almacén). */
  readonly aprobada: (inquilino: string, landing: string, version: number) => Promise<EstadoDeVersion>;
  readonly reloj?: () => Date;
}

const esquemaRegistro = esquemaContacto.omit({ inquilino: true }).extend({ clave: z.string() });
const esquemaBorrado = z.strictObject({ contacto: z.string().regex(UUID), motivo: z.enum(['peticion', 'retencion']), autor: z.string().nullable(), cuando: z.string() });
const esquemaHoja = z.strictObject({ contactos: z.array(esquemaRegistro), borrados: z.array(esquemaBorrado), bitacora: z.array(esquemaEntrada) });
type Hoja = z.output<typeof esquemaHoja>;
type Registro = Hoja['contactos'][number];

export interface ContactosDeArchivo {
  readonly recepcion: Recepcion;
  contactos(inquilino: string): Contactos;
  /** La retención: borra los contactos cuyo último envío tiene más de 12 meses. Devuelve cuántos. */
  purga(ahora: Date): Promise<number>;
}

export function contactosArchivo(raiz: string, o: OpcionesArchivo): ContactosDeArchivo {
  const reloj = o.reloj ?? (() => new Date());
  let fila: Promise<unknown> = Promise.resolve();
  const enFila = <T>(f: () => T | Promise<T>): Promise<T> => {
    const r = fila.then(f);
    fila = r.catch(() => undefined);
    return r;
  };
  const ruta = (inquilino: string) => {
    if (!SLUG.test(inquilino)) throw new ErrorContactos('invalido', 'el negocio no tiene un identificador válido');
    return join(raiz, `${inquilino}.json`);
  };
  const lee = (inquilino: string): Hoja => {
    const f = ruta(inquilino);
    return existsSync(f) ? esquemaHoja.parse(JSON.parse(readFileSync(f, 'utf8'))) : { contactos: [], borrados: [], bitacora: [] };
  };
  const escribe = (inquilino: string, h: Hoja) => {
    mkdirSync(raiz, { recursive: true });
    const tmp = `${ruta(inquilino)}.${randomUUID()}.tmp`;
    writeFileSync(tmp, `${JSON.stringify(h, null, 2)}\n`, { flag: 'wx' });
    renameSync(tmp, ruta(inquilino));
  };
  const hacia = (inquilino: string) => (r: Registro): Contacto => esquemaContacto.parse({
    id: r.id, inquilino, nombre: r.nombre, correo: r.correo, telefono: r.telefono, empresa: r.empresa, creado: r.creado, ultimoEnvio: r.ultimoEnvio, envios: r.envios,
  });
  const ordenados = (h: Hoja, inquilino: string) => [...h.contactos].sort((a, b) => b.ultimoEnvio.localeCompare(a.ultimoEnvio)).map(hacia(inquilino));

  async function recibe(entrada: Envio) {
    const e = esquemaEnvio.parse(entrada);
    const estado = await o.aprobada(e.inquilino, e.landing, e.version);
    if (estado === 'no-existe') throw new ErrorContactos('no-existe', 'la landing no existe en ese negocio');
    if (estado === 'sin-aprobar') throw new ErrorContactos('sin-permiso', 'esa versión de la landing no está aprobada');
    return enFila(() => {
      const h = lee(e.inquilino);
      const dia = e.cuando.slice(0, 10);
      const hoy = h.contactos.flatMap((c) => c.envios).filter((x) => x.landing === e.landing && x.cuando.slice(0, 10) === dia).length;
      if (hoy >= TOPE_POR_LANDING_AL_DIA) return 'tope' as const;
      const envio = { landing: e.landing, version: e.version, utm: e.utm, aviso: e.aviso, finalidad: e.finalidad, cuando: e.cuando };
      const previo = h.contactos.find((c) => c.clave === e.clave);
      const datos = Object.fromEntries(Object.entries(e.datos).map(([k, v]) => [k, v ?? previo?.[k as keyof typeof e.datos] ?? null])) as typeof e.datos;
      const nuevo: Registro = previo
        ? { ...previo, ...datos, ultimoEnvio: e.cuando, envios: [...previo.envios, envio] }
        : { id: randomUUID(), clave: e.clave, ...datos, creado: e.cuando, ultimoEnvio: e.cuando, envios: [envio] };
      escribe(e.inquilino, { ...h, contactos: [...h.contactos.filter((c) => c.id !== nuevo.id), nuevo] });
      return 'guardado' as const;
    });
  }

  const contactos = (inquilino: string): Contactos => ({
    lista: async () => ordenados(lee(inquilino), inquilino),
    exporta: (autor) => enFila(() => {
      const h = lee(inquilino);
      const lista = ordenados(h, inquilino);
      escribe(inquilino, { ...h, bitacora: [...h.bitacora, { accion: 'exporta', cuantos: lista.length, autor, cuando: reloj().toISOString() }] });
      return lista;
    }),
    borra: (id, autor) => enFila(() => {
      const h = lee(inquilino);
      if (!UUID.test(id) || !h.contactos.some((c) => c.id === id)) return false;
      const cuando = reloj().toISOString();
      escribe(inquilino, {
        contactos: h.contactos.filter((c) => c.id !== id),
        borrados: [...h.borrados, { contacto: id, motivo: 'peticion', autor, cuando }],
        bitacora: [...h.bitacora, { accion: 'borra', cuantos: 1, autor, cuando }],
      });
      return true;
    }),
    bitacora: async (): Promise<readonly EntradaBitacora[]> => [...lee(inquilino).bitacora].reverse(),
  });

  const purga = (ahora: Date) => enFila(() => {
    if (!existsSync(raiz)) return 0;
    const corte = vencimiento(ahora).toISOString();
    let total = 0;
    for (const f of readdirSync(raiz).filter((x) => x.endsWith('.json'))) {
      const inquilino = f.slice(0, -5);
      const h = lee(inquilino);
      const vencidos = h.contactos.filter((c) => c.ultimoEnvio < corte);
      if (vencidos.length === 0) continue;
      const cuando = ahora.toISOString();
      escribe(inquilino, {
        contactos: h.contactos.filter((c) => c.ultimoEnvio >= corte),
        borrados: [...h.borrados, ...vencidos.map((c) => ({ contacto: c.id, motivo: 'retencion' as const, autor: null, cuando }))],
        bitacora: [...h.bitacora, { accion: 'purga', cuantos: vencidos.length, autor: null, cuando }],
      });
      total += vencidos.length;
    }
    return total;
  });

  return { recepcion: { recibe }, contactos, purga };
}
