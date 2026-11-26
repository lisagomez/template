#!/usr/bin/env node
/**
 * El plan de una corrida de CI: qué gates y qué suites toca el cambio (S(Δ)) y el reparto LPT de las suites en 4
 * trabajos. Lo llama el trabajo `plan` del workflow; en local enseña qué correría un PR.
 *
 * MODO (`scripts/lib/ci.mjs`): en `sombra` los trabajos corren TODO y la selección solo se anota (cada PR mide si el
 * selector habría dejado pasar un rojo); en `selectivo`, lo no seleccionado no corre y se reporta como tal. Pasar de
 * uno a otro es un CDC del workflow, tras el periodo de sombra que decide el laboratorio.
 *
 * Uso: node scripts/ci/plan.mjs [--base <ref>] [--todo] [--github] [--prueba]
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODO_CI, TRABAJOS_TOOLS } from '../lib/ci.mjs';
import { lpt, selecciona } from '../lib/selector.mjs';
import { cargaContexto } from './contexto.mjs';
import { SUITES_S } from './duraciones.mjs';
import { pruebaSelector } from './siembras.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const git = (args) => execFileSync('git', args, { cwd: raiz, encoding: 'utf8' }).trim();
const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };

function cambiados(base) {
  const commiteados = git(['diff', '--name-only', `${base}...HEAD`]).split('\n').filter(Boolean);
  const sinCommitear = git(['status', '--porcelain', '--untracked-files=all']).split('\n').filter(Boolean).map((l) => l.slice(3));
  return [...new Set([...commiteados, ...sinCommitear])];
}

/** El plan entero: selección y reparto, según el modo. Puro sobre el contexto. */
export function plan(ctx, delta, { todo = false, modo = MODO_CI } = {}) {
  const s = todo ? { todo: true, motivo: 'corrida completa (nocturna o manual)', gates: new Set(ctx.gatesDelPerfil), suites: new Set(ctx.suites), sinDueno: [] }
    : selecciona({ cambiados: delta, ...ctx });
  const aRepartir = modo === 'selectivo' ? ctx.suites.filter((x) => s.suites.has(x)) : ctx.suites;
  const shards = lpt(aRepartir.map((x) => [x, SUITES_S[x] ?? 60]), TRABAJOS_TOOLS).map((t) => t.unidades);
  return {
    modo, todo: s.todo, motivo: s.motivo, cambiados: delta.length,
    seleccionados: ctx.gatesDelPerfil.filter((g) => s.gates.has(g)),
    no_seleccionados: ctx.gatesDelPerfil.filter((g) => !s.gates.has(g)),
    suites: ctx.suites.filter((x) => s.suites.has(x)), suites_no_seleccionadas: ctx.suites.filter((x) => !s.suites.has(x)),
    shards,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ctx = cargaContexto(raiz);
  if (process.argv.includes('--prueba')) process.exit(pruebaSelector(ctx) ? 0 : 1);
  const base = arg('base') ?? git(['merge-base', 'HEAD', 'origin/main']);
  const p = plan(ctx, process.argv.includes('--todo') ? [] : cambiados(base), { todo: process.argv.includes('--todo') });
  if (process.argv.includes('--github')) {
    appendFileSync(process.env.GITHUB_OUTPUT, `seleccion=${JSON.stringify({ gates: p.seleccionados, suites: p.suites, todo: p.todo })}\nshards=${JSON.stringify(p.shards)}\n`);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Plan (${p.modo})\n\n${p.motivo}\n\n- seleccionados: ${p.seleccionados.length} gates, ${p.suites.length} suites\n- no seleccionados: ${p.no_seleccionados.join(', ') || 'ninguno'}\n- suites no seleccionadas: ${p.suites_no_seleccionadas.join(', ') || 'ninguna'}\n`);
  }
  console.log(JSON.stringify(p, null, 2));
}
