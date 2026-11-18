#!/usr/bin/env node
/**
 * Arma la distribución del Oráculo Empresarial para una empresa y la PRUEBA fuera del repo.
 *
 * Por qué existe: el zip que recibían las empresas (la 1.2.0) llevaba solo `tools/oraculo-empresarial`. Desde la 1.3.0,
 * `atender` llama a `ss-triage` de `tools/soporte-sap`, que a su vez carga el grafo de conocimiento, el extractor
 * documental y dos catálogos de la mesa por rutas del monorepo: fuera de él, se detenía. Y la empresa no debe tener el
 * repo (es privado desde el 2026-10-07: el ERP, la memoria, la gobernanza).
 *
 * Lo que sale, y NADA más (lo vigila una lista cerrada):
 *   - `tools/oraculo-empresarial/`: el Oráculo (TypeScript que Node corre sin compilar), su demo y sus guías;
 *   - `tools/soporte-sap/clis/ss-triage.mjs`: `ss-triage` con lo que usa de Soporte SAP, el grafo y el extractor (y zod)
 *     en UN archivo, por esbuild: solo el código alcanzable, sin fuentes ni mapas;
 *   - `tools/extractor-documental/motores-locales/tesseract.py`: el motor de OCR local;
 *   - los dos catálogos de la mesa, recortados a lo único que lee el triage (los códigos de transacción);
 *   - en la raíz: el lanzador `oraculo.mjs`, `package.json` con los `npm run`, la guía (README), `CAMBIOS.md` y
 *     `oraculo-distribucion.json`, el manifiesto con la versión de cada pieza y el SHA-256 de cada archivo (también es
 *     la marca que saca la casa del Oráculo fuera del paquete).
 * Conserva las rutas del repo dentro del paquete, así que `ss-triage` y el Oráculo se encuentran sin cambiar su código.
 *
 * La prueba (salvo `--sin-prueba`) descomprime el zip en un temporal, con otro HOME y sin variables del Oráculo, y
 * corre: versión, `npm run demo`, `diagnostico`, el handshake MCP, `atender` de punta a punta con un `gog` falso, y
 * respaldar → limpiar → restaurar. Entregar el zip a una empresa es gate humano: este script no publica nada.
 *
 * La corre también `tools/oraculo-empresarial/pruebas/prueba-distribucion.ts` (y con ella `prueba:tools` en cada
 * `validate`), con `--salida` a un temporal: si un cambio en Soporte SAP, el grafo o el extractor rompe la distribución,
 * cae el gate y no el día de la entrega.
 *
 * Uso:  node scripts/empaqueta-oraculo.mjs [--sin-prueba] [--salida <carpeta>]
 * Exit: 0 armada y probada · 1 la prueba falla o se coló algo fuera de la lista · 2 no pude armarla.
 */
import { createHash } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pruebaDistribucion } from './lib/comprueba-distribucion-oraculo.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rojo = (s) => `\x1b[31m${s}\x1b[0m`;
const verde = (s) => `\x1b[32m${s}\x1b[0m`;
const ambar = (s) => `\x1b[33m${s}\x1b[0m`;
const gris = (s) => `\x1b[2m${s}\x1b[0m`;
const leeJson = (p) => JSON.parse(readFileSync(join(raiz, p), 'utf8'));
const sha = (ruta) => createHash('sha256').update(readFileSync(ruta)).digest('hex');

const HERRAMIENTA = 'tools/oraculo-empresarial';
const TRIAGE = 'tools/soporte-sap/clis/ss-triage.mjs';
const MOTOR_OCR = 'tools/extractor-documental/motores-locales/tesseract.py';
const CATALOGOS = [
  'src/features/soporte-sap/mesa/fuentes/sapstack/candidatos-sapstack.json',
  'src/features/soporte-sap/mesa/fuentes/web/candidatos-web.json',
];
const DIST_NECESARIOS = ['tools/soporte-sap/dist/index.js', 'tools/grafo-conocimiento/dist/index.js', 'tools/extractor-documental/dist/index.js'];
// Sin el README de la herramienta: es el del laboratorio (sus AISIA, sus PRP, sus clientes); a la empresa le toca la guía.
const DE_LA_HERRAMIENTA = ['src', 'demo-empresa', 'conectar-google.sh', 'package.json'];
const RAIZ_DIST = ['package.json', 'oraculo.mjs', 'README.md', 'CAMBIOS.md', 'oraculo-distribucion.json'];
/** La lista cerrada: lo que no empiece por una de estas rutas no sale. */
const PERMITIDO = [...RAIZ_DIST, `${HERRAMIENTA}/`, TRIAGE, MOTOR_OCR, ...CATALOGOS];
/** Nombres que jamás van en una distribución, estén donde estén. */
const PROHIBIDO = /(^|\/)(\.oraculo|sintetico|reportes|respaldos|pruebas|integracion|distribucion|node_modules|\.claude|\.git)(\/|$)|\.env|\.map$|\.d\.ts$|AISIA|MEMORY/;

