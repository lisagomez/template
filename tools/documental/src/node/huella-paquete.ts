/** Huella del paquete desde el disco: si cambió un byte de un archivo del manifiesto, la huella cambia y la aprobación cae. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { huella, huellaDeArchivo } from './archivos.js';

export async function huellaActualDelPaquete(carpeta: string): Promise<string> {
  const manifiesto = await readFile(join(/*turbopackIgnore: true*/ carpeta, 'manifiesto.json'), 'utf8');
  const m = JSON.parse(manifiesto) as { archivos: Array<{ ruta: string; huella: string }> };
  for (const a of m.archivos) if ((await huellaDeArchivo(join(/*turbopackIgnore: true*/ carpeta, a.ruta))) !== a.huella) return huella(`alterado:${a.ruta}`);
  return huella(manifiesto);
}
