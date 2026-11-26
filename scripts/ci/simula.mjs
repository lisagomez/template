#!/usr/bin/env node
/**
 * Minutos de CI por PR sobre los últimos N PR de main, con ESTE selector y las duraciones medidas
 * (`scripts/ci/duraciones.mjs`). Separa las palancas: completo en serie (hoy), selectivo en serie, completo en
 * paralelo (5 trabajos: el resto + 4 shards LPT de tools/) y selectivo en paralelo. Da la media por PR (reloj) y los
 * minutos de runner al mes con la frecuencia medida.
 *
 * Aproximación declarada: el grafo es el del árbol de HOY, no el de cada commit; un archivo que ya no existe cae por
 * su carpeta o, si no tiene dueño, corre todo (conservador). Las duraciones son las de una corrida verde.
 *
 * Uso: node scripts/ci/simula.mjs [--ref origin/main] [--commits 300] [--corridas-mes 87] [--json]
 */
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { TRABAJOS_TOOLS } from '../lib/ci.mjs';
import { lpt } from '../lib/selector.mjs';
import { cargaContexto } from './contexto.mjs';
import { CIERRE_S, GATES_S, PREPARA_GATE_S, PREPARACION_S, SUITES_S } from './duraciones.mjs';
import { plan } from './plan.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const git = (args) => execFileSync('git', args, { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const PLAN_S = 30; // el trabajo `plan`: checkout sin blobs, Node y el selector (sin npm ci)
const OVERHEAD_TOOLS_S = (GATES_S['prueba:tools'] ?? 0) - Object.values(SUITES_S).reduce((a, b) => a + b, 0);

/** Reloj y minutos de runner de una corrida con esos gates y suites; `k` trabajos para tools (1 = en serie). */
export function costo(gates, suites, k) {
  const resto = gates.filter((g) => g !== 'prueba:tools').reduce((s, g) => s + (GATES_S[g] ?? 0), 0);
  const conTools = suites.length > 0;
  // Sin typecheck en la corrida, alguien tiene que construir tools/ antes de sus pruebas.
  const prepara = conTools && !gates.includes('typecheck') ? PREPARA_GATE_S : 0;
  if (k === 1) {
    const tools = conTools ? suites.reduce((s, x) => s + (SUITES_S[x] ?? 60), 0) + OVERHEAD_TOOLS_S + prepara : 0;
    const t = PREPARACION_S + resto + tools + CIERRE_S;
    return { reloj: t, runner: t };
  }
  const shards = conTools ? lpt(suites.map((x) => [x, SUITES_S[x] ?? 60]), k).filter((s) => s.unidades.length) : [];
  const trabajos = [resto, ...shards.map((s) => PREPARA_GATE_S + s.total)].filter((t, i) => i > 0 || t > 0);
  const reloj = PLAN_S + PREPARACION_S + Math.max(0, ...trabajos) + CIERRE_S;
  const runner = PLAN_S + trabajos.reduce((s, t) => s + PREPARACION_S + t + CIERRE_S, 0);
  return { reloj, runner };
}

function simula(ref, n) {
  const ctx = cargaContexto(raiz);
  const commits = git(['rev-list', '--first-parent', '-n', String(n), ref]).split('\n').filter(Boolean);
  const filas = commits.map((c) => {
    const padre = git(['rev-list', '--parents', '-n', '1', c]).split(' ')[1];
    const delta = padre ? git(['diff', '--name-only', padre, c]).split('\n').filter(Boolean) : [];
    const p = plan(ctx, delta, { modo: 'selectivo' });
    return { commit: c, todo: p.todo, motivo: p.motivo, gates: p.seleccionados, suites: p.suites };
  });
  const todos = ctx.gatesDelPerfil;
  const media = (f) => filas.reduce((s, x) => s + f(x), 0) / filas.length / 60;
  return {
    commits: filas.length,
    corren_todo: filas.filter((f) => f.todo).length,
    por_motivo: filas.filter((f) => f.todo).reduce((a, f) => { const k = f.motivo.split(':')[0]; a[k] = (a[k] ?? 0) + 1; return a; }, {}),
    gates_medios: filas.reduce((s, f) => s + f.gates.length, 0) / filas.length,
    suites_medias: filas.reduce((s, f) => s + f.suites.length, 0) / filas.length,
    palancas: {
      completo_serie: { reloj: costo(todos, ctx.suites, 1).reloj / 60, runner: costo(todos, ctx.suites, 1).runner / 60 },
      selectivo_serie: { reloj: media((f) => costo(f.gates, f.suites, 1).reloj), runner: media((f) => costo(f.gates, f.suites, 1).runner) },
      completo_paralelo: { reloj: costo(todos, ctx.suites, TRABAJOS_TOOLS).reloj / 60, runner: costo(todos, ctx.suites, TRABAJOS_TOOLS).runner / 60 },
      selectivo_paralelo: { reloj: media((f) => costo(f.gates, f.suites, TRABAJOS_TOOLS).reloj), runner: media((f) => costo(f.gates, f.suites, TRABAJOS_TOOLS).runner) },
    },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = simula(arg('ref', 'origin/main'), Number(arg('commits', '300')));
  const mes = Number(arg('corridas-mes', '87'));
  if (process.argv.includes('--json')) { console.log(JSON.stringify(r, null, 2)); process.exit(0); }
  console.log(`${r.commits} PR de main · corren todo: ${r.corren_todo} (${JSON.stringify(r.por_motivo)}) · de media ${r.gates_medios.toFixed(1)} gates y ${r.suites_medias.toFixed(1)} suites`);
  console.log(`\n| Palanca | Reloj por PR (min) | Runner por PR (min) | Runner al mes (${mes} corridas) |\n|---|---|---|---|`);
  for (const [k, v] of Object.entries(r.palancas)) console.log(`| ${k.replace('_', ' ')} | ${v.reloj.toFixed(1)} | ${v.runner.toFixed(1)} | ${Math.round(v.runner * mes)} |`);
}
