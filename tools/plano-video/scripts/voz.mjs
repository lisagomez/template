#!/usr/bin/env node
/**
 * Baja una vez la voz local fijada en `voz.json` a `.voz/`: el runtime (`sherpa-onnx-node`, versiones exactas y sin
 * scripts de instalación), la voz Piper y el transcriptor Parakeet. Cada archivo se comprueba por su huella antes de
 * abrirlo; si no es el fijado, se borra y sale con 1. Nada del contenido de un cliente sale: solo se baja.
 *
 * Uso: npm run voz (en tools/plano-video)
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const fijado = JSON.parse(readFileSync(join(raiz, 'voz.json'), 'utf8'));
const base = join(raiz, '.voz');
const modelos = join(base, 'modelos');
const runtime = join(base, 'runtime');
mkdirSync(modelos, { recursive: true });

async function huellaDe(ruta) {
  const h = createHash('sha256');
  for await (const trozo of createReadStream(ruta)) h.update(trozo);
  return `sha256:${h.digest('hex')}`;
}

async function modelo(p) {
  if (existsSync(join(modelos, p.carpeta))) return `${p.carpeta}: ya estaba`;
  const tar = join(base, `${p.carpeta}.tar.bz2`);
  const parcial = `${tar}.parcial`;
  execFileSync('curl', ['-fsSL', '--retry', '3', '-o', parcial, p.url], { stdio: ['ignore', 'ignore', 'inherit'] });
  const huella = await huellaDe(parcial);
  if (huella !== p.huella) {
    rmSync(parcial, { force: true });
    throw new Error(`${p.carpeta}: la huella bajada es ${huella.slice(0, 19)}… y se esperaba ${p.huella.slice(0, 19)}…; se borró`);
  }
  renameSync(parcial, tar);
  execFileSync('tar', ['-xjf', tar, '-C', modelos]);
  rmSync(tar);
  return `${p.carpeta}: bajado y comprobado (${p.mb} MB)`;
}

function instalaRuntime() {
  const paquetes = Object.entries(fijado.runtime.paquetes);
  const leeVersion = (n) => { try { return JSON.parse(readFileSync(join(runtime, 'node_modules', n, 'package.json'), 'utf8')).version; } catch { return null; } };
  if (paquetes.every(([n, v]) => leeVersion(n) === v)) return 'runtime: ya estaba';
  mkdirSync(runtime, { recursive: true });
  if (!existsSync(join(runtime, 'package.json'))) writeFileSync(join(runtime, 'package.json'), '{"name":"plano-video-voz","private":true}\n');
  execFileSync('npm', ['install', '--no-audit', '--no-fund', '--ignore-scripts', '--save-exact', '--loglevel', 'error', ...paquetes.map(([n, v]) => `${n}@${v}`)], { cwd: runtime, stdio: ['ignore', 'ignore', 'inherit'] });
  const distintos = paquetes.filter(([n, v]) => leeVersion(n) !== v);
  if (distintos.length) throw new Error(`runtime: no quedó la versión fijada de ${distintos.map(([n]) => n).join(', ')}`);
  execFileSync('npm', ['audit', 'signatures', '--loglevel', 'error'], { cwd: runtime, stdio: ['ignore', 'ignore', 'inherit'] });
  return `runtime: ${paquetes.map(([n, v]) => `${n}@${v}`).join(', ')}, firmas del registro verificadas`;
}

try {
  console.log(`✓ ${instalaRuntime()}`);
  console.log(`✓ ${await modelo(fijado.voz)}`);
  console.log(`✓ ${await modelo(fijado.transcriptor)}`);
} catch (e) {
  console.error(`✗ ${e instanceof Error ? e.message : String(e)}`);
  process.exit(1);
}
