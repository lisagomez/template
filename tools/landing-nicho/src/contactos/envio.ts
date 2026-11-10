/**
 * Leer lo que llega del formulario público (C3 T-8): internet sin sesión, todo entrada NO confiable.
 *   · Tope de 4 KB por envío y solo las llaves que la página pone: los campos que declaró el negocio, la casilla del
 *     aviso y el campo trampa. Una llave de más, repetida o desconocida se rechaza.
 *   · El campo trampa lleno es un bot: se le responde igual que a una persona y no se guarda nada.
 *   · Sin la casilla marcada no se acepta. Cada campo con su largo máximo; el correo y el teléfono con su forma.
 * El motivo de un rechazo nunca repite lo escrito.
 */
import { z } from 'zod';
import type { CAMPOS_FORMULARIO } from '../contratos.js';
import { LARGOS, UTM, type Datos, type Utm } from './puerto.js';

export type CampoFormulario = (typeof CAMPOS_FORMULARIO)[number];
export interface CampoDeclarado { readonly nombre: CampoFormulario; readonly requerido: boolean }

import { CAMPO_CASILLA, CAMPO_TRAMPA, VALOR_CASILLA } from './campos.js';

export { CAMPO_CASILLA, CAMPO_TRAMPA, VALOR_CASILLA };
export const TOPE_BYTES = 4096;

export type Lectura =
  | { readonly tipo: 'envio'; readonly datos: Datos; readonly clave: string }
  | { readonly tipo: 'trampa' }
  | { readonly tipo: 'rechazo'; readonly motivo: string };

const NOMBRE_DE: Record<CampoFormulario, string> = { nombre: 'tu nombre', correo: 'tu correo', telefono: 'tu WhatsApp o teléfono', empresa: 'tu empresa' };
const CONTROL = /[\u0000-\u001f\u007f]/;
const correo = z.email();
const TELEFONO = /^\+?[\d\s().-]{8,32}$/;

const rechazo = (motivo: string): Lectura => ({ tipo: 'rechazo', motivo });

function valor(nombre: CampoFormulario, crudo: string): string | null | Error {
  const v = crudo.replace(/\s+/g, ' ').trim();
  if (v === '') return null;
  if (v.length > LARGOS[nombre] || CONTROL.test(v)) return new Error(`Revisa ${NOMBRE_DE[nombre]}: es demasiado largo o trae caracteres que no van.`);
  if (nombre === 'correo' && !correo.safeParse(v).success) return new Error('Revisa tu correo: no tiene la forma nombre@dominio.');
  if (nombre === 'telefono') {
    const digitos = v.replace(/\D/g, '').length;
    if (!TELEFONO.test(v) || digitos < 8 || digitos > 15) return new Error('Revisa tu teléfono: van de 8 a 15 dígitos.');
  }
  return v;
}

function claveDe(d: Datos): string | null {
  if (d.correo) return `correo:${d.correo.toLowerCase()}`;
  if (d.telefono) return `telefono:${d.telefono.replace(/\D/g, '')}`;
  return null;
}

function llavesValidas(p: URLSearchParams, campos: readonly CampoDeclarado[]): boolean {
  const permitidas = new Set<string>([CAMPO_CASILLA, CAMPO_TRAMPA, ...campos.map((c) => c.nombre)]);
  const vistas = [...p.keys()];
  return vistas.every((k) => permitidas.has(k)) && new Set(vistas).size === vistas.length;
}

/** `cuerpo` es el `application/x-www-form-urlencoded` tal como llegó. */
export function leeEnvio(cuerpo: string, campos: readonly CampoDeclarado[]): Lectura {
  if (Buffer.byteLength(cuerpo, 'utf8') > TOPE_BYTES) return rechazo('El envío es demasiado grande.');
  const p = new URLSearchParams(cuerpo);
  if (!llavesValidas(p, campos)) return rechazo('El formulario llegó con campos que no son suyos.');
  if ((p.get(CAMPO_TRAMPA) ?? '') !== '') return { tipo: 'trampa' };
  if (p.get(CAMPO_CASILLA) !== VALOR_CASILLA) return rechazo('Marca la casilla del aviso de privacidad para enviar.');
  const datos: { -readonly [K in CampoFormulario]: string | null } = { nombre: null, correo: null, telefono: null, empresa: null };
  for (const c of campos) {
    const v = valor(c.nombre, p.get(c.nombre) ?? '');
    if (v instanceof Error) return rechazo(v.message);
    if (v === null && c.requerido) return rechazo(`Falta ${NOMBRE_DE[c.nombre]}.`);
    datos[c.nombre] = v;
  }
  const clave = claveDe(datos);
  if (!clave) return rechazo('Deja un correo o un teléfono para que te puedan contactar.');
  return { tipo: 'envio', datos, clave };
}

/** Los parámetros de campaña de la página desde la que se envió (el `Referer`). Lo demás de la URL no se guarda. */
export function utmDe(referer: string | undefined): Utm {
  if (!referer) return {};
  let u: URL;
  try {
    u = new URL(referer);
  } catch {
    return {};
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return {};
  const utm: Utm = {};
  for (const k of UTM) {
    const v = u.searchParams.get(k)?.trim();
    if (v && v.length <= 200 && !CONTROL.test(v)) utm[k] = v;
  }
  return utm;
}