function falla(mensaje, codigo = 1) {
  console.error(rojo(`✗ ${mensaje}`));
  process.exit(codigo);
}

/** Sin asiento en el inventario no hay entrega (spec 014), igual que en `empaqueta-herramienta.mjs`. */
function compruebaInventario() {
  const activos = leeJson('inventario/activos.json').activos ?? [];
  if (!activos.some((a) => a.ubicacion === HERRAMIENTA)) falla(`${HERRAMIENTA} no tiene asiento en inventario/activos.json: sin asiento no hay entrega`, 2);
}

function asegurarConstruidas() {
  if (DIST_NECESARIOS.every((p) => existsSync(join(raiz, p)))) return;
  console.log(gris('  · faltan herramientas construidas: corro prepara:gate'));
  execFileSync(process.execPath, [join(raiz, 'scripts', 'prepara-gate.mjs')], { cwd: raiz, stdio: 'inherit' });
}

/**
 * Los `construido('…')` de `ss-triage` (imports dinámicos con nombre fijo, para decir «falta construir») pasan a
 * imports estáticos con nombre: así esbuild solo mete lo que se usa. Con `import()` metía el módulo entero, y del
 * índice de Soporte SAP eso es todo el producto (pricing, FDE, el laboratorio…), que a la empresa no le toca.
 */
