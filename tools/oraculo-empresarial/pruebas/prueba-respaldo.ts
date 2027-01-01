/**
 * Respaldo, restauración y conexión (1.5.0), por la línea de comandos como la corre quien opera la máquina:
 *   - respaldar deja una carpeta verificada (SHA-256 por archivo, modo 600) sin los reportes de `atender`;
 *   - restaurar la verifica entera antes de tocar nada, comprueba los conteos y, con datos en la casa, pide `--forzar`
 *     y respalda antes lo de ahora;
 *   - los respaldos caducan a los 90 días como la base (AISIA), y `limpiar` los borra;
 *   - en la distribución la casa sale del paquete; `conectar` no copia ningún secreto a la configuración del cliente.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { casaPorDefecto, MANIFIESTO_DISTRIBUCION } from '../src/casa.ts';
import { arranqueDelMcp, configuracionPara, textoParaConectar, CLIENTES } from '../src/conectar.ts';
import { respaldar } from '../src/respaldo.ts';
import { AlmacenSqliteLocal } from '../src/almacen/sqlite-local.ts';
import { oraculo, raiz } from './_gog-falso.ts';

const DIA = 86_400_000;

function conCasa<T>(trabajo: (env: Record<string, string>, dir: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), 'oraculo-prueba-respaldo-'));
  const env = { ORACULO_HOME: join(dir, 'casa'), ORACULO_DB_PATH: '', ORACULO_BLOBS_PATH: '', ORACULO_INQUILINO: '', NODE_NO_WARNINGS: '1' };
  try { return trabajo(env, dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}
/** Lo que leen estas pruebas de la salida del CLI (cada comando trae una parte). */
interface Salida { ruta: string; conteos: Record<string, number>; verificada: boolean; previo: string | null; caducados: number; respaldos: unknown[]; filas: Array<{ n: number }> }
const json = (r: { status: number | null; stdout: string; stderr: string }) => { assert.equal(r.status, 0, r.stderr); return JSON.parse(r.stdout) as Salida; };
const documentos = (env: Record<string, string>) => json(oraculo(env, 'sql', 'SELECT count(*) AS n FROM documentos')).filas[0]!.n;

test('respaldar y restaurar: la base vuelve entera tras limpiar, con los conteos comprobados y sin los reportes', () => conCasa((env, dir) => {
  json(oraculo(env, 'ingestar', join(raiz, 'demo-empresa')));
  mkdirSync(join(env.ORACULO_HOME!, 'reportes', 'triage-sap'), { recursive: true });
  writeFileSync(join(env.ORACULO_HOME!, 'reportes', 'triage-sap', '2026-11-18-x.json'), '{"cliente":"ZSD01"}');
  const enCasa = json(oraculo(env, 'respaldar'));
  const fuera = json(oraculo(env, 'respaldar', join(dir, 'otro-medio')));
  assert.equal(fuera.conteos.totalDocumentos, 7);
  const m = JSON.parse(readFileSync(join(fuera.ruta, 'respaldo.json'), 'utf8')) as { archivos: Array<{ ruta: string }> };
  assert.ok(m.archivos.some((a) => a.ruta === 'empresa.sqlite'));
  assert.ok(!m.archivos.some((a) => a.ruta.includes('reportes')), 'los reportes no se respaldan (AISIA)');
  for (const a of m.archivos) assert.equal(statSync(join(fuera.ruta, a.ruta)).mode & 0o777, 0o600, a.ruta);

  json(oraculo(env, 'limpiar'));
  assert.equal(documentos(env), 0);
  assert.throws(() => statSync(enCasa.ruta), 'limpiar borra los respaldos de la casa');
  const restaurado = json(oraculo(env, 'restaurar', fuera.ruta));
  assert.equal(restaurado.verificada, true);
  assert.deepEqual(restaurado.conteos, fuera.conteos);
  assert.equal(documentos(env), 7);
  assert.equal(restaurado.previo, null, 'sobre una casa vacía no hace falta respaldar antes');
}));

