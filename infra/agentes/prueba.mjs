#!/usr/bin/env node
/**
 * Prueba del respaldo del servidor de agentes (PRP-028, fase 1), en local con Docker y datos SINTÉTICOS. Repetible.
 *
 *   node infra/agentes/prueba.mjs              todo, y al final baja los proyectos y borra la carpeta temporal
 *   node infra/agentes/prueba.mjs --conserva   deja la carpeta temporal (llaves de prueba, archivos) para mirar
 *
 * Demuestra, con salida legible:
 *   (a) el respaldo de un grafo con evaluaciones de las dos verticales, dos HOME y los tres .env: cifrado de verdad
 *       (cabecera de age, no un gzip), subido por rclone a un destino local, con su copia N0, su estado y su marca; el
 *       archivo no lleva el relleno de disco ni las cachés, y los .env van dentro, iguales;
 *   (b) la vía de D-6: los dos volcados, cada uno con el rol de su vertical, suman la bitácora entera (contada como
 *       superusuario en el origen, que en producción nadie usa);
 *   (c) el ensayo del GATE 3 en un grafo limpio: las tres aserciones en verde, con su tiempo;
 *   (d) cada sabotaje en rojo: archivo corrupto, llave equivocada, fila de menos, HOME sin SOUL.md, bitácora que
 *       encoge y .env que falta (y entonces no sube nada), una rotación que borraría la copia de hoy, la última
 *       evaluación cambiada (mismas filas) y un conocimiento que no es el del respaldo.
 *
 * Necesita Docker con compose. La primera vez construye el grafo y una imagen con age y rclone de apt
 * (`prueba/herramientas.Dockerfile`): nada se instala en la máquina. Exit: 0 todo bien · 1 algo falló · 2 no pudo empezar.
 */
import { spawnSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, '../..');
const RESPALDA = join(AQUI, 'respaldo/respalda.sh');
const RESTAURA = join(AQUI, 'respaldo/restaura.sh');
const IMAGEN = 'agentes-herramientas:prueba-1';
const CONSERVA = process.argv.includes('--conserva');
const SUFIJO = randomBytes(3).toString('hex');
const ORIGEN = `agentes-prueba-${SUFIJO}`;
const VACIO = `agentes-prueba-vacio-${SUFIJO}`;
const ENSAYO = `agentes-ensayo-${SUFIJO}`;

const verde = (s) => `\x1b[32m${s}\x1b[0m`;
const rojo = (s) => `\x1b[31m${s}\x1b[0m`;
const gris = (s) => `\x1b[2m${s}\x1b[0m`;
const fallas = [];
let pasos = 0;
function comprueba(nombre, ok, detalle = '') {
  pasos += 1;
  console.log(`  ${ok ? verde('✓') : rojo('✗')} ${nombre}${detalle ? gris(` — ${detalle}`) : ''}`);
  if (!ok) fallas.push(nombre);
  return ok;
}

