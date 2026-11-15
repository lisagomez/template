#!/usr/bin/env node
/**
 * Baja una vez el navegador fijado del render (`navegador.json`) a `.navegador/` con `@puppeteer/browsers` (lo trae
 * HyperFrames) y comprueba su huella. Si la huella no es la fijada, lo dice y sale con 1: no se rinde con otro
 * navegador. Cambiar de versión es un CDC: se edita `navegador.json` con la versión y la huella nuevas.
 *
 * Uso: npm run navegador (en tools/plano-video)
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const fijado = JSON.parse(readFileSync(join(raiz, 'navegador.json'), 'utf8'));
const ruta = join(raiz, fijado.archivo);
if (!existsSync(ruta)) {
  execFileSync('npx', ['--no-install', '@puppeteer/browsers', 'install', `chrome-headless-shell@${fijado.version}`, '--path', join(raiz, '.navegador')], { stdio: 'inherit' });
}
const huella = `sha256:${createHash('sha256').update(readFileSync(ruta)).digest('hex')}`;
if (huella !== fijado.huella) {
  console.error(`✗ el navegador bajado no es el fijado: su huella es ${huella} y se esperaba ${fijado.huella}. No se usa.`);
  process.exit(1);
}
console.log(`✓ navegador fijado: chrome-headless-shell ${fijado.version}, huella ${huella.slice(0, 23)}…`);
