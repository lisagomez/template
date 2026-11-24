#!/usr/bin/env node
/**
 * Línea base del repo (goal `optimiza-repo`): peso, binarios, recapturas, CI y contexto fijo.
 *
 * Re-ejecutable por construcción: todo se mide sobre OBJETOS de git en un ref resuelto a SHA, no sobre el árbol de
 * trabajo, así que dos corridas sobre el mismo ref dan las mismas cifras en cualquier clon completo. La CI se mide del
 * log de UNA corrida fija y la frecuencia en una ventana fija (los 30 días antes de la fecha del commit); los dos se
 * bajan una vez con `gh` y quedan en `node_modules/.cache/linea-base/`. La salida termina con la huella SHA-256 de las
 * cifras: dos corridas iguales tienen la misma huella.
 *
 * Lo que NO mide: el pack en disco depende de cómo esté empaquetado cada clon (`git gc`), así que el «pack» aquí es la
 * suma de `%(objectsize:disk)` de los objetos alcanzables, y se dice. Sin `gh` (o sin red la primera vez) la CI sale
 * «sin medir», nunca cero.
 *
 * Uso: node scripts/linea-base.mjs [--ref origin/main] [--commits 300] [--corrida 45047019316] [--json]
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esBinario, esEvidencia, MIB } from './lib/binarios.mjs';
import { duracionesDelLog } from './lib/log-ci.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(raiz, 'node_modules/.cache/linea-base');
const ARBOL_VACIO = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : d; };
const git = (args, input) => execFileSync('git', args, { cwd: raiz, encoding: 'utf8', input, maxBuffer: 1 << 30 });
const mib = (b) => Math.round((b / MIB) * 10) / 10;
const min = (s) => Math.round((s / 60) * 10) / 10;

/** Árbol del ref: archivos, bytes y binarios según el criterio de git (numstat `-`). */
function midArbol(sha) {
  const entradas = git(['ls-tree', '-r', '-l', '-z', sha]).split('\0').filter(Boolean).map((l) => {
    const [meta, ruta] = l.split('\t');
    const [, tipo, oid, tam] = meta.split(/\s+/);
    return { tipo, oid, bytes: Number(tam), ruta };
  }).filter((e) => e.tipo === 'blob');
  const binGit = new Set(git(['diff', '--numstat', '-z', ARBOL_VACIO, sha]).split('\0')
    .filter((l) => l.startsWith('-\t-\t')).map((l) => l.slice(4)));
  const bin = entradas.filter((e) => binGit.has(e.ruta));
  const evid = bin.filter((e) => esEvidencia(e.ruta));
  const suma = (xs) => xs.reduce((s, e) => s + e.bytes, 0);
  const porExt = {};
  for (const e of bin) {
    const ext = (e.ruta.match(/\.([a-z0-9]+)$/i)?.[1] ?? '(sin)').toLowerCase();
    porExt[ext] ??= { archivos: 0, mib: 0, bytes: 0 };
    porExt[ext].archivos += 1; porExt[ext].bytes += e.bytes;
  }
  for (const v of Object.values(porExt)) { v.mib = mib(v.bytes); delete v.bytes; }
  return {
    entradas, oids: new Set(entradas.map((e) => e.oid)),
    cifras: {
      archivos: entradas.length, mib: mib(suma(entradas)),
      binarios: bin.length, binarios_mib: mib(suma(bin)),
      evidencia: evid.length, evidencia_mib: mib(suma(evid)),
      por_extension: Object.fromEntries(Object.entries(porExt).sort((a, b) => b[1].mib - a[1].mib).slice(0, 8)),
    },
  };
}

