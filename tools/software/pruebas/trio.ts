import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import type { Agente, PeticionAgente } from '../../trio/dist/agente/index.js';
import { git } from '../dist/arbol.js';
import { concreta } from '../dist/concreta.js';
import { CRITERIO_PRUEBA, planDe, esquemaEntrada } from '../dist/departamento.js';
import { armaTrio, construye, type OpcionesTrio } from '../dist/laboratorio.js';
import { entradaDeRevision, escaneaBase } from '../dist/revision.js';
import { ejecutaFalso, escribe, repoDeJuguete, temporal } from './_ayuda.ts';

type Archivos = Record<string, string | null | undefined>;
interface Vista { readonly p: PeticionAgente; readonly retomada: boolean }

/** Un agente de escritura falso: escribe en la carpeta de la llamada lo que `guion` diga para esa tarea y llamada. */
function agenteQueEscribe(guion: (tarea: string, n: number, p: PeticionAgente) => { archivos?: Archivos; necesita?: string; salida?: Record<string, unknown> }) {
  const vistas: Vista[] = [];
  const conocidas = new Set<string>();
  const porTarea = new Map<string, number>();
  const agente: Agente = {
    nombre: 'escribe-falso',
    conoce: (c) => conocidas.has(c),
    olvida: (c) => { conocidas.delete(c); },
    cierra: () => { conocidas.clear(); },
    async corre(p) {
      const tarea = /\/(sw-[^/]+)$/.exec(p.dir ?? '')?.[1] ?? '?';
      const n = (porTarea.get(tarea) ?? 0) + 1;
      porTarea.set(tarea, n);
      const retomada = p.sesion !== undefined && conocidas.has(p.sesion);
      if (p.sesion) conocidas.add(p.sesion);
      vistas.push({ p, retomada });
      const g = guion(tarea, n, p);
      if (g.archivos) escribe(p.dir!, g.archivos);
      const salida = g.salida ?? { resumen: 'hecho', archivos: Object.keys(g.archivos ?? {}), pruebas: [], pendientes: [], necesita_persona: Boolean(g.necesita), por_que_persona: g.necesita ?? '' };
      return { ok: true, salida, uso: { entrada: 1000, salida: 100, cacheLeida: 0, cacheEscrita: 0 }, costoProveedorUsd: 0.01, turnos: 3, retomada };
    },
  };
  return { agente, vistas };
}

const BUENO: Archivos = { 'tools/demo/src/b.ts': 'export const b = 1;\n', 'tools/demo/pruebas/b.ts': 'void 0;\n' };

function arma(agente: Agente, extra: Partial<OpcionesTrio> = {}) {
  const { repo, base } = repoDeJuguete();
  const raiz = temporal('software-corrida-');
  const falso = ejecutaFalso();
  const t = armaTrio({
    repo, raiz, agente, modelo: () => 'modelo-x', costea: () => 0.02, trabajador: 'x/trabajador.md',
    ejecuta: falso.ejecuta, dormir: async () => {}, ...extra,
  });
  const entrada = (x: Record<string, unknown> = {}) => ({ objetivo: 'Agregar b a demo', criterios_aceptacion: ['b existe'], herramientas: ['demo'], base, ...x });
  return { t, repo, base, raiz, entrada, falso };
}

test('una tarea: el agente escribe en su árbol, el Supervisor aprueba y la entrega se concreta en una rama con su huella', async () => {
  const a = agenteQueEscribe(() => ({ archivos: BUENO }));
  const { t, repo, entrada, raiz } = arma(a.agente);
  const inf = await construye(t, entrada());
  assert.equal(inf.fase, 'lista', inf.rechazo ?? '');
  assert.ok(inf.entrega);
  assert.deepEqual([...inf.entrega.archivos].sort(), ['tools/demo/pruebas/b.ts', 'tools/demo/src/b.ts']);
  const p = a.vistas[0]!.p;
  // El agente no lee fuera de su árbol: la línea apunta a la copia del árbol.
  assert.ok(p.prompt.startsWith(`Lee ${p.dir}/x/trabajador.md antes que nada.`), p.prompt.slice(0, 200));
  assert.match(p.prompt, new RegExp(CRITERIO_PRUEBA), 'el criterio de prueba va aunque no lo pidan');
  assert.match(p.prompt, /`tools\/demo\/`/);
  assert.equal(p.modelo, 'modelo-x');
  assert.match(p.dir ?? '', /arboles\/laboratorio\/sw-implementar-/);
  assert.deepEqual(readdirSync(join(raiz, 'arboles', 'laboratorio')), [], 'los árboles de trabajo se quitan al terminar');
  assert.equal(git(repo, ['worktree', 'list']).trim().split('\n').length, 1);
  const r = concreta({ repo, paquete: inf.entrega.paquete, huella: inf.entrega.huella, juzgada: inf.entrega.huella, rama: 'software/b', mensaje: 'demo: b' });
  assert.equal(git(repo, ['show', `${r.commit}:tools/demo/src/b.ts`]), 'export const b = 1;\n');
});

