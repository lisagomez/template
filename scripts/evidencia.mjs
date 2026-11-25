#!/usr/bin/env node
/**
 * La evidencia de goals fuera del árbol: manifiesto, restauración y verificación (goal optimiza-repo, fase 2).
 *
 *   manifiesta [--tag T]   escribe evidencia.manifest.json con la evidencia versionada (ruta, sha256, bytes, blob)
 *   registra <ruta…>       una captura NUEVA entra al manifiesto en vez de al árbol (queda ignorada en este clon)
 *   permite <ruta> <motivo>  un binario grande que se queda en el árbol a propósito (exención del freno)
 *   prepara <dir>          deja cada asset en <dir>/<sha256>.<ext> y escribe el script de subida para el laboratorio
 *   saca                   saca del índice la evidencia del manifiesto (sigue en disco, en la historia y en el release)
 *   trae [--fuente release|git|<dir>]   restaura lo que falte y verifica cada sha256 (por defecto: release y luego
 *                          git; con --fuente, SOLO esa fuente: `--fuente release` es la prueba del almacén)
 *   verifica               el gate `verifica:evidencia`: forma, perímetro, hashes, imágenes rotas y sus siembras
 *
 * La subida al release no la hace este script: la hace el laboratorio con el script que escribe `prepara` (el
 * clasificador de auto mode frena las subidas, y publicar es suyo).
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { esEvidencia } from './lib/binarios.mjs';
import { creaGit } from './lib/pack.mjs';
import { MANIFIESTO_EVIDENCIA, nombreAsset, repoDeOrigen, revisaEvidencia, revisaForma, sha256 } from './lib/evidencia.mjs';
import { SIEMBRAS_EVIDENCIA } from './lib/siembras-evidencia.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const git = creaGit(raiz);
const rojo = (s) => `\x1b[31m${s}\x1b[0m`;
const verde = (s) => `\x1b[32m${s}\x1b[0m`;
const gris = (s) => `\x1b[2m${s}\x1b[0m`;
const TAG_POR_DEFECTO = 'evidencia-2026-11';

const rutaManifiesto = join(raiz, MANIFIESTO_EVIDENCIA);
const leeManifiesto = () => (existsSync(rutaManifiesto) ? JSON.parse(readFileSync(rutaManifiesto, 'utf8')) : null);
const escribeManifiesto = (m) => {
  const orden = (xs) => [...xs].sort((a, b) => a.ruta.localeCompare(b.ruta));
  const salida = { ...m, archivos: orden(m.archivos), en_arbol: orden(m.en_arbol ?? []) };
  writeFileSync(rutaManifiesto, `${JSON.stringify(salida, null, 2)}\n`);
};
const repoOrigen = () => { try { return repoDeOrigen(git(['remote', 'get-url', 'origin']).trim()); } catch { return null; } };

/** Lo versionado del índice: ruta → oid del blob. */
function indice() {
  return new Map(git(['ls-files', '-s', '-z']).split('\0').filter(Boolean).map((l) => {
    const [meta, ruta] = l.split('\t');
    return [ruta, meta.split(' ')[1]];
  }));
}
const bytesDeBlob = (oid) => execFileSync('git', ['cat-file', 'blob', oid], { cwd: raiz, maxBuffer: 1 << 30 });

