/**
 * El PLAN del enjambre: un DAG de sub-tareas. Reconstruido de `validar_plan` en `trio-contrato/contrato.py`
 * (hermes-os-a2a@97d9f9e, fase 7), en paridad medida con los casos que genera el propio contrato.py.
 *
 * Cada sub-tarea es una TAREA válida del contrato más dos campos de coordinación: `depende_de` (ids que terminan
 * antes) y `alcance` (globs de rutas que declara tocar). Invariantes duras: ids únicos, sin depender de sí misma,
 * dependencias hacia ids que existen y sin ciclos. El solape de alcances entre sub-tareas independientes es aviso, no
 * error: el solape real lo caza quien verifica el todo.
 */
import { ContratoInvalido, validarTarea, type OpcionesContrato, type Tarea } from './contrato.js';

export type SubTarea = Tarea & { readonly depende_de: readonly string[]; readonly alcance: readonly string[] };

export interface Plan {
  readonly sub_tareas: readonly SubTarea[];
  /** Orden de ejecución: los prerrequisitos primero. */
  readonly orden: readonly string[];
  readonly avisos: readonly string[];
}

function exige(cond: boolean, msg: string): asserts cond {
  if (!cond) throw new ContratoInvalido(msg);
}

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const esListaDeTexto = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string' && x.trim() !== '');
const esListaVacia = (v: unknown) => Array.isArray(v) && v.length === 0;

