/**
 * El manifiesto de la evidencia que vive fuera del árbol (`evidencia.manifest.json`) y su revisión, pura.
 *
 * La evidencia visual de `docs/goals/` y `.claude/goals/` (capturas de goals cerrados) sale del árbol a los assets de
 * un release DEL MISMO repo privado —decisión del laboratorio del 2026-11-20: ni Git LFS ni Supabase Storage— y el
 * manifiesto la ata por hash: ruta, sha256, bytes y el blob de git que la tenía. `npm run evidencia -- trae` la
 * restaura en cualquier clon y verifica cada sha256; si el release no está, la saca de la historia (que no se
 * reescribe: 377 citas a SHA dependen de ella).
 *
 * `en_arbol` es la otra exención del freno `revisa:binarios`: un binario grande que se queda en el árbol a propósito
 * (un asset de `public/`, un fixture) se declara con su motivo, y el diff lo enseña.
 */
import { createHash } from 'node:crypto';
import { extname } from 'node:path';
import { CARPETAS_EVIDENCIA, esEvidencia } from './binarios.mjs';

export const MANIFIESTO_EVIDENCIA = 'evidencia.manifest.json';
// Con prefijo: 64 hex sueltos tienen la forma de un token sin prefijo y `audita:secretos` los caza; `sha256:` los
// declara anclas públicas.
export const sha256 = (buf) => `sha256:${createHash('sha256').update(buf).digest('hex')}`;
/** Los assets se nombran por contenido: dos rutas con los mismos bytes comparten un asset. */
export const nombreAsset = (e) => `${e.sha256.replace(/^sha256:/, '')}${extname(e.ruta).toLowerCase()}`;

const HEX64 = /^sha256:[0-9a-f]{64}$/;
const HEX40 = /^[0-9a-f]{40}$/;
const CLAVES_ALMACEN = ['tipo', 'repo', 'tag'];