function corre(cmd, args, { env = {}, entrada, cwd = RAIZ } = {}) {
  const r = spawnSync(cmd, args, { cwd, env: { ...process.env, ...env }, input: entrada, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { codigo: r.status ?? 1, salida: (r.stdout ?? '').trim(), errores: (r.stderr ?? '').trim() };
}

const T = mkdtempSync(join(tmpdir(), 'agentes-prueba-'));
const BIN = join(T, 'bin');
const ENV_ORIGEN = join(T, 'grafo.env');
const ENV_ENSAYO = join(T, 'ensayo.env');
const dc = (proyecto, envFile, ...args) => corre('docker', ['compose', '-p', proyecto, '--project-directory', RAIZ,
  '-f', join(RAIZ, 'docker-compose.yml'), '--env-file', envFile, '--profile', 'grafo', '--profile', 'grafo-instala', ...args]);

function limpia() {
  for (const p of [ORIGEN, VACIO, ENSAYO]) dc(p, ENV_ORIGEN, 'down', '-v', '--remove-orphans');
  if (!CONSERVA) rmSync(T, { recursive: true, force: true });
  else console.log(gris(`  (carpeta conservada: ${T})`));
}
function noEmpieza(m) { console.error(rojo(`✗ ${m}`)); limpia(); process.exit(2); }

// --- preparar: imagen de herramientas, envoltorios, llaves y .env desechables ------------------------------------
if (corre('docker', ['compose', 'version']).codigo !== 0) noEmpieza('hace falta Docker con compose');
console.log('▸ preparando (imagen de herramientas, grafo, llaves de prueba)');
const construida = corre('docker', ['build', '-q', '-t', IMAGEN, '-f', join(AQUI, 'prueba/herramientas.Dockerfile'), join(AQUI, 'prueba')]);
if (construida.codigo !== 0) noEmpieza(`no se construyó la imagen de herramientas: ${construida.errores.split('\n').pop()}`);
mkdirSync(BIN); mkdirSync(join(T, 'tmp'));
const uid = `${process.getuid()}:${process.getgid()}`;
for (const b of ['age', 'age-keygen', 'rclone']) {
  writeFileSync(join(BIN, b), `#!/bin/sh\nexec docker run --rm -i --user ${uid} -e HOME=/tmp -v "${T}:${T}" -w "${T}" ${IMAGEN} ${b} "$@"\n`);
  chmodSync(join(BIN, b), 0o755);
}
const ENTORNO = { PATH: `${BIN}:${process.env.PATH}`, TMPDIR: join(T, 'tmp') };
const llave = join(T, 'llave.txt');
const otraLlave = join(T, 'otra-llave.txt');
for (const k of [llave, otraLlave]) if (corre('age-keygen', ['-o', k], { env: ENTORNO }).codigo !== 0) noEmpieza('age-keygen falló');
const publica = readFileSync(llave, 'utf8').match(/public key: (age1[0-9a-z]+)/)?.[1];
if (!publica) noEmpieza('no encontré la llave pública de prueba');
function envDesechable(ruta) {
  const claves = ['GRAFO_PG_ADMIN_CLAVE', 'GRAFO_PG_CLAVE_MIGRADOR', 'GRAFO_PG_CLAVE_SERVICIO', 'GRAFO_PG_CLAVE_NEGOCIO',
    'GRAFO_PG_CLAVE_CLIENTES', 'GRAFO_TOKEN_NEGOCIO', 'GRAFO_TOKEN_CLIENTES'].map((k) => `${k}=${randomBytes(24).toString('hex')}`);
  // Compose interpola todos los servicios: `app` y `caddy` exigen estas aunque no arranquen (aprendizajes-stack).
  const relleno = ['DOMAIN=prueba.invalid', 'TLS_EMAIL=prueba@prueba.invalid', 'NEXT_PUBLIC_SITE_URL=http://prueba.invalid',
    'NEXT_PUBLIC_SUPABASE_URL=http://prueba.invalid', 'NEXT_PUBLIC_SUPABASE_ANON_KEY=prueba'];
  writeFileSync(ruta, [...claves, ...relleno].join('\n') + '\n', { mode: 0o600 });
}
envDesechable(ENV_ORIGEN); envDesechable(ENV_ENSAYO);
// El .env de cada vertical, sintético: el respaldo lo lleva dentro del archivo cifrado.
const ENVS = { negocio: join(T, 'negocio.env'), clientes: join(T, 'clientes.env') };
for (const [v, ruta] of Object.entries(ENVS)) writeFileSync(ruta, `OPENROUTER_API_KEY=prueba-${v}-${randomBytes(12).toString('hex')}\n`, { mode: 0o600 });

function levantaGrafo(proyecto) {
  if (dc(proyecto, ENV_ORIGEN, 'build', 'grafo-instala').codigo !== 0) return 'no se construyó el grafo';
  dc(proyecto, ENV_ORIGEN, 'up', '-d', 'grafo-db');
  for (let i = 0; i < 60 && dc(proyecto, ENV_ORIGEN, 'exec', '-T', 'grafo-db', 'pg_isready', '-U', 'postgres', '-d', 'grafo').codigo !== 0; i++) corre('sleep', ['1']);
  if (dc(proyecto, ENV_ORIGEN, 'run', '--rm', 'grafo-instala').codigo !== 0) return 'falló la instalación';
  if (dc(proyecto, ENV_ORIGEN, 'run', '--rm', 'grafo-migra').codigo !== 0) return 'falló la siembra';
  dc(proyecto, ENV_ORIGEN, 'up', '-d', 'grafo');
  const sano = ['exec', '-T', 'grafo', 'python', '-c', 'import urllib.request; urllib.request.urlopen("http://127.0.0.1:3000/health", timeout=3)'];
  for (let i = 0; i < 60; i++) { if (dc(proyecto, ENV_ORIGEN, ...sano).codigo === 0) return null; corre('sleep', ['1']); }
  return 'el grafo no respondió /health';
}

// --- el origen: un grafo con evaluaciones de las dos verticales y dos HOME --------------------------------------
const errOrigen = levantaGrafo(ORIGEN);
if (errOrigen) noEmpieza(`origen: ${errOrigen}`);
const script = readFileSync(join(AQUI, 'prueba/evaluaciones_sinteticas.py'), 'utf8');
const cuantas = { negocio: 3, clientes: 2 };
for (const [v, n] of Object.entries(cuantas)) {
  const hecho = corre('docker', ['compose', '-p', ORIGEN, '--project-directory', RAIZ, '-f', join(RAIZ, 'docker-compose.yml'),
    '--env-file', ENV_ORIGEN, '--profile', 'grafo', 'exec', '-T', '-e', `VERTICAL=${v}`, '-e', `CUANTAS=${n}`, 'grafo', 'python', '-'],
  { entrada: script });
  if (hecho.codigo !== 0 || Number(hecho.salida) !== n) noEmpieza(`no pude crear las evaluaciones sintéticas de ${v}`);
}
const HOMES = join(T, 'homes');
for (const v of ['negocio', 'clientes']) {
  const h = join(HOMES, v);
  mkdirSync(join(h, 'cache'), { recursive: true });
  for (const a of ['SOUL.md', 'AGENTS.md', 'MEMORY.md']) copyFileSync(join(RAIZ, 'hermes/verticales', v, a), join(h, a));
  writeFileSync(join(h, 'config.yaml'), 'model:\n  default: prueba\n');
  writeFileSync(join(h, 'state.db'), randomBytes(4096));
  writeFileSync(join(h, '.disk_reserve'), Buffer.alloc(1024 * 1024));
  writeFileSync(join(h, 'cache/regenerable.json'), '{}');
}

const N0 = join(T, 'n0');
const R2 = join(T, 'r2');
mkdirSync(R2);
const respalda = (proyecto, fecha, extra = {}) => corre('bash', [RESPALDA], { env: { ...ENTORNO,
  AGENTES_DIR: RAIZ, AGENTES_PROYECTO: proyecto, AGENTES_ENV_FILE: ENV_ORIGEN,
  AGENTES_HOMES: `negocio=${join(HOMES, 'negocio')} clientes=${join(HOMES, 'clientes')}`, AGENTES_SERVICIOS: '',
  AGENTES_ENVS: `negocio=${ENVS.negocio} clientes=${ENVS.clientes}`,
  RESPALDO_AGE_DESTINATARIO: publica, RESPALDO_LOCAL: N0, RESPALDO_DESTINO: R2, RESPALDO_FECHA: fecha, ...extra } });
const restaura = (archivo, llaveUsada) => corre('bash', [RESTAURA, archivo, llaveUsada], { env: { ...ENTORNO,
  ENSAYO_DIR: RAIZ, ENSAYO_PROYECTO: ENSAYO, ENSAYO_ENV_FILE: ENV_ENSAYO } });
const descifra = (archivo, destino) => {
  mkdirSync(destino, { recursive: true });
  return corre('bash', ['-c', `age -d -i "${llave}" "${archivo}" | gzip -d | tar -x -C "${destino}"`], { env: ENTORNO });
};
const recifra = (carpeta, archivo) => corre('bash', ['-c', `tar -C "${carpeta}" -cf - . | gzip -9 | age -r ${publica} -o "${archivo}"`], { env: ENTORNO });
const rehuella = (carpeta, nombre) => {
  const m = join(carpeta, 'manifiesto.json');
  const h = corre('sha256sum', [join(carpeta, nombre)]).salida.split(' ')[0];
  writeFileSync(m, readFileSync(m, 'utf8').replace(new RegExp(`("${nombre.replace('.', '\\.')}": "sha256:)[0-9a-f]{64}`), `$1${h}`));
};

// --- (a) el respaldo ----------------------------------------------------------------------------------------------
console.log('▸ (a) respaldo');
const FECHA = '2026-12-27';
const r1 = respalda(ORIGEN, FECHA);
comprueba('respalda.sh sale en verde', r1.codigo === 0, (r1.codigo === 0 ? r1.salida : r1.errores).split('\n').pop());
const archivo = join(R2, `${FECHA}.tar.gz.age`);
comprueba('el archivo está en el destino (rclone) y en la copia N0, con estado y marca',
  existsSync(archivo) && existsSync(join(N0, `${FECHA}.tar.gz.age`)) && existsSync(join(N0, `${FECHA}.manifiesto.json.age`))
  && existsSync(join(N0, 'estado')) && existsSync(join(N0, 'ultimo-ok')));
// El archivo pasa por gzip antes de age: buscar texto en claro no probaba nada (comprimido tampoco se ve). Se exige la
// cabecera de age y que no sea un gzip.
comprueba('el archivo va cifrado con age (su cabecera, y no es un gzip en claro)',
  existsSync(archivo) && readFileSync(archivo).subarray(0, 21).toString() === 'age-encryption.org/v1'
  && corre('gzip', ['-t', archivo]).codigo !== 0);
const abierto = join(T, 'abierto');
const d = descifra(archivo, abierto);
const dentro = d.codigo === 0 ? corre('tar', ['-tf', join(abierto, 'home-negocio.tar')]).salida : '';
comprueba('el HOME va sin el relleno de disco ni las cachés, y con su base SQLite',
  dentro.includes('./state.db') && dentro.includes('./SOUL.md') && !dentro.includes('.disk_reserve') && !dentro.includes('./cache/'));
const igual = (a, b) => existsSync(a) && existsSync(b) && readFileSync(a).equals(readFileSync(b));
comprueba('los tres .env van dentro, iguales a los del servidor (sin imprimirlos)',
  igual(join(abierto, 'env-negocio'), ENVS.negocio) && igual(join(abierto, 'env-clientes'), ENVS.clientes)
  && igual(join(abierto, 'env-grafo'), ENV_ORIGEN));
const manifiesto = existsSync(join(abierto, 'manifiesto.json')) ? readFileSync(join(abierto, 'manifiesto.json'), 'utf8') : '';
const filasDe = (v) => Number(manifiesto.match(new RegExp(`"${v}": \\{"filas": (\\d+)`))?.[1] ?? -1);
comprueba('el manifiesto cuenta las filas de cada vertical y trae la identidad del conocimiento',
  filasDe('negocio') === cuantas.negocio && filasDe('clientes') === cuantas.clientes && /"identidad": "(?!no disponible)/.test(manifiesto),
  `negocio ${filasDe('negocio')}, clientes ${filasDe('clientes')}`);

// --- (b) D-6: las dos mitades son la bitácora entera ------------------------------------------------------------------
console.log('▸ (b) D-6: un volcado por vertical, con su rol');
const total = Number(dc(ORIGEN, ENV_ORIGEN, 'exec', '-T', 'grafo-db', 'psql', '-U', 'postgres', '-d', 'grafo', '-Atc',
  'select count(*) from bitacora.evaluaciones').salida);
comprueba('negocio + clientes = la bitácora entera (contada como superusuario, solo en la prueba)',
  total === filasDe('negocio') + filasDe('clientes'), `${filasDe('negocio')} + ${filasDe('clientes')} = ${total}`);

// --- (c) el ensayo del GATE 3 ------------------------------------------------------------------------------------------
console.log('▸ (c) ensayo del GATE 3 en un grafo limpio');
const e1 = restaura(archivo, llave);
for (const l of e1.salida.split('\n').filter(Boolean)) console.log(gris(`    ${l}`));
comprueba('restaura.sh: las tres aserciones en verde', e1.codigo === 0 && /aserción 3/.test(e1.salida), e1.codigo === 0 ? '' : e1.errores.split('\n').pop());

// --- (d) sabotajes -------------------------------------------------------------------------------------------------------
console.log('▸ (d) sabotajes: cada uno tiene que salir en rojo');
const rojoCon = (r, texto) => r.codigo === 1 && r.errores.includes(texto);
const corrupto = join(T, 'corrupto.tar.gz.age');
const bytes = readFileSync(archivo); bytes[Math.floor(bytes.length / 2)] ^= 0xff; writeFileSync(corrupto, bytes);
let r = restaura(corrupto, llave);
comprueba('archivo corrupto', rojoCon(r, 'no se pudo descifrar'), r.errores.split('\n').pop());
r = restaura(archivo, otraLlave);
comprueba('llave equivocada', rojoCon(r, 'no se pudo descifrar'), r.errores.split('\n').pop());

const menos = join(T, 'menos');
descifra(archivo, menos);
const sql = join(menos, 'bitacora-negocio.sql');
const lineas = readFileSync(sql, 'utf8').split('\n');
const ultimaInsert = lineas.map((l, i) => (l.startsWith('INSERT INTO') ? i : -1)).filter((i) => i >= 0).pop();
lineas.splice(ultimaInsert, 1); writeFileSync(sql, lineas.join('\n'));
rehuella(menos, 'bitacora-negocio.sql');
recifra(menos, join(T, 'menos.tar.gz.age'));
r = restaura(join(T, 'menos.tar.gz.age'), llave);
comprueba('una fila de menos (con la huella rehecha, como lo haría quien la quita)', rojoCon(r, 'aserción 1'), r.errores.split('\n').pop());

// Mismas filas, pero la última evaluación del manifiesto ya no está: la aserción 1 tiene que verlo sin contar.
const otraUltima = join(T, 'otra-ultima');
descifra(archivo, otraUltima);
const idUltima = manifiesto.match(/"negocio": \{"filas": \d+, "ultima": "([0-9a-f-]{36}) /)?.[1];
const sqlU = join(otraUltima, 'bitacora-negocio.sql');
writeFileSync(sqlU, readFileSync(sqlU, 'utf8').replaceAll(idUltima ?? 'sin-id', randomUUID()));
rehuella(otraUltima, 'bitacora-negocio.sql');
recifra(otraUltima, join(T, 'otra-ultima.tar.gz.age'));
r = restaura(join(T, 'otra-ultima.tar.gz.age'), llave);
comprueba('la última evaluación cambiada (mismas filas, huella rehecha)', Boolean(idUltima) && rojoCon(r, 'falta la última evaluación'),
  r.errores.split('\n').pop());

// El manifiesto dice otro conocimiento: el ensayo lo dice así, y no como «no se reprodujo».
const otroConocimiento = join(T, 'otro-conocimiento');
descifra(archivo, otroConocimiento);
const mOtro = join(otroConocimiento, 'manifiesto.json');
writeFileSync(mOtro, readFileSync(mOtro, 'utf8').replace(/"identidad": "[^"]*"/, '"identidad": "otro-conocimiento"'));
recifra(otroConocimiento, join(T, 'otro-conocimiento.tar.gz.age'));
r = restaura(join(T, 'otro-conocimiento.tar.gz.age'), llave);
comprueba('un conocimiento que no es el del respaldo', rojoCon(r, 'no es el del respaldo'), r.errores.split('\n').pop());

const sinSoul = join(T, 'sin-soul');
descifra(archivo, sinSoul);
const hn = join(sinSoul, 'home-n');
mkdirSync(hn); corre('tar', ['-C', hn, '-xf', join(sinSoul, 'home-negocio.tar')]);
rmSync(join(hn, 'SOUL.md'));
corre('tar', ['-C', hn, '-cf', join(sinSoul, 'home-negocio.tar'), '.']);
rmSync(hn, { recursive: true });
rehuella(sinSoul, 'home-negocio.tar');
recifra(sinSoul, join(T, 'sin-soul.tar.gz.age'));
r = restaura(join(T, 'sin-soul.tar.gz.age'), llave);
comprueba('un HOME sin SOUL.md', rojoCon(r, 'aserción 3'), r.errores.split('\n').pop());

const antesR2 = readdirSync(R2).length;
r = respalda(ORIGEN, '2026-12-29', { AGENTES_ENVS: `negocio=${join(T, 'no-existe.env')} clientes=${ENVS.clientes}` });
comprueba('un .env que falta: rojo y no sube nada',
  rojoCon(r, '.env de negocio') && readdirSync(R2).length === antesR2 && !existsSync(join(N0, '2026-12-29.tar.gz.age')), r.errores.split('\n').pop());
r = respalda(ORIGEN, '2026-12-30', { RESPALDO_DIAS_LOCAL: '0' });
comprueba('RESPALDO_DIAS_LOCAL=0 (la rotación borraría la copia de hoy): mal configurado y no toca nada',
  r.codigo === 2 && readdirSync(R2).length === antesR2 && existsSync(join(N0, `${FECHA}.tar.gz.age`)), r.errores.split('\n').pop());

const errVacio = levantaGrafo(VACIO);
if (errVacio) comprueba('levantar el grafo vacío para el sabotaje de la bitácora que encoge', false, errVacio);
else {
  const antes = readdirSync(R2).length;
  r = respalda(VACIO, '2026-12-28');
  comprueba('la bitácora que encoge (otro volumen, vacío): rojo y no sube nada',
    rojoCon(r, 'encogió') && readdirSync(R2).length === antes && !existsSync(join(N0, '2026-12-28.tar.gz.age')), r.errores.split('\n').pop());
}

limpia();
console.log(fallas.length ? rojo(`\n✗ ${fallas.length} de ${pasos} comprobaciones fallaron: ${fallas.join(' · ')}`)
  : verde(`\n✓ respaldo de agentes: ${pasos}/${pasos} comprobaciones en verde`));
process.exit(fallas.length ? 1 : 0);