function manifiesta(tag) {
  const previo = leeManifiesto();
  const idx = indice();
  const versionada = [...idx].filter(([ruta]) => esEvidencia(ruta)).map(([ruta, blob]) => {
    const b = bytesDeBlob(blob);
    return { ruta, sha256: sha256(b), bytes: b.length, blob };
  });
  const fuera = (previo?.archivos ?? []).filter((x) => !idx.has(x.ruta));
  const m = {
    _ALTO: 'Lo escribe `npm run evidencia -- manifiesta|registra|permite`: no se edita a mano. Lo verifica `verifica:evidencia`.',
    version: 1,
    almacen: previo?.almacen ?? { tipo: 'release-github', repo: repoOrigen(), tag: tag ?? TAG_POR_DEFECTO },
    archivos: [...fuera, ...versionada],
    en_arbol: previo?.en_arbol ?? [],
  };
  escribeManifiesto(m);
  const total = m.archivos.reduce((s, x) => s + x.bytes, 0);
  console.log(verde(`✓ ${MANIFIESTO_EVIDENCIA}: ${m.archivos.length} archivos (${(total / 2 ** 20).toFixed(1)} MiB), ${new Set(m.archivos.map((x) => x.sha256)).size} assets distintos`));
}

function registra(rutas) {
  const m = leeManifiesto() ?? (manifiesta(), leeManifiesto());
  const idx = indice();
  for (const ruta of rutas) {
    if (!esEvidencia(ruta)) throw new Error(`${ruta}: no es evidencia de docs/goals/ ni .claude/goals/`);
    if (idx.has(ruta)) throw new Error(`${ruta}: ya está versionado; para sacarlo, \`npm run evidencia -- saca\``);
    const b = readFileSync(join(raiz, ruta));
    m.archivos = m.archivos.filter((x) => x.ruta !== ruta).concat({ ruta, sha256: sha256(b), bytes: b.length });
  }
  escribeManifiesto(m);
  console.log(verde(`✓ ${rutas.length} registrada(s) en el manifiesto (el .gitignore de la evidencia ya las ignora).`));
  console.log(gris('  Hasta subirlas al release solo existen en este disco: `npm run evidencia -- prepara <dir>` y el paso del laboratorio.'));
}

function permite(ruta, motivo) {
  const m = leeManifiesto() ?? (manifiesta(), leeManifiesto());
  const b = readFileSync(join(raiz, ruta));
  m.en_arbol = (m.en_arbol ?? []).filter((x) => x.ruta !== ruta).concat({ ruta, sha256: sha256(b), bytes: b.length, motivo });
  escribeManifiesto(m);
  console.log(verde(`✓ ${ruta} declarado en el árbol a propósito: «${motivo}»`));
}

/** Los bytes de una entrada desde lo que haya: el disco, el blob de git o un directorio de assets. */
function bytesDe(x, fuente) {
  if (fuente === 'git') return x.blob ? bytesDeBlob(x.blob) : null;
  if (fuente === 'disco') return existsSync(join(raiz, x.ruta)) ? readFileSync(join(raiz, x.ruta)) : null;
  const p = join(fuente, nombreAsset(x));
  return existsSync(p) ? readFileSync(p) : null;
}

function prepara(dir) {
  const m = leeManifiesto();
  const errores = revisaForma(m, repoOrigen());
  if (errores.length) throw new Error(`manifiesto inválido: ${errores[0]}`);
  mkdirSync(dir, { recursive: true });
  const sumas = new Map();
  for (const x of m.archivos) {
    if (sumas.has(nombreAsset(x))) continue;
    const b = bytesDe(x, 'disco') ?? bytesDe(x, 'git');
    if (!b || sha256(b) !== x.sha256) throw new Error(`${x.ruta}: no hay bytes con el sha256 del manifiesto`);
    writeFileSync(join(dir, nombreAsset(x)), b);
    sumas.set(nombreAsset(x), x.sha256);
  }
  writeFileSync(join(dir, 'SHA256SUMS'), [...sumas].map(([n, s]) => `${s.replace(/^sha256:/, '')}  ${n}`).join('\n') + '\n');
  const script = join(homedir(), 'optimiza-repo-sube-evidencia.sh');
  const { repo, tag } = m.almacen;
  writeFileSync(script, `#!/usr/bin/env bash\n# Sube la evidencia al release ${tag} de ${repo} (privado). Lo corre el laboratorio.\nset -euo pipefail\ncd "${resolve(dir)}"\ngh release view ${tag} --repo ${repo} >/dev/null 2>&1 || gh release create ${tag} --repo ${repo} --title "Evidencia de goals (${tag})" --notes "Assets por sha256; índice: ${MANIFIESTO_EVIDENCIA}. No se borran: el manifiesto los cita."\ngh release upload ${tag} --repo ${repo} --clobber ./*\n`, { mode: 0o755 });
  console.log(verde(`✓ ${sumas.size} assets en ${dir} (+ SHA256SUMS); subida: bash ${script}`));
}

