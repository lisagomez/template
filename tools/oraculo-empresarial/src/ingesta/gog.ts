/**
 * Lo común de las cargas de Google (Drive, Gmail y agenda) por el CLI `gog` (probado con la v0.48.0).
 *
 * El Oráculo no guarda credenciales de Google ni habla con su API: `gog` lleva la cuenta (`GOG_ACCOUNT`) y su llavero.
 * Cada carga baja a una carpeta temporal que se borra al terminar, pase lo que pase, y la ingiere como una carpeta
 * local: las únicas copias que quedan son las del almacén, que `limpiar` borra.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Corre `gog` con estos argumentos y devuelve su salida estándar. Se inyecta en las pruebas. */
export type EjecutaGog = (args: string[]) => string;

/** Un ID de Google que se puede pasar como argumento: sin guion inicial (se leería como opción) ni nada raro. */
export const ID_GOOGLE = /^[A-Za-z0-9_][A-Za-z0-9_@.-]*$/;

/** La ejecución real: `execFile` sin shell; el binario es `GOG_BIN` o `gog` en el PATH. Nunca lee ni imprime secretos. */
export function ejecutorGog(env: NodeJS.ProcessEnv = process.env): EjecutaGog {
  return (args) => {
    try {
      return execFileSync(env.GOG_BIN || 'gog', args, { encoding: 'utf8', env, timeout: 120_000, maxBuffer: 50 * 1024 * 1024 });
    } catch (e) {
      const salida = e as { stderr?: string; code?: string };
      if (salida.code === 'ENOENT') throw new Error('No se encontró gog: instálalo (v0.48.0) o indica su ruta en GOG_BIN.');
      throw new Error(`gog falló (${args.slice(0, 2).join(' ')}): ${String(salida.stderr ?? e).trim().slice(0, 600)}`);
    }
  };
}

/** Un nombre de Google como nombre de archivo local: sin barras, sin controles y sin punto inicial (se saltaría). */
export function nombreSeguro(nombre: string, respaldo: string): string {
  const limpio = nombre.replace(/[/\\\u0000-\u001f]/g, '_').replace(/^\.+/, '').trim().slice(0, 180);
  return limpio && limpio !== '..' ? limpio : respaldo;
}

/** Corre `trabajo` con una carpeta temporal propia y la borra al terminar, también si falla. */
export function conCarpetaTemporal<T>(trabajo: (carpeta: string) => T): T {
  const carpeta = mkdtempSync(join(tmpdir(), 'oraculo-google-'));
  try {
    return trabajo(carpeta);
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}
