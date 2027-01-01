/**
 * Pruebas del saneo de identificadores SQL (CWE-89): un nombre de tabla o columna nunca se interpola sin
 * pasar por `identificador()`, aunque venga de un CSV con nombres raros o de una fila ya guardada.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AlmacenSqliteLocal, identificador } from '../src/almacen/sqlite-local.ts';
import { consultarOraculo } from '../src/motores/oraculo.ts';

test('identificador: acepta nombres de tabla/columna seguros y rechaza cualquier otra cosa', () => {
  assert.equal(identificador('tabla_datos'), 'tabla_datos');
  assert.equal(identificador('_col1'), '_col1');
  for (const malo of ['a"; DROP TABLE x; --', 'a b', '1abc', '', "a';--", 'a-b']) {
    assert.throws(() => identificador(malo), /Identificador SQL inválido/);
  }
});

test('crearTablaElastica + vaciarTodo: columnas con comillas/`;` no rompen la sentencia ni cuelan SQL', () => {
  const almacen = new AlmacenSqliteLocal({ rutaDb: ':memory:', inquilino: 'prueba-cwe89' });
  const meta = almacen.crearTablaElastica('Reporte "raro" 69-B', 'x.csv', [
    { 'col "x"': '1', 'otra; DROP TABLE entidades; --': 'a' },
  ]);
  assert.ok(meta);
  assert.match(meta.nombreTabla, /^tabla_[a-z0-9_]+$/);

  const filas = almacen.consultarSqlSoloLectura(
    `SELECT * FROM "${identificador(meta.nombreTabla)}"`
  );
  assert.equal(filas.length, 1);

  almacen.guardarEntidad({ tipo: 'cliente', clave: 'C1', nombre: 'Cliente Uno', origenArchivo: 'x' });
  const { tablasBorradas } = almacen.vaciarTodo();
  assert.equal(tablasBorradas, 1);
  assert.equal(almacen.obtenerRadiografia().resumenGeneral.totalEntidades, 0, 'vaciarTodo no debe fallar por el DROP de la tabla elástica');
});

test('consultarOraculo: resume columnas numéricas de una tabla elástica con nombre original "raro"', () => {
  const almacen = new AlmacenSqliteLocal({ rutaDb: ':memory:', inquilino: 'prueba-cwe89' });
  almacen.guardarEntidad({ tipo: 'cliente', clave: 'C1', nombre: 'Cliente Uno', origenArchivo: 'x' });
  almacen.crearTablaElastica('Costos "raros"', 'x.csv', [
    { 'Costo $ "raro"; --': '10' },
    { 'Costo $ "raro"; --': '20' },
  ]);
  const respuesta = consultarOraculo(almacen, '¿cuánto cuesta?');
  const tabla = respuesta.tablasRelacionadas.find((t) => t.nombreTabla.startsWith('tabla_costos'));
  assert.ok(tabla);
  const [, stats] = Object.entries(tabla.resumenNumerico)[0];
  assert.equal(stats.suma, 30);
});

test('obtenerRadiografia: cuenta propuestas de El Freno pendientes sin construir SQL con texto', () => {
  const almacen = new AlmacenSqliteLocal({ rutaDb: ':memory:', inquilino: 'prueba-cwe89' });
  almacen.crearPropuestaFreno({ accion: 'registrar_evento', descripcion: 'x', datosPropuestos: {} });
  const radiografia = almacen.obtenerRadiografia();
  assert.equal(radiografia.resumenGeneral.propuestasPendientesFreno, 1);
});
