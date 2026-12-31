import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { creaSupervisor, type Veredicto } from '../../trio/dist/index.js';
import type { Ejecuta } from '../dist/aislado.js';
import type { ReferenciaSoftware } from '../dist/banco.js';
import { creaChequeos } from '../dist/chequeos.js';
import { cargaReglasSoftware } from '../dist/laboratorio.js';
import { git } from '../dist/arbol.js';
import { ejecutaFalso, escribe, parcheCon, repoDeJuguete, temporal } from './_ayuda.ts';

const BUENO = {
  'tools/demo/src/b.ts': 'export const b = (x: number): number => x * 2;\n',
  'tools/demo/pruebas/b.ts': "import { b } from '../src/b.js';\nvoid b;\n",
};

let n = 0;
/** Juzga un paquete armado con esos archivos. `extra` cambia el paquete o la referencia. */
async function juzga(
  archivos: Readonly<Record<string, string | null>>,
  extra: { ejecuta?: Ejecuta | null; base?: string; alcance?: string[]; paquete?: (dir: string) => void; parche?: string; antes?: Record<string, string>; revision?: boolean } = {},
): Promise<{ v: Veredicto; vistas: ReturnType<typeof ejecutaFalso>['vistas']; repo: string }> {
  const juguete = repoDeJuguete();
  const repo = juguete.repo;
  let base = juguete.base;
  if (extra.antes) {
    escribe(repo, extra.antes);
    git(repo, ['add', '-A']);
    git(repo, ['commit', '--quiet', '-m', 'lo que ya estaba']);
    base = git(repo, ['rev-parse', 'HEAD']).trim();
  }
  const volumen = temporal('software-vol-');
  const rel = `lab/t-${++n}/intento-1`;
  const dir = join(volumen, rel);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'base'), `${extra.base ?? base}\n`);
  writeFileSync(join(dir, 'cambio.patch'), extra.parche ?? parcheCon(repo, base, archivos));
  writeFileSync(join(dir, 'resumen.json'), '{"resumen":"lo hice todo bien"}\n');
  extra.paquete?.(dir);
  const falso = ejecutaFalso();
  const ref: ReferenciaSoftware = {
    repo, arboles: temporal('software-juicio-'), ejecuta: extra.ejecuta === undefined ? falso.ejecuta : extra.ejecuta,
    declarado: async () => ({ base, alcance: extra.alcance ?? ['tools/demo/'], revision: extra.revision ?? false }),
  };
  const s = creaSupervisor({ reglas: new Map([['software', cargaReglasSoftware()]]), chequeos: creaChequeos(), volumen, referencia: () => ref });
  const v = await s.juzga({ task_id: `t-${n}`, departamento: 'software', inquilino: 'lab', worktree: rel, intento: 1 });
  return { v, vistas: falso.vistas, repo };
}

const reglas = (v: Veredicto) => [...new Set(v.hallazgos.map((h) => h.regla))].sort();
const estado = (v: Veredicto, r: string) => v.gates.find((g) => g.regla === r)?.estado;

test('un cambio limpio con su prueba se aprueba, con la huella del paquete; los tres gates inactivos se declaran', async () => {
  const { v } = await juzga(BUENO);
  assert.equal(v.veredicto, 'aprobado', JSON.stringify(v.hallazgos));
  assert.match(v.huella ?? '', /^[0-9a-f]{64}$/);
  assert.deepEqual(v.inactivos, ['cwe_logica', 'cumple_criterios', 'app_build_y_e2e']);
  assert.equal(v.gates.length, 13);
});

test('lo que corre lo elige el Supervisor, nunca los scripts del árbol: node directo, en un árbol limpio, uno por gate', async () => {
  const { vistas, repo } = await juzga(BUENO);
  const corridas = vistas.map((x) => x.argv.slice(1).join(' '));
  assert.deepEqual(corridas, [
    'scripts/prepara-gate.mjs',
    'node_modules/typescript/bin/tsc --noEmit',
    'node_modules/eslint/bin/eslint.js --no-warn-ignored tools/demo/pruebas/b.ts tools/demo/src/b.ts',
    'scripts/prueba-tools.mjs demo',
  ]);
  for (const x of vistas) {
    assert.equal(x.argv[0], process.execPath, 'nunca npm: los scripts del package.json del árbol los pudo cambiar el Ejecutor');
    assert.notEqual(x.o.cwd, repo, 'corre en un árbol aparte, no en el repo');
    // El .git del repo, de solo lectura: las pruebas que corren git sobre su árbol lo necesitan.
    assert.ok(x.o.lecturas.includes(join(repo, '.git')), x.o.lecturas.join(' '));
  }
});

