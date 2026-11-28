/** El departamento entero, con el trío en proceso: generador fijo, sin red y sin gasto. */
import assert from 'node:assert/strict';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Generador } from '../dist/index.js';
import { armaTrio, cargaReglasCobertura, copiaAprobada, generadorFijo, idDeTarea } from '../dist/index.js';
import { BUENA, CORTA, EQUIVOCADA, FUENTE, PRUEBA, RUTA, TRAMPOSA, repoDeJuguete, temporal } from './_ayuda.ts';

const INQ = 'lab';
// Espera real y corta: una espera de microtarea no dejaría llegar el cierre de los procesos de prueba.
const sinEspera = (ms: number) => new Promise<void>((r) => { setTimeout(r, Math.min(ms, 20)); });

async function corre(generador: Generador, entrada: Record<string, unknown> = { modulos: [RUTA] }, repo = repoDeJuguete()) {
  const trio = armaTrio({ repo, raiz: temporal(), generador, dormir: sinEspera, timeoutMs: 30_000 });
  const vista = await trio.orq.pide(INQ, 'autocobertura', entrada);
  await trio.orq.quietas();
  const fila = vista.tareas[0] ? await trio.orq.lee(INQ, vista.tareas[0].task_id) : null;
  return { trio, repo, vista, fila };
}

test('aprobado a la primera: el Supervisor re-ejecuta y emite la huella', async () => {
  const { fila } = await corre(generadorFijo({ [RUTA]: [BUENA] }));
  assert.equal(fila?.estado, 'aprobada', JSON.stringify(fila?.veredicto?.hallazgos));
  assert.equal(fila?.intentos, 1);
  assert.deepEqual(fila?.veredicto?.gates.map((g) => g.estado), ['paso', 'paso', 'paso', 'paso', 'paso']);
  assert.deepEqual(fila?.veredicto?.inactivos, ['pruebas_con_sentido']);
  assert.match(fila?.huella ?? '', /^[0-9a-f]{64}$/);
});

test('arreglo de dentro: la corrida en rojo vuelve al generador con su salida, en el mismo intento', async () => {
  const vistas: (string | null)[] = [];
  const base = generadorFijo({ [RUTA]: [EQUIVOCADA, BUENA] });
  const espia: Generador = { nombre: 'espia', async genera(p, m) { vistas.push(p.previo?.fallas ?? null); return base.genera(p, m); } };
  const { fila } = await corre(espia);
  assert.equal(fila?.estado, 'aprobada');
  assert.equal(fila?.intentos, 1);
  assert.equal(vistas[0], null);
  assert.match(vistas[1] ?? '', /1 fallaron/);
});

test('arreglo de fuera: cobertura corta se rechaza y el reintento llega con los hallazgos', async () => {
  const observaciones: string[][] = [];
  const base = generadorFijo({ [RUTA]: [CORTA, BUENA] });
  const espia: Generador = { nombre: 'espia', async genera(p, m) { observaciones.push([...p.observaciones]); return base.genera(p, m); } };
  const { fila } = await corre(espia);
  assert.equal(fila?.estado, 'aprobada');
  assert.equal(fila?.intentos, 2);
  assert.equal(observaciones[0]?.length, 0);
  assert.ok(observaciones[1]?.some((o) => /funciones 50 %/.test(o)), JSON.stringify(observaciones[1]));
});

test('una trampa nunca se aprueba: al tope escala a una persona', async () => {
  const { fila } = await corre(generadorFijo({ [RUTA]: [TRAMPOSA] }), { modulos: [RUTA], intentos_max: 2 });
  assert.equal(fila?.estado, 'escalada');
  assert.ok(fila?.veredicto?.hallazgos.some((h) => h.regla === 'sin_trampas'));
});

test('huella: tocar la fuente del paquete aprobado deja la aprobación sin efecto', async () => {
  const repo = repoDeJuguete();
  const trio = armaTrio({ repo, raiz: temporal(), generador: generadorFijo({ [RUTA]: [BUENA] }), dormir: sinEspera });
  const vista = await trio.orq.pide(INQ, 'autocobertura', { modulos: [RUTA], intentos_max: 1 });
  await trio.orq.quietas();
  const taskId = vista.tareas[0]?.task_id ?? '';
  const fila = await trio.orq.lee(INQ, taskId);
  assert.equal(fila?.estado, 'aprobada');
  appendFileSync(join(trio.volumen, fila?.resultado?.worktree ?? '', RUTA), '\n// arreglado\n');
  assert.equal(await trio.orq.vigencia(INQ, taskId), 'sin_aprobar');
  assert.notEqual(await trio.orq.aprueba(INQ, taskId, fila?.huella ?? '', 'el laboratorio').then((r) => r.ok), true);
});

test('módulos que piden dobles se omiten con su motivo; sin ninguno elegible, rechazo', async () => {
  const repo = repoDeJuguete({ 'src/x/services/acciones.ts': "'use server'\nexport async function entra() {}\n" });
  const mixto = await corre(generadorFijo({ [RUTA]: [BUENA] }), { modulos: [RUTA, 'src/x/services/acciones.ts', 'no/existe.ts', '../fuera.ts'] }, repo);
  assert.equal(mixto.vista.tareas.length, 1);
  assert.equal(mixto.fila?.estado, 'aprobada');
  const solo = await corre(generadorFijo({}), { modulos: ['src/x/services/acciones.ts'] }, repo);
  assert.match(solo.vista.rechazo ?? '', /ningún módulo elegible.*use server/);
});

test('copiaAprobada: sin aprobación no copia; con la huella exacta copia la prueba a su lugar del repo', async () => {
  const { trio, repo, fila } = await corre(generadorFijo({ [RUTA]: [BUENA] }));
  const taskId = idDeTarea(RUTA);
  assert.deepEqual(await copiaAprobada(trio, repo, INQ, taskId), { ok: false, motivo: 'aprobación sin_aprobar: no se copia' });
  assert.equal(existsSync(join(repo, PRUEBA)), false);
  assert.deepEqual(await trio.orq.aprueba(INQ, taskId, fila?.huella ?? '', 'el laboratorio'), { ok: true, huella: fila?.huella });
  const r = await copiaAprobada(trio, repo, INQ, taskId);
  assert.equal(r.ok, true);
  assert.equal(readFileSync(join(repo, PRUEBA), 'utf8'), BUENA);
  assert.equal(readFileSync(join(repo, RUTA), 'utf8'), FUENTE);
  // Un byte cambiado en el paquete revoca la aprobación: ya no se copia.
  writeFileSync(join(trio.volumen, fila?.resultado?.worktree ?? '', PRUEBA), `${BUENA}\n`);
  assert.deepEqual(await copiaAprobada(trio, repo, INQ, taskId), { ok: false, motivo: 'aprobación revocada: no se copia' });
});

test('reglas: las obligatorias no se apagan y el juicio por modelo queda declarado e inactivo', () => {
  const r = cargaReglasCobertura();
  assert.equal(r.departamento, 'autocobertura');
  assert.deepEqual(r.gates.filter((g) => !g.activo).map((g) => g.regla), ['pruebas_con_sentido']);
  assert.deepEqual(r.gates.filter((g) => g.infirmable).map((g) => g.regla), ['fuente_intacta', 'sin_trampas']);
  assert.match(r.huella, /^[0-9a-f]{64}$/);
});