test('respaldar: una carpeta destino con comilla simple no rompe VACUUM INTO (CWE-89)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'oraculo-prueba-comilla-'));
  const almacen = new AlmacenSqliteLocal({
    rutaDb: join(dir, 'casa', 'empresa.sqlite'),
    rutaBlobs: join(dir, 'casa', 'archivos'),
    inquilino: 'prueba-comilla',
  });
  try {
    almacen.guardarEntidad({ tipo: 'cliente', clave: 'A1', nombre: "Cliente O'Brien", origenArchivo: 'x' });
    const destino = join(dir, "con'comilla");
    const { ruta, manifiesto } = respaldar(almacen, destino);
    assert.ok(statSync(join(ruta, 'empresa.sqlite')).isFile());
    assert.equal(manifiesto.conteos.totalEntidades, 1);
  } finally {
    almacen.db.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test('restaurar: un respaldo dañado no toca la casa, y con datos pide --forzar y respalda antes', () => conCasa((env, dir) => {
  json(oraculo(env, 'ingestar', join(raiz, 'demo-empresa')));
  const r = json(oraculo(env, 'respaldar', join(dir, 'fuera')));
  const sinForzar = oraculo(env, 'restaurar', r.ruta);
  assert.notEqual(sinForzar.status, 0);
  assert.match(sinForzar.stderr, /ya tiene datos.*--forzar/);
  const forzado = json(oraculo(env, 'restaurar', r.ruta, '--forzar'));
  assert.ok(forzado.previo && statSync(forzado.previo).isDirectory(), 'lo de antes queda respaldado');

  // Un byte cambiado y el mismo tamaño: lo caza la huella, no el tamaño.
  const alterado = join(r.ruta, 'archivos', readdirSync(join(r.ruta, 'archivos'))[0]!);
  const bytes = readFileSync(alterado);
  bytes[0] = bytes[0]! ^ 0xff;
  writeFileSync(alterado, bytes);
  json(oraculo(env, 'limpiar'));
  const danado = oraculo(env, 'restaurar', r.ruta);
  assert.notEqual(danado.status, 0);
  assert.match(danado.stderr, /dañado: archivos\/.* no coincide con su huella/);
  assert.equal(documentos(env), 0, 'un respaldo dañado no toca la casa');
}));

test('los respaldos caducan a los 90 días y uno vencido no se restaura', () => conCasa((env) => {
  json(oraculo(env, 'ingestar', join(raiz, 'demo-empresa')));
  const viejo = json(oraculo(env, 'respaldar'));
  const manifiesto = join(viejo.ruta, 'respaldo.json');
  const m = JSON.parse(readFileSync(manifiesto, 'utf8')) as { fecha: string };
  m.fecha = new Date(Date.now() - 91 * DIA).toISOString();
  writeFileSync(manifiesto, JSON.stringify(m));
  const vencido = oraculo(env, 'restaurar', viejo.ruta, '--forzar');
  assert.notEqual(vencido.status, 0);
  assert.match(vencido.stderr, /90 días de retención/);
  assert.equal(json(oraculo(env, 'respaldar')).caducados, 1, 'el siguiente respaldo borra el vencido');
  assert.equal(json(oraculo(env, 'respaldos')).respaldos.length, 1);
}));

test('en la distribución la casa sale del paquete; en el repo es .oraculo/', () => {
  const dir = mkdtempSync(join(tmpdir(), 'oraculo-prueba-casa-'));
  try {
    const herramienta = join(dir, 'tools', 'oraculo-empresarial');
    mkdirSync(herramienta, { recursive: true });
    assert.equal(casaPorDefecto(herramienta), join(herramienta, '.oraculo'));
    writeFileSync(join(dir, MANIFIESTO_DISTRIBUCION), '{}');
    assert.equal(casaPorDefecto(herramienta), join(homedir(), '.oraculo-empresarial'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('conectar: JSON y TOML válidos con rutas absolutas, sin ningún secreto del entorno', () => {
  const env = { ...process.env, GOG_KEYRING_PASSWORD: 'no-debe-salir', CLOUDFLARE_API_TOKEN: 'tampoco', ORACULO_RFC_EMPRESA: 'T25260115ABC' };
  const a = arranqueDelMcp('/datos/empresa', env);
  assert.deepEqual(a.entorno, { ORACULO_HOME: '/datos/empresa', ORACULO_MODO: 'local', ORACULO_RFC_EMPRESA: 'T25260115ABC' });
  assert.equal(a.argumentos[1], 'mcp');
  for (const c of CLIENTES) {
    const k = configuracionPara(c, a);
    if (k.formato === 'json') assert.equal(JSON.parse(k.texto).mcpServers['oraculo-empresa'].env.ORACULO_HOME, '/datos/empresa');
    else assert.match(k.texto, /^\[mcp_servers\.oraculo-empresa\]\ncommand = ".+"\nargs = \[".+", "mcp"\]\nenv = \{ ORACULO_HOME = "\/datos\/empresa"/);
  }
  const todo = textoParaConectar(CLIENTES, a);
  assert.doesNotMatch(todo, /no-debe-salir|tampoco/);
  assert.match(todo, /AISIA/, 'el aviso de los datos reales va siempre');
  const r = oraculo({ ORACULO_HOME: mkdtempSync(join(tmpdir(), 'oraculo-conectar-')) }, 'conectar', 'chatgpt');
  assert.equal(r.status, 2, 'un cliente que no está en la lista no se adivina');
});
