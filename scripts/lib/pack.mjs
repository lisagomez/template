/**
 * Lo que un rango de commits mete al pack, en binarios. Lo comparten la línea base (calibración sobre los últimos PR)
 * y el freno `revisa:binarios` (el PR en curso): un solo cálculo, no dos que deriven.
 *
 * «Lo que mete al pack» son TODOS los blobs alcanzables desde el final del rango y no desde su base
 * (`git rev-list --objects fin ^base`), también las versiones intermedias que el PR recapturó y ya no están en su
 * árbol. El diff final no las ve: en los 300 últimos PR de `main` (d199b790) da 0 modificaciones binarias, y esos PR
 * metieron 36,3 MiB de versiones intermedias, un tercio de todo su crecimiento binario.
 */
import { execFileSync } from 'node:child_process';
import { esBinario, esEvidencia } from './binarios.mjs';

export const creaGit = (raiz) => (args, input) =>
  execFileSync('git', args, { cwd: raiz, encoding: 'utf8', input, maxBuffer: 1 << 30 });

/** Tipo y tamaños (crudo y en disco) de una lista de oids, en una sola llamada a `cat-file`. */
export function metaObjetos(git, oids) {
  if (!oids.length) return new Map();
  return new Map(git(['cat-file', '--batch-check=%(objectname) %(objecttype) %(objectsize) %(objectsize:disk)'],
    oids.join('\n') + '\n').split('\n').filter(Boolean).map((l) => {
    const [oid, tipo, crudo, disco] = l.split(' ');
    return [oid, { tipo, crudo: Number(crudo), disco: Number(disco) }];
  }));
}

const objetosDe = (git, rango) => git(['rev-list', '--objects', ...rango]).split('\n').filter(Boolean)
  .map((l) => { const i = l.indexOf(' '); return i < 0 ? { oid: l, ruta: '' } : { oid: l.slice(0, i), ruta: l.slice(i + 1) }; });

/**
 * Los blobs binarios que `fin` añade sobre `base` (base `null` = desde la raíz), clasificados: `alta` (ruta nueva que
 * quedó en el árbol), `reemplazo` (ruta que ya existía en la base) o `intermedia` (una versión que no quedó).
 */
export function binariosNuevos(git, base, fin, meta = null) {
  const nuevos = objetosDe(git, base ? [fin, `^${base}`] : [fin]).filter((o) => o.ruta && esBinario(o.ruta));
  if (!nuevos.length) return [];
  const m = meta ?? metaObjetos(git, nuevos.map((o) => o.oid));
  const blobs = nuevos.filter((o) => m.get(o.oid)?.tipo === 'blob');
  const arbol = new Set(git(['ls-tree', '-r', fin]).split('\n').map((l) => l.split(/\s+/)[2]));
  const antes = base ? new Set(git(['ls-tree', '-r', '--name-only', base]).split('\n')) : new Set();
  return blobs.map((o) => ({
    oid: o.oid, ruta: o.ruta, bytes: m.get(o.oid).crudo, evidencia: esEvidencia(o.ruta),
    estado: !arbol.has(o.oid) ? 'intermedia' : antes.has(o.ruta) ? 'reemplazo' : 'alta',
  }));
}

/** Lo que trajo cada uno de los `n` últimos commits de primer padre de `sha` (cada PR, en `main`). */
export function cambiosBinarios(git, sha, n, meta = null) {
  return git(['rev-list', '--first-parent', '-n', String(n), sha]).split('\n').filter(Boolean).map((c) => {
    const padres = git(['rev-list', '--parents', '-n', '1', c]).trim().split(' ').slice(1);
    return { commit: c, merge: padres.length > 1, cambios: binariosNuevos(git, padres[0] ?? null, c, meta) };
  });
}
