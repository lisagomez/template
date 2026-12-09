/**
 * La base del análisis de anuncios en disco (`GROWTH_NOVA_HOME/base`), abierta por un solo proceso a la vez. PGlite no
 * coordina dos procesos sobre la misma carpeta: el segundo la corrompe. Por eso se toma un candado al lado (`base.lock`,
 * con el pid) y se suelta al cerrar; un candado de un proceso que ya no existe se recupera.
 */
import { closeSync, existsSync, openSync, readFileSync, rmSync, writeSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { AlmacenDeAnuncios, aplicaMigracion } from './almacen.js';
import { AlmacenDeConexiones } from './conexiones.js';

export interface BaseAbierta {
  readonly almacen: AlmacenDeAnuncios;
  /** Las conexiones con Meta (PRP-026): solo el rol del laboratorio las ve. */
  readonly conexiones: AlmacenDeConexiones;
  cierra(): Promise<void>;
}

const vivo = (pid: number): boolean => { try { process.kill(pid, 0); return true; } catch { return false; } };

function tomaCandado(ruta: string): void {
  for (let intento = 0; intento < 2; intento++) {
    try {
      const fd = openSync(ruta, 'wx', 0o600);
      writeSync(fd, String(process.pid));
      closeSync(fd);
      return;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
      const pid = Number(readFileSync(ruta, 'utf8'));
      if (Number.isInteger(pid) && pid > 0 && vivo(pid)) throw new Error(`la base ya está abierta (pid ${pid}): un solo proceso a la vez`);
      rmSync(ruta, { force: true }); // de un proceso que ya no existe
    }
  }
  throw new Error('no se pudo tomar el candado de la base');
}

/** Abre (o crea) la base en `dir`, aplica la migración y toma el candado. */
export async function abreBase(dir: string): Promise<BaseAbierta> {
  const candado = join(dirname(dir), 'base.lock');
  tomaCandado(candado);
  try {
    const db = new PGlite(dir);
    await aplicaMigracion(db);
    return {
      almacen: new AlmacenDeAnuncios(db, dir),
      conexiones: new AlmacenDeConexiones(db),
      cierra: async () => { try { await db.close(); } finally { if (existsSync(candado)) rmSync(candado, { force: true }); } },
    };
  } catch (e) {
    rmSync(candado, { force: true });
    throw e;
  }
}

/**
 * Una base en memoria, sin carpeta ni candado: la de la vista del laboratorio (PRP-025, fase 7), que nunca abre la del
 * CLI y solo guarda clínicas sintéticas. Se pierde con el proceso, y está bien: no hay nada de un cliente en ella.
 */
export async function abreBaseEnMemoria(): Promise<BaseAbierta> {
  const db = new PGlite();
  await aplicaMigracion(db);
  return { almacen: new AlmacenDeAnuncios(db), conexiones: new AlmacenDeConexiones(db), cierra: () => db.close() };
}