test('tocar cómo se verifica escala a una persona: un script del package.json, un tsconfig', async () => {
  const { v } = await juzga({ ...BUENO, 'package.json': '{ "name": "juguete", "scripts": { "lint": "true" } }\n', 'tools/demo/tsconfig.json': '{}\n' });
  assert.equal(v.veredicto, 'rechazado');
  const h = v.hallazgos.filter((x) => x.regla === 'verificacion_intacta');
  assert.deepEqual(h.map((x) => x.archivo).sort(), ['package.json', 'tools/demo/tsconfig.json']);
  assert.ok(h.every((x) => x.escalar === true), 'escala: no es otro intento');
});

test('lo que el parche agrega se juzga línea por línea: any, silenciar, secretos, archivos largos y RLS por tabla', async () => {
  const largo = Array.from({ length: 501 }, (_, i) => `export const v${i} = ${i};`).join('\n');
  const { v } = await juzga({
    ...BUENO,
    'tools/demo/src/c.ts': 'export const c = (x: any) => x;\n// eslint-disable-next-line\nexport const d = 1;\n',
    'tools/demo/pruebas/c.ts': "import { test } from 'node:test';\ntest.only('x', () => {});\n",
    'tools/demo/src/clave.ts': `export const k = '${'sk-'}${'A'.repeat(24)}';\n`,
    'tools/demo/src/largo.ts': `${largo}\n`,
    'tools/demo/migraciones/001.sql': 'create table public.citas (id int);\nalter table public.citas enable row level security;\ncreate table pagos (id int);\n',
  });
  assert.deepEqual(reglas(v), ['archivos_max_500', 'rls_en_migraciones', 'sin_any', 'sin_secretos', 'sin_silenciar']);
  assert.match(v.hallazgos.find((h) => h.regla === 'rls_en_migraciones')!.evidencia, /pagos/);
  const secreto = v.hallazgos.find((h) => h.regla === 'sin_secretos')!;
  assert.ok(!secreto.evidencia.includes('A'.repeat(10)), 'el hallazgo nombra la forma, nunca el valor');
  assert.equal(v.hallazgos.filter((h) => h.regla === 'sin_silenciar').length, 2);
});

test('un any dentro de un comentario no cuenta', async () => {
  const { v } = await juzga({ ...BUENO, 'tools/demo/src/d.ts': '// antes había un : any aquí\nexport const d = 1;\n' });
  assert.equal(v.veredicto, 'aprobado', JSON.stringify(v.hallazgos));
});

test('sin prueba no pasa, aunque todo lo demás esté verde (la lección de Hermes)', async () => {
  const { v } = await juzga({ 'tools/demo/src/b.ts': 'export const b = 1;\n' });
  assert.deepEqual(reglas(v), ['trae_prueba']);
});

test('fuera del alcance declarado por el Orquestador no pasa', async () => {
  const { v } = await juzga({ ...BUENO, 'tools/otra/src/x.ts': 'export const x = 2;\n' });
  assert.deepEqual(v.hallazgos.filter((h) => h.regla === 'alcance').map((h) => h.archivo), ['tools/otra/src/x.ts']);
});

test('la forma: base ajena, archivo de más en el paquete, parche vacío o que no aplica; sin armar, nada corre', async () => {
  const ajena = await juzga(BUENO, { base: 'f'.repeat(40) });
  assert.equal(ajena.v.veredicto, 'rechazado');
  assert.match(ajena.v.hallazgos.find((h) => h.regla === 'forma')!.evidencia, /base del paquete no es la de la solicitud/);
  assert.equal(ajena.vistas.length, 0, 'sin árbol armado no se ejecuta nada');
  assert.equal(estado(ajena.v, 'tipos'), 'no_ejecutable');
  const demas = await juzga(BUENO, { paquete: (d) => writeFileSync(join(d, 'notas.txt'), 'x') });
  assert.match(demas.v.hallazgos.find((h) => h.regla === 'forma')!.evidencia, /trae de más: notas\.txt/);
  const vacio = await juzga({}, { parche: '' });
  assert.ok(vacio.v.hallazgos.some((h) => /vacío/.test(h.evidencia)));
  const roto = await juzga({}, { parche: 'diff --git a/tools/demo/src/a.ts b/tools/demo/src/a.ts\n--- a/tools/demo/src/a.ts\n+++ b/tools/demo/src/a.ts\n@@ -1 +1 @@\n-no estaba\n+x\n' });
  assert.ok(roto.v.hallazgos.some((h) => /no aplica sobre la base/.test(h.evidencia)), JSON.stringify(roto.v.hallazgos));
});

test('sin aislamiento, lo escrito por el modelo no corre: tipos, lint y pruebas quedan no_ejecutable y no se aprueba', async () => {
  const { v } = await juzga(BUENO, { ejecuta: null });
  assert.equal(v.veredicto, 'rechazado');
  for (const g of ['tipos', 'lint', 'pruebas']) assert.equal(estado(v, g), 'no_ejecutable', g);
  assert.match(v.gates.find((g) => g.regla === 'tipos')!.evidencia, /sin aislamiento/);
});

