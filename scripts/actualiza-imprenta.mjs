#!/usr/bin/env node
/**
 * Mantiene al dia la imprenta de CLIs de ESTA maquina (`cli-printing-press` y el Go con el que
 * imprime) sin dejar puesta una version que no se haya probado.
 *
 * Por que existe: el 2026-11-20 la imprenta iba en 4.31.1 con la 4.35.7 publicada, y con el Go
 * de la maquina (1.26.7) ya no podia imprimir: su propio gate `govulncheck` tumbaba cualquier
 * CLI recien generado por 11 vulnerabilidades de la libreria estandar, arregladas en 1.26.9-11.
 * Nada lo decia hasta que alguien intentaba imprimir. Y el instalador de upstream hace
 * `go install ...@latest` y `skills@latest`: el anti-patron que C1 prohibe.
 *
 * Cinco reglas:
 *   1. **Version exacta, nunca `@latest`.** La ultima estable de la mayor v4; otra mayor es CDC.
 *   2. **Go dentro de su linea.** El parche mas nuevo de la linea en uso (hoy 1.26) que cumpla el
 *      minimo del `go.mod` de la imprenta, fijado con `GOTOOLCHAIN`. Otra linea es CDC: la 1.27.0
 *      rompio la imprenta el 2026-08-25.
 *   3. **Nada sin verificar.** `go install` comprueba binario y toolchain contra sum.golang.org;
 *      si el entorno apaga esa verificacion (GOSUMDB, GONOSUMDB, GOPRIVATE...), no se instala.
 *   4. **Probar antes de cambiar.** Se instala en un temporal y se imprime un CLI canario con los
 *      gates de la propia imprenta (compilacion y `govulncheck` incluidos). Solo en verde se pone.
 *      Un rojo se repite con lo instalado: si tambien falla, ya estaba roto antes.
 *   5. **Los skills `/printing-press*` NO se tocan.** Cambian la conducta del agente: son CDC (C1).
 *      `--diff-skills` saca el diff completo para el CDC; aplicarlo es del laboratorio. Y binario y
 *      skills van juntos: si la version nueva exige skills mas nuevos (`MinSkillVersion` en su
 *      fuente; la 4.35.7 pide 3.0.0 y aqui habia 2.0.0), el binario no se pone solo. Primero el
 *      CDC de los skills, luego `--aplica`. Mientras, `--version=<la puesta>` la recompila con el
 *      Go nuevo, que es lo que devuelve la impresion.
 *
 * Usa red: fuera de `validate`. Reversible: el binario anterior queda en
 * `~/.local/share/actualiza-imprenta/` y `--revierte` lo devuelve con su GOTOOLCHAIN.
 *
 * Uso:  npm run actualiza:imprenta                       revisa y dice que haria; no cambia nada
 *       npm run actualiza:imprenta -- --aplica           instala, prueba el canario y, en verde, la pone
 *       npm run actualiza:imprenta -- --version=v4.33.0  otra version de la v4 en vez de la ultima
 *       npm run actualiza:imprenta -- --diff-skills      diff de los skills contra los de esa version
 *       npm run actualiza:imprenta -- --revierte         vuelve al binario y al Go anteriores
 *
 * Exit 0 al dia, aplicado o revertido · 1 canario en rojo (nada cambio) · 2 no pude verificar,
 * o lo que pide es un CDC (otra mayor, otra linea de Go, skills desfasados).
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  accessSync, chmodSync, constants, copyFileSync, existsSync, mkdirSync, mkdtempSync,
  readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { delimiter, dirname, join, relative } from 'node:path';
import {
  difArchivos, goDeToolchains, goMinimo, lineaDeGo, minSkillDeFuente, riesgosDeProcedencia, semver,
  skillsDesfasados, toolchainObjetivo, ultimaEstable, versionDeSkill,
} from './lib/actualiza-imprenta.mjs';

const MODULO = 'github.com/mvanhorn/cli-printing-press/v4';
const PAQUETE = `${MODULO}/cmd/cli-printing-press`;
const MAYOR = 4;
const BINARIO = 'cli-printing-press';
const PREFIJO_SKILLS = 'printing-press';
const DIR_SKILLS = join(homedir(), '.claude', 'skills');
const ESTADO = join(homedir(), '.local', 'share', 'actualiza-imprenta');
const SPEC_CANARIO = `openapi: 3.0.3
info: {title: Canario, version: 1.0.0}
servers: [{url: https://api.example.com}]
paths:
  /items:
    get:
      operationId: listItems
      summary: List items
      responses:
        '200':
          description: ok
          content:
            application/json:
              schema: {type: array, items: {type: object, properties: {id: {type: string}}}}
`;

const args = process.argv.slice(2);
const MODO = ['--aplica', '--revierte', '--diff-skills'].find((m) => args.includes(m))?.slice(2) ?? 'revisa';
const PEDIDA = args.find((a) => a.startsWith('--version='))?.split('=')[1];

const verde = (s) => `\x1b[32m${s}\x1b[0m`;
const rojo = (s) => `\x1b[31m${s}\x1b[0m`;
const ambar = (s) => `\x1b[33m${s}\x1b[0m`;
const gris = (s) => `\x1b[2m${s}\x1b[0m`;

class Fallo extends Error {
  constructor(mensaje, codigo = 2) { super(mensaje); this.codigo = codigo; }
}

function corre(cmd, argv, { env = {}, cwd = tmpdir(), timeout = 15 * 60_000 } = {}) {
  const r = spawnSync(cmd, argv, {
    env: { ...process.env, ...env }, cwd, encoding: 'utf8', timeout, maxBuffer: 256 * 1024 * 1024,
  });
  return { ok: r.status === 0, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim() || (r.error?.message ?? '') };
}

const ultimas = (texto, n = 4) => texto.split('\n').filter((l) => l.trim()).slice(-n).join('\n    ');
const lista = (salida) => salida.split(/\s+/).slice(1).filter(Boolean);

function goEnv() {
  const claves = ['GOVERSION', 'GOTOOLCHAIN', 'GOSUMDB', 'GOFLAGS', 'GONOSUMDB', 'GONOSUMCHECK',
    'GOPRIVATE', 'GOINSECURE', 'GOPROXY', 'GOOS', 'GOARCH', 'GOENV', 'GOPATH'];
  const r = corre('go', ['env', '-json', ...claves]);
  if (!r.ok) throw new Fallo(`no hay \`go\` usable en el PATH: ${ultimas(r.err)}`);
  return JSON.parse(r.out);
}

function buscaEnPath(nombre) {
  for (const dir of (process.env.PATH ?? '').split(delimiter)) {
    const ruta = join(dir, nombre);
    try { accessSync(ruta, constants.X_OK); return realpathSync(ruta); } catch { /* sigue */ }
  }
  return null;
}

