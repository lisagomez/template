#!/usr/bin/env node
/**
 * Sirve turno25.com en local CON sus cabeceras: sirve `sitios/turno25/public/` (lo que se despliega, al día con
 * `node sitios/turno25/genera.mjs`) aplicando lo que dice `public/_headers`, CSP incluida. Así una fuente pedida
 * fuera, un script en línea o un estilo bloqueado se ven en la consola igual que en Cloudflare.
 *
 * Uso:  node scripts/marca/sirve-landing.mjs [--puerto 4325] [--borradores | --dir <carpeta>]
 *       --borradores arma antes la vista (`genera.mjs --vista`, borradores incluidos) en una carpeta temporal
 * Lo importa `vitrina.mjs` (las mediciones), que lo arranca y lo cierra solo.
 */
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdtempSync } from 'node:fs';
import { join, resolve, dirname, extname, normalize, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SITIO = join(RAIZ, 'sitios/turno25');
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8', '.json': 'application/json',
};

/** Las cabeceras del bloque `/*` de _headers (el único que usa el sitio). */
export function cabeceras(texto) {
  const lineas = texto.split('\n');
  const inicio = lineas.findIndex((l) => l.trim() === '/*');
  const fuera = {};
  for (const l of lineas.slice(inicio + 1)) {
    if (!/^\s+\S/.test(l)) break;
    const i = l.indexOf(':');
    fuera[l.slice(0, i).trim()] = l.slice(i + 1).trim();
  }
  return fuera;
}

export function armaVista() {
  const dir = mkdtempSync(join(tmpdir(), 'turno25-vista-'));
  execFileSync(process.execPath, [join(SITIO, 'genera.mjs'), '--vista', dir], { stdio: 'pipe' });
  return dir;
}

export function sirve({ dir = join(SITIO, 'public'), puerto = 4325 } = {}) {
  const extra = cabeceras(readFileSync(join(SITIO, 'public/_headers'), 'utf8'));
  const servidor = createServer((req, res) => {
    let ruta;
    try { ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end('ruta mal codificada'); return; }
    let archivo = normalize(join(dir, ruta));
    if (archivo !== dir && !archivo.startsWith(dir + sep)) { res.writeHead(403).end(); return; }
    if (existsSync(archivo) && statSync(archivo).isDirectory()) archivo = join(archivo, 'index.html');
    if (!existsSync(archivo)) { res.writeHead(404, extra).end('no existe'); return; }
    res.writeHead(200, { ...extra, 'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream' });
    res.end(readFileSync(archivo));
  });
  return new Promise((ok) => servidor.listen(puerto, '127.0.0.1', () => ok({ servidor, url: `http://127.0.0.1:${puerto}`, dir, cabeceras: extra })));
}

const esPrincipal = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (esPrincipal) {
  const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? d : process.argv[i + 1]; };
  const dir = process.argv.includes('--borradores') ? armaVista() : arg('dir') ? resolve(arg('dir')) : undefined;
  const servido = await sirve({ puerto: Number(arg('puerto', 4325)), ...(dir ? { dir } : {}) });
  console.log(`✓ turno25.com con las cabeceras de _headers en ${servido.url}  ·  carpeta ${servido.dir}`);
}
