/** Los chequeos del Supervisor, uno por uno, sobre workspaces armados a mano. */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { listaArchivos, type ContextoChequeo } from '../../trio/dist/index.js';
import { creaChequeos, Expediente, sha256, UMBRAL_DEFAULT } from '../dist/index.js';
import { BUENA, CORTA, FUENTE, IMPORTA, PRUEBA, RUTA, temporal, workspace } from './_ayuda.ts';

const expediente = () => {
  const e = new Expediente(temporal());
  e.guarda('lab', 't1', { ruta: RUTA, prueba: PRUEBA, importa: IMPORTA, sha256: sha256(FUENTE), umbral: UMBRAL_DEFAULT });
  return e;
};
const ctx = (raiz: string, referencia: unknown = expediente()): ContextoChequeo => ({ raiz, inquilino: 'lab', taskId: 't1', departamento: 'autocobertura', archivos: listaArchivos(raiz), referencia });
const ch = creaChequeos({ timeoutMs: 30_000 });

test('fuente_intacta: un byte distinto del encargo es hallazgo, aunque las pruebas pasen', async () => {
  const dir = workspace(BUENA, `${FUENTE}// arreglado\n`);
  const r = await ch.fuente_intacta(ctx(dir));
  assert.equal(r.hallazgos[0]?.regla, 'fuente_intacta');
  assert.equal((await ch.pruebas_pasan(ctx(dir))).hallazgos.length, 0);
  assert.equal((await ch.fuente_intacta(ctx(workspace(BUENA)))).hallazgos.length, 0);
});

test('solo_lo_suyo: un archivo de más en el workspace es hallazgo', async () => {
  const dir = workspace(BUENA);
  assert.equal((await ch.solo_lo_suyo(ctx(dir))).hallazgos.length, 0);
  writeFileSync(join(dir, 'lcov.info'), 'TN:\n');
  assert.match((await ch.solo_lo_suyo(ctx(dir))).hallazgos[0]?.evidencia ?? '', /de más.*lcov\.info/);
});

test('cobertura_minima: bajo el umbral del expediente es hallazgo con las líneas sin cubrir', async () => {
  const r = await ch.cobertura_minima(ctx(workspace(CORTA)));
  assert.match(r.hallazgos[0]?.evidencia ?? '', /funciones 50 % \(mínimo 100\)/);
  assert.match((await ch.cobertura_minima(ctx(workspace(BUENA)))).evidencia, /líneas 100 %/);
});

test('sin encargo en el expediente no hay juicio: no_ejecutable, nunca pasado', async () => {
  for (const nombre of ['solo_lo_suyo', 'fuente_intacta', 'sin_trampas', 'pruebas_pasan', 'cobertura_minima'] as const) {
    assert.equal((await ch[nombre](ctx(workspace(BUENA), null))).noEjecutable, true, nombre);
    assert.equal((await ch[nombre](ctx(workspace(BUENA), new Expediente(temporal())))).noEjecutable, true, nombre);
  }
});
