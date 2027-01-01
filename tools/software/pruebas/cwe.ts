import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buscaCwe, NO_DETECTABLES, numeradas, REGLAS_CWE } from '../dist/cwe.js';
import { entradaDeRevision, escaneaBase } from '../dist/revision.js';
import { esquemaEntrada } from '../dist/departamento.js';
import { git } from '../dist/arbol.js';
import { escribe, repoDeJuguete } from './_ayuda.ts';

const CP = "import { exec, execFile, spawn } from 'node:child_process';\n";
const cwes = (texto: string, ruta = 'tools/demo/src/x.ts') => buscaCwe(ruta, numeradas(texto), texto).map((h) => h.cwe);

test('cada regla caza su caso, con la línea y el arreglo', () => {
  const casos: [string, string][] = [
    ['CWE-79', 'el.innerHTML = nombre;'],
    ['CWE-79', '<div dangerouslySetInnerHTML={{ __html: x }} />'],
    ['CWE-78', `${CP}exec(\`git log \${rama}\`);`],
    ['CWE-77', `${CP}spawn('git', args, { shell: true });`],
    ['CWE-89', 'await db.query(`select * from citas where id = ${id}`);'],
    ['CWE-89', "db.prepare('select * from t where a = ' + a);"],
    ['CWE-94', 'const f = new Function(codigo);'],
    ['CWE-94', 'eval(texto);'],
    ['CWE-22', 'const t = readFileSync(join(raiz, req.query.archivo));'],
    ['CWE-502', "import serialize from 'node-serialize';"],
    ['CWE-20', 'export async function POST(request: Request) { const b = await request.json(); return guarda(b); }'],
    ['CWE-918', 'const r = await fetch(body.url);'],
    ['CWE-200', 'const k = process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY;'],
    ['CWE-532', 'console.log(process.env);'],
    ['CWE-295', 'https.request({ host, rejectUnauthorized: false });'],
    ['CWE-327', "createHash('md5').update(x);"],
    ['CWE-338', 'const token = Math.random().toString(36);'],
    ['CWE-1321', 'obj.__proto__ = otro;'],
    ['CWE-601', "redirect(searchParams.get('next') ?? '/');"],
    ['CWE-922', "localStorage.setItem('token', t);"],
  ];
  for (const [cwe, linea] of casos) assert.ok(cwes(linea).includes(cwe), `${cwe} no cazó: ${linea}`);
  const h = buscaCwe('tools/demo/src/x.ts', numeradas('const a = 1;\neval(x);\n'))[0]!;
  assert.equal(h.linea, 2);
  assert.match(h.arreglo, /no ejecutes texto como código/);
  assert.equal(new Set(REGLAS_CWE.map((r) => r.cwe)).size, REGLAS_CWE.length, 'una regla por debilidad');
});

test('callan donde no hay debilidad: los falsos positivos del primer escaneo del repo', () => {
  const sanos = [
    'const m = /mean_volume: (\\d+)/.exec(`${r.stderr ?? ""}`);', // el exec de una expresión regular
    'this.db.exec(`DROP TABLE IF EXISTS "${identificador(nombre)}";`);', // identificador validado
    'db.prepare(`SELECT ${cols.map(identificador).join(", ")} FROM ${identificador(t)}`);', // la función pasada como referencia
    'exec(`git log ${rama}`);', // sin child_process en el archivo: no es un comando
    'async fetch(req, env) {', // la definición de un Worker, no una petición
    "if (k === '__proto__') throw NO_PLANO;", // la guarda, no la contaminación
    '// el.innerHTML = x en un comentario',
    'const sql = sql`select * from t where id = ${id}`;', // plantilla etiquetada: parametrizada
    'await db.query("select * from t where id = $1", [id]);',
    'execFile("git", ["log", rama]);',
    "createHash('sha256').update(x);",
    'const orden = Math.random() < 0.5;',
    'el.innerHTML === x; // cwe-ok: CWE-79 lo revisó una persona',
  ];
  for (const l of sanos) assert.deepEqual(cwes(l), [], l);
  assert.deepEqual(cwes('db.prepare(`SELECT ${cols.join(", ")} FROM t`);'), ['CWE-89'], 'una lista sin validar sigue cayendo');
  assert.deepEqual(cwes(`${CP}export async function POST(request: Request) { const b = esquema.safeParse(await request.json()); }`), []);
});

test('lo que no se detecta con un patrón queda declarado, con su motivo: el Top 25 de 2026 entero queda cubierto o declarado', () => {
  const top25 = ['CWE-79', 'CWE-78', 'CWE-89', 'CWE-306', 'CWE-284', 'CWE-94', 'CWE-22', 'CWE-502', 'CWE-416', 'CWE-862', 'CWE-20', 'CWE-787', 'CWE-918',
    'CWE-287', 'CWE-434', 'CWE-122', 'CWE-288', 'CWE-269', 'CWE-121', 'CWE-125', 'CWE-200', 'CWE-863', 'CWE-693', 'CWE-77', 'CWE-98'];
  const cubiertas = new Set([...REGLAS_CWE.map((r) => r.cwe), ...NO_DETECTABLES.flatMap((x) => x.cwe)]);
  assert.deepEqual(top25.filter((c) => !cubiertas.has(c)), []);
  for (const r of REGLAS_CWE.filter((x) => x.top25)) assert.equal(top25[r.top25! - 1], r.cwe, `${r.cwe} no es el puesto ${r.top25}`);
});

test('la revisión escanea la base sin modelo, salta pruebas y arnés, y arma una entrada válida con un criterio por archivo', () => {
  const { repo } = repoDeJuguete();
  escribe(repo, {
    'tools/demo/src/db.ts': 'export const f = (db: D, t: string) => db.query(`select * from ${t}`);\nexport const g = (el: E, x: string) => { el.innerHTML = x; };\n',
    'tools/demo/pruebas/db.ts': 'eval("1");\n',
    'tools/demo/e2e/x.mjs': 'eval("1");\n',
    'tools/otra/src/y.ts': "export const h = (k: string) => createHash('md5').update(k);\n",
  });
  git(repo, ['add', '-A']);
  git(repo, ['commit', '--quiet', '-m', 'con debilidades']);
  const base = git(repo, ['rev-parse', 'HEAD']).trim();
  const hs = escaneaBase(repo, base, ['demo', 'otra']);
  assert.deepEqual(hs.map((h) => `${h.cwe}@${h.ruta}:${h.linea}`), ['CWE-89@tools/demo/src/db.ts:1', 'CWE-79@tools/demo/src/db.ts:2', 'CWE-327@tools/otra/src/y.ts:1']);
  const e = esquemaEntrada.parse(entradaDeRevision(hs, base));
  assert.equal(e.revision_cwe, true);
  assert.deepEqual(e.sub_tareas.map((x) => [x.id, x.herramientas]), [['demo', ['demo']], ['otra', ['otra']]]);
  assert.deepEqual(e.sub_tareas[0]!.criterios_aceptacion, ['tools/demo/src/db.ts queda sin CWE-89 (línea 1), CWE-79 (línea 2)']);
  assert.match(e.sub_tareas[0]!.notas, /arreglo: pasa los valores como parámetros/);
  assert.equal(entradaDeRevision([], base), null, 'sin nada que arreglar no hay tarea, ni gasto');
});
