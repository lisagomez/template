/**
 * Lo que el selector necesita del repo, cargado una vez: padrón, scripts npm, suites de `tools/`, archivos versionados
 * y el grafo de dependencias. Lo usan `plan.mjs` (el PR en curso), `simula.mjs` (los últimos PR) y las siembras.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cargaManifiesto, gatesDelPerfil } from '../lib/gates.mjs';
import { construyeGrafo, raices } from '../lib/selector.mjs';

export function cargaContexto(raiz, perfil = 'validate') {
  const manifiesto = cargaManifiesto(raiz);
  const scripts = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8')).scripts ?? {};
  const archivos = execFileSync('git', ['ls-files', '-z'], { cwd: raiz, encoding: 'utf8', maxBuffer: 1 << 28 }).split('\0').filter((a) => a && existsSync(join(raiz, a)));
  const suites = archivos.filter((a) => /^tools\/[^/]+\/package\.json$/.test(a))
    .filter((a) => { try { return Boolean(JSON.parse(readFileSync(join(raiz, a), 'utf8')).scripts?.prueba); } catch { return false; } })
    .map((a) => a.split('/')[1]).sort();
  const grafo = construyeGrafo(archivos, (a) => readFileSync(join(raiz, a), 'utf8'));
  const gates = gatesDelPerfil(manifiesto, perfil).map((g) => g.nombre);
  return { manifiesto, scripts, archivos, suites, grafo, gatesDelPerfil: gates, raicesDe: raices(manifiesto, scripts, suites) };
}

/**
 * Lo que toca el PR: lo commiteado desde `base` y lo que está sin commitear. Va con `--no-renames` porque el CI clona
 * sin contenidos (`filter: blob:none`, sin credenciales): para decidir si un borrado más un alta son un renombre, git
 * lee los dos contenidos, pide a GitHub el que falta y el plan se cae (#385, que borraba un borrador). Al selector le
 * bastan los nombres, y así recibe las dos rutas, la vieja y la nueva.
 */
export function cambiados(raiz, base) {
  const git = (args) => execFileSync('git', args, { cwd: raiz, encoding: 'utf8' }).trim();
  const commiteados = git(['diff', '--name-only', '--no-renames', `${base}...HEAD`]).split('\n').filter(Boolean);
  const sinCommitear = git(['status', '--porcelain', '--no-renames', '--untracked-files=all']).split('\n').filter(Boolean).map((l) => l.slice(3));
  return [...new Set([...commiteados, ...sinCommitear])];
}
