/**
 * L10 · sin cambio silencioso (glosario de Meta). Esta pieza ya no calcula sus cifras de Meta: las importa de
 * tools/glosario-meta. La salida de hoy sobre entradas fijas con trampas (`fijas/glosario.ts`) se compara con la de
 * ANTES de importarlo (`fijas/glosario-antes.json`, código de 274e8efc): toda diferencia tiene que estar listada, con
 * su porqué, en `tools/glosario-meta/fuentes/cambios.json`, y nada listado puede sobrar. La contraprueba cambia una
 * cifra sin listarla y exige que se note.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { salidas } from './fijas/glosario.ts';
import { diferencias, revisaCambios } from '../../glosario-meta/scripts/cambios.mjs';

const CONSUMIDOR = 'ventas-whatsapp';
const antes = () => JSON.parse(readFileSync(join(import.meta.dirname, 'fijas', 'glosario-antes.json'), 'utf8')) as Record<string, unknown>;

test('L10: toda cifra o veredicto que cambió con el glosario está listado con su porqué', async () => {
  const d = diferencias(antes(), await salidas());
  const r = revisaCambios(CONSUMIDOR, d);
  assert.deepEqual(r, { sinListar: [], sobran: [], sinPorque: [] }, JSON.stringify(r, null, 1));
  console.log(`L10 (${CONSUMIDOR}): ${d.length} diferencia(s) contra la foto de antes, todas listadas con su porqué`);
});

test('L10 (contraprueba): un cambio sin listar se nota, y uno listado que no ocurrió también', async () => {
  const ahora = (await salidas()) as Record<string, Record<string, unknown>>;
  const rama = Object.values(ahora)[0]!;
  const lista = (rama['campanas'] ?? rama['filas']) as Record<string, unknown>[];
  lista[0] = { ...lista[0], sembrado: 1 };
  assert.ok(revisaCambios(CONSUMIDOR, diferencias(antes(), ahora)).sinListar.some((x: string) => x.includes('sembrado')));
  const falso = [{ consumidor: CONSUMIDOR, ruta: '.no.existe', porque: 'siembra' }];
  assert.deepEqual(revisaCambios(CONSUMIDOR, [], falso).sobran, ['.no.existe']);
});