/** `dueño/repo` de un remoto de GitHub (https o ssh), o null si no es de GitHub. */
export function repoDeOrigen(url) {
  const m = /github\.com[:/]([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(String(url ?? '').trim());
  return m ? `${m[1]}/${m[2]}` : null;
}

/** El perímetro: solo un release del mismo repo, y nada más en `almacen` que pueda apuntar a otro sitio. */
export function revisaAlmacen(almacen, repoOrigen) {
  const e = [];
  if (!almacen || typeof almacen !== 'object') return ['sin `almacen`: no se sabe dónde vive la evidencia'];
  if (almacen.tipo !== 'release-github') e.push(`almacen.tipo «${almacen.tipo}»: la evidencia solo va a un release de GitHub del mismo repo`);
  if (!repoOrigen) e.push('el remoto `origin` no es de GitHub: no hay release del mismo repo al que atar la evidencia');
  else if (almacen.repo !== repoOrigen) e.push(`almacen.repo «${almacen.repo}» no es este repo (${repoOrigen}): fuera del perímetro`);
  if (!/^evidencia-[\w.-]+$/.test(almacen.tag ?? '')) e.push(`almacen.tag «${almacen.tag}» no tiene la forma evidencia-<algo>`);
  const extra = Object.keys(almacen).filter((k) => !CLAVES_ALMACEN.includes(k));
  if (extra.length) e.push(`almacen lleva ${extra.join(', ')}: nada más que tipo, repo y tag (un URL apuntaría fuera del perímetro)`);
  return e;
}

function revisaEntradas(lista, nombre, exige) {
  const e = [];
  if (!Array.isArray(lista)) return [`\`${nombre}\` tiene que ser una lista`];
  const vistas = new Set();
  for (const x of lista) {
    const donde = `${nombre}: ${x?.ruta ?? '(sin ruta)'}`;
    if (typeof x?.ruta !== 'string' || !x.ruta) { e.push(`${donde}: sin ruta`); continue; }
    if (vistas.has(x.ruta)) e.push(`${donde}: ruta duplicada`);
    vistas.add(x.ruta);
    if (!HEX64.test(x.sha256 ?? '')) e.push(`${donde}: sha256 inválido`);
    if (!Number.isInteger(x.bytes) || x.bytes <= 0) e.push(`${donde}: bytes inválido`);
    e.push(...exige(x).map((m) => `${donde}: ${m}`));
  }
  return e;
}

/** Errores de forma y de perímetro del manifiesto (vacío = bien formado). */
export function revisaForma(m, repoOrigen) {
  if (!m || m.version !== 1) return ['el manifiesto no existe o no es la versión 1'];
  return [
    ...revisaAlmacen(m.almacen, repoOrigen),
    ...revisaEntradas(m.archivos, 'archivos', (x) => [
      ...(esEvidencia(x.ruta) ? [] : ['no es evidencia de docs/goals/ ni .claude/goals/']),
      ...(x.blob === undefined || HEX40.test(x.blob) ? [] : ['blob inválido']),
    ]),
    ...revisaEntradas(m.en_arbol ?? [], 'en_arbol', (x) => (typeof x.motivo === 'string' && x.motivo.trim().length >= 10 ? [] : ['sin motivo (al menos una frase)'])),
  ];
}

/** Enlaces de imagen RELATIVOS de un Markdown, fuera de los bloques de código. */
export function enlacesDeImagen(rutaMd, texto) {
  const sinCodigo = texto.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/`[^`\n]*`/g, '');
  const destinos = [
    ...[...sinCodigo.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map((m) => m[1]),
    ...[...sinCodigo.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)].map((m) => m[1]),
  ];
  const dir = rutaMd.includes('/') ? rutaMd.slice(0, rutaMd.lastIndexOf('/')) : '';
  return destinos.filter((d) => !/^(?:[a-z]+:|\/\/|#|data:)/i.test(d)).map((d) => {
    const partes = (d.startsWith('/') ? d.slice(1) : `${dir}/${d}`).split('/');
    const salida = [];
    for (const p of partes) { if (p === '..') salida.pop(); else if (p && p !== '.') salida.push(decodeURIComponent(p.split(/[?#]/)[0])); }
    return salida.join('/');
  });
}

/**
 * La revisión entera, pura sobre sus entradas (las siembras la llaman con entradas mutadas):
 *   rastreados: Map ruta → sha256 de lo versionado que el manifiesto nombra · enDisco: Map ruta → sha256 de lo restaurado
 *   markdown: [{ ruta, texto }] · existe: (ruta) => boolean en el árbol versionado · ignorados: Set de lo que .gitignore ignora
 *   versionados: [ruta] de TODA la evidencia binaria del índice, la nombre o no el manifiesto
 */
export function revisaEvidencia({ manifiesto, repoOrigen, rastreados, enDisco, markdown, existe, ignorados, versionados = [] }) {
  const errores = revisaForma(manifiesto, repoOrigen);
  if (errores.length) return errores;
  // Ninguna evidencia se queda en el árbol sin decidirlo: la que entra por un merge de main (versionada antes de que
  // .gitignore la frenara) o con `git add -f` va al manifiesto o se declara `en_arbol` con su motivo.
  const decididas = new Set([...manifiesto.archivos, ...(manifiesto.en_arbol ?? [])].map((x) => x.ruta));
  for (const r of versionados.filter((x) => !decididas.has(x))) {
    errores.push(`${r}: evidencia versionada que el manifiesto no nombra: \`npm run evidencia -- manifiesta\` y \`saca\` (o \`permite\` si se queda a propósito)`);
  }
  for (const x of manifiesto.archivos) {
    const enArbol = rastreados.get(x.ruta);
    if (enArbol !== undefined && enArbol !== x.sha256) errores.push(`${x.ruta}: versionado con otro contenido que el del manifiesto`);
    const local = enDisco.get(x.ruta);
    if (enArbol === undefined && !ignorados.has(x.ruta)) errores.push(`${x.ruta}: fuera del árbol pero NO ignorada: un \`git add -A\` la volvería a versionar (falta su regla en .gitignore)`);
    if (enArbol === undefined && local !== undefined && local !== x.sha256) errores.push(`${x.ruta}: la copia restaurada no coincide (sha256): \`npm run evidencia -- trae\``);
  }
  for (const x of manifiesto.en_arbol ?? []) {
    if (rastreados.get(x.ruta) !== undefined && rastreados.get(x.ruta) !== x.sha256) errores.push(`${x.ruta}: en_arbol con otro contenido que el declarado`);
  }
  // Lo que este cambio garantiza: sacar la evidencia no rompe ninguna imagen. Se revisan los enlaces que apuntan a las
  // carpetas de evidencia y los que salen de ellas; una imagen rota en otra parte del repo no es de este gate.
  const conocidas = new Set(manifiesto.archivos.map((x) => x.ruta));
  const enEvidencia = (r) => CARPETAS_EVIDENCIA.some((c) => r.startsWith(c));
  for (const { ruta, texto } of markdown) {
    for (const destino of enlacesDeImagen(ruta, texto).filter((d) => enEvidencia(ruta) || enEvidencia(d))) {
      if (!existe(destino) && !conocidas.has(destino)) errores.push(`${ruta}: imagen rota → ${destino} (ni en el árbol ni en el manifiesto)`);
    }
  }
  return errores;
}
