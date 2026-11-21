/** Lo que comparten los tres procesos del banco: dónde están los datos y la configuración. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exigeEntorno } from '../../trio/dist/a2a/index.js';
import { cargaEscenas, cargaMotores, rutasDe } from '../dist/index.js';

export const CONFIG = process.env.BANCO_VIDEO_CONFIG ?? fileURLToPath(new URL('../config/', import.meta.url));
export const REGLAS = fileURLToPath(new URL('../reglas/', import.meta.url));
export const rutas = rutasDe(exigeEntorno('BANCO_VIDEO_RAIZ'));
export const RUTA_ESCENAS = join(CONFIG, 'escenas.json');
export const escenas = cargaEscenas(RUTA_ESCENAS);
export const motores = cargaMotores(join(CONFIG, 'motores.json'));
