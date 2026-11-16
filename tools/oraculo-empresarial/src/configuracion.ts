/**
 * La configuración que pone el cliente, una vez: el RFC de su empresa, las etiquetas de Gmail que el Oráculo lee, su
 * calendario de vencimientos y las acciones por etiqueta (PRP-016). Con ella, `ingestar-gmail`, `ingestar-agenda` y
 * `atender` corren sin argumentos.
 *
 * Una etiqueta es de recepción (su correo se carga entero en la base) o tiene una acción (de su correo solo sale lo que
 * la acción deja salir), nunca las dos: si no, `ingestar-gmail` cargaría entero el correo de un dump. Se rechaza en las
 * dos direcciones.
 *
 * Que el correo llegue etiquetado lo decide el cliente en su Gmail, con sus filtros: el Oráculo no los crea (no tiene
 * permiso de ajustes, a propósito). Aquí solo se guarda qué etiquetas son las de recepción, y se comprueba contra
 * Gmail que existen: una que no existe, o con operadores de búsqueda, no se guarda.
 *
 * Vive junto a la base (`configuracion.json`, modo 600) y `limpiar` no la toca: borra lo cargado, no lo que el cliente
 * decidió.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { AlmacenSqliteLocal } from './almacen/sqlite-local.ts';
import { esAccion, ACCIONES, type Accion } from './acciones/catalogo.ts';
import { calendarioExistente } from './ingesta/agenda.ts';
import { etiquetasPedidas } from './ingesta/gmail.ts';
import { ejecutorGog, type EjecutaGog } from './ingesta/gog.ts';

export interface Configuracion {
  rfcEmpresa?: string;
  gmail?: { etiquetas: string[] };
  agenda?: { calendario: string };
  /** Etiqueta de Gmail (como se llama en Gmail) → su acción. */
  acciones?: Record<string, Accion>;
}

/** Laxo a propósito: 12 o 13 caracteres, letras (con Ñ y &) y números. La forma exacta del SAT no se valida aquí. */
const RFC = /^[A-ZÑ&0-9]{12,13}$/;

export function rutaConfiguracion(almacen: AlmacenSqliteLocal): string {
  if (almacen.rutaDb === ':memory:') throw new Error('Una base en memoria no guarda configuración');
  return join(dirname(almacen.rutaDb), 'configuracion.json');
}

export function leerConfiguracion(almacen: AlmacenSqliteLocal): Configuracion {
  if (almacen.rutaDb === ':memory:') return {};
  const ruta = rutaConfiguracion(almacen);
  return existsSync(ruta) ? (JSON.parse(readFileSync(ruta, 'utf8')) as Configuracion) : {};
}

function guardar(almacen: AlmacenSqliteLocal, cambio: Configuracion): Configuracion {
  const nueva = { ...leerConfiguracion(almacen), ...cambio };
  const ruta = rutaConfiguracion(almacen);
  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta, `${JSON.stringify(nueva, null, 2)}\n`, { mode: 0o600 });
  return nueva;
}

export function configurarRfc(almacen: AlmacenSqliteLocal, rfc: string): Configuracion {
  const valor = rfc.trim().toUpperCase();
  if (!RFC.test(valor)) throw new Error(`«${rfc}» no parece un RFC (12 o 13 letras y números)`);
  return guardar(almacen, { rfcEmpresa: valor });
}

const mismo = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Las etiquetas de `nombres` que ya tienen una acción, como las escribió quien las pide. */
export function conAccion(config: Configuracion, nombres: string[]): string[] {
  const conUna = Object.keys(config.acciones ?? {});
  return nombres.filter((n) => conUna.some((e) => mismo(e, n)));
}
const RECEPCION_Y_ACCION = 'una etiqueta es de recepción (su correo se carga entero en la base) o tiene una acción, no las dos';

/** Guarda las etiquetas de recepción, tal como se llaman en Gmail, después de comprobar que existen. */
export function configurarEtiquetas(almacen: AlmacenSqliteLocal, nombres: string[], gog: EjecutaGog = ejecutorGog()): Configuracion {
  if (!nombres.length) throw new Error('Indica al menos una etiqueta de Gmail');
  const etiquetas = etiquetasPedidas(gog, nombres).map((e) => e.name);
  const choque = conAccion(leerConfiguracion(almacen), etiquetas);
  if (choque.length) throw new Error(`«${choque.join('», «')}» tiene una acción: ${RECEPCION_Y_ACCION}`);
  return guardar(almacen, { gmail: { etiquetas } });
}

/** Guarda la acción de una etiqueta: del catálogo, con la etiqueta comprobada en Gmail y que no sea de recepción. */
export function configurarAccion(almacen: AlmacenSqliteLocal, etiqueta: string, accion: string, gog: EjecutaGog = ejecutorGog()): Configuracion {
  if (!esAccion(accion)) throw new Error(`«${accion}» no es una acción del catálogo (${Object.keys(ACCIONES).join(', ')})`);
  const nombre = etiquetasPedidas(gog, [etiqueta.trim()])[0]!.name;
  const config = leerConfiguracion(almacen);
  if ((config.gmail?.etiquetas ?? []).some((r) => mismo(r, nombre))) throw new Error(`«${nombre}» es una etiqueta de recepción: ${RECEPCION_Y_ACCION}`);
  const otras = Object.fromEntries(Object.entries(config.acciones ?? {}).filter(([n]) => !mismo(n, nombre)));
  return guardar(almacen, { acciones: { ...otras, [nombre]: accion } });
}

export function configurarCalendario(almacen: AlmacenSqliteLocal, calendario: string, gog: EjecutaGog = ejecutorGog()): Configuracion {
  return guardar(almacen, { agenda: { calendario: calendarioExistente(gog, calendario.trim()) } });
}
