/**
 * El material de las evidencias del video: una página de Turno 25 (despachos contables, etapa «descubre») con una foto
 * del negocio (ya sin metadatos, en su variante de 960) y un logo de prueba. Lo comparten la evidencia del render y la de
 * la voz.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import type { Especificacion } from '../../landing-nicho/dist/index.js';
import { ranurasDe } from '../../landing-nicho/dist/editor/index.js';
import { preparaImagen } from '../../landing-nicho/dist/imagenes/index.js';
import { REPO, especificacion } from '../../landing-nicho/pruebas/_ayuda.ts';
import { fabrica, fotoLisa } from '../../landing-nicho/pruebas/_imagenes.ts';
import { primeraFamilia, type Material } from '../dist/index.js';

/** El material de una versión: su marca, sus textos (por ruta), una foto del negocio y el logo tal cual. */
export function materialDe(spec: Especificacion, foto: { huella: string; bytes: Uint8Array; ancho: number; alto: number }, logo: Uint8Array): Material {
  const c = spec.marca.colores;
  return {
    marca: spec.marca.nombre,
    colores: { fondo: c.fondo, superficie: c.superficie, texto: c.texto, textoSuave: c.textoSuave, acento: c.acento, sobreAcento: c.sobreAcento, inverso: c.inverso, sobreInverso: c.sobreInverso },
    tipografia: {
      titulos: primeraFamilia(spec.marca.tipografia.titulos), cuerpo: primeraFamilia(spec.marca.tipografia.cuerpo),
      fuentes: spec.marca.tipografia.archivos.map((f) => ({ familia: f.familia, peso: f.peso, bytes: new Uint8Array(readFileSync(join(REPO, f.archivo))) })),
    },
    textos: new Map(ranurasDe(spec).filter((r) => r.valor !== null).map((r) => [r.ruta, r.valor!])),
    imagenes: new Map([[foto.huella, { bytes: foto.bytes, ancho: foto.ancho, alto: foto.alto }]]),
    logo: { bytes: logo, formato: 'png' },
    accion: spec.accion.etiqueta,
  };
}

export async function turno25(): Promise<{ spec: Especificacion; m: Material; logo: Uint8Array; huellaFoto: string }> {
  const spec = await especificacion('turno-25', 'despachos-contables', 'descubre');
  const p = await preparaImagen(fabrica, await fotoLisa());
  if (!p.ok) throw new Error(p.motivo);
  const v960 = p.imagen.variantes.find((v) => v.ancho === 960)!;
  const logo = new Uint8Array(await sharp({ create: { width: 600, height: 200, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: { create: { width: 560, height: 160, channels: 4, background: { r: 230, g: 120, b: 30, alpha: 1 } } }, left: 20, top: 20 }]).png().toBuffer());
  return { spec, m: materialDe(spec, { huella: p.imagen.huella, bytes: v960.bytes, ancho: v960.ancho, alto: v960.alto }, logo), logo, huellaFoto: p.imagen.huella };
}