test('rechazado sin prueba, el segundo intento retoma la conversación con solo lo rechazado, en el mismo árbol, y pasa', async () => {
  const a = agenteQueEscribe((_t, n) => ({ archivos: n === 1 ? { 'tools/demo/src/b.ts': 'export const b = 1;\n' } : { 'tools/demo/pruebas/b.ts': 'void 0;\n' } }));
  const { t, entrada } = arma(a.agente);
  const inf = await construye(t, entrada());
  assert.equal(inf.fase, 'lista', inf.rechazo ?? '');
  assert.equal(a.vistas.length, 2);
  assert.equal(a.vistas[1]!.retomada, true);
  assert.match(a.vistas[1]!.p.prompt, /^El Supervisor rechazó tu cambio[\s\S]*trae_prueba/);
  assert.ok(!a.vistas[1]!.p.prompt.includes('trabajador.md'), 'al retomar no se repite el encargo');
  // El segundo intento solo agregó la prueba: b.ts venía del primero, en el mismo árbol.
  assert.deepEqual([...inf.entrega!.archivos].sort(), ['tools/demo/pruebas/b.ts', 'tools/demo/src/b.ts']);
  assert.deepEqual(inf.tareas[0]!.intentosGasto.map((x) => [x.intento, x.llamadas]), [[1, 1], [2, 1]]);
});

test('si el agente pide una persona, la tarea escala en el acto: una llamada, ningún reintento', async () => {
  const a = agenteQueEscribe(() => ({ necesita: 'hace falta la dependencia left-pad' }));
  const { t, entrada } = arma(a.agente);
  const inf = await construye(t, entrada());
  assert.equal(inf.fase, 'rechazada');
  assert.match(inf.rechazo ?? '', /pide una persona: hace falta la dependencia left-pad/);
  assert.equal(a.vistas.length, 1);
  assert.equal(inf.entrega, null);
});

test('tocar el package.json escala a una persona en el primer intento, sin gastar los otros', async () => {
  const a = agenteQueEscribe(() => ({ archivos: { ...BUENO, 'tools/demo/package.json': '{"scripts":{"prueba":"true"}}\n' } }));
  const { t, entrada } = arma(a.agente);
  const inf = await construye(t, entrada({ herramientas: ['demo'] }));
  assert.equal(inf.fase, 'rechazada');
  assert.equal(inf.tareas[0]!.estado, 'escalada');
  assert.equal(a.vistas.length, 1);
});

test('un plan: b sobre a, c suelta; la integración junta las dos ramas sin modelo y la entrega trae todo', async () => {
  const a = agenteQueEscribe((tarea, _n, p) => {
    if (tarea.endsWith('-a')) return { archivos: { 'tools/demo/src/a.ts': 'export const a = (x: number): number => x + 5;\n', 'tools/demo/pruebas/a2.ts': 'void 0;\n' } };
    if (tarea.endsWith('-b')) {
      assert.ok(readFileSync(join(p.dir!, 'tools/demo/src/a.ts'), 'utf8').includes('x + 5'), 'b nace sobre lo aprobado de a');
      return { archivos: { 'tools/demo/src/b.ts': 'export const b = 1;\n', 'tools/demo/pruebas/b.ts': 'void 0;\n' } };
    }
    return { archivos: { 'tools/demo/src/c.ts': 'export const c = 1;\n', 'tools/demo/pruebas/c.ts': 'void 0;\n' } };
  });
  const { t, entrada } = arma(a.agente);
  const sub = (id: string, depende_de: string[] = []) => ({ id, objetivo: `Hacer la parte ${id}`, criterios_aceptacion: [`${id} existe`], depende_de });
  const inf = await construye(t, entrada({ sub_tareas: [sub('a'), sub('b', ['a']), sub('c')] }));
  assert.equal(inf.fase, 'lista', inf.rechazo ?? '');
  assert.equal(a.vistas.length, 3, 'la integración no llama al modelo');
  assert.match(inf.entrega!.task_id, /^sw-integrar-/);
  assert.deepEqual([...inf.entrega!.archivos].sort(), ['tools/demo/pruebas/a2.ts', 'tools/demo/pruebas/b.ts', 'tools/demo/pruebas/c.ts', 'tools/demo/src/a.ts', 'tools/demo/src/b.ts', 'tools/demo/src/c.ts']);
});