function versionDe(binario) {
  const r = corre(binario, ['version', '--json']);
  try { return JSON.parse(r.out); } catch { return { version: null, go: null }; }
}

/** Lo que hay puesto: binario real (resuelto el enlace), su version, el Go y lo fijado en GOENV. */
function estadoActual() {
  const env = goEnv();
  const binario = buscaEnPath(BINARIO) ?? join(env.GOPATH.split(delimiter)[0], 'bin', BINARIO);
  const v = existsSync(binario) ? versionDe(binario) : { version: null, go: null };
  const archivoEnv = existsSync(env.GOENV) ? readFileSync(env.GOENV, 'utf8') : '';
  const fijado = /^GOTOOLCHAIN=(.*)$/m.exec(archivoEnv)?.[1]?.trim() ?? null;
  return { env, binario, version: v.version ? `v${v.version}` : null, goDelBinario: v.go, fijado };
}

async function leeGoMod(version, goproxy) {
  const proxy = goproxy.split(/[,|]/).find((p) => p.startsWith('http')) ?? 'https://proxy.golang.org';
  const url = `${proxy.replace(/\/$/, '')}/${MODULO}/@v/${version}.mod`;
  const r = await fetch(url).catch((e) => ({ ok: false, statusText: e.message }));
  if (!r.ok) throw new Fallo(`no pude leer ${url}: ${r.statusText}`);
  return r.text();
}

