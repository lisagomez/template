/**
 * Modo agencia, criterio de finalización de la spec: RF-97 a RF-157, cada uno con su prueba. Lo lee de los títulos de
 * las pruebas del paquete: un requisito que nadie nombra en un `test(` no tiene prueba, aunque alguna lo ejerza de lado.
 * Un rango («RF-108 a RF-111») cuenta para todos los que cubre solo si la prueba lo dice así.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const carpeta = dirname(fileURLToPath(import.meta.url));
const DESDE = 97;
const HASTA = 157;

/** Los RF que nombra un título, con los rangos abiertos. */
function nombrados(titulo: string): number[] {
  const n: number[] = [];
  for (const m of titulo.matchAll(/RF-(\d+)(?:\s+a\s+RF-(\d+))?/g)) {
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    for (let k = a; k <= b; k++) n.push(k);
  }
  return n;
}

test('RF-97 a RF-157: cada requisito del modo agencia lo nombra el título de una prueba', () => {
  const titulos = readdirSync(carpeta).filter((f) => f.endsWith('.ts'))
    .flatMap((f) => [...readFileSync(join(carpeta, f), 'utf8').matchAll(/^\s*(?:await\s+t\.)?test\(\s*'([^']+)'/gm)].map((m) => m[1]!));
  const cubiertos = new Set(titulos.filter((t) => !t.startsWith('RF-97 a RF-157')).flatMap(nombrados));
  const faltan = Array.from({ length: HASTA - DESDE + 1 }, (_, k) => DESDE + k).filter((n) => !cubiertos.has(n));
  assert.deepEqual(faltan.map((n) => `RF-${n}`), []);
});

test('la cobertura se lee bien: un rango cuenta entero y un número suelto, solo él', () => {
  assert.deepEqual(nombrados('RF-108 a RF-111: algo'), [108, 109, 110, 111]);
  assert.deepEqual(nombrados('RF-140 y RF-147: otro'), [140, 147]);
  assert.deepEqual(nombrados('sin requisito'), []);
});
