/**
 * Carpetas temporales de las pruebas que se borran solas. `node --test` corre cada archivo en su propio proceso: al
 * salir se borra lo que creó ese archivo, pase o falle. Sin esto cada validate dejaba ~70 carpetas `doc-*` en /tmp,
 * que en la máquina del laboratorio vive en la RAM.
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const creadas: string[] = [];
process.on('exit', () => { for (const d of creadas) rmSync(d, { recursive: true, force: true }); });

export function temporal(prefijo: string): string {
  const d = mkdtempSync(join(tmpdir(), prefijo));
  creadas.push(d);
  return d;
}