function trae(fuente) {
  const m = leeManifiesto();
  const errores = revisaForma(m, repoOrigen());
  if (errores.length) throw new Error(`manifiesto inválido: ${errores[0]}`);
  const idx = indice();
  let directorio = null;
  if (!fuente || fuente === 'release') directorio = bajaRelease(m.almacen, !fuente);
  // `--fuente release` es la prueba del almacén: sin respaldo en la historia, o un clon completo daría 355/355 aunque
  // el release no se hubiera bajado. El respaldo en git es solo del uso por defecto.
  if (fuente === 'release' && !directorio) throw new Error(`el release ${m.almacen.tag} no se pudo bajar, y con --fuente release no se usa la historia`);
  const fuentes = fuente === 'git' ? ['git'] : fuente === 'release' ? [directorio] : fuente ? [resolve(fuente)] : [directorio, 'git'].filter(Boolean);
  const cuenta = { ya: 0, traidas: 0, fallan: [] };
  for (const x of m.archivos.filter((e) => !idx.has(e.ruta))) {
    const local = bytesDe(x, 'disco');
    if (local && sha256(local) === x.sha256) { cuenta.ya += 1; continue; }
    const b = fuentes.map((f) => bytesDe(x, f)).find((v) => v && sha256(v) === x.sha256);
    if (!b) { cuenta.fallan.push(x.ruta); continue; }
    mkdirSync(dirname(join(raiz, x.ruta)), { recursive: true });
    writeFileSync(join(raiz, x.ruta), b);
    cuenta.traidas += 1;
  }
  const total = m.archivos.filter((e) => !idx.has(e.ruta)).length;
  console.log(`${cuenta.fallan.length ? rojo('✗') : verde('✓')} trae: ${cuenta.ya + cuenta.traidas}/${total} con sha256 igual (${cuenta.traidas} restauradas, ${cuenta.ya} ya estaban) desde ${fuentes.join(' → ')}`);
  for (const r of cuenta.fallan.slice(0, 10)) console.log(rojo(`  falta: ${r}`));
  if (cuenta.fallan.length) process.exit(1);
}

function bajaRelease({ repo, tag }, conRespaldo) {
  const dir = join(raiz, 'node_modules/.cache/evidencia', tag);
  mkdirSync(dir, { recursive: true });
  const r = spawnSync('gh', ['release', 'download', tag, '--repo', repo, '--dir', dir, '--skip-existing'], { encoding: 'utf8' });
  if (r.status !== 0) console.log(gris(`  · el release ${tag} no se pudo bajar (${(r.stderr || '').trim().split('\n')[0] || 'sin gh'})${conRespaldo ? ': se sigue con git' : ''}`));
  return r.status === 0 ? dir : null;
}

function saca() {
  const m = leeManifiesto();
  const idx = indice();
  const rutas = m.archivos.filter((x) => idx.has(x.ruta)).map((x) => x.ruta);
  for (const r of rutas) {
    const b = bytesDe(m.archivos.find((x) => x.ruta === r), 'disco');
    if (!b || sha256(b) !== m.archivos.find((x) => x.ruta === r).sha256) throw new Error(`${r}: el disco no coincide con el manifiesto; nada sale`);
  }
  for (let i = 0; i < rutas.length; i += 200) git(['rm', '--cached', '-q', '--', ...rutas.slice(i, i + 200)]);
  console.log(verde(`✓ ${rutas.length} archivos fuera del índice (siguen en disco, en la historia y en el manifiesto).`));
}

