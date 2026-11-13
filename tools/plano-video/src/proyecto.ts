/**
 * El proyecto que rinde HyperFrames: una carpeta nueva con `index.html` y `assets/`, sin `.env` ni nada más. Antes de
 * rendir se revisa entero (`revisaProyecto`): ninguna dirección de red, ningún script, marco, enlace, base ni `@import`,
 * y toda ruta (`src`, `href`, `url()`) dentro de `assets/`; y nada que suene: ni `<audio>`, ni `<video>`, ni un archivo
 * de audio o video (RF-72: el único sonido de un video es la voz de su guion, que pone su estación (RF-72)). El compilador no produce nada de eso; si algo lo trae, el
 * render no corre y dice qué encontró. Debajo queda el aislamiento de red del render, por si algo se escapara.
 */
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import type { Compilado } from './compila.js';

export function escribeProyecto(dir: string, c: Compilado): void {
  mkdirSync(dir, { recursive: true });
  if (readdirSync(dir).length) throw new Error('la carpeta del proyecto tiene que estar vacía');
  writeFileSync(join(dir, 'index.html'), c.html);
  for (const [ruta, bytes] of c.archivos) {
    if (!/^assets\/[a-z0-9._/-]+$/.test(ruta) || ruta.split('/').includes('..')) throw new Error(`ruta de archivo no válida: ${ruta}`);
    mkdirSync(dirname(join(dir, ruta)), { recursive: true });
    writeFileSync(join(dir, ruta), bytes);
  }
}

const TEXTOS = new Set(['.html', '.htm', '.css', '.js', '.mjs', '.svg', '.json', '.xml', '.txt']);
const PROHIBIDO = /<\s*(script|iframe|object|embed|link|base|meta\s+http-equiv|portal|frame)\b|@import\b|\b(?:https?|wss?|ftp|file|blob|data|javascript):/i;
const RUTA_LOCAL = /^assets\/[a-z0-9._/-]+$/i;
/** Lo que podría sonar: HyperFrames mezcla el audio de estos elementos en el video. */
const SONIDO = /<\s*(audio|video|source|track)\b/i;
const MEDIOS = new Set(['.mp3', '.wav', '.ogg', '.oga', '.opus', '.m4a', '.aac', '.flac', '.mp4', '.m4v', '.webm', '.mov', '.mkv']);

function archivosDe(dir: string): string[] {
  return readdirSync(dir).flatMap((a) => {
    const r = join(dir, a);
    return statSync(r).isDirectory() ? archivosDe(r) : [r];
  });
}

/** Por qué este proyecto no se rinde, o `null` si solo pide lo suyo. */
export function revisaProyecto(dir: string): string | null {
  for (const archivo of archivosDe(dir)) {
    const rel = relative(dir, archivo);
    if (rel === '.env' || rel.endsWith('/.env')) return `el proyecto trae un .env (${rel})`;
    if (MEDIOS.has(extname(archivo).toLowerCase())) return `${rel} es audio o video: el único sonido de un video es la voz de su guion, que pone su estación (RF-72)`;
    if (!TEXTOS.has(extname(archivo).toLowerCase())) continue;
    const texto = readFileSync(archivo, 'utf8');
    const prohibido = PROHIBIDO.exec(texto);
    if (prohibido) return `${rel} pide algo de fuera o que corre en el navegador: «${prohibido[0]}»`;
    const suena = SONIDO.exec(texto);
    if (suena) return `${rel} trae «${suena[0]}»: el único sonido de un video es la voz de su guion, que pone su estación (RF-72)`;
    if (/(^|[\s("'=])\/\/[a-z0-9]/i.test(texto)) return `${rel} pide algo de la red (una dirección que empieza con //)`;
    const rutas = [...texto.matchAll(/\b(?:src|href|poster|srcset)\s*=\s*["']?([^"'\s>]+)/gi), ...texto.matchAll(/url\(\s*["']?([^"')]+)/gi)].map((m) => m[1]!);
    const ajena = rutas.find((r) => !RUTA_LOCAL.test(r) || r.split('/').includes('..'));
    if (ajena !== undefined) return `${rel} pide «${ajena.slice(0, 80)}», fuera de assets/`;
  }
  return null;
}