test('un choque al integrar escala y la solicitud se rechaza con el motivo', async () => {
  const a = agenteQueEscribe((tarea) => ({ archivos: { 'tools/demo/src/a.ts': `export const a = (x: number): number => x + ${tarea.endsWith('-b') ? 2 : 3};\n`, [`tools/demo/pruebas/${tarea.slice(-1)}.ts`]: 'void 0;\n' } }));
  const { t, entrada } = arma(a.agente);
  const sub = (id: string) => ({ id, objetivo: `Hacer la parte ${id}`, criterios_aceptacion: [`${id} existe`] });
  const inf = await construye(t, entrada({ sub_tareas: [sub('b'), sub('c')] }));
  assert.equal(inf.fase, 'rechazada');
  assert.match(inf.rechazo ?? '', /conflicto al juntar/);
});

test('el plan: depende_de, integración solo con varias ramas finales, detiene, clase y alcance en cada tarea', () => {
  const s = { id: 'sol-123456789abc', inquilino: 'laboratorio', departamento: 'software', fase: 'nueva', tareas: [], datos: {}, pregunta: null, vista_previa: null, rechazo: null } as unknown as Parameters<typeof planDe>[0];
  const e = esquemaEntrada.parse({ objetivo: 'Una feature en dos partes', criterios_aceptacion: ['con prueba'], herramientas: ['demo'], base: 'a'.repeat(40), sub_tareas: [{ id: 'a', objetivo: 'Hacer la parte a', criterios_aceptacion: ['hay x'] }, { id: 'b', objetivo: 'Hacer la parte b', criterios_aceptacion: ['hay y'], depende_de: ['a'], clase: 'pruebas' }] });
  const { plan, entrega } = planDe(s, e);
  assert.equal(plan.si_falla, 'detiene');
  assert.equal(plan.sub_tareas.length, 2, 'una sola rama final: sin integración');
  assert.equal(entrega, plan.sub_tareas[1]!.task_id);
  assert.deepEqual(plan.sub_tareas[1]!.depende_de, [plan.sub_tareas[0]!.task_id]);
  assert.equal(plan.sub_tareas[1]!.limites?.clase, 'pruebas');
  assert.equal(plan.sub_tareas[0]!.limites?.clase, 'implementar-feature');
  assert.deepEqual((plan.sub_tareas[0]!.contexto as { alcance: string[] }).alcance, ['tools/demo/']);
  assert.deepEqual(plan.sub_tareas[0]!.criterios_aceptacion, ['hay x', CRITERIO_PRUEBA]);
  assert.deepEqual(plan.sub_tareas[1]!.criterios_aceptacion.at(-1), CRITERIO_PRUEBA);
});

test('entradas que no arrancan: herramienta que no existe, base que no es un commit, presupuesto fuera de rango', async () => {
  const a = agenteQueEscribe(() => ({ archivos: BUENO }));
  const { t, entrada } = arma(a.agente);
  assert.match((await construye(t, entrada({ herramientas: ['no-existe'] }))).rechazo ?? '', /no existen en tools\/: no-existe/);
  assert.match((await construye(t, entrada({ base: 'HEAD' }))).rechazo ?? '', /base/);
  assert.match((await construye(t, entrada({ presupuesto_usd: 100 }))).rechazo ?? '', /presupuesto_usd/);
  assert.equal(a.vistas.length, 0);
});

