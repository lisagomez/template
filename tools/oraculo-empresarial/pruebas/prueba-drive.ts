/**
 * `ingestar-drive` por la línea de comandos, contra un `gog` falso que hace de Drive: una carpeta con dos páginas, una
 * subcarpeta, una Hoja y un Doc de Google, una presentación, un video pesado y un nombre que intenta salirse de la
 * carpeta. El `gog` falso anota cada comando que recibe: el Oráculo solo puede listar y bajar.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const demo = (f: string) => join(raiz, 'demo-empresa', f);

const GOG_FALSO = `#!/usr/bin/env node
import { appendFileSync, copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
const args = process.argv.slice(2);
appendFileSync(process.env.GOG_FALSO_LOG, JSON.stringify(args) + '\\n');
const arbol = JSON.parse(readFileSync(process.env.GOG_FALSO_ARBOL, 'utf8'));
const valor = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
if (args[0] === 'drive' && args[1] === 'ls') {
  const paginas = arbol.carpetas[valor('--parent')] ?? [[]];
  const i = Number(valor('--page') ?? 0);
  const mas = i + 1 < paginas.length;
  process.stdout.write(JSON.stringify({ files: paginas[i], count: paginas[i].length, nextPageToken: mas ? String(i + 1) : '', has_more: mas }));
} else if (args[0] === 'drive' && args[1] === 'download') {
  let out = valor('--out');
  const formato = valor('--format');
  if (formato) out = out.replace(/\\.[^./]*$/, '') + '.' + formato;
  mkdirSync(dirname(out), { recursive: true });
  copyFileSync(arbol.contenido[args[2]], out);
  process.stdout.write(JSON.stringify({ path: out }));
} else {
  process.stderr.write('comando no esperado: ' + args.join(' '));
  process.exit(9);
}
`;

function preparaDrive(dir: string): Record<string, string> {
  const nota = join(dir, 'nota.txt');
  writeFileSync(nota, 'Nota suelta de la carpeta compartida.');
  const arbol = {
    carpetas: {
      RAIZ01: [
        [
          { id: 'xml1042', name: 'cfdi-ingreso-1042.xml', mimeType: 'text/xml', size: '912' },
          { id: 'dsub01', name: 'politicas', mimeType: 'application/vnd.google-apps.folder' },
          { id: 'hoja01', name: 'inventario_lotes', mimeType: 'application/vnd.google-apps.spreadsheet' },
          { id: 'pres01', name: 'presentacion', mimeType: 'application/vnd.google-apps.presentation' },
          { id: 'video01', name: 'video.mp4', mimeType: 'video/mp4', size: '90000000' },
        ],
        [
          { id: 'csv69b', name: 'lista-69b-sat.csv', mimeType: 'text/csv', size: '208' },
          { id: 'perfil1', name: 'perfil-empresa.json', mimeType: 'application/json', size: '282' },
          { id: 'xml509', name: 'cfdi-gasto-proveedor-509.xml', mimeType: 'text/xml', size: '900' },
          { id: 'xml1089', name: 'cfdi-ingreso-1089-ppd.xml', mimeType: 'text/xml', size: '918' },
          { id: 'escape1', name: '../../escape.txt', mimeType: 'text/plain', size: '37' },
          { id: '-raro', name: 'raro.txt', mimeType: 'text/plain', size: '1' },
        ],
      ],
      dsub01: [[{ id: 'doc01', name: 'politicas-y-reglas', mimeType: 'application/vnd.google-apps.document' }]],
    },
    contenido: {
      xml1042: demo('cfdi-ingreso-1042.xml'),
      hoja01: demo('inventario_lotes.csv'),
      csv69b: demo('lista-69b-sat.csv'),
      perfil1: demo('perfil-empresa.json'),
      xml509: demo('cfdi-gasto-proveedor-509.xml'),
      xml1089: demo('cfdi-ingreso-1089-ppd.xml'),
      doc01: demo('politicas-y-reglas.md'),
      escape1: nota,
    },
  };
  const binario = join(dir, 'gog-falso.mjs');
  writeFileSync(binario, GOG_FALSO);
  chmodSync(binario, 0o755);
  writeFileSync(join(dir, 'arbol.json'), JSON.stringify(arbol));
  return {
    GOG_BIN: binario,
    GOG_FALSO_ARBOL: join(dir, 'arbol.json'),
    GOG_FALSO_LOG: join(dir, 'llamadas.log'),
    ORACULO_HOME: join(dir, 'home'),
    ORACULO_DB_PATH: '',
    ORACULO_BLOBS_PATH: '',
  };
}

function oraculo(env: Record<string, string>, ...args: string[]) {
  const r = spawnSync(process.execPath, [join(raiz, 'src', 'cli.ts'), ...args], { cwd: raiz, encoding: 'utf8', env: { ...process.env, ...env } });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

test('ingestar-drive baja la carpeta con gog, solo lista y baja, y la carga citando drive://', () => {
  const dir = mkdtempSync(join(tmpdir(), 'oraculo-prueba-drive-'));
  try {
    const env = preparaDrive(dir);
    const r = oraculo(env, 'ingestar-drive', 'https://drive.google.com/drive/folders/RAIZ01?usp=sharing');
    assert.equal(r.status, 0, r.stderr);
    const salida = JSON.parse(r.stdout) as {
      carpeta: string; archivosBajados: number; omitidos: { nombre: string; motivo: string }[];
      reporteIngesta: { archivosNuevosIngestados: number; cfdisProcesados: number; tablasElasticasCreadas: string[]; alertasDetectadas: string[] };
      radiografia: { finanzas: { ingresosFormateados: string } };
    };
    assert.equal(salida.carpeta, 'RAIZ01');
    assert.equal(salida.archivosBajados, 8, 'dos páginas y una subcarpeta');
    assert.deepEqual(salida.omitidos.map((o) => o.nombre).sort(), ['presentacion', 'raro.txt', 'video.mp4']);
    assert.equal(salida.reporteIngesta.archivosNuevosIngestados, 8);
    assert.equal(salida.reporteIngesta.cfdisProcesados, 3);
    assert.deepEqual(salida.reporteIngesta.tablasElasticasCreadas.sort(), ['tabla_inventario_lotes', 'tabla_lista_69b_sat']);
    assert.ok(salida.reporteIngesta.alertasDetectadas.some((a) => a.includes('69-B')), 'el cruce 69-B funciona con lo bajado');
    assert.equal(salida.radiografia.finanzas.ingresosFormateados, '$324,800.00');

    const llamadas = readFileSync(env.GOG_FALSO_LOG!, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as string[]);
    assert.deepEqual([...new Set(llamadas.map((a) => `${a[0]} ${a[1]}`))].sort(), ['drive download', 'drive ls'], 'solo lista y baja');
    const descargas = llamadas.filter((a) => a[1] === 'download');
    assert.deepEqual(descargas.filter((a) => a.includes('--format')).map((a) => `${a[2]}:${a[a.indexOf('--format') + 1]}`).sort(), ['doc01:md', 'hoja01:csv']);
    const salidas = descargas.map((a) => a[a.indexOf('--out') + 1]!);
    const temporal = salidas[0]!.split('/').slice(0, -1).join('/');
    assert.ok(salidas.every((s) => s.startsWith(temporal) && !s.split('/').includes('..')), 'nada se escribe fuera de la carpeta temporal');
    assert.ok(!existsSync(temporal), 'la carpeta temporal se borra al terminar');

    const reglas = JSON.parse(oraculo(env, 'sql', 'SELECT DISTINCT origen_archivo FROM reglas').stdout) as { filas: { origen_archivo: string }[] };
    assert.deepEqual(reglas.filas.map((f) => f.origen_archivo), ['drive://RAIZ01/politicas/politicas-y-reglas.md']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('ingestar-drive rechaza lo que no es una carpeta y explica si falta gog', () => {
  const dir = mkdtempSync(join(tmpdir(), 'oraculo-prueba-drive-'));
  try {
    const env = preparaDrive(dir);
    const malo = oraculo(env, 'ingestar-drive', '--parent ../../x');
    assert.notEqual(malo.status, 0);
    assert.match(malo.stderr, /no es el ID ni el enlace de una carpeta de Drive/);
    assert.ok(!existsSync(env.GOG_FALSO_LOG!), 'con una entrada inválida no se llama a gog');

    const sinGog = oraculo({ ...env, GOG_BIN: join(dir, 'no-existe') }, 'ingestar-drive', 'RAIZ01');
    assert.notEqual(sinGog.status, 0);
    assert.match(sinGog.stderr, /No se encontró gog/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
