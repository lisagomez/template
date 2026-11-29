#!/usr/bin/env node
/**
 * Cobertura de pruebas de la app (`src/`) contra una línea base declarada en `.claude/cobertura.json`.
 *
 * Corre las suites de `src/features/<modulo>/pruebas/*.ts` con la cobertura nativa de Node
 * (`--experimental-test-coverage`, reporte lcov a un temporal) y mide tres cosas:
 *   - qué parte de los archivos de `src/` carga alguna prueba (un archivo que ninguna carga NO sale en el lcov de
 *     Node: aquí cuenta como no cargado, nunca como ausente);
 *   - qué parte de las líneas de lo cargado se ejecuta (solo de lo cargado, y se dice);
 *   - qué módulos de `src/features/` tienen al menos un archivo cargado por una prueba.
 *
 * Rojo (exit 1) si una cifra baja más que `tolerancia_pp` respecto a la línea base, si un módulo que tenía prueba la
 * pierde o si alguna prueba falla. Subir nunca es rojo: avisa de que la línea base se puede subir, y subirla es un
 * diff de `.claude/cobertura.json` (los topes del padrón van en el diff, como en `presupuesto-contexto.json`).
 * Sin lcov (Node sin cobertura) es `no_ejecutable`: exit 2, nunca verde.
 *
 * Uso: node scripts/verifica-cobertura.mjs [--propone] [--json]
 *   --propone  imprime las cifras de hoy en el formato de la línea base, para pegarlas a mano
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compara, leeLcov, propone, resume } from './lib/cobertura.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = join(raiz, '.claude/cobertura.json');
const EXT = /\.(ts|tsx|mts|mjs)$/;

/** Los archivos de código de `src/`: sin pruebas, sin declaraciones y sin carpetas ocultas (`.template` es un molde). */
function universo(dir = join(raiz, 'src')) {
  const fuera = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const ruta = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== 'pruebas' && e.name !== 'node_modules' && !e.name.startsWith('.')) fuera.push(...universo(ruta));
    } else if (EXT.test(e.name) && !e.name.endsWith('.d.ts')) {
      fuera.push(relative(raiz, ruta).replaceAll('\\', '/'));
    }
  }
  return fuera.sort();
}

/** Las suites que ya corren los gates `prueba:*` de las features: el mismo glob, en un solo proceso. */
function suites() {
  const features = join(raiz, 'src/features');
  const fuera = [];
  for (const m of readdirSync(features)) {
    const dir = join(features, m, 'pruebas');
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir)) if (f.endsWith('.ts')) fuera.push(`src/features/${m}/pruebas/${f}`);
  }
  return fuera.sort();
}

function corre(archivos) {
  const tmp = mkdtempSync(join(tmpdir(), 'cobertura-'));
  const lcov = join(tmp, 'lcov.info');
  try {
    const r = spawnSync(process.execPath, [
      '--test', '--experimental-test-coverage',
      '--test-coverage-include=src/**', '--test-coverage-exclude=src/**/pruebas/**',
      '--test-reporter=dot', '--test-reporter-destination=stdout',
      '--test-reporter=lcov', `--test-reporter-destination=${lcov}`,
      ...archivos,
    ], { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const texto = existsSync(lcov) ? readFileSync(lcov, 'utf8') : null;
    return { status: r.status, salida: `${r.stdout}${r.stderr}`, texto };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function informa(actual, veredicto) {
  const { archivos, lineas_en_cargados: l, modulos } = actual;
  console.log(`archivos de src/ cargados por alguna prueba: ${archivos.cargados}/${archivos.total} (${archivos.pct} %)`);
  console.log(`líneas cubiertas en lo cargado: ${l.cubiertas}/${l.total} (${l.pct} %)`);
  console.log(`módulos de src/features con prueba: ${modulos.con_prueba.length}/${modulos.total}`);
  console.log(`  sin prueba: ${modulos.sin_prueba.join(', ') || '(ninguno)'}`);
  for (const a of veredicto.avisos) console.log(`aviso: ${a}`);
  for (const r of veredicto.rojos) console.log(`ROJO: ${r}`);
}

function main() {
  const archivos = suites();
  const r = corre(archivos);
  if (r.texto === null) {
    console.log(r.salida);
    console.log('no_ejecutable: Node no dejó lcov (¿versión sin --experimental-test-coverage?)');
    return 2;
  }
  const actual = resume(universo(), leeLcov(r.texto, raiz));
  if (process.argv.includes('--propone')) {
    const base = existsSync(BASE) ? JSON.parse(readFileSync(BASE, 'utf8')) : { tolerancia_pp: 1 };
    console.log(JSON.stringify(propone(actual, base.tolerancia_pp), null, 2));
    return 0;
  }
  const base = JSON.parse(readFileSync(BASE, 'utf8'));
  const veredicto = compara(actual, base);
  if (r.status !== 0) veredicto.rojos.push(`fallaron pruebas (exit ${r.status}):\n${r.salida.slice(-4000)}`);
  if (process.argv.includes('--json')) console.log(JSON.stringify({ suites: archivos.length, ...actual, ...veredicto }, null, 2));
  else informa(actual, veredicto);
  return veredicto.rojos.length ? 1 : 0;
}

process.exitCode = main();