test('un presupuesto agotado deja de lanzar: el plan escala y no hay entrega', async () => {
  const a = agenteQueEscribe((tarea) => ({ archivos: { [`tools/demo/src/${tarea.slice(-1)}.ts`]: 'export const z = 1;\n', [`tools/demo/pruebas/${tarea.slice(-1)}.ts`]: 'void 0;\n' } }));
  const { t, entrada } = arma(a.agente, { paralelo: 1 });
  const sub = (id: string, depende_de: string[] = []) => ({ id, objetivo: `Hacer la parte ${id}`, criterios_aceptacion: [`${id} existe`], depende_de });
  const inf = await construye(t, entrada({ presupuesto_usd: 0.01, sub_tareas: [sub('a'), sub('b', ['a'])] }));
  assert.equal(inf.fase, 'rechazada');
  assert.match(inf.rechazo ?? '', /presupuesto agotado/);
  assert.equal(a.vistas.length, 1);
});

test('sin aislamiento nada se aprueba: el Supervisor no corre lo escrito por el modelo', async () => {
  const a = agenteQueEscribe(() => ({ archivos: BUENO }));
  const { t, entrada } = arma(a.agente, { ejecuta: null });
  const inf = await construye(t, entrada({ intentos_max: 1 }));
  assert.equal(inf.fase, 'rechazada');
  assert.equal(inf.entrega, null);
  // Se escala con lo último que rechazó el Supervisor, no solo con «sin pasar».
  assert.ok(inf.tareas[0]!.ultimosHallazgos.some((h) => /^tipos: .*sin aislamiento/.test(h)), inf.tareas[0]!.ultimosHallazgos.join(' | '));
  assert.ok(!existsSync(join(t.arboles, 'laboratorio', inf.tareas[0]!.task_id)));
});

test('revisar y arreglar solo: escanea, el primer intento deja una, el Supervisor la devuelve con su arreglo y el segundo la quita', async () => {
  const a = agenteQueEscribe((_t, n) => ({
    archivos: n === 1
      ? { 'tools/demo/src/db.ts': 'export const f = (db: D, t: string) => db.query(`select * from ${identificador(t)}`);\nexport const g = (el: E, x: string) => { el.innerHTML = x; };\n', 'tools/demo/pruebas/db.ts': 'void 0;\n' }
      : { 'tools/demo/src/db.ts': 'export const f = (db: D, t: string) => db.query(`select * from ${identificador(t)}`);\nexport const g = (el: E, x: string) => { el.textContent = x; };\n' },
  }));
  const { t, repo } = arma(a.agente);
  escribe(repo, { 'tools/demo/src/db.ts': 'export const f = (db: D, t: string) => db.query(`select * from ${t}`);\nexport const g = (el: E, x: string) => { el.innerHTML = x; };\n' });
  git(repo, ['add', '-A']);
  git(repo, ['commit', '--quiet', '-m', 'con dos debilidades']);
  const base = git(repo, ['rev-parse', 'HEAD']).trim();
  const entrada = entradaDeRevision(escaneaBase(repo, base, ['demo']), base)!;
  const inf = await construye(t, entrada);
  assert.equal(inf.fase, 'lista', inf.rechazo ?? '');
  assert.equal(a.vistas.length, 2);
  assert.match(a.vistas[0]!.p.prompt, /Es una revisión de debilidades CWE/);
  assert.match(a.vistas[1]!.p.prompt, /CWE-79 .*línea 2.*arreglo: renderiza como texto/);
  assert.equal(inf.tareas[0]!.intentos, 2);
});

test('un «no» no escala: lo que devolvió el modelo en la corrida real (comillas en el porqué) sigue al Supervisor', async () => {
  const a = agenteQueEscribe(() => ({ archivos: BUENO, salida: { resumen: 'hecho', archivos: [], pruebas: [], pendientes: [], necesita_persona: false, por_que_persona: '""' } }));
  const { t, entrada } = arma(a.agente);
  const inf = await construye(t, entrada());
  assert.equal(inf.fase, 'lista', inf.rechazo ?? '');
});

test('una salida sin la forma del contrato (el texto de antes en vez del sí o no) no se toma por un pedido: es un fallo con su motivo', async () => {
  const a = agenteQueEscribe(() => ({ archivos: BUENO, salida: { resumen: 'hecho', archivos: [], pruebas: [], pendientes: [], necesita_persona: '""' } }));
  const { t, entrada } = arma(a.agente);
  const inf = await construye(t, entrada({ intentos_max: 1 }));
  assert.match(inf.rechazo ?? '', /la salida del agente no tiene forma/);
});
