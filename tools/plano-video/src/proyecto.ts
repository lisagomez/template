/**
 * El proyecto que rinde HyperFrames: una carpeta nueva con `index.html` y `assets/`, sin `.env` ni nada más. Antes de
 * rendir se revisa entero (`revisaProyecto`): ninguna dirección de red, ningún script, marco, enlace, base ni `@import`,
 * y toda ruta (`src`, `href`, `url()`) dentro de `assets/`; y nada que suene: ni `<audio>`, ni `<video>`, ni un archivo
 * de audio o video (RF-72: el único sonido de un video es la voz de su guion, que pone su estación (RF-72)). El compilador no produce nada de eso; si algo lo trae, el
 * render no corre y dice qué encontró. Debajo queda el aislamiento de red del render, por si algo se escapara.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { RUTA_AVATAR, RUTA_VOZ, type Compilado } from './compila.js';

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

/** La única etiqueta de sonido que se admite: la voz del guion, como la escribe `compila`. */
const ETIQUETA_VOZ = new RegExp(`<audio id="voz" class="clip" data-start="0" data-duration="[0-9.]+" data-track-index="0" src="${RUTA_VOZ}"></audio>`, 'g');
/** El único video que se admite (fase 7b): el avatar, MUDO, como lo escribe `compila`. */
export const ETIQUETA_AVATAR = new RegExp(`<video id="avatar" class="clip avatar" data-start="0" data-duration="[0-9.]+" data-track-index="1" src="${RUTA_AVATAR}" muted playsinline></video>`, 'g');
const cuantas = (texto: string, r: RegExp) => (texto.match(r) ?? []).length;

/**
 * Por qué este proyecto no se rinde, o `null` si solo pide lo suyo. Con `voz` (su huella), admite exactamente esa pista en
 * `assets/voz.wav` y su etiqueta; con `avatar` (su huella), exactamente ese clip en `assets/avatar.mp4` y su etiqueta muda.
 * Cualquier otro sonido o video se rechaza.
 */
export function revisaProyecto(dir: string, o: { readonly voz?: string | null; readonly avatar?: string | null } = {}): string | null {
  if (o.avatar && !o.voz) return 'el avatar dice la voz del guion: sin voz no hay avatar';
  for (const archivo of archivosDe(dir)) {
    const rel = relative(dir, archivo);
    if (rel === '.env' || rel.endsWith('/.env')) return `el proyecto trae un .env (${rel})`;
    if (o.voz && rel === RUTA_VOZ) {
      const huella = `sha256:${createHash('sha256').update(readFileSync(archivo)).digest('hex')}`;
      if (huella !== o.voz) return `${rel} no es la voz del guion: su huella no es la grabada`;
      continue;
    }
    if (o.avatar && rel === RUTA_AVATAR) {
      const huella = `sha256:${createHash('sha256').update(readFileSync(archivo)).digest('hex')}`;
      if (huella !== o.avatar) return `${rel} no es el avatar que se pidió: su huella no es la guardada`;
      continue;
    }
    if (MEDIOS.has(extname(archivo).toLowerCase())) return `${rel} es audio o video: el único sonido de un video es la voz de su guion, que pone su estación (RF-72)`;
    if (!TEXTOS.has(extname(archivo).toLowerCase())) continue;
    const leido = readFileSync(archivo, 'utf8');
    const etiquetas = o.voz && rel === 'index.html' ? cuantas(leido, ETIQUETA_VOZ) : 0;
    if (o.voz && rel === 'index.html' && etiquetas !== 1) return `index.html tiene que llevar la voz del guion una vez, y la lleva ${etiquetas}`;
    const avatares = o.avatar && rel === 'index.html' ? cuantas(leido, ETIQUETA_AVATAR) : 0;
    if (o.avatar && rel === 'index.html' && avatares !== 1) return `index.html tiene que llevar el avatar mudo una vez, y lo lleva ${avatares}`;
    let texto = etiquetas ? leido.replace(ETIQUETA_VOZ, '') : leido;
    if (avatares) texto = texto.replace(ETIQUETA_AVATAR, '');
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
