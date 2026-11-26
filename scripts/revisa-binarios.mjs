#!/usr/bin/env node
/**
 * Freno de binarios (`revisa:binarios`, goal optimiza-repo, fase 1a): ningún PR vuelve a meter megas al pack sin que
 * un gate lo vea.
 *
 * Mide lo que el cambio mete AL PACK, no su diff final: todos los blobs binarios de `HEAD ^base` (también las versiones
 * intermedias que la rama recapturó y ya no están en su árbol, un tercio del crecimiento de los últimos 300 PR) más los
 * binarios nuevos o cambiados del árbol de trabajo sin commitear. Rojo si uno pesa más de 300 KiB o si entre todos
 * pasan de 1 MiB, salvo lo exento por `evidencia.manifest.json`: evidencia registrada (`npm run evidencia -- registra`)
 * o un binario declarado en el árbol a propósito con su motivo (`npm run evidencia -- permite`), con el MISMO sha256.
 *
 * Calibrado el 2026-11-24 contra los 300 últimos PR de main (d199b790): 19 habrían salido en rojo; 14 los exime el
 * manifiesto (su evidencia) y 5 (1,7 %) traían binarios de public/ o tools/ que habrían tenido que declararse.
 *
 * Uso: node scripts/revisa-binarios.mjs [--base <ref>] · --calibra [n] (la tasa sobre los n últimos PR de main)
 * La base: --base, o `origin/$GITHUB_BASE_REF` en un PR de GitHub, o el merge-base con origin/main.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esBinario, esEvidencia, MIB } from './lib/binarios.mjs';
import { MANIFIESTO_EVIDENCIA, sha256 } from './lib/evidencia.mjs';
import { binariosNuevos, cambiosBinarios, creaGit } from './lib/pack.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const git = creaGit(raiz);
const rojo = (s) => `\x1b[31m${s}\x1b[0m`;
const verde = (s) => `\x1b[32m${s}\x1b[0m`;
const gris = (s) => `\x1b[2m${s}\x1b[0m`;
export const UMBRALES = { porArchivo: 300 * 1024, porCambio: MIB };
const kib = (b) => `${Math.round(b / 1024)} KiB`;

/** Pura: qué cambios cuentan (no exentos) y si el cambio pasa. `exentos`: Set de `ruta sha256`. */
export function decide(cambios, exentos, umbrales = UMBRALES) {
  const cuentan = cambios.filter((c) => !exentos.has(`${c.ruta} ${c.sha256}`));
  const grandes = cuentan.filter((c) => c.bytes > umbrales.porArchivo);
  const total = cuentan.reduce((s, c) => s + c.bytes, 0);
  return { cuentan, grandes, total, rojo: grandes.length > 0 || total > umbrales.porCambio };
}

const exentosDe = (m) => new Set([...(m?.archivos ?? []), ...(m?.en_arbol ?? [])].map((x) => `${x.ruta} ${x.sha256}`));
const leeManifiesto = () => (existsSync(join(raiz, MANIFIESTO_EVIDENCIA)) ? JSON.parse(readFileSync(join(raiz, MANIFIESTO_EVIDENCIA), 'utf8')) : null);
const blob = (oid) => execFileSync('git', ['cat-file', 'blob', oid], { cwd: raiz, maxBuffer: 1 << 30 });

function base() {
  const i = process.argv.indexOf('--base');
  if (i > 0) return process.argv[i + 1];
  const candidata = process.env.GITHUB_BASE_REF ? `origin/${process.env.GITHUB_BASE_REF}` : 'origin/main';
  try { return git(['merge-base', 'HEAD', candidata]).trim(); } catch { return null; }
}

/** Binarios nuevos o cambiados sin commitear (lo que el próximo commit metería). */
function delArbolDeTrabajo() {
  const lineas = git(['status', '--porcelain', '-z', '--untracked-files=all']).split('\0').filter(Boolean);
  return lineas.map((l) => ({ estado: l.slice(0, 2), ruta: l.slice(3) }))
    .filter((x) => !x.estado.includes('D') && esBinario(x.ruta) && existsSync(join(raiz, x.ruta)))
    .map((x) => { const b = readFileSync(join(raiz, x.ruta)); return { ruta: x.ruta, bytes: b.length, sha256: sha256(b), estado: 'sin commitear', evidencia: esEvidencia(x.ruta) }; });
}

