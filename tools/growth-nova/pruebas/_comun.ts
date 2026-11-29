/**
 * El marco de los lazos: la corrida del laboratorio (una vez por proceso) y `lazo()`, que exige las dos mitades de
 * cada lazo del grafo: la comprobación sobre lo real en verde y una CONTRAPRUEBA que rompe lo vigilado a propósito y
 * tiene que ponerla en rojo. Un lazo cuya contraprueba no rompe nada no vigila nada.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { corrida, type Corrida } from '../dist/laboratorio/index.js';

let promesa: Promise<Corrida> | null = null;
export const laCorrida = (): Promise<Corrida> => (promesa ??= corrida({ volumen: mkdtempSync(join(tmpdir(), 'growth-nova-vol-')) }));

type Fallos = readonly string[];

export function lazo(id: string, nombre: string, comprueba: () => Fallos | Promise<Fallos>, contraprueba: () => Fallos | Promise<Fallos>): void {
  test(`${id} ${nombre}: verde · contraprueba roja`, async () => {
    const fallos = await comprueba();
    assert.deepEqual(fallos, [], `${id} en rojo: ${fallos.join(' | ')}`);
    const sembrados = await contraprueba();
    assert.ok(sembrados.length > 0, `${id}: la contraprueba no rompió nada, el lazo no vigila`);
  });
}

/** Una lista de fallos desde condiciones con su mensaje. */
export const fallosDe = (...c: readonly (readonly [boolean, string])[]): string[] => c.filter(([ok]) => !ok).map(([, m]) => m);