/** Historia alcanzable: tamaño crudo y en disco de cada objeto, y los binarios que ya no están en el árbol. */
function midHistoria(sha, oidsArbol) {
  const objetos = git(['rev-list', '--objects', sha]).split('\n').filter(Boolean)
    .map((l) => { const i = l.indexOf(' '); return i < 0 ? { oid: l, ruta: '' } : { oid: l.slice(0, i), ruta: l.slice(i + 1) }; });
  const meta = new Map(git(['cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize) %(objectsize:disk)'],
    objetos.map((o) => o.oid).join('\n') + '\n').split('\n').filter(Boolean).map((l) => {
    const [oid, tipo, crudo, disco] = l.split(' ');
    return [oid, { tipo, crudo: Number(crudo), disco: Number(disco) }];
  }));
  const acc = { total: [0, 0], bin: [0, 0], texto: [0, 0], muertos: [0, 0, 0] };
  for (const o of objetos) {
    const m = meta.get(o.oid);
    acc.total[0] += m.crudo; acc.total[1] += m.disco;
    if (m.tipo !== 'blob') continue;
    const k = esBinario(o.ruta) ? 'bin' : 'texto';
    acc[k][0] += m.crudo; acc[k][1] += m.disco;
    if (k === 'bin' && !oidsArbol.has(o.oid)) { acc.muertos[0] += 1; acc.muertos[1] += m.crudo; acc.muertos[2] += m.disco; }
  }
  const commits = Number(git(['rev-list', '--count', sha]).trim());
  return {
    meta,
    cifras: {
      commits, objetos: objetos.length, pack_disco_mib: mib(acc.total[1]), contenido_crudo_mib: mib(acc.total[0]),
      binarios_crudo_mib: mib(acc.bin[0]), binarios_disco_mib: mib(acc.bin[1]),
      fraccion_binaria_disco: Math.round((acc.bin[1] / acc.total[1]) * 1000) / 1000,
      compresion_binarios: Math.round((acc.bin[1] / acc.bin[0]) * 1000) / 1000,
      compresion_texto: Math.round((acc.texto[1] / acc.texto[0]) * 1000) / 1000,
      binarios_muertos: acc.muertos[0], binarios_muertos_mib: mib(acc.muertos[1]), binarios_muertos_disco_mib: mib(acc.muertos[2]),
    },
  };
}

/**
 * Lo que cada commit de primer padre (un PR, en `main`) metió al pack: TODOS los blobs binarios alcanzables desde él
 * y no desde su primer padre, también las versiones intermedias que el PR recapturó y ya no están en su árbol. Medir
 * solo el diff final no las ve: en los 300 últimos de `main` el diff da 0 modificaciones binarias y la historia, 189.
 * Una recaptura es una versión intermedia (no quedó en el árbol) o el reemplazo de una ruta que ya existía.
 */
export function cambiosBinarios(sha, n, meta) {
  const commits = git(['rev-list', '--first-parent', '-n', String(n), sha]).split('\n').filter(Boolean);
  return commits.map((c) => {
    const padres = git(['rev-list', '--parents', '-n', '1', c]).trim().split(' ').slice(1);
    const rango = padres.length ? [c, `^${padres[0]}`] : [c];
    const nuevos = git(['rev-list', '--objects', ...rango]).split('\n').filter(Boolean)
      .map((l) => { const i = l.indexOf(' '); return { oid: l.slice(0, i), ruta: l.slice(i + 1) }; })
      .filter((o) => o.ruta && esBinario(o.ruta) && meta.get(o.oid)?.tipo === 'blob');
    if (!nuevos.length) return { commit: c, merge: padres.length > 1, cambios: [] };
    const arbol = new Set(git(['ls-tree', '-r', c]).split('\n').map((l) => l.split(/\s+/)[2]));
    const antes = padres.length ? new Set(git(['ls-tree', '-r', '--name-only', padres[0]]).split('\n')) : new Set();
    const cambios = nuevos.map((o) => ({
      ruta: o.ruta, bytes: meta.get(o.oid).crudo, evidencia: esEvidencia(o.ruta),
      estado: !arbol.has(o.oid) ? 'intermedia' : antes.has(o.ruta) ? 'reemplazo' : 'alta',
    }));
    return { commit: c, merge: padres.length > 1, cambios };
  });
}