function revisa() {
  const b = base();
  const commits = b ? binariosNuevos(git, b, 'HEAD').map((c) => ({ ...c, sha256: sha256(blob(c.oid)) })) : [];
  const cambios = [...commits, ...delArbolDeTrabajo()];
  const r = decide(cambios, exentosDe(leeManifiesto()));
  const pruebas = pruebaSiembras();
  console.log(gris(`base ${b ? b.slice(0, 12) : '(ninguna: solo el árbol de trabajo)'} · ${cambios.length} binario(s) nuevos al pack, ${r.cuentan.length} sin exención · siembras ${pruebas.cazadas}/${pruebas.total}`));
  for (const c of r.grandes) console.log(rojo(`  ✗ ${c.ruta} — ${kib(c.bytes)} (${c.estado})${c.evidencia ? ': evidencia → `npm run evidencia -- registra <ruta>` antes de commitear' : ': si se queda, `npm run evidencia -- permite <ruta> "<motivo>"`'}`));
  if (pruebas.vivas.length) console.log(rojo(`  ✗ siembras que el freno no ve: ${pruebas.vivas.join('; ')}`));
  if (r.rojo || pruebas.vivas.length) {
    console.log(rojo(`\nFreno de binarios EN ROJO: ${kib(r.total)} sin exención (tope ${kib(UMBRALES.porCambio)}; ${kib(UMBRALES.porArchivo)} por archivo).`));
    console.log(gris('  Lo commiteado ya entra al pack aunque se borre después: si la rama lo trajo, se registra y se reescribe ESA rama (nunca main).'));
    process.exit(1);
  }
  console.log(verde(`Freno de binarios en verde: ${kib(r.total)} sin exención al pack (tope ${kib(UMBRALES.porCambio)}, ${kib(UMBRALES.porArchivo)} por archivo).`));
}

/** Siembras del lazo l05: cada una tiene que dar el veredicto esperado. */
export const SIEMBRAS_FRENO = [
  ['PNG de 301 KiB fuera del manifiesto', [{ ruta: 'docs/goals/x-capturas/a.png', bytes: 301 * 1024, sha256: 'a' }], [], true],
  ['el mismo PNG dentro del manifiesto', [{ ruta: 'docs/goals/x-capturas/a.png', bytes: 301 * 1024, sha256: 'a' }], ['docs/goals/x-capturas/a.png a'], false],
  ['en el manifiesto con OTRO contenido', [{ ruta: 'docs/goals/x-capturas/a.png', bytes: 301 * 1024, sha256: 'b' }], ['docs/goals/x-capturas/a.png a'], true],
  ['1 MiB acumulado en piezas chicas (5 × 210 KiB)', Array.from({ length: 5 }, (_, i) => ({ ruta: `public/p${i}.png`, bytes: 210 * 1024, sha256: `s${i}` })), [], true],
  ['control: 4 × 200 KiB = 800 KiB', Array.from({ length: 4 }, (_, i) => ({ ruta: `public/p${i}.png`, bytes: 200 * 1024, sha256: `s${i}` })), [], false],
  ['una versión intermedia también cuenta', [{ ruta: 'docs/goals/x/a.png', bytes: 400 * 1024, sha256: 'i', estado: 'intermedia' }], [], true],
  ['control: declarado en el árbol a propósito', [{ ruta: 'public/hero.jpg', bytes: 900 * 1024, sha256: 'h' }], ['public/hero.jpg h'], false],
];

function pruebaSiembras() {
  const vivas = SIEMBRAS_FRENO.filter(([, cambios, exentos, esperaRojo]) => decide(cambios, new Set(exentos)).rojo !== esperaRojo).map(([n]) => n);
  return { cazadas: SIEMBRAS_FRENO.length - vivas.length, total: SIEMBRAS_FRENO.length, vivas };
}

/** La tasa sobre los n últimos PR de main, con el manifiesto de hoy como exención. */
function calibra(n) {
  const exentos = exentosDe(leeManifiesto());
  const prs = cambiosBinarios(git, 'origin/main', n);
  const conHash = (c) => ({ ...c, sha256: sha256(blob(c.oid)) });
  const sinManifiesto = prs.filter((p) => decide(p.cambios.map(conHash), new Set()).rojo);
  const conManifiesto = sinManifiesto.filter((p) => decide(p.cambios.map(conHash), exentos).rojo);
  console.log(`Calibración sobre ${prs.length} PR de main: ${sinManifiesto.length} en rojo sin exención; con el manifiesto de hoy, ${conManifiesto.length} (${((conManifiesto.length / prs.length) * 100).toFixed(1)} %).`);
  for (const p of conManifiesto) {
    const fuera = p.cambios.filter((c) => !c.evidencia);
    const detalle = fuera.length ? fuera.map((c) => `${c.ruta} ${kib(c.bytes)}`).slice(0, 3).join(', ')
      : `solo evidencia: ${p.cambios.filter((c) => c.estado === 'intermedia').length} versiones intermedias recapturadas (${kib(p.cambios.reduce((s, c) => s + c.bytes, 0))})`;
    console.log(gris(`  ${p.commit.slice(0, 10)}: ${detalle}`));
  }
}

if (process.argv.includes('--calibra')) calibra(Number(process.argv[process.argv.indexOf('--calibra') + 1]) || 300);
else revisa();
