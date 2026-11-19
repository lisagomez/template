#!/usr/bin/env node
/**
 * Mantiene al dia el Node de ESTA maquina sin romper el codigo.
 *
 * Por que existe: el Node de la maquina se queda atras sin que nada lo diga (el 2026-11-18 iba
 * en 22.23.0 con cinco versiones por delante, y tres traian parches de seguridad), y
 * actualizarlo "a ver que pasa" cambia el runtime de todos los proyectos sin ninguna prueba.
 * Este comando hace las dos cosas que faltaban: avisar del tamaño del salto, y no cambiar nada
 * que `validate` no haya probado antes con la version nueva.
 *
 * Cinco reglas:
 *   1. **La linea la fija el repo** (`.nvmrc`). Dentro de ella (parches y menores) se aplica.
 *      Otra linea mayor mueve `.nvmrc`, `engines`, los Dockerfile y el CI —y los digests de
 *      imagen son CDC (C1)—, asi que aqui solo se PRUEBA (`--linea=N`) y nunca se deja puesta.
 *   2. **Nada sin firma.** `SHASUMS256.txt.asc` se verifica con las llaves de release de Node,
 *      traidas de OTRO origen (github.com/nodejs/release-keys), y el tarball contra la suma
 *      firmada. Colar un binario exige comprometer nodejs.org y GitHub a la vez.
 *   3. **Probar antes de cambiar.** `validate` completo (`--sigue`) con el Node nuevo, en un
 *      worktree limpio de HEAD con su propio `npm ci`. Lo que no este commiteado no se prueba.
 *   4. **Un rojo se diagnostica.** Se repite con el Node actual: si tambien falla, el rojo ya
 *      estaba y no es de la version. En los dos casos no se cambia nada.
 *   5. **Reversible.** La version anterior no se borra (`--revierte` vuelve a ella), y la de
 *      `~/.hermes/node` no se toca nunca: es de Hermes.
 *
 * Usa red: fuera de `validate`, igual que `vigila:versiones`. Solo Linux (WSL incluida), y solo
 * si el `node` del PATH es un enlace en un directorio tuyo (aqui `~/.local/bin`): un Node de nvm
 * o de apt lo administra su dueño, no este script.
 *
 * Uso:  npm run actualiza:node                  revisa y dice que haria; no toca nada
 *       npm run actualiza:node -- --aplica      la ultima de la linea: instala, prueba y, en verde, la pone
 *       npm run actualiza:node -- --linea=24    prueba otra linea mayor; jamas la deja puesta
 *       npm run actualiza:node -- --revierte    vuelve al Node anterior
 *
 * Exit 0 al dia, aplicado o revertido · 1 validate en rojo (nada cambio) · 2 no pude verificar.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  accessSync, constants, createWriteStream, existsSync, lstatSync, mkdirSync, mkdtempSync,
  readFileSync, readdirSync, readlinkSync, renameSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { availableParallelism, homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = join(homedir(), '.local', 'node');
const ESTADO = join(BASE, 'estado.json');
const WORKTREE = join(raiz, '.claude', 'worktrees', 'actualiza-node');
const DIST = 'https://nodejs.org/dist';
const LLAVES = 'https://raw.githubusercontent.com/nodejs/release-keys/main/gpg-only-active-keys/pubring.kbx';
const CALENDARIO = 'https://raw.githubusercontent.com/nodejs/Release/main/schedule.json';
const BINARIOS = ['node', 'npm', 'npx'];

const rojo = (s) => `\x1b[31m${s}\x1b[0m`;
const verde = (s) => `\x1b[32m${s}\x1b[0m`;
const ambar = (s) => `\x1b[33m${s}\x1b[0m`;
const gris = (s) => `\x1b[2m${s}\x1b[0m`;
const sinColor = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
const casa = (p) => String(p).replace(homedir(), '~');
const paso = (s) => console.log(`  ${gris('·')} ${s}`);

class NoVerificable extends Error {}

const argv = process.argv.slice(2);
const lineaPedida = argv.find((a) => a.startsWith('--linea='))?.slice(8);
let vivo = null; // el hijo en curso, para cortarlo entero si interrumpen

// --- Versiones -------------------------------------------------------------------------------
const partes = (v) => String(v).replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0);
function compara(a, b) {
  const [x, y] = [partes(a), partes(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

function lineaDelRepo() {
  const nvmrc = join(raiz, '.nvmrc');
  const m = existsSync(nvmrc) ? /^v?(\d+)/.exec(readFileSync(nvmrc, 'utf8').trim()) : null;
  if (!m) throw new NoVerificable('no hay `.nvmrc` con una linea mayor: sin ella no se que linea seguir');
  return Number(m[1]);
}

async function descarga(url, comoTexto = true) {
  let r;
  try {
    r = await fetch(url, { signal: AbortSignal.timeout(180_000) });
  } catch (e) {
    throw new NoVerificable(`sin respuesta de ${url} (${e.cause?.code ?? e.message})`);
  }
  if (!r.ok) throw new NoVerificable(`${url} respondio ${r.status}`);
  return comoTexto ? r.text() : Buffer.from(await r.arrayBuffer());
}

/** Lo que hay publicado, contra lo que corre aqui. Sin `index.json` no hay informe: exit 2. */
async function panorama(linea) {
  const indice = JSON.parse(await descarga(`${DIST}/index.json`));
  const calendario = await descarga(CALENDARIO).then(JSON.parse).catch(() => null);
  const deLinea = indice.filter((r) => r.version.startsWith(`v${linea}.`));
  if (!deLinea.length) throw new NoVerificable(`index.json no trae ninguna version de la linea ${linea}`);
  const porDelante = deLinea.filter((r) => compara(r.version, process.version) > 0);
  const otras = [];
  for (const r of indice) {
    const mayor = partes(r.version)[0];
    if (r.lts && mayor > linea && !otras.some((o) => partes(o)[0] === mayor)) otras.push(r.version);
  }
  return { linea, ultima: deLinea[0].version, porDelante, otras, fin: calendario?.[`v${linea}`]?.end ?? null };
}