function midRecaptura(porCommit) {
  const todos = porCommit.flatMap((c) => c.cambios);
  const sum = (f) => todos.filter(f).reduce((s, x) => s + x.bytes, 0);
  const total = sum(() => true);
  const recaptura = sum((x) => x.estado !== 'alta');
  const porPR = porCommit.map((c) => c.cambios.reduce((s, x) => s + x.bytes, 0));
  return {
    commits: porCommit.length, binarios_al_pack_mib: mib(total),
    altas_mib: mib(sum((x) => x.estado === 'alta')), intermedias_mib: mib(sum((x) => x.estado === 'intermedia')),
    reemplazos_mib: mib(sum((x) => x.estado === 'reemplazo')),
    fraccion_recaptura: total ? Math.round((recaptura / total) * 1000) / 1000 : 0,
    fraccion_evidencia: total ? Math.round((sum((x) => x.evidencia) / total) * 1000) / 1000 : 0,
    prs_con_binario_300kb: porCommit.filter((c) => c.cambios.some((x) => x.bytes > 300 * 1024)).length,
    prs_con_1mib_de_binarios: porPR.filter((b) => b > MIB).length,
  };
}

/** Baja una vez lo que viene de GitHub y lo deja en la caché: la segunda corrida lee lo mismo. */
function enCache(nombre, baja) {
  const ruta = join(CACHE, nombre);
  if (existsSync(ruta)) return readFileSync(ruta, 'utf8');
  const r = baja();
  if (r === null) return null;
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(ruta, r);
  return r;
}

const gh = (args) => { const r = spawnSync('gh', args, { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 28 }); return r.status === 0 ? r.stdout : null; };