function entradasDeRevision(m) {
  const idx = indice();
  const enManifiesto = [...m.archivos, ...(m.en_arbol ?? [])];
  const rastreados = new Map(enManifiesto.filter((x) => idx.has(x.ruta)).map((x) => [x.ruta, sha256(bytesDeBlob(idx.get(x.ruta)))]));
  const enDisco = new Map(m.archivos.filter((x) => !idx.has(x.ruta) && existsSync(join(raiz, x.ruta)))
    .map((x) => [x.ruta, sha256(readFileSync(join(raiz, x.ruta)))]));
  const markdown = [...idx.keys()].filter((r) => r.endsWith('.md')).map((ruta) => ({ ruta, texto: bytesDeBlob(idx.get(ruta)).toString('utf8') }));
  const fueraDelArbol = m.archivos.filter((x) => !idx.has(x.ruta)).map((x) => x.ruta);
  const r = spawnSync('git', ['check-ignore', '--no-index', '--stdin'], { cwd: raiz, input: fueraDelArbol.join('\n'), encoding: 'utf8' });
  const ignorados = new Set((r.stdout ?? '').split('\n').filter(Boolean));
  const versionados = [...idx.keys()].filter(esEvidencia);
  return { manifiesto: m, repoOrigen: repoOrigen(), rastreados, enDisco, markdown, existe: (x) => idx.has(x), ignorados, versionados };
}

function verifica() {
  const m = leeManifiesto();
  const entradas = entradasDeRevision(m);
  const errores = revisaEvidencia(entradas);
  const vivas = SIEMBRAS_EVIDENCIA.filter(([, muta, esperaRojo]) => (revisaEvidencia(muta(entradas)).length > 0) !== esperaRojo);
  for (const [n, , esperaRojo] of SIEMBRAS_EVIDENCIA) console.log(`  ${vivas.some((v) => v[0] === n) ? rojo('VIVA  ') : verde(esperaRojo ? 'CAZADA' : 'PASA  ')} ${n}`);
  for (const e of errores) console.log(rojo(`  ✗ ${e}`));
  const fuera = m ? m.archivos.filter((x) => !entradas.rastreados.has(x.ruta)) : [];
  if (errores.length || vivas.length) {
    console.log(rojo(`\nEvidencia EN ROJO: ${errores.length} error(es), ${vivas.length} siembra(s) que la revisión no ve.`));
    process.exit(1);
  }
  console.log(verde(`\nEvidencia en orden: ${m.archivos.length} en el manifiesto (${fuera.length} fuera del árbol, ${entradas.enDisco.size} restauradas aquí), ${(m.en_arbol ?? []).length} en el árbol a propósito; ${SIEMBRAS_EVIDENCIA.length} siembras.`));
}

const [orden, ...resto] = process.argv.slice(2);
const opcion = (n) => { const i = resto.indexOf(`--${n}`); return i >= 0 ? resto[i + 1] : undefined; };
try {
  if (orden === 'manifiesta') manifiesta(opcion('tag'));
  else if (orden === 'registra') registra(resto.filter((r) => !r.startsWith('--')));
  else if (orden === 'permite') permite(resto[0], resto.slice(1).join(' '));
  else if (orden === 'prepara') prepara(resto[0] ?? join(raiz, 'node_modules/.cache/evidencia/subida'));
  else if (orden === 'saca') saca();
  else if (orden === 'trae') trae(opcion('fuente'));
  else if (orden === 'verifica') verifica();
  else { console.error('Uso: node scripts/evidencia.mjs manifiesta|registra|permite|prepara|saca|trae|verifica'); process.exit(2); }
} catch (e) {
  console.error(rojo(`✗ ${e.message}`));
  process.exit(1);
}