export function aImportsEstaticos(texto) {
  let t = texto;
  for (const [, ns, ruta] of [...t.matchAll(/const (\w+) = await construido\((['"][^'"]+['"])\)\n/g)]) {
    const uso = new RegExp(`const \\{([^}]+)\\} = ${ns}\\n`);
    const nombres = t.match(uso)?.[1];
    if (!nombres) throw new Error(`${ns} se usa de otra forma que desestructurando: no sé qué importar de ${ruta}`);
    t = t.replace(`const ${ns} = await construido(${ruta})\n`, `import {${nombres}} from ${ruta}\n`).replace(uso, '');
  }
  t = t.replace(/^(\s*)const \{([^}]+)\} = await construido\((['"][^'"]+['"])\)$/gm, (_, sangria, nombres, ruta) => `${sangria}import {${nombres}} from ${ruta}`);
  // Un import estático no puede ir dentro de un bloque: se sube al principio.
  const dentro = [...t.matchAll(/^\s+(import \{[^}]+\} from ['"][^'"]+['"])$/gm)].map((m) => m[1]);
  t = t.replace(/^\s+import \{[^}]+\} from ['"][^'"]+['"]\n/gm, '');
  t = t.replace(/^(import [^\n]+\n)(?![\s\S]*^import )/m, (ultimo) => `${ultimo}${dentro.join('\n')}${dentro.length ? '\n' : ''}`);
  if (/construido\(['"]/.test(t)) throw new Error('quedó un construido() que no es un import con nombre fijo');
  return t;
}

/** `ss-triage` y lo que de verdad usa, en un archivo. */
async function empaquetaTriage(destino) {
  const { build } = await import('esbuild');
  const fuente = join(raiz, TRIAGE);
  const literal = {
    name: 'construido-estatico',
    setup(b) {
      b.onLoad({ filter: /ss-triage\.mjs$/ }, () => ({ contents: aImportsEstaticos(readFileSync(fuente, 'utf8')), loader: 'js', resolveDir: dirname(fuente) }));
    },
  };
  const salida = join(destino, TRIAGE);
  await build({ entryPoints: [fuente], outfile: salida, bundle: true, platform: 'node', format: 'esm', target: 'node22', legalComments: 'none', logLevel: 'silent', plugins: [literal] });
  const js = readFileSync(salida, 'utf8');
  if (js.includes('Dynamic require of')) falla('el bundle de ss-triage trae un require dinámico: una dependencia CommonJS no se pudo empaquetar');
  if (js.includes(raiz)) falla('el bundle de ss-triage lleva rutas absolutas de esta máquina');
  chmodSync(salida, 0o755);
}

/** Los catálogos, recortados a `{tipo: 'tcode', clave}`: es lo único que lee `transaccionesDe`. */
function recortaCatalogos(destino) {
  for (const ruta of CATALOGOS) {
    const original = leeJson(ruta);
    const candidatos = original.candidatos.filter((c) => c.tipo === 'tcode').map((c) => ({ tipo: 'tcode', clave: c.clave }));
    if (!candidatos.length) falla(`${ruta} no trae transacciones`, 2);
    const recorte = { _ALTO: `Recorte generado por scripts/empaqueta-oraculo.mjs de ${ruta} (${original.huella ?? 'sin huella'}): solo las transacciones que lee el triage.`, candidatos };
    mkdirSync(dirname(join(destino, ruta)), { recursive: true });
    writeFileSync(join(destino, ruta), JSON.stringify(recorte));
  }
}

function copiaHerramienta(destino) {
  for (const p of DE_LA_HERRAMIENTA) {
    cpSync(join(raiz, HERRAMIENTA, p), join(destino, HERRAMIENTA, p), { recursive: true, filter: (f) => !PROHIBIDO.test(relative(raiz, f)) });
  }
  cpSync(join(raiz, MOTOR_OCR), join(destino, MOTOR_OCR));
}

const LANZADOR = `#!/usr/bin/env node
// Lanzador de la distribución del Oráculo Empresarial (generado por scripts/empaqueta-oraculo.mjs).
// Comprueba Node antes de cargar el Oráculo, que es TypeScript que Node corre sin compilar desde la 22.18: con uno más
// viejo, el error sería de sintaxis y no diría qué falta. Calla el aviso de SQLite experimental, que no es de la empresa.
const [mayor, menor] = process.versions.node.split('.').map(Number);
if (mayor < 22 || (mayor === 22 && menor < 18)) {
  process.stderr.write('El Oráculo Empresarial necesita Node 22.18 o más nuevo; este es el ' + process.versions.node + '.\\n');
  process.exit(1);
}
const avisa = process.emitWarning;
process.emitWarning = function (aviso, ...resto) {
  if (String(aviso?.message ?? aviso).includes('SQLite is an experimental feature')) return;
  return avisa.call(process, aviso, ...resto);
};
await import('./${HERRAMIENTA}/src/cli.ts');
`;

function paqueteDeLaRaiz(version) {
  const comando = (c) => `node oraculo.mjs ${c}`;
  const scripts = Object.fromEntries(['mcp', 'ingestar', 'preguntar', 'radiografia', 'buscar', 'sql', 'reglas', 'configurar', 'configuracion', 'atender',
    'respaldar', 'restaurar', 'respaldos', 'conectar', 'diagnostico', 'limpiar', 'version'].map((c) => [c, comando(c)]));
  scripts.demo = `${comando(`ingestar ${HERRAMIENTA}/demo-empresa`)} && ${comando('radiografia')}`;
  return {
    name: 'oraculo-empresarial', version, private: true, type: 'module', license: 'UNLICENSED',
    description: 'Oráculo Empresarial (Turno 25): servidor MCP y CLI que responden sobre los documentos de una empresa con cifras deterministas y la regla citada. Distribución autocontenida: no necesita npm install.',
    engines: { node: '>=22.18' }, bin: { oraculo: './oraculo.mjs' }, scripts,
  };
}

function listaArchivos(dir, base = dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const r = join(dir, e.name);
    return e.isDirectory() ? listaArchivos(r, base) : [relative(base, r).split('\\').join('/')];
  }).sort();
}

/** La lista cerrada y los nombres prohibidos, sobre lo que de verdad quedó en la carpeta. */
function vigilaContenido(destino) {
  const fuera = listaArchivos(destino).filter((f) => f !== 'oraculo-distribucion.json' && (!PERMITIDO.some((p) => (p.endsWith('/') ? f.startsWith(p) : f === p)) || PROHIBIDO.test(f)));
  if (fuera.length) falla(`se coló algo fuera de la lista cerrada: ${fuera.join(', ')}`);
}

function origen() {
  const git = (...a) => execFileSync('git', a, { cwd: raiz, encoding: 'utf8' }).trim();
  try { return { commit: git('rev-parse', 'HEAD'), limpio: git('status', '--porcelain').length === 0 }; } catch { return { commit: null, limpio: false }; }
}

