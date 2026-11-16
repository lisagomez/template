/**
 * `limpiar` borra lo que se cargó, también fuera de las tablas: las copias de los documentos y los restos que SQLite
 * deja en el archivo de la base (páginas libres, el WAL, los segmentos del índice de búsqueda).
 *
 * Por qué existe: hasta la 1.0.0, `limpiar` vaciaba las tablas y dejaba en `archivos/` una copia de cada documento
 * (medido el 2026-11-16 con la demostración: quedaron 7 de 7). Se prueba por la línea de comandos, el camino que usa
 * la empresa, sobre un ORACULO_HOME temporal; y con la base abierta, el de quien lo usa como librería.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { AlmacenSqliteLocal } from '../src/almacen/sqlite-local.ts';
import { ingestarCarpetaEmpresa } from '../src/ingesta/ingestar-carpeta.ts';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const demo = join(raiz, 'demo-empresa');
/** Textos de la demostración que no pueden sobrevivir a `limpiar` en ningún archivo de la base. */
const RASTROS = ['Servicios Fantasma del Golfo', 'EFO18010169B', 'cuarentena preventiva', 'LOTE-2026-C9'];

function oraculo(home: string, ...args: string[]): { status: number | null; salida: unknown } {
  const r = spawnSync(process.execPath, [join(raiz, 'src', 'cli.ts'), ...args], {
    cwd: raiz,
    encoding: 'utf8',
    env: { ...process.env, ORACULO_HOME: home, ORACULO_DB_PATH: '', ORACULO_BLOBS_PATH: '' },
  });
  return { status: r.status, salida: r.stdout.trim() ? JSON.parse(r.stdout) : null };
}

const archivosDeLaBase = (home: string) =>
  ['empresa.sqlite', 'empresa.sqlite-wal', 'empresa.sqlite-shm'].map((f) => join(home, f)).filter(existsSync);

function rastrosEn(home: string): string[] {
  const bytes = archivosDeLaBase(home).map((f) => readFileSync(f));
  return RASTROS.filter((r) => bytes.some((b) => b.includes(Buffer.from(r, 'utf8'))));
}

test('limpiar borra las copias de los documentos y no deja rastro en la base', () => {
  const home = mkdtempSync(join(tmpdir(), 'oraculo-limpiar-'));
  try {
    assert.equal(oraculo(home, 'ingestar', demo).status, 0);
    const copias = join(home, 'archivos');
    assert.equal(readdirSync(copias).length, 7, 'la demostración deja 7 copias');
    assert.deepEqual(rastrosEn(home), RASTROS, 'antes de limpiar, la búsqueda de rastros encuentra la demostración');
    writeFileSync(join(copias, 'nota-ajena.txt'), 'no es una copia del Oráculo');

    const limpiar = oraculo(home, 'limpiar');
    assert.equal(limpiar.status, 0);
    assert.deepEqual(readdirSync(copias), ['nota-ajena.txt'], 'borra las 7 copias y nada que no sea suyo');
    assert.equal((limpiar.salida as { copiasBorradas: number }).copiasBorradas, 7);
    assert.deepEqual(rastrosEn(home), [], 'lo borrado no queda en el archivo de la base');

    const pregunta = oraculo(home, 'preguntar', '¿cuánto facturamos?').salida as { estadoBaseDatos: string };
    assert.equal(pregunta.estadoBaseDatos, 'VACIA_PENDIENTE_INGESTA');
    const otraVez = oraculo(home, 'ingestar', demo).salida as { reporteIngesta: { archivosNuevosIngestados: number } };
    assert.equal(otraVez.reporteIngesta.archivosNuevosIngestados, 7, 'tras limpiar se puede volver a cargar');
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

// Quien usa el almacén como librería lo tiene abierto al vaciarlo: ahí el WAL no se vacía solo al salir.
test('vaciarTodo con la base todavía abierta tampoco deja rastro, ni en el WAL', () => {
  const home = mkdtempSync(join(tmpdir(), 'oraculo-vaciar-'));
  const almacen = new AlmacenSqliteLocal({ rutaDb: join(home, 'empresa.sqlite'), rutaBlobs: join(home, 'archivos') });
  try {
    ingestarCarpetaEmpresa(almacen, demo);
    assert.deepEqual(rastrosEn(home), RASTROS, 'antes de vaciar, la búsqueda de rastros encuentra la demostración');
    assert.deepEqual(almacen.vaciarTodo(), { tablasBorradas: 2, copiasBorradas: 7 });
    assert.deepEqual(rastrosEn(home), [], 'con la base abierta, lo borrado no queda ni en el archivo ni en el WAL');
  } finally {
    almacen.db.close();
    rmSync(home, { recursive: true, force: true });
  }
});