/** El `repr` de Python para un texto, como lo escribe el aviso de contrato.py. */
const repr = (s: string) => (s.includes("'") && !s.includes('"') ? `"${s}"` : `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);

export function validarSubtarea(d: unknown, o: OpcionesContrato = {}): SubTarea {
  const tarea = validarTarea(d, o);
  const crudo = d as Record<string, unknown>;
  const dependeDe = 'depende_de' in crudo ? crudo.depende_de : [];
  exige(esListaDeTexto(dependeDe) || esListaVacia(dependeDe), 'subtarea.depende_de: lista de task_id (sub-tareas que deben terminar antes)');
  const alcance = 'alcance' in crudo ? crudo.alcance : [];
  exige(esListaDeTexto(alcance) || esListaVacia(alcance), 'subtarea.alcance: lista de globs de rutas que la sub-tarea declara tocar');
  return { ...tarea, depende_de: [...(dependeDe as string[])], alcance: [...(alcance as string[])] };
}

function ordenTopologico(ids: readonly string[], deps: ReadonlyMap<string, readonly string[]>): string[] {
  const entrada = new Map(ids.map((i) => [i, 0]));
  const hijos = new Map<string, string[]>(ids.map((i) => [i, []]));
  for (const [nodo, prereqs] of deps) {
    for (const p of prereqs) {
      hijos.get(p)!.push(nodo);
      entrada.set(nodo, entrada.get(nodo)! + 1);
    }
  }
  const cola = ids.filter((i) => entrada.get(i) === 0).sort();
  const orden: string[] = [];
  while (cola.length > 0) {
    const n = cola.shift()!;
    orden.push(n);
    for (const h of [...hijos.get(n)!].sort()) {
      entrada.set(h, entrada.get(h)! - 1);
      if (entrada.get(h) === 0) cola.push(h);
    }
  }
  exige(orden.length === ids.length, 'plan: el DAG tiene un ciclo (dependencias circulares)');
  return orden;
}

function ancestros(ids: readonly string[], deps: ReadonlyMap<string, readonly string[]>): Map<string, Set<string>> {
  const memo = new Map<string, Set<string>>();
  const anc = (n: string): Set<string> => {
    let acc = memo.get(n);
    if (!acc) {
      acc = new Set();
      for (const p of deps.get(n)!) { acc.add(p); for (const x of anc(p)) acc.add(x); }
      memo.set(n, acc);
    }
    return acc;
  };
  return new Map(ids.map((i) => [i, anc(i)]));
}

/** `fnmatch` de Python (POSIX): `*` cruza `/`, `?` es un carácter y `[...]` una clase, con `!` para negar. */
export function fnmatch(nombre: string, patron: string): boolean {
  let re = '';
  for (let i = 0; i < patron.length; i += 1) {
    const c = patron[i]!;
    if (c === '*') { if (!re.endsWith('.*')) re += '.*'; continue; }
    if (c === '?') { re += '.'; continue; }
    if (c === '[') {
      let j = i + 1;
      if (patron[j] === '!') j += 1;
      if (patron[j] === ']') j += 1;
      while (j < patron.length && patron[j] !== ']') j += 1;
      if (j >= patron.length) { re += '\\['; continue; }
      let dentro = patron.slice(i + 1, j).replace(/\\/g, '\\\\');
      if (dentro.startsWith('!')) dentro = `^${dentro.slice(1)}`;
      else if (dentro.startsWith('^') || dentro.startsWith('[')) dentro = `\\${dentro}`;
      re += `[${dentro}]`;
      i = j;
      continue;
    }
    re += c.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
  }
  return new RegExp(`^(?:${re})$`, 's').test(nombre);
}

const prefijoEstatico = (glob: string) => { const m = /[*?[]/.exec(glob); return m ? glob.slice(0, m.index) : glob; };

/** Heurística conservadora de solape de dos globs (para aviso, no bloqueo). */
function solapan(x: string, y: string): boolean {
  if (x === y || fnmatch(x, y) || fnmatch(y, x)) return true;
  const [corto, largo] = [prefijoEstatico(x), prefijoEstatico(y)].sort((a, b) => a.length - b.length) as [string, string];
  return corto !== '' && largo.startsWith(corto);
}

function avisosDeSolape(subs: readonly SubTarea[], deps: ReadonlyMap<string, readonly string[]>): string[] {
  const ids = subs.map((s) => s.task_id);
  const anc = ancestros(ids, deps);
  const avisos: string[] = [];
  for (let i = 0; i < subs.length; i += 1) {
    for (let j = i + 1; j < subs.length; j += 1) {
      const a = subs[i]!;
      const b = subs[j]!;
      if (anc.get(b.task_id)!.has(a.task_id) || anc.get(a.task_id)!.has(b.task_id)) continue;
      const pares = a.alcance.flatMap((x) => b.alcance.filter((y) => solapan(x, y)).map((y) => `${x}~${y}`));
      if (pares.length > 0) {
        avisos.push(`alcances solapados entre ${repr(a.task_id)} y ${repr(b.task_id)} (sin dependencia): [${pares.map(repr).join(', ')}]; la integracion/gate final lo verifica`);
      }
    }
  }
  return avisos;
}

/** PLAN (DAG de sub-tareas), normalizado. Lanza `ContratoInvalido` con el primer motivo. */
export function validarPlan(d: unknown, o: OpcionesContrato = {}): Plan {
  exige(esObjeto(d), 'el plan debe ser un objeto JSON');
  const crudas = d.sub_tareas;
  exige(Array.isArray(crudas) && crudas.length >= 1, 'plan.sub_tareas: lista no vacia (un enjambre sin sub-tareas no es un enjambre)');
  const subs = crudas.map((s) => validarSubtarea(s, o));
  const ids = subs.map((s) => s.task_id);
  exige(new Set(ids).size === ids.length, 'plan: task_id de sub-tarea repetido (deben ser unicos en el DAG)');
  for (const s of subs) {
    for (const dep of s.depende_de) {
      exige(dep !== s.task_id, `plan: la sub-tarea ${repr(s.task_id)} depende de si misma`);
      exige(ids.includes(dep), `plan: la sub-tarea ${repr(s.task_id)} depende de un id inexistente ${repr(dep)}`);
    }
  }
  const deps = new Map(subs.map((s) => [s.task_id, s.depende_de]));
  return { sub_tareas: subs, orden: ordenTopologico(ids, deps), avisos: avisosDeSolape(subs, deps) };
}
