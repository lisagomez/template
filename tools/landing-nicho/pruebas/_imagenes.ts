/**
 * Imágenes de prueba hechas aquí con `sharp`, sin archivos de fuera: una foto de teléfono con su EXIF y su GPS, una
 * lisa (pesa poco), una con ruido (pesa mucho), un SVG, un HTML con nombre de foto y un JPEG cortado.
 */
import sharp from 'sharp';
import type { FabricaImagen } from '../dist/imagenes/index.js';

export const fabrica: FabricaImagen = (b, o) => sharp(b, o);

/** Un degradado: se comprime bien, como un cielo o una pared. */
function degradado(ancho: number, alto: number): Buffer {
  const b = Buffer.alloc(ancho * alto * 3);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const i = (y * ancho + x) * 3;
      b[i] = (x * 255) / ancho; b[i + 1] = (y * 255) / alto; b[i + 2] = 140;
    }
  }
  return b;
}

/**
 * Una foto «de teléfono»: JPEG con cámara y GPS en su EXIF, tomada de lado (orientación 6: se ve vertical). Guardada
 * apaisada, `ancho`×`alto`; bien orientada mide `alto`×`ancho`.
 */
export async function fotoConGps(ancho = 1600, alto = 1200): Promise<Uint8Array> {
  const conExif = await sharp(degradado(ancho, alto), { raw: { width: ancho, height: alto, channels: 3 } })
    .withExif({
      IFD0: { Make: 'Telefono de prueba', Model: 'Modelo X' },
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '19/1 25/1 4200/100', GPSLongitudeRef: 'W', GPSLongitude: '99/1 7/1 3000/100' },
    })
    .jpeg({ quality: 90 }).toBuffer();
  return new Uint8Array(await sharp(conExif).withMetadata({ orientation: 6 }).jpeg({ quality: 90 }).toBuffer());
}

/** Una foto lisa en PNG: sus variantes pesan pocos KB. */
export async function fotoLisa(ancho = 1400, alto = 900): Promise<Uint8Array> {
  return new Uint8Array(await sharp(degradado(ancho, alto), { raw: { width: ancho, height: alto, channels: 3 } }).png().toBuffer());
}

/** Ruido: lo que más pesa en WebP. Sirve para romper el presupuesto. */
export async function fotoConRuido(ancho = 1600, alto = 1200): Promise<Uint8Array> {
  return new Uint8Array(await sharp({ create: { width: ancho, height: alto, channels: 3, background: '#808080', noise: { type: 'gaussian', mean: 128, sigma: 60 } } }).jpeg({ quality: 95 }).toBuffer());
}

/** Un WebP chico, limpio o con EXIF (para la base). */
export async function webp(conExif = false): Promise<Uint8Array> {
  const s = sharp({ create: { width: 40, height: 30, channels: 3, background: '#4a7a9c' } });
  return new Uint8Array(await (conExif ? s.withExif({ IFD0: { Make: 'Telefono de prueba' } }) : s).webp({ quality: 70 }).toBuffer());
}

export const SVG = new TextEncoder().encode('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><rect width="10" height="10"/></svg>');
export const DISFRAZADO = new TextEncoder().encode('<!doctype html><html><body><script>alert(1)</script></body></html>');

/** Un JPEG con su firma y nada más que valga: la firma pasa, decodificar no. */
export const CORTADO = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, ...Array.from({ length: 200 }, (_, i) => (i * 37) % 251)]);
