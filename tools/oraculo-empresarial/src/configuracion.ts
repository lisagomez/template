/**
 * La configuración que pone el cliente, una vez: el RFC de su empresa, las etiquetas de Gmail que el Oráculo lee y su
 * calendario de vencimientos. Con ella, `ingestar-gmail` e `ingestar-agenda` corren sin argumentos.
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
import { calendarioExistente } from './ingesta/agenda.ts';
import { etiquetasPedidas } from './ingesta/gmail.ts';
import { ejecutorGog, type EjecutaGog } from './ingesta/gog.ts';

export interface Configuracion {
  rfcEmpresa?: string;
  gmail?: { etiquetas: string[] };
  agenda?: { calendario: string };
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

/** Guarda las etiquetas de recepción, tal como se llaman en Gmail, después de comprobar que existen. */
export function configurarEtiquetas(almacen: AlmacenSqliteLocal, nombres: string[], gog: EjecutaGog = ejecutorGog()): Configuracion {
  if (!nombres.length) throw new Error('Indica al menos una etiqueta de Gmail');
  return guardar(almacen, { gmail: { etiquetas: etiquetasPedidas(gog, nombres).map((e) => e.name) } });
}

export function configurarCalendario(almacen: AlmacenSqliteLocal, calendario: string, gog: EjecutaGog = ejecutorGog()): Configuracion {
  return guardar(almacen, { agenda: { calendario: calendarioExistente(gog, calendario.trim()) } });
}
