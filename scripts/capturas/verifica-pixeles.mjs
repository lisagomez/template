/**
 * MEDICION (no es prueba de gate): convertir a WebP sin perdida NO cambia un solo pixel.
 *
 * Recorre TODOS los PNG del arbol versionado, los convierte en MEMORIA (no escribe nada en el repo) y compara el
 * SHA-256 del RGBA decodificado. Imprime n/n identicos y el ahorro en bytes. Ademas prueba la idempotencia de
 * `guardaCaptura` en un directorio temporal. Exit 1 si algo falla.
 *
 * Uso: node scripts/capturas/verifica-pixeles.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { guardaCaptura, sha256Pixeles } from '../lib/captura.mjs';

const MiB = 1024 * 1024;
const raiz = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const pngs = execFileSync('git', ['ls-files', '-z', '*.png'], { cwd: raiz, encoding: 'utf8' }).split('\0').filter(Boolean);

let identicos = 0;
let antes = 0;
let despues = 0;
const fallos = [];
for (const rel of pngs) {
  try {
    const original = readFileSync(join(raiz, rel));
    const webp = await sharp(original).webp({ lossless: true, exact: true }).toBuffer();
    antes += original.length;
    despues += webp.length;
    if ((await sha256Pixeles(original)) === (await sha256Pixeles(webp))) identicos++;
    else fallos.push(`${rel}: los pixeles difieren`);
  } catch (e) {
    fallos.push(`${rel}: ${e instanceof Error ? e.message : String(e)}`);
  }
}
console.log(`pixeles identicos: ${identicos}/${pngs.length}`);
console.log(`bytes PNG ${(antes / MiB).toFixed(1)} MiB -> WebP sin perdida ${(despues / MiB).toFixed(1)} MiB ` +
  `(ahorro ${antes ? (100 * (1 - despues / antes)).toFixed(1) : '0'} %)`);

// Idempotencia: misma entrada no escribe y no mueve el mtime; pixeles distintos si escriben.
const tmp = mkdtempSync(join(tmpdir(), 'capturas-'));
const idem = [];
try {
  const [a, b] = [pngs[0], pngs.find((r) => r !== pngs[0])].map((r) => join(raiz, r));
  const destino = join(tmp, 'sub', 'captura.webp');
  const r1 = await guardaCaptura(readFileSync(a), destino);
  const viejo = new Date(Date.now() - 3600_000);
  utimesSync(destino, viejo, viejo);
  const mtime0 = statSync(destino).mtimeMs;
  const r2 = await guardaCaptura(a, destino);
  idem.push(['1a escritura escribe', r1.escrito === true]);
  idem.push(['2a igual NO escribe', r2.escrito === false]);
  idem.push(['mtime intacto', statSync(destino).mtimeMs === mtime0]);
  idem.push(['misma huella de pixeles', r1.sha256Pixeles === r2.sha256Pixeles]);
  const r3 = await guardaCaptura(b, destino);
  idem.push(['3a con pixeles distintos escribe', r3.escrito === true && r3.sha256Pixeles !== r1.sha256Pixeles]);
  let lanzo = false;
  try { await guardaCaptura(a, join(tmp, 'x.png')); } catch { lanzo = true; }
  idem.push(['destino .png se rechaza', lanzo]);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
for (const [nombre, ok] of idem) {
  console.log(`idempotencia · ${nombre}: ${ok ? 'ok' : 'FALLA'}`);
  if (!ok) fallos.push(`idempotencia: ${nombre}`);
}
if (identicos !== pngs.length || pngs.length === 0) fallos.push('no todos los PNG son identicos');
if (fallos.length) { console.error(fallos.slice(0, 20).join('\n')); process.exit(1); }
console.log('OK');