/** A donde ir: version de la imprenta, su minimo de Go y el toolchain de la linea que lo cumple. */
async function objetivo(estado) {
  const versiones = lista(corre('go', ['list', '-m', '-versions', MODULO]).out);
  if (!versiones.length) throw new Fallo('no encuentro versiones de la imprenta: ¿hay red?');
  const version = PEDIDA ? `v${PEDIDA.replace(/^v/, '')}` : ultimaEstable(versiones, MAYOR);
  if (!versiones.includes(version)) throw new Fallo(`${version} no esta publicada`);
  if (semver(version)[0] !== MAYOR) throw new Fallo(`${version} es otra mayor: eso es un CDC, no un parche`);
  const minimo = goMinimo(await leeGoMod(version, estado.env.GOPROXY));
  const linea = lineaDeGo(estado.env.GOVERSION);
  const toolchains = lista(corre('go', ['list', '-m', '-versions', 'golang.org/toolchain']).out);
  const plataforma = `${estado.env.GOOS}-${estado.env.GOARCH}`;
  const toolchain = toolchainObjetivo(toolchains, { linea, minimo, actual: estado.env.GOVERSION, plataforma });
  const ultimaGo = goDeToolchains(toolchains, plataforma).at(-1) ?? null;
  return { version, minimo, linea, toolchain, ultimaGo };
}

function huellas(dir, base = dir, acc = {}) {
  for (const nombre of readdirSync(dir)) {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) huellas(ruta, base, acc);
    else acc[relative(base, ruta)] = createHash('sha256').update(readFileSync(ruta)).digest('hex');
  }
  return acc;
}

/** El fuente de una version, tal como lo trae su modulo (verificado por `go mod download`). */
function moduloDeVersion(version, toolchain) {
  const r = corre('go', ['mod', 'download', '-json', `${MODULO}@${version}`], { env: { GOTOOLCHAIN: toolchain ?? 'auto' } });
  const dir = r.ok ? JSON.parse(r.out).Dir : null;
  if (!dir) throw new Fallo(`no pude bajar el modulo ${version}: ${ultimas(r.err)}`);
  return dir;
}

const leeSiExiste = (ruta) => (existsSync(ruta) ? readFileSync(ruta, 'utf8') : null);

/** Que skills hay, cuales exige la version objetivo y que archivos cambiarian al ponerlos. */
function estadoSkills(dirModulo) {
  const objetivo = join(dirModulo, 'skills');
  const de = (raiz) => (existsSync(raiz) ? readdirSync(raiz).filter((n) => n.startsWith(PREFIJO_SKILLS)) : []);
  const mapa = (raiz) => Object.fromEntries(de(raiz).flatMap((n) =>
    Object.entries(huellas(join(raiz, n))).map(([r, h]) => [join(n, r), h])));
  const instalada = versionDeSkill(leeSiExiste(join(DIR_SKILLS, PREFIJO_SKILLS, 'SKILL.md')));
  const minima = minSkillDeFuente(leeSiExiste(join(dirModulo, 'internal', 'cli', 'skill_compat.go')));
  return {
    instalados: de(DIR_SKILLS), instalada, minima, desfasados: skillsDesfasados(instalada, minima),
    dif: difArchivos(mapa(DIR_SKILLS), mapa(objetivo)),
  };
}

function informa(estado, obj, skills) {
  const goBin = estado.goDelBinario ?? '—';
  console.log('Imprenta de CLIs — cli-printing-press\n');
  console.log(`  instalada    ${estado.version ?? rojo('no instalada')} ${gris(`(compilada con ${goBin})`)}`);
  console.log(`  ${PEDIDA ? 'pedida   ' : `ultima v${MAYOR}`}    ${obj.version} ${gris(`· pide Go >= ${obj.minimo ?? '?'}`)}`);
  console.log(`  Go           ${estado.env.GOVERSION} en uso · linea ${obj.linea} · objetivo ${obj.toolchain ?? rojo('ninguno en la linea')}`);
  if (obj.ultimaGo && lineaDeGo(obj.ultimaGo) !== obj.linea) {
    console.log(gris(`               (hay ${obj.ultimaGo}: otra linea, se prueba con un CDC)`));
  }
  const riesgos = riesgosDeProcedencia(estado.env, MODULO);
  console.log(`  procedencia  ${riesgos.length ? rojo(riesgos.join('; ')) : verde(`${estado.env.GOSUMDB} verifica binario y toolchain`)}`);
  const { cambiados, nuevos, quitados } = skills.dif;
  const n = cambiados.length + nuevos.length + quitados.length;
  const exige = skills.minima ? ` · ${obj.version} exige >= ${skills.minima}` : '';
  console.log(`  skills       ${skills.instalados.length} instalados (${skills.instalada ?? '?'})${exige}` +
    (skills.desfasados ? rojo(' → DESFASADOS') : ''));
  console.log(`               contra ${obj.version}: ` + (n
    ? ambar(`${cambiados.length} archivos cambian, ${nuevos.length} nuevos, ${quitados.length} se quitan → CDC (C1)`)
    : verde('iguales')));
}

