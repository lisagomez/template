#!/usr/bin/env node
/**
 * Rota la bitacora CDC: mueve byte a byte las entradas de los trimestres cerrados de `BITACORA-CDC.md` a
 * `.claude/gobernanza/bitacora-cdc/<AAAA>-trimestre-<N>.md`, regenera el indice y deja las huellas en `indice.json`.
 * La logica vive en `scripts/lib/bitacora.mjs` (`rota`), que se niega a escribir si la bitacora completa no
 * queda identica byte a byte a la de antes o si la no-perdida no pasaria.
 *
 * Rotar cambia donde vive un registro de gobernanza: va con su CDC (C1), como cualquier otro cambio de la capa.
 *
 * Uso:  node scripts/gobernanza/rota-bitacora.mjs                    (dry-run: dice que moveria)
 *       node scripts/gobernanza/rota-bitacora.mjs --escribir         (escribe)
 *       ... --hasta 2026-trimestre-3   (por defecto, el trimestre anterior al de hoy)
 *       ... --base <sha>      (por defecto, HEAD: el commit cuya bitacora se rota)
 * Exit: 0 hecho o simulado · 1 no se puede rotar.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rota, leeDisco, trimestre } from '../lib/bitacora.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = (nombre) => {
  const i = process.argv.indexOf(nombre);
  return i === -1 ? null : process.argv[i + 1];
};
const hoy = new Date().toISOString().slice(0, 10);
const anterior = (t) => (t.endsWith('-1') ? `${Number(t.slice(0, 4)) - 1}-trimestre-4` : `${t.slice(0, -1)}${Number(t.at(-1)) - 1}`);
const hasta = arg('--hasta') ?? anterior(trimestre(hoy));
const base = arg('--base') ?? execFileSync('git', ['rev-parse', '--short=8', 'HEAD'], { cwd: raiz, encoding: 'utf8' }).trim();
const escribir = process.argv.includes('--escribir');

let resultado;
try {
  resultado = rota(leeDisco(raiz), { hasta, fecha: hoy, base });
} catch (e) {
  console.error(`\x1b[31m✗ no se rota: ${e.message}\x1b[0m`);
  process.exit(1);
}
const { escribe, movidas, quedan } = resultado;
console.log(`Rotacion hasta ${hasta} sobre ${base}: ${movidas} entradas se mueven, ${quedan} quedan en la vigente.`);
for (const [ruta, texto] of Object.entries(escribe)) {
  console.log(`  ${escribir ? 'escribe' : 'escribiria'} ${ruta} (${Buffer.byteLength(texto, 'utf8')} bytes)`);
}
console.log('  La bitacora completa queda identica byte a byte y la no-perdida pasa (comprobado antes de escribir).');
if (!escribir) {
  console.log('\nDry-run: nada escrito. Con --escribir, y con su CDC.');
  process.exit(0);
}
for (const [ruta, texto] of Object.entries(escribe)) {
  mkdirSync(dirname(join(raiz, ruta)), { recursive: true });
  writeFileSync(join(raiz, ruta), texto);
}
console.log('\x1b[32m✓ Rotada.\x1b[0m');