function midCI(corrida, sha) {
  const repo = gh(['repo', 'view', '--json', 'nameWithOwner', '--jq', '.nameWithOwner'])?.trim();
  const log = enCache(`job-${corrida}.log`, () => {
    const job = repo && gh(['run', 'view', corrida, '--json', 'jobs', '--jq', '.jobs[0].databaseId'])?.trim();
    return job ? gh(['api', `repos/${repo}/actions/jobs/${job}/logs`]) : null;
  });
  const hasta = git(['show', '-s', '--format=%cI', sha]).trim();
  const desde = new Date(new Date(hasta).getTime() - 30 * 864e5).toISOString();
  const lista = enCache(`corridas-${sha.slice(0, 12)}.json`, () => gh(['run', 'list', '--workflow', 'gates.yml', '--limit', '1000', '--json', 'databaseId,createdAt,conclusion']));
  const corridas = lista ? JSON.parse(lista).filter((r) => r.createdAt >= desde && r.createdAt < hasta) : null;
  if (!log) return { corrida, estado: 'sin medir: no se pudo bajar el log con gh' };
  const d = duracionesDelLog(log);
  return {
    corrida, total_min: min(d.total_s), preparacion_min: min(d.preparacion_s),
    prueba_tools_min: min(d.gates['prueba:tools'] ?? 0),
    fraccion_tools: Math.round(((d.gates['prueba:tools'] ?? 0) / d.total_s) * 1000) / 1000,
    suite_mas_larga: Object.entries(d.suites).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} ${min(v)}`),
    gates: Object.keys(d.gates).length, suites: Object.keys(d.suites).length,
    corridas_30d: corridas ? corridas.length : 'sin medir', ventana: `${desde.slice(0, 10)}..${hasta.slice(0, 10)}`,
    duraciones: d,
  };
}

/** Contexto fijo del ref: corre su propio `mide-contexto` sobre una copia de lo que lee, extraída con `git archive`. */
function midContexto(sha) {
  const quiere = ['CLAUDE.md', 'AGENTS.md', 'GEMINI.md', '.claude', '.mcp.json', 'opencode.json', 'scripts', 'package.json'];
  const hay = quiere.filter((p) => git(['ls-tree', '--name-only', sha, p]).trim());
  const tmp = mkdtempSync(join(tmpdir(), 'linea-base-'));
  try {
    execFileSync('bash', ['-c', `git archive ${sha} ${hay.join(' ')} | tar -x -C "${tmp}"`], { cwd: raiz });
    const r = spawnSync('node', ['scripts/mide-contexto.mjs'], { cwd: tmp, encoding: 'utf8' });
    const limpio = (r.stdout ?? '').replace(/\x1b\[[0-9;]*m/g, '');
    const total = limpio.match(/TOTAL que se paga en cada sesion\s+(\d+) tokens\s+(\d+)% de (\d+)/);
    const mcp = limpio.match(/servidores MCP.*?(\d+) tokens/);
    return total
      ? { siempre_tokens: Number(total[1]), tope: Number(total[3]), uso: `${total[2]} %`, mcp_tokens: mcp ? Number(mcp[1]) : 'sin medir' }
      : { estado: 'sin medir: mide-contexto no imprimio el total' };
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

/** Las cifras de la propuesta del 2026-11-20 (medidas sobre cf43531), para la tabla propuesta contra medido. */
const PROPUESTA = [
  ['Commits', '1 363', (m) => m.historia.commits],
  ['Pack (MiB)', '123', (m) => m.historia.pack_disco_mib],
  ['Fracción binaria del pack', '0,90', (m) => m.historia.fraccion_binaria_disco],
  ['Compresión binarios / texto', '0,927 / 0,076', (m) => `${m.historia.compresion_binarios} / ${m.historia.compresion_texto}`],
  ['Árbol: archivos / MiB', '4 410 / 109,3', (m) => `${m.arbol.archivos} / ${m.arbol.mib}`],
  ['Binarios del árbol: archivos / MiB', '479 / 77,0', (m) => `${m.arbol.binarios} / ${m.arbol.binarios_mib}`],
  ['Evidencia goals: archivos / MiB', '354 / 64,2', (m) => `${m.arbol.evidencia} / ${m.arbol.evidencia_mib}`],
  ['Binarios muertos: blobs / MiB', '139 / 32,8', (m) => `${m.historia.binarios_muertos} / ${m.historia.binarios_muertos_mib}`],
  ['CI por PR (min)', '29,7', (m) => m.ci.total_min],
  ['prueba:tools (min, fracción)', '21,2 (0,72)', (m) => `${m.ci.prueba_tools_min} (${m.ci.fraccion_tools})`],
  ['Suite más larga', 'soporte-sap 7,0', (m) => m.ci.suite_mas_larga?.[0]],
  ['Corridas de CI en 30 días', '70', (m) => m.ci.corridas_30d],
  ['Contexto fijo (tokens)', '12 106 (97 %)', (m) => `${m.contexto.siempre_tokens} (${m.contexto.uso})`],
  ['MCP (tokens/sesión)', '20 363', (m) => m.contexto.mcp_tokens],
];

const sha = git(['rev-parse', `${arg('ref', 'origin/main')}^{commit}`]).trim();
const n = Number(arg('commits', '300'));
const arbol = midArbol(sha);
const historia = midHistoria(sha, arbol.oids);
const porCommit = cambiosBinarios(sha, n, historia.meta);
const ci = midCI(arg('corrida', '45047019316'), sha);
const cifras = { ref: sha, arbol: arbol.cifras, historia: historia.cifras, recaptura: midRecaptura(porCommit), ci, contexto: midContexto(sha) };
const huella = createHash('sha256').update(JSON.stringify(cifras)).digest('hex');

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({ ...cifras, huella }, null, 2));
} else {
  const ciCorto = Object.fromEntries(Object.entries(ci).filter(([k]) => k !== 'duraciones'));
  console.log(`# Línea base sobre ${sha.slice(0, 12)}\n`);
  for (const [k, v] of Object.entries({ ...cifras, ci: ciCorto })) console.log(`${k}: ${JSON.stringify(v)}`);
  console.log('\n| Dato | Propuesta (cf43531) | Medido |\n|---|---|---|');
  for (const [d, p, f] of PROPUESTA) console.log(`| ${d} | ${p} | ${f(cifras) ?? 'sin medir'} |`);
  console.log(`\nhuella sha256: ${huella}`);
}
