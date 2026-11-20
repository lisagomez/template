/**
 * Logica pura de `actualiza:imprenta`: versiones, linea de Go y procedencia. Sin red ni disco,
 * para que `prueba-imprenta.mjs` la pruebe dentro de `validate`.
 */

/** `v4.35.7` o `go1.26.11` -> [4, 35, 7]. Una prerelease (`-rc1`, `-beta`) devuelve null. */
export function semver(texto) {
  const m = /^(?:v|go)?(\d+)\.(\d+)(?:\.(\d+))?$/.exec(String(texto ?? '').trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)] : null;
}

export function comparaSemver(a, b) {
  const x = semver(a);
  const y = semver(b);
  if (!x || !y) throw new Error(`version ilegible: ${!x ? a : b}`);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
}

/** La ultima version estable de una linea mayor. Nunca cruza de mayor: eso es un CDC. */
export function ultimaEstable(versiones, mayor) {
  const validas = versiones.filter((v) => semver(v)?.[0] === mayor);
  return validas.sort(comparaSemver).at(-1) ?? null;
}

/** La directiva `go` de un go.mod: el minimo que exige el modulo. */
export function goMinimo(goMod) {
  const m = /^go\s+(\d+\.\d+(?:\.\d+)?)\s*$/m.exec(goMod ?? '');
  return m ? m[1] : null;
}

/** `go1.26.7` -> `1.26`: la linea de la que no se sale sin CDC. */
export function lineaDeGo(version) {
  const v = semver(version);
  return v ? `${v[0]}.${v[1]}` : null;
}

/**
 * Los Go estables publicados para una plataforma, de menor a mayor. `golang.org/toolchain`
 * los publica como `v0.0.1-go1.26.11.linux-amd64`; las rc y beta se descartan.
 */
export function goDeToolchains(toolchains, plataforma) {
  const sufijo = `.${plataforma}`;
  return toolchains
    .filter((t) => t.startsWith('v0.0.1-go') && t.endsWith(sufijo))
    .map((t) => t.slice('v0.0.1-'.length, -sufijo.length))
    .filter((g) => semver(g))
    .sort(comparaSemver);
}

/**
 * El toolchain al que ir: el ultimo parche de la linea que cumpla el minimo de la imprenta y
 * no baje del actual. Devuelve null si dentro de la linea no hay ninguno que sirva.
 */
export function toolchainObjetivo(toolchains, { linea, minimo, actual, plataforma }) {
  const candidatos = goDeToolchains(toolchains, plataforma)
    .filter((g) => lineaDeGo(g) === linea)
    .filter((g) => !minimo || comparaSemver(g, minimo) >= 0)
    .filter((g) => !actual || comparaSemver(g, actual) >= 0);
  return candidatos.at(-1) ?? null;
}

/** Un patron de GOPRIVATE/GONOSUMDB casa con el prefijo de la ruta, elemento a elemento. */
function patronCasa(patron, modulo) {
  const partes = patron.split('/');
  const ruta = modulo.split('/');
  if (partes.length > ruta.length) return false;
  const glob = (p) => new RegExp(`^${p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]')}$`);
  return partes.every((p, i) => glob(p).test(ruta[i]));
}

/**
 * Lo que dejaria instalar un binario sin verificar contra sum.golang.org. `go install` lo
 * comprueba solo, salvo que el entorno lo apague: eso es lo que se mira antes de instalar.
 */
export function riesgosDeProcedencia(env, modulo) {
  const riesgos = [];
  if (!env.GOSUMDB || env.GOSUMDB === 'off') riesgos.push('GOSUMDB esta apagado: nada verifica las sumas');
  if (/-insecure/.test(env.GOFLAGS ?? '')) riesgos.push('GOFLAGS lleva -insecure');
  for (const nombre of ['GONOSUMDB', 'GONOSUMCHECK', 'GOPRIVATE', 'GOINSECURE']) {
    const patrones = String(env[nombre] ?? '').split(',').map((p) => p.trim()).filter(Boolean);
    const casa = patrones.find((p) => patronCasa(p, modulo));
    if (casa) riesgos.push(`${nombre}=${casa} saca ${modulo} de la verificacion`);
  }
  return riesgos;
}

/**
 * Los skills mas viejos que acepta una version: `const MinSkillVersion = "3.0.0"` en su fuente
 * (`internal/cli/skill_compat.go`, desde la 4.3x). Sin la constante, no exige nada.
 */
export function minSkillDeFuente(fuente) {
  return /const\s+MinSkillVersion\s*=\s*"([^"]+)"/.exec(fuente ?? '')?.[1] ?? null;
}

/** El `version:` del frontmatter de un SKILL.md; null si no hay frontmatter o no lo declara. */
export function versionDeSkill(md) {
  const frontmatter = /^---\n([\s\S]*?)\n---/.exec(md ?? '')?.[1] ?? '';
  return /^version:\s*["']?([^"'\s]+)["']?\s*$/m.exec(frontmatter)?.[1] ?? null;
}

/** Binario y skills van juntos: con skills por debajo del minimo, el binario no se pone solo. */
export function skillsDesfasados(instalada, minima) {
  if (!minima) return false;
  return !semver(instalada) || comparaSemver(instalada, minima) < 0;
}

/** Compara dos mapas `ruta -> huella`: lo que cambiaria al poner los skills de otra version. */
export function difArchivos(instalados, objetivo) {
  const rutas = new Set([...Object.keys(instalados), ...Object.keys(objetivo)]);
  const dif = { cambiados: [], nuevos: [], quitados: [] };
  for (const r of [...rutas].sort()) {
    if (!(r in instalados)) dif.nuevos.push(r);
    else if (!(r in objetivo)) dif.quitados.push(r);
    else if (instalados[r] !== objetivo[r]) dif.cambiados.push(r);
  }
  return dif;
}
