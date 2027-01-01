#!/usr/bin/env node
// SessionStart: avisa cuando la copia de `main` donde arranca la sesión va por detrás de `origin/main`.
// La sesión carga AGENTS.md, la memoria, las rules y las skills de esa copia. Si va atrasada, el agente trabaja con
// reglas viejas sin saberlo: el 2027-01-01 la copia iba 158 commits atrás, y la sesión creyó que el modo automático
// le negaba el push, cuando la nota al día decía lo contrario desde el 2026-12-27.
// Solo avisa. Avanzar la copia lo decide el laboratorio, porque otra sesión puede estar escribiendo en ella.
// Nunca frena ni falla: cualquier error sale con 0 y en silencio.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CARGADOS = [
  ['memoria', /^\.claude\/memory\//],
  ['AGENTS.md o CLAUDE.md', /^(?:AGENTS|CLAUDE)\.md$/],
  ['rules', /^\.claude\/rules\//],
  ['skills', /^\.claude\/skills\//],
  ['settings.json', /^\.claude\/settings\.json$/],
];

/** Cuántos archivos de cada grupo que la sesión carga al arrancar cambian en `archivos`. Solo los grupos con alguno. */
export function cargadosQueCambian(archivos) {
  return CARGADOS
    .map(([grupo, re]) => [grupo, archivos.filter((a) => re.test(a)).length])
    .filter(([, n]) => n > 0);
}

/** Los archivos que llegan y que están sin guardar en la copia, como archivo o dentro de una carpeta sin guardar. */
export function choques(archivos, sucios) {
  return archivos.filter((a) => sucios.some((s) => a === s || (s.endsWith('/') && a.startsWith(s))));
}

const cuenta = (n, palabra) => (n === 1 ? `1 ${palabra}` : `${n} ${palabra}s`);

/**
 * El aviso para el agente y para la persona, o `null` si no hay nada que avisar.
 * @param {{ rama: string, detras: number, adelante: number, archivos: string[], sucios: string[], sinRed: boolean }} e
 */
export function aviso({ rama, detras, adelante, archivos, sucios, sinRed }) {
  if (rama !== 'main' || !(detras > 0)) return null;
  const cambian = cargadosQueCambian(archivos).map(([g, n]) => `${g} (${n})`).join(', ');
  const chocan = choques(archivos, sucios);
  const base = `Esta copia de main va ${cuenta(detras, 'commit')} por detrás de origin/main`
    + (sinRed ? ' (no pude traer origin/main: comparo con el último que conozco)' : '');
  const partes = [`${base}.`];
  partes.push(cambian
    ? `Lo que cargaste al arrancar puede estar viejo: cambian ${cambian}. Antes de apoyarte en una de esas reglas, lee su versión con git show origin/main:<ruta>.`
    : 'Nada de lo que se carga al arrancar cambia.');
  if (adelante > 0) partes.push(`La copia lleva además ${cuenta(adelante, 'commit')} propio${adelante === 1 ? '' : 's'}, así que no avanza en rápido.`);
  else if (chocan.length) partes.push(`Un avance rápido chocaría con ${cuenta(chocan.length, 'archivo')} sin guardar (${chocan.slice(0, 3).join(', ')}).`);
  else partes.push(`Un avance rápido (git merge --ff-only origin/main) no toca ${sucios.length ? `ninguno de ${cuenta(sucios.length, 'cambio')} sin guardar` : 'nada: no hay cambios sin guardar'}.`);
  partes.push('Avanzar la copia lo decide el laboratorio: pregúntale antes, porque otra sesión puede estar escribiendo aquí.');
  return {
    agente: partes.join(' '),
    usuario: `${base}${cambian ? `; cambian ${cambian}` : ''}.`,
  };
}

const E = (o) => ({ rama: 'main', detras: 3, adelante: 0, archivos: ['.claude/memory/MEMORY.md'], sucios: [], sinRed: false, ...o });
// [nombre, entrada, lo que el aviso al agente tiene que decir (null: no avisa)]
export const SIEMBRAS_AVISO = [
  ['atrasada con memoria nueva', E({}), 'cambian memoria (1)'],
  ['sin red', E({ sinRed: true }), 'no pude traer origin/main'],
  ['con commits propios', E({ adelante: 2 }), 'no avanza en rápido'],
  ['choca con un archivo sin guardar', E({ archivos: ['package-lock.json'], sucios: ['package-lock.json'] }), 'chocaría con 1 archivo sin'],
  ['choca dentro de una carpeta sin guardar', E({ archivos: ['docs/goals/x.md', 'docs/goals/y.md'], sucios: ['docs/goals/'] }), 'chocaría con 2 archivos sin'],
  ['cuenta cada grupo', E({ archivos: ['AGENTS.md', '.claude/rules/a.md', '.claude/skills/s/SKILL.md'] }), 'AGENTS.md o CLAUDE.md (1), rules (1), skills (1)'],
  ['control: al día', E({ detras: 0 }), null],
  ['control: otra rama', E({ rama: 'gobernanza/aviso' }), null],
  ['control: atrasada sin nada cargado', E({ archivos: ['src/app/page.tsx'] }), 'Nada de lo que se carga al arrancar cambia'],
  ['control: prefijo que no es carpeta', E({ archivos: ['docs/goals-x.md'], sucios: ['docs/goals'] }), 'no toca ninguno de 1 cambio'],
  ['control: sin cambios sin guardar', E({}), 'no toca nada: no hay cambios sin guardar'],
];

/** Las siembras que el aviso no ve como debe. */
export function pruebaAviso() {
  return SIEMBRAS_AVISO.filter(([, e, debe]) => {
    const r = aviso(e);
    return debe === null ? r !== null : !(r && r.agente.includes(debe));
  }).map(([n]) => n);
}

function git(dir, args, timeout = 3000) {
  const r = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', timeout });
  return r.status === 0 ? r.stdout : null;
}

/** `git status --porcelain -z`: la ruta de cada entrada; en un renombre, la nueva. */
function sinGuardar(dir) {
  const salida = git(dir, ['status', '--porcelain', '-z']) ?? '';
  const trozos = salida.split('\0').filter(Boolean);
  const rutas = [];
  for (let i = 0; i < trozos.length; i++) {
    rutas.push(trozos[i].slice(3));
    if (/^[RC]/.test(trozos[i])) i++;
  }
  return rutas;
}

function corre() {
  let entrada = {};
  if (!process.stdin.isTTY) {
    try { entrada = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch { entrada = {}; }
  }
  const dir = process.env.CLAUDE_PROJECT_DIR || entrada.cwd || process.cwd();
  if (git(dir, ['rev-parse', '--abbrev-ref', 'HEAD'])?.trim() !== 'main') return;
  const traer = spawnSync('git', ['-C', dir, 'fetch', '--quiet', '--no-tags', 'origin', 'main'], { timeout: 4000 });
  const conteo = git(dir, ['rev-list', '--left-right', '--count', 'HEAD...origin/main']);
  if (!conteo) return;
  const [adelante, detras] = conteo.trim().split(/\s+/).map(Number);
  const archivos = (git(dir, ['diff', '--name-only', 'HEAD...origin/main']) ?? '').split('\n').filter(Boolean);
  const r = aviso({ rama: 'main', detras, adelante, archivos, sucios: sinGuardar(dir), sinRed: traer.status !== 0 });
  if (!r) return;
  process.stdout.write(JSON.stringify({
    systemMessage: r.usuario,
    hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: r.agente },
  }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { corre(); } catch { /* un aviso que falla no puede frenar el arranque */ }
  process.exit(0);
}
