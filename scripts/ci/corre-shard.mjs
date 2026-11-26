#!/usr/bin/env node
/**
 * Un trabajo de `prueba:tools` en el CI: corre las suites de su shard (el reparto LPT que hizo `plan`), una por una,
 * con el mismo `prueba-tools.mjs` que `validate`. En modo `sombra` corre su shard entero y avisa si falla una suite que
 * el selector no había elegido (un falso verde del selector); en `selectivo` el plan ya solo repartió las elegidas.
 *
 * Uso (en el workflow): SHARDS='[[…],[…]]' SELECCION='{…}' node scripts/ci/corre-shard.mjs <n>   (n desde 1)
 */
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODO_CI } from '../lib/ci.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const n = Number(process.argv[2]);
const shards = JSON.parse(process.env.SHARDS ?? '[]');
const seleccion = process.env.SELECCION ? JSON.parse(process.env.SELECCION) : null;
const suites = shards[n - 1] ?? [];
const elegida = (s) => !seleccion || seleccion.todo || seleccion.suites.includes(s);

console.log(`Shard ${n}/${shards.length} (${MODO_CI}): ${suites.join(', ') || 'nada que correr'}`);
const fallan = [];
for (const s of suites) {
  const r = spawnSync('node', ['scripts/prueba-tools.mjs', s], { cwd: raiz, stdio: 'inherit' });
  if (r.status !== 0) fallan.push(s);
}
const falsos = MODO_CI === 'sombra' ? fallan.filter((s) => !elegida(s)) : [];
for (const s of falsos) console.log(`::warning title=Falso verde del selector::tools/${s} fallo y el selector no la habia elegido`);
console.log(fallan.length ? `\nShard ${n} EN ROJO: ${fallan.join(', ')}` : `\nShard ${n} en verde: ${suites.length} suite(s).`);
process.exit(fallan.length ? 1 : 0);
