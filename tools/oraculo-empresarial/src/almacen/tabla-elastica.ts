/**
 * Crea una tabla SQL elástica en vivo a partir de cualquier CSV, TSV o arreglo JSON para que el Oráculo
 * pueda correr agregaciones SQL exactas (SUM, COUNT, GROUP BY) sobre cualquier archivo nuevo que el
 * cliente ponga en su carpeta. Separado de `sqlite-local.ts` para no pasar las 500 líneas por archivo.
 */
import { identificador, type AlmacenSqliteLocal } from './sqlite-local.ts';
import type { TablaElasticaMeta } from './tipos.ts';

export function crearTablaElastica(
  almacen: AlmacenSqliteLocal,
  nombreBase: string,
  origenArchivo: string,
  filas: Record<string, string | number | boolean | null>[]
): TablaElasticaMeta | null {
  if (filas.length === 0) return null;
  const slug = nombreBase
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const nombreTabla = `tabla_${slug || 'datos'}`;

  const nombresColsOriginales = Object.keys(filas[0]);
  if (nombresColsOriginales.length === 0) return null;

  const columnas = nombresColsOriginales.map((colOrig, idx) => {
    const limpio = colOrig
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const nombreCol = limpio && !/^\d/.test(limpio) ? limpio : `col_${idx + 1}`;

    let esNumero = true;
    let esEntero = true;
    let vistos = 0;
    let ejemplo = '';

    for (const f of filas.slice(0, 50)) {
      const val = f[colOrig];
      if (val === null || val === undefined || String(val).trim() === '') continue;
      const txt = String(val).trim();
      if (!ejemplo) ejemplo = txt;
      vistos++;
      const limpioNum = txt.replace(/[$,\s]/g, '');
      if (!/^-?\d+(\.\d+)?$/.test(limpioNum)) {
        esNumero = false;
        esEntero = false;
        break;
      }
      if (limpioNum.includes('.')) {
        esEntero = false;
      }
    }

    const tipoSql: 'TEXT' | 'REAL' | 'INTEGER' =
      vistos === 0 ? 'TEXT' : esEntero ? 'INTEGER' : esNumero ? 'REAL' : 'TEXT';

    return { colOrig, nombre: nombreCol, tipoSql, ejemplo };
  });

  // Asegurar nombres de columna únicos
  const usados = new Set<string>();
  for (const c of columnas) {
    let candidato = c.nombre;
    let sufijo = 2;
    while (usados.has(candidato)) {
      candidato = `${c.nombre}_${sufijo++}`;
    }
    c.nombre = candidato;
    usados.add(candidato);
  }

  const definicionCols = columnas.map((c) => `"${identificador(c.nombre)}" ${c.tipoSql}`).join(', ');
  almacen.db.exec(`DROP TABLE IF EXISTS "${identificador(nombreTabla)}";`);
  almacen.db.exec(
    `CREATE TABLE "${identificador(nombreTabla)}" (_fila_id INTEGER PRIMARY KEY AUTOINCREMENT, ${definicionCols});`
  );

  const placeholders = columnas.map(() => '?').join(', ');
  const listaCols = columnas.map((c) => `"${identificador(c.nombre)}"`).join(', ');
  const stmtInsert = almacen.db.prepare(
    `INSERT INTO "${identificador(nombreTabla)}" (${listaCols}) VALUES (${placeholders})`
  );

  almacen.db.exec('BEGIN');
  try {
    for (const f of filas) {
      const valores = columnas.map((c) => {
        const bruto = f[c.colOrig];
        if (bruto === null || bruto === undefined || String(bruto).trim() === '') return null;
        if (c.tipoSql === 'INTEGER' || c.tipoSql === 'REAL') {
          const num = Number(String(bruto).replace(/[$,\s]/g, ''));
          return Number.isFinite(num) ? num : null;
        }
        return String(bruto).trim();
      });
      stmtInsert.run(...valores);
    }
    almacen.db.exec('COMMIT');
  } catch (err) {
    almacen.db.exec('ROLLBACK');
    throw err;
  }

  const ahora = new Date().toISOString();
  const metaCols = columnas.map((c) => ({ nombre: c.nombre, tipoSql: c.tipoSql, ejemplo: c.ejemplo }));

  almacen.db
    .prepare(`
      INSERT INTO tablas_elasticas (nombre_tabla, inquilino, nombre_original, origen_archivo, columnas_json, total_filas, ingestado_en)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(nombre_tabla) DO UPDATE SET
        nombre_original = excluded.nombre_original,
        origen_archivo = excluded.origen_archivo,
        columnas_json = excluded.columnas_json,
        total_filas = excluded.total_filas,
        ingestado_en = excluded.ingestado_en
    `)
    .run(nombreTabla, almacen.inquilino, nombreBase, origenArchivo, JSON.stringify(metaCols), filas.length, ahora);

  return {
    nombreTabla,
    nombreOriginal: nombreBase,
    origenArchivo,
    columnas: metaCols,
    totalFilas: filas.length,
    ingestadoEn: ahora,
  };
}