// --- Los enlaces de esta maquina ---------------------------------------------------------------
/** El `node` que resuelve el PATH (sin los `node_modules/.bin` que mete npm) y a donde apuntan. */
function enlacesActuales() {
  const dirs = (process.env.PATH ?? '').split(':').filter((d) => d && !d.includes('node_modules'));
  const dir = dirs.find((d) => existsSync(join(d, 'node')));
  if (!dir) return { problema: 'no encuentro `node` en el PATH' };
  if (process.platform !== 'linux') return { dir, problema: `solo se soporta Linux, y esto es ${process.platform}` };
  if (!lstatSync(join(dir, 'node')).isSymbolicLink()) {
    return { dir, problema: `${casa(join(dir, 'node'))} no es un enlace: lo administra otro (nvm, apt…), no este script` };
  }
  try {
    accessSync(dir, constants.W_OK);
  } catch {
    return { dir, problema: `${casa(dir)} no es escribible` };
  }
  const destinos = {};
  for (const b of BINARIOS) {
    const p = join(dir, b);
    if (existsSync(p) && lstatSync(p).isSymbolicLink()) destinos[b] = readlinkSync(p);
  }
  return { dir, destinos };
}

function reapunta(enlace, destino) {
  const tmp = `${enlace}.nuevo`;
  rmSync(tmp, { force: true });
  symlinkSync(destino, tmp);
  renameSync(tmp, enlace); // atomico: nunca hay un instante sin `node`
}

/** El PATH que vera la prueba: el bin nuevo primero, y sin nada de npm que delate al viejo. */
function entornoCon(binDir) {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (!k.startsWith('npm_') && k !== 'NODE' && k !== 'INIT_CWD') env[k] = v;
  }
  const path = (process.env.PATH ?? '').split(':').filter((d) => d && !d.includes('node_modules'));
  env.PATH = [binDir, ...path].join(':');
  return env;
}

/** El `node` que resolveria una shell con ese entorno: la misma busqueda que hacen los scripts de npm. */
const nodeVisto = (env) => spawnSync('/bin/sh', ['-c', 'node --version'], { env, encoding: 'utf8' }).stdout?.trim();
const versionDe = (binDir) => spawnSync(join(binDir, 'node'), ['--version'], { encoding: 'utf8' }).stdout?.trim();