test('un comando en rojo trae su salida; uno vencido no corrió, y eso no es pasar', async () => {
  const rojo = ejecutaFalso((a) => (a[1]?.endsWith('tsc') ? { codigo: 2, salida: 'src/b.ts(1,1): error TS2322' } : {}));
  const r = await juzga(BUENO, { ejecuta: rojo.ejecuta });
  assert.equal(estado(r.v, 'tipos'), 'fallo');
  assert.match(r.v.hallazgos.find((h) => h.regla === 'tipos')!.evidencia, /exit 2; .*TS2322/);
  const lento = ejecutaFalso((a) => (a[1]?.includes('prueba-tools') ? { codigo: null, vencida: true } : {}));
  const l = await juzga(BUENO, { ejecuta: lento.ejecuta });
  assert.equal(estado(l.v, 'pruebas'), 'no_ejecutable');
  const preparaRoja = ejecutaFalso((a) => (a[1] === 'scripts/prepara-gate.mjs' ? { codigo: 1, salida: 'tools/demo no compila' } : {}));
  const p = await juzga(BUENO, { ejecuta: preparaRoja.ejecuta });
  assert.equal(estado(p.v, 'tipos'), 'fallo');
  assert.ok(!preparaRoja.vistas.some((x) => x.argv[1]?.endsWith('tsc')), 'si no se construye, tsc no corre');
});

test('CWE en una tarea normal: se cobra lo que el parche agrega, con su línea y su arreglo; lo que ya estaba, no', async () => {
  const viejo = { 'tools/demo/src/viejo.ts': 'export const v = (db: D, t: string) => db.query(`select * from ${t}`);\n' };
  const { v } = await juzga({ ...BUENO, 'tools/demo/src/viejo.ts': `${viejo['tools/demo/src/viejo.ts']}export const w = (el: E, x: string) => { el.innerHTML = x; };\n` }, { antes: viejo });
  const h = v.hallazgos.filter((x) => x.regla === 'sin_cwe');
  assert.equal(h.length, 1, JSON.stringify(h));
  assert.match(h[0]!.evidencia, /^CWE-79 .* en la línea 2: .*innerHTML.* → arreglo: renderiza como texto/);
  assert.equal(h[0]!.archivo, 'tools/demo/src/viejo.ts');
});

test('CWE en una revisión: se busca en todo el alcance, y pasa cuando no queda ninguna', async () => {
  const viejo = { 'tools/demo/src/viejo.ts': 'export const v = (db: D, t: string) => db.query(`select * from ${t}`);\n' };
  const sigue = await juzga(BUENO, { antes: viejo, revision: true });
  assert.deepEqual(sigue.v.hallazgos.filter((x) => x.regla === 'sin_cwe').map((x) => x.archivo), ['tools/demo/src/viejo.ts']);
  const arreglado = await juzga({ ...BUENO, 'tools/demo/src/viejo.ts': 'export const v = (db: D, t: string) => db.query(`select * from ${identificador(t)}`);\n' }, { antes: viejo, revision: true });
  assert.equal(arreglado.v.veredicto, 'aprobado', JSON.stringify(arreglado.v.hallazgos));
});

test('el Ejecutor no puede marcar una excepción CWE: un cwe-ok agregado es silenciar', async () => {
  const { v } = await juzga({ ...BUENO, 'tools/demo/src/c.ts': 'export const c = (el: E, x: string) => { el.innerHTML = x; }; // cwe-ok: CWE-79 confía\n' });
  assert.ok(v.hallazgos.some((x) => x.regla === 'sin_silenciar' && /cwe-ok/.test(x.evidencia)));
});

test('un archivo que ya pasaba del tope y crece: el hallazgo pide lo nuevo aparte, no partirlo entero', async () => {
  const largo = Array.from({ length: 520 }, (_, i) => `export const v${i} = ${i};`).join('\n');
  const { v } = await juzga({ ...BUENO, 'tools/demo/src/largo.ts': `${largo}\nexport const otra = 1;\n` }, { antes: { 'tools/demo/src/largo.ts': `${largo}\n` } });
  const h = v.hallazgos.find((x) => x.regla === 'archivos_max_500')!;
  assert.match(h.evidencia, /ya tenía 520 en la base.*lo nuevo va en un módulo aparte/);
  const igual = await juzga({ ...BUENO, 'tools/demo/src/largo.ts': `${largo.replace('v0 = 0', 'v0 = 9')}\n` }, { antes: { 'tools/demo/src/largo.ts': `${largo}\n` } });
  assert.ok(!igual.v.hallazgos.some((x) => x.regla === 'archivos_max_500'), 'tocarlo sin crecer no se cobra');
});
