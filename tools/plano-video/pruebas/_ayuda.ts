/** Lo que comparten las pruebas del video: un material sintético y carpetas temporales. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Material } from '../dist/index.js';

const creadas: string[] = [];
// `node --test` corre cada archivo en su propio proceso: al salir se borra lo que creó ese archivo, pase o falle.
process.on('exit', () => { for (const d of creadas) rmSync(d, { recursive: true, force: true }); });
export const temporal = (prefijo = 'plano-video-') => { const d = mkdtempSync(join(tmpdir(), prefijo)); creadas.push(d); return d; };

export const HUELLA_FOTO = `sha256:${'a'.repeat(64)}`;
/** Bytes que no son una fuente ni una foto de verdad: el compilador no los abre, solo los copia. */
export const bytes = (n: number, semilla = 7) => Uint8Array.from({ length: n }, (_, i) => (i * 31 + semilla) % 256);
export const LOGO = bytes(300, 3);

export function material(cambios: Partial<Material> = {}): Material {
  return {
    marca: 'Marca de Prueba',
    colores: { fondo: '#ffffff', superficie: '#f4f1ea', texto: '#1b1b1b', textoSuave: '#4a4a4a', acento: '#1f3a5f', sobreAcento: '#ffffff', inverso: '#14213d', sobreInverso: '#ffffff' },
    tipografia: { titulos: 'Titular Prueba', cuerpo: 'Cuerpo Prueba', fuentes: [{ familia: 'Titular Prueba', peso: '700', bytes: bytes(64, 1) }, { familia: 'Cuerpo Prueba', peso: '400', bytes: bytes(64, 2) }] },
    textos: new Map([['bloques.0.titular', 'Tu recepción, sin filas'], ['bloques.0.bajada', 'Agenda en línea <b>para</b> tu equipo & tus pacientes'], ['seo.titulo', 'Prueba']]),
    imagenes: new Map([[HUELLA_FOTO, { bytes: bytes(500, 5), ancho: 960, alto: 640 }]]),
    logo: { bytes: LOGO, formato: 'png' },
    accion: 'Agenda una llamada',
    ...cambios,
  };
}