// --- Bajar e instalar, con firma ---------------------------------------------------------------
async function sumasFirmadas(version) {
  if (spawnSync('gpgv', ['--version']).status !== 0) {
    throw new NoVerificable('falta `gpgv`: sin el no hay como verificar la firma, y sin firma no se instala');
  }
  mkdirSync(BASE, { recursive: true });
  const tmp = mkdtempSync(join(BASE, '.firma-'));
  try {
    const llaves = join(tmp, 'llaves.kbx');
    const asc = join(tmp, 'SHASUMS256.txt.asc');
    writeFileSync(llaves, await descarga(LLAVES, false));
    writeFileSync(asc, await descarga(`${DIST}/${version}/SHASUMS256.txt.asc`));
    const env = { ...process.env, LC_ALL: 'C' };
    const r = spawnSync('gpgv', ['--keyring', llaves, '--output', '-', asc], { encoding: 'utf8', env });
    if (r.status !== 0) {
      throw new NoVerificable(`la firma de SHASUMS256 de ${version} NO verifica con las llaves de release de Node:\n${r.stderr}`);
    }
    paso(`firma de ${version} verificada con las llaves de release de Node`);
    return r.stdout; // solo el texto FIRMADO: lo que se pegue fuera de la firma no cuenta
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

async function instala(version) {
  const destino = join(BASE, version);
  if (versionDe(join(destino, 'bin')) === version) {
    paso(`${version} ya estaba instalada en ${casa(destino)}`);
    return destino;
  }
  const arch = { x64: 'x64', arm64: 'arm64' }[process.arch];
  if (!arch) throw new NoVerificable(`arquitectura ${process.arch} sin soporte`);
  const archivo = `node-${version}-linux-${arch}.tar.xz`;
  const sumas = await sumasFirmadas(version);
  const linea = sumas.split('\n').find((l) => l.trim().endsWith(`  ${archivo}`));
  const esperada = linea?.split(/\s+/)[0];
  if (!esperada) throw new NoVerificable(`la lista firmada no trae ${archivo}`);
  paso(`bajando ${archivo}…`);
  const datos = await descarga(`${DIST}/${version}/${archivo}`, false);
  if (createHash('sha256').update(datos).digest('hex') !== esperada) {
    throw new NoVerificable(`${archivo}: su sha256 no coincide con la lista firmada. No se instala`);
  }
  paso('tarball integro: su sha256 coincide con la lista firmada');
  const parcial = join(BASE, `.parcial-${version}`);
  rmSync(parcial, { recursive: true, force: true });
  mkdirSync(parcial, { recursive: true });
  writeFileSync(join(parcial, archivo), datos);
  const tar = spawnSync('tar', ['-xJf', join(parcial, archivo), '-C', parcial, '--strip-components=1'], { encoding: 'utf8' });
  rmSync(join(parcial, archivo), { force: true });
  if (tar.status !== 0) {
    rmSync(parcial, { recursive: true, force: true });
    throw new NoVerificable(`tar no pudo extraer ${archivo}: ${tar.stderr}`);
  }
  rmSync(destino, { recursive: true, force: true });
  renameSync(parcial, destino);
  if (versionDe(join(destino, 'bin')) !== version) throw new NoVerificable(`el binario instalado no dice ${version}`);
  paso(`instalada aparte en ${casa(destino)} (la actual no se toco)`);
  return destino;
}

// --- Probar en un worktree limpio --------------------------------------------------------------
function limpiaWorktree() {
  if (existsSync(WORKTREE)) spawnSync('git', ['worktree', 'remove', '--force', WORKTREE], { cwd: raiz });
  rmSync(WORKTREE, { recursive: true, force: true });
}

function preparaWorktree() {
  limpiaWorktree();
  const r = spawnSync('git', ['worktree', 'add', '--force', '--detach', WORKTREE, 'HEAD'], { cwd: raiz, encoding: 'utf8' });
  if (r.status !== 0) throw new NoVerificable(`no pude crear el worktree de prueba: ${r.stderr}`);
  const head = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: WORKTREE, encoding: 'utf8' }).stdout.trim();
  paso(`worktree limpio de HEAD (${head}) en ${casa(WORKTREE)}: lo que no este commiteado no entra`);
}

