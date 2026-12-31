/**
 * El banco del Supervisor: arma el paquete en un árbol limpio y corre ahí lo que hay que correr, una sola vez por
 * paquete, aunque lo lean varios gates. Lo que corre lo decide este código, nunca el árbol: el Supervisor llama a
 * `tsc`, `eslint` y a las pruebas de cada herramienta tocada; no corre los `scripts` del `package.json` del árbol, que
 * el Ejecutor pudo cambiar (el hueco de Hermes: un `"lint": "true"` pasaba).
 *
 * Un paquete a la vez: dos `tsc` y dos suites a la vez en esta máquina compiten por memoria, y un gate que muere por
 * falta de memoria dice algo que no es el problema.
 */
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import type { ContextoChequeo } from '../../trio/dist/index.js';
import type { Corrida, Ejecuta } from './aislado.js';
import { aplicaParche, abreArbol, cierraArbol, enlazaDependencias, git, gitDelArbol, leeParche, RE_SHA, type CambioArchivo } from './arbol.js';

/** Lo que el Orquestador guardó de la tarea. El Supervisor lo lee de ahí, nunca del paquete. */
export interface Declarado {
  readonly base: string;
  /** Prefijos de ruta que la tarea puede tocar (`tools/<x>/`). */
  readonly alcance: readonly string[];
  /** Una revisión de debilidades: el Supervisor busca en todo el alcance, no solo en lo que el parche agrega. */
  readonly revision?: boolean;
}

export interface ReferenciaSoftware {
  readonly repo: string;
  /** Dónde se arma cada paquete para juzgarlo. Se borra al terminar. */
  readonly arboles: string;
  readonly declarado: (inquilino: string | null, taskId: string) => Promise<Declarado | null>;
  /** `null` si no hay aislamiento: entonces nada de lo escrito por el modelo corre, y esos gates no pasan. */
  readonly ejecuta: Ejecuta | null;
  readonly plazos?: Partial<Plazos>;
}

export interface Plazos { readonly prepara: number; readonly tipos: number; readonly lint: number; readonly pruebas: number }
export const PLAZOS_DEFAULT: Plazos = { prepara: 900_000, tipos: 600_000, lint: 300_000, pruebas: 900_000 };

export const RE_CODIGO = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
export const RE_PRUEBA = /(^|\/)(pruebas|tests?|__tests__)\/|\.(test|spec)\.[cm]?[jt]sx?$/;
/** Lo que no es código de producto: lo construido, y el arnés de pruebas y de evidencia. Una revisión no lo mira. */
export const RE_FUERA = /(^|\/)(node_modules|dist|\.next|e2e|evidencia|medicion|fixtures?)\//;

/** El código de un alcance en un árbol, sin pruebas ni lo construido: lo que una revisión mira. */
export function codigoDelAlcance(dir: string, alcance: readonly string[]): Map<string, string> {
  const salida = new Map<string, string>();
  const rutas = git(dir, ['ls-files', '-co', '--exclude-standard', '--', ...alcance]).split('\n').filter(Boolean);
  for (const r of rutas.sort()) {
    if (!RE_CODIGO.test(r) || RE_PRUEBA.test(r) || RE_FUERA.test(r) || !existsSync(join(dir, r))) continue;
    salida.set(r, readFileSync(join(dir, r), 'utf8'));
  }
  return salida;
}
const RE_HERRAMIENTA = /^tools\/([a-z0-9][a-z0-9-]*)\//;

export type Comando = { readonly argv: readonly string[]; readonly corrida: Corrida } | { readonly noAplica: string };

export interface Banco {
  /** Por qué no se pudo armar el árbol; `null` si se armó. */
  readonly armado: string | null;
  readonly cambios: readonly CambioArchivo[];
  readonly declarado: Declarado | null;
  /** Líneas antes y después de cada archivo de código tocado. */
  readonly lineas: ReadonlyMap<string, { readonly antes: number; readonly despues: number }>;
  /** El contenido final de cada `.sql` tocado. */
  readonly sql: ReadonlyMap<string, string>;
  /** El código tocado (sin pruebas): antes, en la base (`null` si es nuevo), y después. */
  readonly codigo: ReadonlyMap<string, { readonly antes: string | null; readonly despues: string }>;
  /** En una revisión: todo el código del alcance (sin pruebas), tal como queda. */
  readonly revisado: ReadonlyMap<string, string> | null;
  readonly tipos: Comando | null;
  readonly lint: Comando | null;
  readonly pruebas: Comando | null;
}

/** Las herramientas que toca un parche. */
export const herramientasDe = (cambios: readonly CambioArchivo[]) =>
  [...new Set(cambios.map((c) => RE_HERRAMIENTA.exec(c.ruta)?.[1]).filter((x): x is string => Boolean(x)))].sort();

const lineasDe = (texto: string) => (texto === '' ? 0 : texto.split('\n').length - (texto.endsWith('\n') ? 1 : 0));

function antesEnBase(repo: string, base: string, ruta: string): string | null {
  try { return git(repo, ['show', `${base}:${ruta}`]); } catch { return null; }
}