function alDia(estado, obj) {
  return estado.version === obj.version && estado.goDelBinario === obj.toolchain && estado.fijado === obj.toolchain;
}

/** Binario y skills van juntos. Sin los skills que exige, el binario no se pone solo. */
function bloqueoPorSkills(estado, obj, skills) {
  return `${obj.version} exige skills >= ${skills.minima} y los instalados son ${skills.instalada ?? 'de version desconocida'}.\n` +
    '  Binario y skills van juntos, y cambiar skills es CDC (C1): --diff-skills saca el diff para el CDC;\n' +
    '  firmado, se aplican los skills y luego --aplica.' + (estado.version
    ? `\n  Mientras tanto, --aplica --version=${estado.version} recompila la actual con ${obj.toolchain}.` : '');
}

function revisa(estado, obj, skills) {
  if (alDia(estado, obj)) return console.log(verde('\n✓ Al dia: version, Go del binario y GOTOOLCHAIN coinciden.'));
  if (skills.desfasados) return console.log(ambar(`\n${bloqueoPorSkills(estado, obj, skills)}`));
  console.log(`\n--aplica haria: instalar ${obj.version} con ${obj.toolchain} en un temporal, imprimir el canario`);
  console.log('con los gates de la imprenta y, en verde, fijar GOTOOLCHAIN y poner el binario.');
  console.log(gris('Los skills no los toca: su diff sale con --diff-skills y van por CDC.'));
}

function canario(binario, env, dir) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'canario.yaml'), SPEC_CANARIO);
  const r = corre(binario, ['generate', '--spec', 'canario.yaml', '--output', join(dir, 'cli'), '--name', 'canario'],
    { env, cwd: dir });
  return { ok: r.ok, detalle: ultimas(`${r.out}\n${r.err}`, 6) };
}

function guardaAnterior(estado) {
  mkdirSync(ESTADO, { recursive: true });
  const copia = join(ESTADO, `${BINARIO}-${estado.version}`);
  copyFileSync(estado.binario, copia);
  chmodSync(copia, 0o755);
  const anterior = { version: estado.version, binario: copia, gotoolchain: estado.fijado, fecha: new Date().toISOString() };
  writeFileSync(join(ESTADO, 'anterior.json'), `${JSON.stringify(anterior, null, 2)}\n`);
}

function fijaToolchain(valor) {
  const r = valor ? corre('go', ['env', '-w', `GOTOOLCHAIN=${valor}`]) : corre('go', ['env', '-u', 'GOTOOLCHAIN']);
  if (!r.ok) throw new Fallo(`no pude fijar GOTOOLCHAIN: ${ultimas(r.err)}`);
}

function poneBinario(origen, destino) {
  mkdirSync(dirname(destino), { recursive: true });
  const temporal = `${destino}.nuevo`;
  copyFileSync(origen, temporal);
  chmodSync(temporal, 0o755);
  renameSync(temporal, destino);
}