/** Con todos los nucleos, `tools/soporte-sap` lanza 15 `node --test` de ~1,3 GB y el sistema
 *  mata el validate por memoria (medido el 2026-11-03). Cuatro bastan y no lo tumban. */
function afinidad() {
  if (spawnSync('taskset', ['--version']).status !== 0) return [];
  return ['taskset', '-c', `0-${Math.min(4, availableParallelism()) - 1}`];
}

function corre(cmd, args, { env, log, muestra }) {
  return new Promise((listo) => {
    const hijo = spawn(cmd, args, { cwd: WORKTREE, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    vivo = hijo;
    let salida = '';
    let resto = '';
    const lee = (trozo) => {
      const t = trozo.toString();
      log.write(t);
      salida += t;
      const lineas = (resto + t).split('\n');
      resto = lineas.pop();
      for (const l of lineas.map(sinColor)) if (muestra?.(l)) console.log(gris(`      ${l.split(' $ ')[0]}`));
    };
    hijo.stdout.on('data', lee);
    hijo.stderr.on('data', lee);
    hijo.on('error', (e) => { vivo = null; listo({ status: 127, salida: String(e) }); });
    hijo.on('close', (status) => { vivo = null; listo({ status, salida }); });
  });
}

/** Los gates en rojo, leidos del resumen final de `corre-gates` (lo que va tras la raya). */
function rojosDe(salida) {
  const limpia = sinColor(salida);
  const corte = limpia.lastIndexOf('─'.repeat(72));
  if (corte < 0) return ['(validate no llego al resumen: ver el registro)'];
  return [...limpia.slice(corte).matchAll(/^\s+✗ (?:NO EJECUTABLE )?(\S+)/gm)].map((m) => m[1]);
}

async function pruebaValidate(binDir, version, log) {
  const env = entornoCon(binDir);
  const visto = nodeVisto(env);
  if (visto !== version) throw new NoVerificable(`en la prueba \`node\` resuelve a ${visto}, no a ${version}: no mediria lo que dice`);
  const t0 = Date.now();
  paso(`npm ci con ${version}…`);
  const ci = await corre('npm', ['ci', '--no-audit', '--no-fund'], { env, log });
  if (ci.status !== 0) return { ok: false, rojos: ['npm ci'] };
  paso(`validate completo con ${version} (unos 15 min; el detalle va al registro)…`);
  const [cmd, ...args] = [...afinidad(), 'node', 'scripts/corre-gates.mjs', 'validate', '--sigue'];
  const v = await corre(cmd, args, { env, log, muestra: (l) => l.startsWith('▸ ') });
  const resumen = sinColor(v.salida).split('\n').find((l) => l.includes('pasaron:'))?.trim();
  paso(`${resumen ?? 'sin resumen'} · ${Math.round((Date.now() - t0) / 60000)} min`);
  return { ok: v.status === 0, rojos: v.status === 0 ? [] : rojosDe(v.salida) };
}

/** Rojo con la nueva: ¿lo causa ella, o ya estaba? Se repite con el Node que corre esto. */
async function diagnostica(nuevo, version, log) {
  console.log(rojo(`\n  ✗ validate en rojo con ${version}: ${nuevo.rojos.join(', ')}`));
  paso(`diagnostico: repito con tu Node actual (${process.version}) para ver si el rojo ya estaba…`);
  const viejo = await pruebaValidate(dirname(process.execPath), process.version, log);
  const culpa = nuevo.rojos.filter((g) => !viejo.rojos.includes(g));
  const yaEstaban = nuevo.rojos.filter((g) => viejo.rojos.includes(g));
  if (culpa.length) console.log(rojo(`  ${version} ROMPE: ${culpa.join(', ')} (con ${process.version} pasan)`));
  if (yaEstaban.length) {
    console.log(ambar(`  Ya estaban rojos con ${process.version}: ${yaEstaban.join(', ')} — no los causa la version nueva.`));
    console.log(ambar('  Mientras validate no salga verde no se puede probar que la nueva no los rompa tambien.'));
  }
}

// --- Los tres modos ----------------------------------------------------------------------------
function imprimePanorama(p, e) {
  const dias = p.fin ? Math.ceil((Date.parse(p.fin) - Date.now()) / 86_400_000) : null;
  const soporte = dias === null ? gris('fin de soporte sin consultar (no respondio el calendario de Node)')
    : dias < 0 ? rojo(`SIN SOPORTE desde ${p.fin}`)
      : (dias < 120 ? ambar : gris)(`soporte hasta ${p.fin} (quedan ${dias} dias)`);
  const seguridad = p.porDelante.filter((r) => r.security).length;
  const destino = e.destinos?.node ? ` → ${casa(resolve(e.dir, e.destinos.node))}` : '';
  console.log(`\n\x1b[1mNode de esta maquina\x1b[0m`);
  console.log(`  actual      ${process.version}  ${gris(`${casa(e.dir ?? '?')}/node${destino}`)}`);
  console.log(`  linea       ${p.linea}, la fija .nvmrc · ${soporte}`);
  const atras = p.porDelante.length
    ? `${p.porDelante.length} por delante${seguridad ? `, ${rojo(`${seguridad} con parches de seguridad`)}` : ''}`
    : verde('al dia');
  console.log(`  ultima      ${p.ultima}  ${atras}`);
  if (p.otras.length) {
    console.log(`  otras LTS   ${p.otras.join(', ')}  ${gris('cambiar de linea es del repo (.nvmrc, Dockerfile, CI), no de la maquina')}`);
  }
}

async function revisa() {
  const p = await panorama(lineaDelRepo());
  const e = enlacesActuales();
  imprimePanorama(p, e);
  if (!p.porDelante.length) return 0;
  if (e.problema) {
    console.log(ambar(`\n  --aplica no podria cambiarlo: ${e.problema}`));
    return 0;
  }
  console.log(`\n  --aplica haria:`);
  console.log(`    1. bajar ${p.ultima} y verificar su firma con las llaves de release de Node`);
  console.log(`    2. instalarla aparte en ${casa(join(BASE, p.ultima))} (la actual no se toca)`);
  console.log('    3. correr validate completo con ella en un worktree limpio de HEAD (~15 min)');
  console.log('    4. solo si sale verde, apuntar node, npm y npx a ella; si sale rojo, nada cambia');
  console.log(gris(`  Afecta a todo lo que use ${casa(e.dir)}/node en esta maquina, no solo a este repo.\n`));
  return 0;
}

function abreRegistro(version) {
  mkdirSync(join(BASE, 'registros'), { recursive: true });
  const ruta = join(BASE, 'registros', `${new Date().toISOString().slice(0, 16).replace(/:/g, '').replace('T', '_')}-${version}.log`);
  return { ruta, flujo: createWriteStream(ruta) };
}

function pon(e, destino, version) {
  for (const b of Object.keys(e.destinos)) reapunta(join(e.dir, b), join(destino, 'bin', b));
  writeFileSync(ESTADO, JSON.stringify({ dir: e.dir, anterior: e.destinos, puesto: version, fecha: new Date().toISOString() }, null, 2));
  const visto = nodeVisto(entornoCon(e.dir));
  if (visto !== version) throw new NoVerificable(`cambie los enlaces pero \`node\` dice ${visto}: revisa el PATH`);
  // Solo se guardan la puesta y la anterior: mas versiones son ~200 MB cada una sin uso.
  const anterior = resolve(e.dir, e.destinos.node);
  for (const v of readdirSync(BASE).filter((d) => /^v\d+\.\d+\.\d+$/.test(d))) {
    if (v !== version && !anterior.startsWith(join(BASE, v) + '/')) rmSync(join(BASE, v), { recursive: true, force: true });
  }
  console.log(verde(`\n✓ Node ${process.version} → ${version}, probado con validate en verde.`));
  console.log(gris(`  ${casa(e.dir)}/{${Object.keys(e.destinos).join(',')}} → ${casa(destino)}/bin`));
  console.log(gris(`  La anterior sigue en ${casa(dirname(dirname(anterior)))}: \`npm run actualiza:node -- --revierte\` vuelve a ella.\n`));
}

async function aplica(linea, soloPrueba) {
  const p = await panorama(linea);
  const e = enlacesActuales();
  imprimePanorama(p, e);
  if (!soloPrueba && e.problema) throw new NoVerificable(e.problema);
  if (!soloPrueba && !p.porDelante.length) return 0;
  console.log(`\n\x1b[1m${soloPrueba ? 'Probando' : 'Actualizando a'} ${p.ultima}\x1b[0m`);
  const destino = await instala(p.ultima);
  const enUso = resolve(e.dir ?? '/', e.destinos?.node ?? '').startsWith(destino + '/');
  const log = abreRegistro(p.ultima);
  paso(`registro completo en ${casa(log.ruta)}`);
  try {
    preparaWorktree();
    const r = await pruebaValidate(join(destino, 'bin'), p.ultima, log.flujo);
    if (r.ok && !soloPrueba) {
      pon(e, destino, p.ultima);
      return 0;
    }
    const porque = linea === lineaDelRepo() ? '--linea solo prueba; la pone --aplica' : 'cambiar de linea es un CDC del repo';
    if (r.ok) console.log(verde(`\n✓ validate en verde con ${p.ultima}. No se deja puesta: ${porque}.\n`));
    else await diagnostica(r, p.ultima, log.flujo);
    if (!enUso) rmSync(destino, { recursive: true, force: true });
    if (!r.ok) console.log(gris(`  Nada cambio: sigues en ${process.version}.\n`));
    return r.ok ? 0 : 1;
  } finally {
    limpiaWorktree();
    log.flujo.end();
  }
}

function revierte() {
  if (!existsSync(ESTADO)) throw new NoVerificable('no hay nada que revertir: este comando no ha cambiado el Node de esta maquina');
  const est = JSON.parse(readFileSync(ESTADO, 'utf8'));
  for (const destino of Object.values(est.anterior)) {
    if (!existsSync(resolve(est.dir, destino))) throw new NoVerificable(`${casa(destino)} ya no existe: no hay a donde volver`);
  }
  const ahora = Object.fromEntries(Object.keys(est.anterior).map((b) => [b, readlinkSync(join(est.dir, b))]));
  const antes = nodeVisto(entornoCon(est.dir));
  for (const [b, destino] of Object.entries(est.anterior)) reapunta(join(est.dir, b), destino);
  const visto = nodeVisto(entornoCon(est.dir));
  writeFileSync(ESTADO, JSON.stringify({ ...est, anterior: ahora, puesto: visto, fecha: new Date().toISOString() }, null, 2));
  console.log(verde(`\n✓ Node ${antes} → ${visto} (${casa(resolve(est.dir, est.anterior.node))}).`));
  console.log(gris('  Otro --revierte vuelve a la que habia.\n'));
  return 0;
}

// --- Entrada -----------------------------------------------------------------------------------
function alInterrumpir() {
  if (vivo) {
    try {
      process.kill(-vivo.pid, 'SIGTERM'); // el grupo entero: matar npm no mata a sus hijos
    } catch {
      /* ya salio */
    }
  }
  limpiaWorktree();
  console.error(ambar('\n· interrumpido: los enlaces no se tocaron'));
  process.exit(130);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.on('SIGINT', alInterrumpir);
  process.on('SIGTERM', alInterrumpir);
  try {
    if (lineaPedida !== undefined && !/^\d+$/.test(lineaPedida)) throw new NoVerificable('--linea espera un mayor: --linea=24');
    const codigo = argv.includes('--revierte') ? revierte()
      : lineaPedida ? await aplica(Number(lineaPedida), true)
        : argv.includes('--aplica') ? await aplica(lineaDelRepo(), false)
          : await revisa();
    process.exit(codigo);
  } catch (e) {
    if (!(e instanceof NoVerificable)) throw e;
    console.error(rojo(`\n✗ No pude verificar: ${e.message}`));
    console.error(gris('  No se cambio nada.\n'));
    process.exit(2);
  }
}

export { rojosDe, sumasFirmadas }; // para las contrapruebas: importarlo no corre nada
