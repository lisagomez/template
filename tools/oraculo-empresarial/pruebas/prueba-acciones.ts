/**
 * Las acciones por etiqueta de Gmail (PRP-016) por la línea de comandos, contra un `gog` falso que anota cada comando.
 *   - `configurar accion` solo guarda una acción del catálogo, con una etiqueta que existe y sin operadores;
 *   - una etiqueta es de recepción o tiene acción, nunca las dos, y `ingestar-gmail` no carga una con acción;
 *   - la configuración va en modo 600 y `limpiar` no la toca.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { instalaGog, llamadas, oraculo } from './_gog-falso.ts';

const RFC = 'T25260115ABC';
const ETIQUETAS = [{ id: 'Label_1', name: 'Facturas Oráculo' }, { id: 'Label_7', name: 'DUMP' }, { id: 'Label_8', name: 'Dumps SAP' }];

function conDir<T>(trabajo: (dir: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), 'oraculo-prueba-acciones-'));
  try { return trabajo(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}
const config = (env: Record<string, string>) => (oraculo(env, 'configuracion').json() as { configuracion: Record<string, unknown> }).configuracion;

test('configurar accion: solo una acción del catálogo, con una etiqueta que existe y sin operadores, en modo 600, y limpiar no la borra', () => conDir((dir) => {
  const env = instalaGog(dir, { etiquetas: ETIQUETAS, busquedas: {}, hilos: {}, adjuntos: {} });
  const ruta = join(env.ORACULO_HOME!, 'configuracion.json');
  assert.match(oraculo(env, 'configurar', 'accion', 'x OR in:inbox', 'triage-sap').stderr, /no es un nombre de etiqueta/);
  assert.match(oraculo(env, 'configurar', 'accion', 'DUMP', 'borrar-todo').stderr, /no es una acción del catálogo \(triage-sap\)/);
  assert.equal(llamadas(env).length, 0, 'ni una etiqueta con operadores ni una acción fuera del catálogo llegan a gog');
  assert.match(oraculo(env, 'configurar', 'accion', 'Inexistente', 'triage-sap').stderr, /No existe la etiqueta «Inexistente»/);
  assert.match(oraculo(env, 'configurar', 'accion', 'DUMP').stderr, /Uso: .*accion "<etiqueta>" <accion>/);
  assert.ok(!existsSync(ruta), 'nada rechazado se guarda');

  assert.equal(oraculo(env, 'configurar', 'accion', 'dump', 'triage-sap').status, 0);
  assert.equal(oraculo(env, 'configurar', 'accion', 'Dumps SAP', 'triage-sap').status, 0, 'una etiqueta con espacio, entre comillas');
  assert.deepEqual(config(env), { acciones: { DUMP: 'triage-sap', 'Dumps SAP': 'triage-sap' } }, 'como se llama en Gmail');
  assert.equal(statSync(ruta).mode & 0o777, 0o600);
  assert.deepEqual(llamadas(env).map((a) => `${a[0]} ${a[1]} ${a[2]}`), Array(3).fill('gmail labels list'), 'solo lee las etiquetas');
  assert.equal(oraculo(env, 'limpiar').status, 0);
  assert.deepEqual(config(env), { acciones: { DUMP: 'triage-sap', 'Dumps SAP': 'triage-sap' } }, 'limpiar no toca la configuración');
}));

test('una etiqueta es de recepción o tiene acción, en las dos direcciones, e ingestar-gmail no carga una con acción', () => conDir((dir) => {
  const env = instalaGog(dir, { etiquetas: ETIQUETAS, busquedas: {}, hilos: {}, adjuntos: {} });
  assert.equal(oraculo(env, 'configurar', 'etiquetas', 'Facturas Oráculo').status, 0);
  const recepcion = oraculo(env, 'configurar', 'accion', 'facturas oráculo', 'triage-sap');
  assert.notEqual(recepcion.status, 0);
  assert.match(recepcion.stderr, /«Facturas Oráculo» es una etiqueta de recepción/);
  assert.equal(oraculo(env, 'configurar', 'accion', 'DUMP', 'triage-sap').status, 0);
  const conAccion = oraculo(env, 'configurar', 'etiquetas', 'Facturas Oráculo,dump');
  assert.notEqual(conAccion.status, 0);
  assert.match(conAccion.stderr, /«DUMP» tiene una acción/);
  assert.deepEqual(config(env), { gmail: { etiquetas: ['Facturas Oráculo'] }, acciones: { DUMP: 'triage-sap' } }, 'el rechazo no cambia nada');
  const antes = llamadas(env).length;
  const ingesta = oraculo(env, 'ingestar-gmail', 'Dump', RFC);
  assert.notEqual(ingesta.status, 0);
  assert.match(ingesta.stderr, /tiene una acción: su correo no se carga en la base/);
  assert.equal(llamadas(env).length, antes, 'se rechaza antes de llamar a gog');
}));