function manifiesto(destino, version) {
  const pieza = (p) => { const j = leeJson(join(p, 'package.json')); return { nombre: j.name, version: j.version, como: p === HERRAMIENTA ? 'fuente' : 'en ss-triage.mjs' }; };
  const zod = JSON.parse(readFileSync(join(raiz, 'node_modules', 'zod', 'package.json'), 'utf8')).version;
  const archivos = listaArchivos(destino).map((ruta) => ({ ruta, bytes: statSync(join(destino, ruta)).size, sha256: sha(join(destino, ruta)) }));
  return {
    distribucion: 1, producto: 'Oráculo Empresarial', version, fecha: new Date().toISOString(), node: '>=22.18', origen: origen(),
    piezas: [...[HERRAMIENTA, 'tools/soporte-sap', 'tools/grafo-conocimiento', 'tools/extractor-documental'].map(pieza), { nombre: 'zod', version: zod, como: 'en ss-triage.mjs' }],
    fuera: 'el resto del monorepo: ni el ERP, ni la memoria, ni la gobernanza, ni las pruebas',
    archivos,
  };
}

async function main() {
  const sinPrueba = process.argv.includes('--sin-prueba');
  const iSalida = process.argv.indexOf('--salida');
  const salidaPedida = iSalida > -1 ? process.argv[iSalida + 1] : null;
  if (iSalida > -1 && (!salidaPedida || salidaPedida.startsWith('--'))) falla('--salida necesita una carpeta', 2);
  compruebaInventario();
  asegurarConstruidas();
  const version = leeJson(`${HERRAMIENTA}/package.json`).version;
  const nombre = `oraculo-empresarial-${version}`;
  const trabajo = mkdtempSync(join(tmpdir(), 'oraculo-dist-'));
  const destino = join(trabajo, nombre);
  try {
    copiaHerramienta(destino);
    await empaquetaTriage(destino);
    recortaCatalogos(destino);
    writeFileSync(join(destino, 'oraculo.mjs'), LANZADOR, { mode: 0o755 });
    writeFileSync(join(destino, 'package.json'), JSON.stringify(paqueteDeLaRaiz(version), null, 2) + '\n');
    writeFileSync(join(destino, 'README.md'), readFileSync(join(raiz, HERRAMIENTA, 'GUIA-EMPRESA.md'), 'utf8').replaceAll('{{VERSION}}', version));
    cpSync(join(raiz, HERRAMIENTA, 'CAMBIOS.md'), join(destino, 'CAMBIOS.md'));
    vigilaContenido(destino);
    const m = manifiesto(destino, version);
    writeFileSync(join(destino, 'oraculo-distribucion.json'), JSON.stringify(m, null, 1) + '\n');

    const salida = salidaPedida ? resolve(salidaPedida) : join(raiz, HERRAMIENTA, 'distribucion');
    mkdirSync(salida, { recursive: true });
    const zip = join(salida, `${nombre}.zip`);
    rmSync(zip, { force: true });
    execFileSync('zip', ['-r', '-X', '-q', zip, nombre], { cwd: trabajo });
    writeFileSync(`${zip}.sha256`, `${sha(zip)}  ${nombre}.zip\n`);
    console.log(verde(`✓ ${relative(raiz, zip)}`) + gris(` · ${m.archivos.length} archivos · ${(statSync(zip).size / 1024).toFixed(0)} KB`));
    for (const p of m.piezas) console.log(gris(`    ${p.nombre}@${p.version} (${p.como})`));
    if (!m.origen.limpio) console.log(ambar('  ! armada con cambios sin commit: para entregarla, ármala desde un commit limpio (el manifiesto lo anota)'));

    if (sinPrueba) { console.log(ambar('  ! --sin-prueba: NO se probó fuera del repo')); return; }
    const resultado = pruebaDistribucion(zip, nombre, version);
    for (const p of resultado.pasos) console.log(`  ${p.ok ? verde('✓') : rojo('✗')} ${p.que}${p.detalle ? gris(` · ${p.detalle}`) : ''}`);
    if (!resultado.ok) falla('la distribución no pasó la prueba fuera del repo');
    console.log(verde('✓ probada fuera del repo, en una carpeta limpia'));
  } finally {
    rmSync(trabajo, { recursive: true, force: true });
  }
}

main().catch((e) => falla(e instanceof Error ? e.message : String(e), 2));