let cola: Promise<unknown> = Promise.resolve();
/** Uno a la vez en todo el proceso. */
function enTurno<T>(fn: () => Promise<T>): Promise<T> {
  const turno = cola.then(fn, fn);
  cola = turno.catch(() => undefined);
  return turno;
}

async function corre(r: ReferenciaSoftware, argv: readonly string[], cwd: string, timeoutMs: number, lecturas: readonly string[]): Promise<Comando> {
  return { argv, corrida: await r.ejecuta!(argv, { cwd, timeoutMs, lecturas }) };
}

async function arma(r: ReferenciaSoftware, ctx: ContextoChequeo): Promise<Banco> {
  const vacio = { cambios: [], lineas: new Map(), sql: new Map(), codigo: new Map(), revisado: null, tipos: null, lint: null, pruebas: null };
  const declarado = await r.declarado(ctx.inquilino, ctx.taskId);
  if (!declarado) return { ...vacio, declarado, armado: `el Orquestador no tiene declarada la tarea ${ctx.taskId}` };
  const leido = (a: string) => (existsSync(join(ctx.raiz, a)) ? readFileSync(join(ctx.raiz, a), 'utf8') : null);
  const base = leido('base')?.trim() ?? '';
  const parche = leido('cambio.patch') ?? '';
  const cambios = leeParche(parche);
  if (!RE_SHA.test(base) || base !== declarado.base) return { ...vacio, cambios, declarado, armado: `la base del paquete no es la de la solicitud (${base.slice(0, 12) || 'ninguna'})` };
  if (!cambios.length) return { ...vacio, cambios, declarado, armado: 'el parche está vacío' };
  return enTurno(async () => {
    const dir = join(r.arboles, `${ctx.taskId}-${basename(ctx.raiz)}`);
    cierraArbol(r.repo, dir);
    try {
      abreArbol(r.repo, dir, base);
      try { aplicaParche(dir, parche); } catch (e) { return { ...vacio, cambios, declarado, armado: `el parche no aplica sobre la base: ${(e as Error).message}` }; }
      const lineas = new Map<string, { antes: number; despues: number }>();
      const sql = new Map<string, string>();
      const codigo = new Map<string, { antes: string | null; despues: string }>();
      for (const c of cambios.filter((x) => x.estado !== 'borrado' && !x.binario)) {
        const ahora = readFileSync(join(dir, c.ruta), 'utf8');
        const antes = antesEnBase(r.repo, base, c.ruta);
        if (RE_CODIGO.test(c.ruta) || c.ruta.endsWith('.py')) lineas.set(c.ruta, { antes: lineasDe(antes ?? ''), despues: lineasDe(ahora) });
        if (RE_CODIGO.test(c.ruta) && !RE_PRUEBA.test(c.ruta) && !RE_FUERA.test(c.ruta)) codigo.set(c.ruta, { antes, despues: ahora });
        if (c.ruta.endsWith('.sql')) sql.set(c.ruta, ahora);
      }
      const revisado = declarado.revision ? codigoDelAlcance(dir, declarado.alcance) : null;
      const leido = { cambios, declarado, lineas, sql, codigo, revisado };
      if (!r.ejecuta) return { ...vacio, ...leido, armado: null };
      const g = gitDelArbol(dir);
      const montajes = [...enlazaDependencias(r.repo, dir), ...(g ? [g.comun] : [])];
      const p = { ...PLAZOS_DEFAULT, ...r.plazos };
      const node = process.execPath;
      // `prepara-gate` construye las herramientas: el typecheck de la raíz importa sus `dist/`.
      const prepara = await corre(r, [node, 'scripts/prepara-gate.mjs'], dir, p.prepara, montajes);
      const tipos = 'corrida' in prepara && prepara.corrida.codigo !== 0 ? prepara : await corre(r, [node, 'node_modules/typescript/bin/tsc', '--noEmit'], dir, p.tipos, montajes);
      const lintables = cambios.filter((c) => c.estado !== 'borrado' && RE_CODIGO.test(c.ruta)).map((c) => c.ruta);
      const lint = lintables.length
        ? await corre(r, [node, 'node_modules/eslint/bin/eslint.js', '--no-warn-ignored', ...lintables], dir, p.lint, montajes)
        : { noAplica: 'el parche no toca código' };
      const herramientas = herramientasDe(cambios);
      const pruebas = herramientas.length
        ? await corre(r, [node, 'scripts/prueba-tools.mjs', ...herramientas], dir, p.pruebas, montajes)
        : { noAplica: 'el parche no toca ninguna herramienta' };
      return { ...leido, tipos, lint, pruebas, armado: null };
    } finally {
      cierraArbol(r.repo, dir);
    }
  });
}

const bancos = new Map<string, Promise<Banco>>();

/** El banco de un paquete, armado una vez: el primer gate que lo pide lo arma y los demás lo leen. */
export function bancoDe(r: ReferenciaSoftware, ctx: ContextoChequeo): Promise<Banco> {
  const clave = `${dirname(ctx.raiz)}/${basename(ctx.raiz)}`;
  let b = bancos.get(clave);
  if (!b) {
    b = arma(r, ctx);
    bancos.set(clave, b);
  }
  return b;
}

/** Olvida los bancos armados (para pruebas, y para un proceso que juzga mucho). */
export function olvidaBancos(): void {
  bancos.clear();
}