/** Instala en temporal, imprime el canario y solo en verde cambia algo. Devuelve el exit code. */
function aplica(estado, obj, skills) {
  const riesgos = riesgosDeProcedencia(estado.env, MODULO);
  if (riesgos.length) throw new Fallo(`no instalo nada sin verificar: ${riesgos.join('; ')}`);
  if (!obj.toolchain) throw new Fallo(`ningun Go de la linea ${obj.linea} cumple el minimo ${obj.minimo}: eso es un CDC`);
  if (skills.desfasados) throw new Fallo(`no la pongo: ${bloqueoPorSkills(estado, obj, skills)}`);
  const tmp = mkdtempSync(join(tmpdir(), 'actualiza-imprenta-'));
  try {
    const env = { GOTOOLCHAIN: obj.toolchain };
    console.log(`\n→ instalando ${obj.version} con ${obj.toolchain} en un temporal…`);
    const inst = corre('go', ['install', `${PAQUETE}@${obj.version}`], { env: { ...env, GOBIN: join(tmp, 'bin') } });
    if (!inst.ok) throw new Fallo(`go install fallo:\n    ${ultimas(inst.err)}`, 1);
    const nuevo = join(tmp, 'bin', BINARIO);
    console.log('→ canario: imprimir y compilar un CLI de prueba con los gates de la imprenta…');
    const c = canario(nuevo, env, join(tmp, 'nuevo'));
    if (!c.ok) return diagnostica(estado, c, tmp);
    if (estado.version) guardaAnterior(estado);
    if (estado.fijado !== obj.toolchain) fijaToolchain(obj.toolchain);
    poneBinario(nuevo, estado.binario);
    const puesto = versionDe(estado.binario);
    console.log(verde(`\n✓ Puesta: ${puesto.version} compilada con ${puesto.go}; GOTOOLCHAIN=${obj.toolchain}.`));
    if (estado.version) console.log(gris(`  La anterior (${estado.version}) vuelve con --revierte.`));
    const n = skills.dif.cambiados.length + skills.dif.nuevos.length + skills.dif.quitados.length;
    if (n) console.log(ambar('  Los skills siguen como estaban: --diff-skills saca su diff para el CDC.'));
    return 0;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function diagnostica(estado, rojoNuevo, tmp) {
  console.log(rojo(`\n✗ El canario salio en rojo con la version nueva. No cambie nada.\n    ${rojoNuevo.detalle}`));
  if (!estado.version) return 1;
  console.log('→ repito el canario con lo instalado, para saber de quien es el rojo…');
  const viejo = canario(estado.binario, {}, join(tmp, 'actual'));
  console.log(viejo.ok
    ? ambar('  Con lo instalado pasa: el rojo es de la version nueva. Quedate en la actual.')
    : ambar(`  Con lo instalado tambien falla: el rojo ya estaba.\n    ${viejo.detalle}`));
  return 1;
}

function revierte(estado) {
  const archivo = join(ESTADO, 'anterior.json');
  if (!existsSync(archivo)) throw new Fallo('no hay version anterior guardada: nada que revertir');
  const anterior = JSON.parse(readFileSync(archivo, 'utf8'));
  if (!existsSync(anterior.binario)) throw new Fallo(`falta la copia ${anterior.binario}`);
  poneBinario(anterior.binario, estado.binario);
  fijaToolchain(anterior.gotoolchain);
  rmSync(archivo);
  const v = versionDe(estado.binario);
  console.log(verde(`✓ Revertido: ${v.version} (compilada con ${v.go}); GOTOOLCHAIN ${anterior.gotoolchain ?? 'sin fijar'}.`));
  return 0;
}

function diffSkills(estado, version, toolchain) {
  const raiz = join(moduloDeVersion(version, toolchain), 'skills');
  const nombres = new Set([DIR_SKILLS, raiz].flatMap((d) => (existsSync(d) ? readdirSync(d) : []))
    .filter((n) => n.startsWith(PREFIJO_SKILLS)));
  console.log(`# Skills /printing-press*: los instalados contra los de ${version} (binario puesto: ${estado.version})\n`);
  for (const n of [...nombres].sort()) {
    const r = spawnSync('diff', ['-ruN', join(DIR_SKILLS, n), join(raiz, n)], { encoding: 'utf8' });
    if (r.stdout) process.stdout.write(r.stdout);
  }
  const respaldo = join(ESTADO, `skills-antes-de-${version}`);
  console.log(`\n# Tras el CDC firmado: respaldar, copiar y dar escritura (el modulo es de solo lectura).`);
  console.log(`#   mkdir -p ${respaldo} && mv ${DIR_SKILLS}/${PREFIJO_SKILLS}* ${respaldo}/`);
  console.log(`#   cp -r ${raiz}/${PREFIJO_SKILLS}* ${DIR_SKILLS}/`);
  console.log(`#   chmod -R u+w ${DIR_SKILLS}/${PREFIJO_SKILLS}*`);
  return 0;
}

async function main() {
  const estado = estadoActual();
  if (MODO === 'revierte') return revierte(estado);
  const obj = await objetivo(estado);
  if (MODO === 'diff-skills') return diffSkills(estado, obj.version, obj.toolchain);
  const skills = estadoSkills(moduloDeVersion(obj.version, obj.toolchain));
  informa(estado, obj, skills);
  if (MODO === 'aplica' && !alDia(estado, obj)) return aplica(estado, obj, skills);
  revisa(estado, obj, skills);
  return 0;
}

main().then((codigo) => process.exit(codigo ?? 0)).catch((e) => {
  console.error(rojo(`✗ ${e.message}`));
  process.exit(e instanceof Fallo ? e.codigo : 2);
});
