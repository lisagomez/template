/**
 * Qué gates toca un cambio (goal optimiza-repo, nodo ci-selectivo): S(Δ) por el grafo de dependencias del repo.
 *
 * El grafo: un archivo de código depende de lo que IMPORTA (relativo, `@/`, el nombre de un paquete de `tools/`) y de
 * cada LITERAL que nombra una ruta versionada (archivo o carpeta: `'docs/goals'`, `'.claude/gates.json'`), porque así
 * lee un gate lo que no importa. Un gate tiene RAÍCES: los archivos de su comando (como los deduce verifica-gates), su
 * `cubre` y sus `entradas` declaradas. Un gate se SELECCIONA si el cierre inverso de Δ toca una raíz suya. Y la regla
 * que lo hace seguro: un archivo del cambio que no alcanza ninguna raíz no tiene dueño, y entonces corre TODO; lo mismo
 * con los globales (dependencias, padrón, workflow, el propio runner). «No seleccionado» es una población aparte y nunca
 * cuenta como pasado: el postsubmit nocturno lo corre todo.
 *
 * Lo que no ve: una ruta armada en tiempo de ejecución sin ningún literal que la nombre ni nombre a su carpeta. Por eso
 * existen el modo sombra (cada PR corre todo y anota qué habría saltado) y la corrida nocturna completa.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const GLOBALES = [
  'package.json', 'package-lock.json', '.nvmrc', 'tsconfig.json', 'next.config.*', 'eslint.config.*', 'postcss.config.*',
  'tailwind.config.*', '.github/**', '.claude/gates.json', 'scripts/corre-gates.mjs', 'scripts/lib/gates.mjs',
  'scripts/lib/corre-gate.mjs', 'scripts/lib/selector.mjs', 'scripts/ci/**', 'scripts/prepara-gate.mjs',
  'scripts/package.json', 'src/package.json',
];
const CODIGO = /\.(?:[cm]?[jt]sx?)$/;

/** Glob con `**`, `*`, `?` y `{a,b}` a RegExp anclada. */
export function globARegex(glob) {
  let r = '';
  for (let i = 0; i < glob.length; i += 1) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') { r += glob[i + 2] === '/' ? '(?:.*/)?' : '.*'; i += glob[i + 2] === '/' ? 2 : 1; }
    else if (c === '*') r += '[^/]*';
    else if (c === '?') r += '[^/]';
    else if (c === '{') { const fin = glob.indexOf('}', i); r += `(?:${glob.slice(i + 1, fin).split(',').map((s) => s.replace(/[.+^$()|[\]\\]/g, '\\$&')).join('|')})`; i = fin; }
    else r += c.replace(/[.+^$()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${r}$`);
}
const casa = (globs) => { const rs = globs.map(globARegex); return (ruta) => rs.some((re) => re.test(ruta)); };

const ESPECIFICADORES = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+|\bnew URL\(\s*)['"]([^'"\n]+)['"]/g;
const LITERALES = /['"`]([.@\w][\w./@-]*\/?)['"`]/g;

function normaliza(partes) {
  const salida = [];
  for (const p of partes) { if (p === '..') salida.pop(); else if (p && p !== '.') salida.push(p); }
  return salida.join('/');
}

/** Construye el grafo inverso: destino (archivo o `carpeta/`) → archivos de código que dependen de él. */
export function construyeGrafo(archivos, leeTexto, reglas = { paquetes: true, literales: true, dist: true }) {
  const existe = new Set(archivos);
  const carpetas = new Set(archivos.flatMap((a) => a.split('/').slice(0, -1).map((_, i, xs) => `${xs.slice(0, i + 1).join('/')}/`)));
  const paquetes = new Map();
  for (const a of archivos.filter((x) => /^tools\/[^/]+\/package\.json$/.test(x))) {
    try { paquetes.set(JSON.parse(leeTexto(a)).name, `${a.slice(0, -'package.json'.length)}`); } catch { /* sin nombre */ }
  }
  const resuelve = (desde, esp) => {
    const dir = desde.split('/').slice(0, -1);
    const base = esp.startsWith('.') ? normaliza([...dir, ...esp.split('/')]) : esp.startsWith('@/') ? normaliza(['src', ...esp.slice(2).split('/')]) : null;
    if (base !== null) {
      // `tools/<x>/dist/…` no está versionado: es el build del paquete. Depender de él es depender de `tools/<x>/`.
      const dist = /^(tools\/[^/]+\/)dist(?:\/|$)/.exec(base);
      if (dist) return reglas.dist ? dist[1] : null;
      for (const c of [base, ...['.ts', '.tsx', '.mts', '.mjs', '.js', '.json', '/index.ts', '/index.tsx', '/index.mjs', '/index.js'].map((e) => base + e)]) if (existe.has(c)) return c;
      return carpetas.has(`${base}/`) ? `${base}/` : null;
    }
    const nombre = esp.startsWith('@') ? esp.split('/').slice(0, 2).join('/') : esp.split('/')[0];
    return reglas.paquetes ? (paquetes.get(nombre) ?? null) : null;
  };
  // Dos clases de arista. EJECUCIÓN (import, o un literal que nombra código: también se lanza con spawn): si cambia el
  // comportamiento del destino, cambia el del origen, y eso se propaga. DATOS (un literal que nombra un archivo que no
  // es código, o una carpeta): el origen depende de los BYTES del destino, no de lo que el destino lea.
  const importadoPor = new Map();
  const leidoPor = new Map();
  const une = (mapa, destino, origen) => { if (destino && destino !== origen) { if (!mapa.has(destino)) mapa.set(destino, new Set()); mapa.get(destino).add(origen); } };
  for (const a of archivos.filter((x) => CODIGO.test(x))) {
    let t;
    try { t = leeTexto(a); } catch { continue; }
    for (const m of t.matchAll(ESPECIFICADORES)) une(importadoPor, resuelve(a, m[1]), a);
    for (const m of reglas.literales ? t.matchAll(LITERALES) : []) {
      const lit = m[1].replace(/\/$/, '');
      const desdeRaiz = lit.startsWith('.') && !lit.startsWith('.claude') && !lit.startsWith('.github') ? null : lit;
      const relativo = lit.startsWith('.') ? normaliza([...a.split('/').slice(0, -1), ...lit.split('/')]) : null;
      for (const c of [desdeRaiz, relativo].filter(Boolean)) {
        if (existe.has(c)) une(CODIGO.test(c) ? importadoPor : leidoPor, c, a);
        else if (carpetas.has(`${c}/`)) une(leidoPor, `${c}/`, a);
      }
    }
  }
  return { importadoPor, leidoPor, existe };
}

const prefijos = (f) => f.split('/').slice(0, -1).map((_, i, xs) => `${xs.slice(0, i + 1).join('/')}/`);

/**
 * Todo lo que el cambio puede afectar: los archivos cambiados, quien lee sus BYTES (por literal, del archivo o de una
 * carpeta que lo contiene) y, desde ahí, quien los ejecuta, transitivamente por las aristas de ejecución. Quien lee
 * como dato un archivo cuyo comportamiento cambió pero cuyos bytes no, no cambia: por eso los datos no se propagan.
 */
export function cierreInverso(grafo, cambiados) {
  const visto = new Set(cambiados);
  for (const f of cambiados) for (const d of [f, ...prefijos(f)]) for (const o of grafo.leidoPor.get(d) ?? []) visto.add(o);
  const cola = [...visto];
  while (cola.length) {
    const f = cola.pop();
    for (const d of [f, ...prefijos(f)]) for (const o of grafo.importadoPor.get(d) ?? []) if (!visto.has(o)) { visto.add(o); cola.push(o); }
  }
  return visto;
}

/** Las raíces de cada gate y de cada suite de `tools/`, como funciones de pertenencia. */
export function raices(manifiesto, scripts, suites) {
  const delComando = (comando) => {
    const p = comando.trim().split(/\s+/);
    const texto = p[0] === 'npm' && p[1] === 'run' ? (scripts[p[2]] ?? '') : comando;
    return texto.split(/[\s&|;]+/).filter((t) => !t.startsWith('-') && /\//.test(t));
  };
  const porGate = new Map(manifiesto.gates.filter((g) => g.activo).map((g) => [g.nombre, casa([...(g.comando ? delComando(g.comando) : []), ...g.cubre, ...(g.entradas ?? [])])]));
  const porSuite = new Map(suites.map((s) => [s, casa([`tools/${s}/**`])]));
  return { porGate, porSuite };
}

/**
 * S(Δ). Devuelve { todo, motivo, gates: Set, suites: Set, sinDueno: [] }. `todo` = corre el padrón entero.
 * `gatesDelPerfil`: los nombres activos del perfil, en orden; `suites`: los nombres de `tools/*` con pruebas.
 */
export function selecciona({ cambiados, grafo, raicesDe, gatesDelPerfil, suites, reglas = { globales: true, sinDueno: true } }) {
  const global = casa(GLOBALES);
  const todo = (motivo, sinDueno = []) => ({ todo: true, motivo, gates: new Set(gatesDelPerfil), suites: new Set(suites), sinDueno });
  const globales = reglas.globales ? cambiados.filter(global) : [];
  if (globales.length) return todo(`globales: ${globales.slice(0, 3).join(', ')}`);
  const gates = new Set();
  const elegidas = new Set();
  const sinDueno = [];
  for (const f of cambiados) {
    const alcance = cierreInverso(grafo, [f]);
    let tieneDueno = false;
    for (const g of gatesDelPerfil) if ([...alcance].some(raicesDe.porGate.get(g) ?? (() => false))) { gates.add(g); tieneDueno = true; }
    for (const s of suites) if ([...alcance].some(raicesDe.porSuite.get(s))) { elegidas.add(s); gates.add('prueba:tools'); tieneDueno = true; }
    if (!tieneDueno) sinDueno.push(f);
  }
  if (sinDueno.length && reglas.sinDueno) return todo(`sin dueño: ${sinDueno.slice(0, 3).join(', ')}`, sinDueno);
  return { todo: false, motivo: `${cambiados.length} archivo(s), ${gates.size} gate(s)`, gates, suites: elegidas, sinDueno };
}

/** Reparto LPT: la unidad más larga primero, al trabajo más libre. Devuelve k listas y sus sumas. */
export function lpt(unidades, k) {
  const trabajos = Array.from({ length: k }, () => ({ unidades: [], total: 0 }));
  for (const [nombre, dur] of [...unidades].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
    const t = trabajos.reduce((m, x) => (x.total < m.total ? x : m), trabajos[0]);
    t.unidades.push(nombre);
    t.total += dur;
  }
  return trabajos;
}

/** Todo lo que un gate lee: lo que sus raíces ejecutan (transitivo) y los datos que cualquiera de ellos nombra. */
export function cierreDirecto(grafo, archivos, esRaiz) {
  const ejecuta = new Map();
  const lee = new Map();
  for (const [mapa, destino] of [[grafo.importadoPor, ejecuta], [grafo.leidoPor, lee]]) {
    for (const [d, os] of mapa) for (const o of os) { if (!destino.has(o)) destino.set(o, new Set()); destino.get(o).add(d); }
  }
  const expande = (d) => (d.endsWith('/') ? archivos.filter((a) => a.startsWith(d)) : [d]);
  const codigo = new Set(archivos.filter(esRaiz));
  const cola = [...codigo];
  while (cola.length) for (const d of ejecuta.get(cola.pop()) ?? []) for (const n of expande(d)) if (!codigo.has(n)) { codigo.add(n); cola.push(n); }
  const todo = new Set(codigo);
  for (const c of codigo) for (const d of lee.get(c) ?? []) for (const n of expande(d)) todo.add(n);
  return todo;
}

/** La llave del sello de un gate: su nombre, su comando, la versión de Node y el contenido de todo lo que lee. */
export function llaveDeGate(gate, archivosLeidos, raiz, versionNode = process.version, leeBytes = (a) => readFileSync(join(raiz, a))) {
  const h = createHash('sha256').update(`${gate.nombre}\0${gate.comando}\0${versionNode}\0`);
  for (const a of [...archivosLeidos].sort()) {
    let bytes;
    try { bytes = leeBytes(a); } catch { bytes = Buffer.from('(ausente)'); }
    h.update(`${a}\0`).update(createHash('sha256').update(bytes).digest('hex'));
  }
  return h.digest('hex');
}
