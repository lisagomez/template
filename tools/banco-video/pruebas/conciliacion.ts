/**
 * Conciliar el pod con su facturación sin que el libro baje de lo gastado. Las cifras son las de la corrida del
 * 2026-11-29 (pod uub8pi7yn9ng91): a tarifa 3.997281 USD; RunPod, dos minutos después, decía 1.2212.
 */
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { test } from 'node:test';
import { LibroDeGasto, type FilaGasto } from '../../trio/dist/index.js';
import { CLASE_AJUSTE, CLASE_CLIP, CLASE_GPU_SIN_CLIP, concilia, conciliaEnLibro, filasDelPod, gastadoParaTope } from '../dist/index.js';
import { temporal } from './_ayuda.ts';

const POD = 'uub8pi7yn9ng91';
const ABIERTOS = new Set(['wan-2.2', 'ltx-2.5']);
const fila = (cuando: string, clase: string, modelo: string, costoUsd: number, ref: string, origen = 'tarifa'): FilaGasto => ({
  cuando: `2026-11-29T${cuando}Z`, inquilino: 'laboratorio', task_id: `t-${Math.random()}`, intento: 1, clase, modelo, uso: null, costoUsd, costoProveedorUsd: null, origen, ref,
});
const deLaCorrida = (pod = POD): FilaGasto[] => [
  fila('00:08:01.743', CLASE_GPU_SIN_CLIP, 'gpu', 1.379437, pod),
  fila('00:54:03.132', CLASE_CLIP, 'wan-2.2', 1.944953, 'job-edff5bfde63f'),
  fila('01:01:41.377', CLASE_CLIP, 'ltx-2.5', 0.182375, 'job-d23a515c1cea'),
  fila('01:02:21.254', CLASE_CLIP, 'referencia', 0.10296, '01a224d2', 'registro_pasarela'),
  fila('01:02:21.738', CLASE_GPU_SIN_CLIP, 'gpu', 0.489724, pod),
  fila('01:02:22.725', CLASE_GPU_SIN_CLIP, 'gpu', 0.000792, pod),
];
const TARIFA = 3.997281;
const AJUSTE_MALO = { ...fila('01:02:22.725', CLASE_AJUSTE, 'gpu', -2.776094, POD, 'cobrado'), costoProveedorUsd: 1.2211874194908887 };

test('siembra del 2026-11-29: la facturación atrasada NO baja el libro; el pod queda en tarifa', () => {
  const r = concilia({ filas: filasDelPod(deLaCorrida(), POD, ABIERTOS), cobrado: 1.2211874194908887 });
  assert.equal(r.ajuste, null, 'no se anota nada: el libro ya está en tarifa');
  assert.equal(r.origen, 'tarifa');
  assert.match(r.texto, /va atrasada \(US\$1\.2212 frente a US\$3\.9973 por tarifa\): queda en tarifa/);
});

test('el ajuste a la baja que ya se anotó con la facturación atrasada se revierte, una sola vez', () => {
  const libro = new LibroDeGasto(join(temporal(), 'gasto.jsonl'));
  for (const f of [...deLaCorrida(), AJUSTE_MALO]) libro.anota(f);
  const antes = gastadoParaTope(libro.filas());
  const texto = conciliaEnLibro({ libro, podId: POD, abiertos: ABIERTOS, cobrado: 1.2211874194908887, ahora: Date.parse('2026-11-29T01:30:00Z') });
  assert.match(texto, /va atrasada.*ajuste al libro de US\$2\.7761/);
  const ultima = libro.filas().at(-1)!;
  assert.deepEqual([ultima.clase, ultima.costoUsd, ultima.origen, ultima.ref], [CLASE_AJUSTE, 2.776094, 'tarifa', POD]);
  assert.equal(Math.round((gastadoParaTope(libro.filas()) - antes) * 1e6) / 1e6, 2.776094, 'el tope vuelve a contar lo gastado');
  const otra = conciliaEnLibro({ libro, podId: POD, abiertos: ABIERTOS, cobrado: 1.2211874194908887, ahora: Date.now() });
  assert.match(otra, /nada que ajustar/);
  assert.equal(libro.filas().length, 8, 'idempotente: la segunda vuelta no anota');
});

test('cuando la facturación alcanza la tarifa, el pod queda en lo cobrado, cuente lo que cuente el ajuste anterior', () => {
  const r = concilia({ filas: filasDelPod([...deLaCorrida(), AJUSTE_MALO], POD, ABIERTOS), cobrado: 4.03 });
  assert.equal(r.origen, 'cobrado');
  assert.equal(r.ajuste, Math.round((4.03 - (TARIFA - 2.776094)) * 1e6) / 1e6);
  const debajo = concilia({ filas: filasDelPod(deLaCorrida(), POD, ABIERTOS), cobrado: 3.9 });
  assert.equal(debajo.origen, 'cobrado', '3.90 está dentro del 5 % bajo la tarifa: es lo cobrado, no atraso');
  assert.equal(debajo.ajuste, Math.round((3.9 - TARIFA) * 1e6) / 1e6);
});

test('sin facturación, queda en tarifa y no se anota nada', () => {
  const r = concilia({ filas: filasDelPod(deLaCorrida(), POD, ABIERTOS), cobrado: null });
  assert.deepEqual([r.ajuste, r.origen], [null, 'tarifa']);
  assert.match(r.texto, /todavía no lo trae: queda en tarifa \(US\$3\.9973\)/);
});

test('del pod son sus filas y los clips abiertos de su vida; ni la referencia ni los clips de otro pod', () => {
  const otro = deLaCorrida('otro-pod').map((f) => ({ ...f, cuando: f.cuando.replace('2026-11-29', '2026-11-30') }));
  const filas = [...deLaCorrida(), ...otro];
  const suyas = filasDelPod(filas, POD, ABIERTOS);
  assert.equal(suyas.length, 5, 'tres del pod y dos clips: la referencia la cobra Cloudflare');
  assert.equal(Math.round(suyas.reduce((n, f) => n + (f.costoUsd ?? 0), 0) * 1e6) / 1e6, TARIFA);
  const delOtro = filasDelPod(filas, 'otro-pod', ABIERTOS);
  assert.ok(delOtro.every((f) => f.cuando.startsWith('2026-11-30')), 'los clips del primer pod no son del segundo');
  assert.deepEqual(filasDelPod(filas, 'nunca-encendido', ABIERTOS), []);
});
