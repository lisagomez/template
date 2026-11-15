/**
 * Lo que se decide con los BYTES de un archivo subido, sin decodificarlo (spec 016, RF-39). Es la idea de
 * `tools/etiquetas-gs1/src/fotos.ts`:
 *
 * - qué es: JPEG, PNG o WebP por su firma, diga lo que diga su nombre o su tipo. Un SVG no es una foto: es un documento
 *   que puede llevar scripts, y servirlo como imagen es una puerta a XSS. Lo que no tenga firma de imagen se rechaza.
 * - qué metadatos trae: EXIF (y dentro, el puntero al GPS) y XMP, en JPEG, PNG y WebP. Es la prueba de que la limpieza
 *   los quitó (RF-38): lo que se guarda y se publica no los trae.
 */

export const FORMATOS = ['jpeg', 'png', 'webp'] as const;
export type Formato = (typeof FORMATOS)[number];

/** Lo más que se acepta subir: una foto de teléfono cabe de sobra. */
export const MAXIMO_SUBIDA = 15 * 1024 * 1024;

const ascii = (b: Uint8Array, i: number, f: number) => String.fromCharCode(...b.subarray(i, Math.min(f, b.length)));
const FIRMA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** El formato por la firma de los primeros bytes; `undefined` si no es uno de los tres. */
export function formatoDe(b: Uint8Array): Formato | undefined {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b.length >= 8 && FIRMA_PNG.every((x, i) => b[i] === x)) return 'png';
  if (b.length >= 12 && ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') return 'webp';
  return undefined;
}

/** Por qué no se acepta, en lenguaje llano; `undefined` si es una imagen de un formato admitido. */
export function rechazoDe(b: Uint8Array, maximo = MAXIMO_SUBIDA): string | undefined {
  if (b.length === 0) return 'llegó vacía';
  if (b.length > maximo) return `pesa ${(b.length / 1_048_576).toFixed(1)} MB y el máximo es ${Math.round(maximo / 1_048_576)} MB`;
  const cabeza = ascii(b, 0, 512).replace(/^﻿/, '').trimStart().toLowerCase();
  if (cabeza.includes('<svg')) return 'es un SVG: un SVG no es una foto (puede llevar scripts) y no se acepta';
  if (cabeza.startsWith('<')) return 'es un documento (HTML o XML), no una foto';
  if (!formatoDe(b)) return 'no es una foto JPEG, PNG ni WebP';
  return undefined;
}

export interface Metadatos { readonly exif: boolean; readonly gps: boolean; readonly xmp: boolean }

const NINGUNO: Metadatos = { exif: false, gps: false, xmp: false };

/** ¿Hay, dentro de un bloque EXIF, el puntero al GPS (etiqueta 0x8825, en cualquier orden de bytes)? */
function conGps(exif: Uint8Array): boolean {
  for (let i = 0; i + 1 < exif.length; i++) {
    if ((exif[i] === 0x88 && exif[i + 1] === 0x25) || (exif[i] === 0x25 && exif[i + 1] === 0x88)) return true;
  }
  return false;
}

/** Los segmentos de un JPEG hasta el inicio de la imagen (SOS): marcador y contenido. */
function segmentosJpeg(b: Uint8Array): { marcador: number; datos: Uint8Array }[] {
  const s: { marcador: number; datos: Uint8Array }[] = [];
  let i = 2;
  while (i + 4 <= b.length && b[i] === 0xff) {
    const marcador = b[i + 1]!;
    if (marcador === 0xda || marcador === 0xd9) break;
    const largo = (b[i + 2]! << 8) | b[i + 3]!;
    s.push({ marcador, datos: b.subarray(i + 4, i + 2 + largo) });
    i += 2 + largo;
  }
  return s;
}

function deJpeg(b: Uint8Array): Metadatos {
  const app1 = segmentosJpeg(b).filter((x) => x.marcador === 0xe1);
  const exif = app1.filter((x) => ascii(x.datos, 0, 6) === 'Exif\0\0');
  return { exif: exif.length > 0, gps: exif.some((x) => conGps(x.datos)), xmp: app1.some((x) => ascii(x.datos, 0, 28) === 'http://ns.adobe.com/xap/1.0/') };
}

/** Los trozos de un PNG o de un WebP: nombre de cuatro letras y contenido. */
function trozos(b: Uint8Array, formato: 'png' | 'webp'): { nombre: string; datos: Uint8Array }[] {
  const t: { nombre: string; datos: Uint8Array }[] = [];
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let i = formato === 'png' ? 8 : 12;
  while (i + 8 <= b.length) {
    const largo = formato === 'png' ? v.getUint32(i) : v.getUint32(i + 4, true);
    const nombre = formato === 'png' ? ascii(b, i + 4, i + 8) : ascii(b, i, i + 4);
    t.push({ nombre, datos: b.subarray(i + 8, i + 8 + largo) });
    i += 8 + largo + (formato === 'png' ? 4 : largo % 2);
  }
  return t;
}

function dePng(b: Uint8Array): Metadatos {
  const t = trozos(b, 'png');
  const exif = t.filter((x) => x.nombre === 'eXIf');
  const xmp = t.some((x) => (x.nombre === 'iTXt' || x.nombre === 'tEXt') && ascii(x.datos, 0, 17) === 'XML:com.adobe.xmp');
  return { exif: exif.length > 0, gps: exif.some((x) => conGps(x.datos)), xmp };
}

function deWebp(b: Uint8Array): Metadatos {
  const t = trozos(b, 'webp');
  const exif = t.filter((x) => x.nombre === 'EXIF');
  return { exif: exif.length > 0, gps: exif.some((x) => conGps(x.datos)), xmp: t.some((x) => x.nombre === 'XMP ') };
}

/** Los metadatos que trae una imagen. Lo que no es una de las tres no trae nada que leer aquí. */
export function metadatosDe(b: Uint8Array): Metadatos {
  switch (formatoDe(b)) {
    case 'jpeg': return deJpeg(b);
    case 'png': return dePng(b);
    case 'webp': return deWebp(b);
    default: return NINGUNO;
  }
}
