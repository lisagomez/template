/**
 * Guarda una captura de pantalla sin engordar el arbol.
 *
 * El 89 % de lo que crecio el pack son PNG de Playwright, y un tercio recapturas intermedias del mismo contenido.
 * Este modulo cierra las dos fugas en la escritura:
 *   - FORMATO: WebP SIN perdida. Antes de escribir se decodifican a RGBA el origen y el WebP codificado; si los
 *     pixeles o las dimensiones difieren, LANZA. Nunca se escribe una conversion con perdida.
 *   - IDEMPOTENCIA: si el destino ya existe y sus pixeles (SHA-256 del RGBA + ancho/alto) son los mismos, NO se
 *     escribe (mtime y git quedan quietos).
 *
 * Los escritores que ya eran JPEG con perdida a proposito (`soporte-sap`) pasan `{ formato: 'jpeg' }`: se conserva
 * su formato y su calidad (el buffer que dio Playwright se escribe tal cual, sin recomprimir) y solo ganan la
 * idempotencia.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import sharp from 'sharp';

const leePixeles = async (bufferORuta) => {
  const { data, info } = await sharp(bufferORuta).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, ancho: info.width, alto: info.height };
};

const huella = ({ data, ancho, alto }) =>
  createHash('sha256').update(`${ancho}x${alto}:`).update(data).digest('hex');

/** SHA-256 del RGBA decodificado (con ancho/alto en la huella). Acepta Buffer o ruta. */
export async function sha256Pixeles(bufferORuta) {
  return huella(await leePixeles(bufferORuta));
}

const extension = (ruta) => ruta.slice(ruta.lastIndexOf('.')).toLowerCase();

function validaDestino(destino, formato) {
  const ext = extension(destino);
  if (formato === 'webp' && ext !== '.webp') {
    throw new Error(
      `guardaCaptura: el destino "${destino}" debe terminar en .webp (las capturas nuevas salen en WebP sin perdida; ` +
        `no se escriben PNG nuevos).`,
    );
  }
  if (formato === 'jpeg' && ext !== '.jpg' && ext !== '.jpeg') {
    throw new Error(`guardaCaptura: con formato jpeg el destino "${destino}" debe terminar en .jpg o .jpeg.`);
  }
}

async function codifica(origenBuf, formato, calidad) {
  if (formato === 'jpeg') {
    const esJpeg = origenBuf[0] === 0xff && origenBuf[1] === 0xd8;
    return esJpeg ? origenBuf : sharp(origenBuf).jpeg({ quality: calidad ?? 70 }).toBuffer();
  }
  // exact: sin el, libwebp descarta el RGB bajo alfa 0 y 1 de 323 PNG del arbol dejaba de ser identico.
  const webp = await sharp(origenBuf).webp({ lossless: true, exact: true }).toBuffer();
  const [a, b] = await Promise.all([leePixeles(origenBuf), leePixeles(webp)]);
  if (huella(a) !== huella(b)) {
    throw new Error('guardaCaptura: el WebP sin perdida NO coincide pixel a pixel con el origen; no se escribe.');
  }
  return webp;
}

/**
 * @param {Buffer | string} origen  bytes de `screenshot()` sin `path`, o ruta a una imagen
 * @param {string} destino          ruta de salida (.webp; .jpg/.jpeg con formato 'jpeg')
 * @param {{ formato?: 'webp' | 'jpeg', calidad?: number }} [opciones]
 * @returns {Promise<{ ruta: string, escrito: boolean, sha256Pixeles: string, bytes: number }>}
 */
export async function guardaCaptura(origen, destino, opciones = {}) {
  const formato = opciones.formato ?? 'webp';
  validaDestino(destino, formato);
  const origenBuf = typeof origen === 'string' ? await sharp(origen).toBuffer() : origen;
  const nuevo = await codifica(origenBuf, formato, opciones.calidad);
  const pixeles = await sha256Pixeles(nuevo);
  if (existsSync(destino)) {
    const previo = await sha256Pixeles(destino).catch(() => null);
    if (previo === pixeles) return { ruta: destino, escrito: false, sha256Pixeles: pixeles, bytes: nuevo.length };
  }
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, nuevo);
  return { ruta: destino, escrito: true, sha256Pixeles: pixeles, bytes: nuevo.length };
}
