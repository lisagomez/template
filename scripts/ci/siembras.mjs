/**
 * Siembras del selector (lazo l06), del sello (l07) y de las poblaciones: cada caso con su regla puesta da lo esperado,
 * y con su regla quitada se pone ROJO. Las corre `npm run verifica:gates` (scripts/prueba-selector.mjs) y
 * `node scripts/ci/plan.mjs --prueba`.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { construyeGrafo, llaveDeGate, selecciona } from '../lib/selector.mjs';
import { cuentaPoblaciones } from '../lib/poblaciones.mjs';

const verde = (s) => `\x1b[32m${s}\x1b[0m`;
const rojo = (s) => `\x1b[31m${s}\x1b[0m`;
const DEPENDIENTES_DE_TRIO = ['trio', 'plano-video', 'landing-nicho', 'plano-mcp'];

/** Los casos del selector: [nombre, delta, comprueba(resultado) → bool, la regla que lo sostiene]. */
export function casosSelector(ctx) {
  const deTrio = ctx.archivos.find((a) => /^tools\/trio\/src\/.+\.(ts|mjs)$/.test(a));
  return [
    [`un cambio en ${deTrio} activa ${DEPENDIENTES_DE_TRIO.join(', ')}`, [deTrio], (r) => !r.todo && DEPENDIENTES_DE_TRIO.every((s) => r.suites.has(s)), 'dist'],
    ['un archivo sin dueño activa TODO', ['carpeta-nueva-que-nadie-lee/notas.txt'], (r) => r.todo, 'sinDueno'],
    ['el lockfile activa TODO', ['package-lock.json'], (r) => r.todo, 'globales'],
    ['el padrón activa TODO', ['.claude/gates.json'], (r) => r.todo, 'globales'],
    ['una regla de gobernanza activa verify:gobernanza', ['.claude/gobernanza/GOBERNANZA.md'], (r) => !r.todo && r.gates.has('verify:gobernanza'), 'literales'],
  ];
}

const grafoCon = (ctx, reglas) => ({ ...ctx, grafo: construyeGrafo(ctx.archivos, (a) => readFileSync(join(process.cwd(), a), 'utf8'), reglas) });

/**
 * El caso de `dist` se mide sobre el grafo de IMPORTS puro (sin literales): hoy un literal de landing-nicho también
 * enlaza trio por casualidad, y con él la regla quitada no se notaría. Sin `dist`, plano-video y plano-mcp —que
 * importan `../../trio/dist/…`, no versionado— quedan fuera: esa es la dependencia que la regla sostiene.
 */
const conDist = (ctx, regla) => grafoCon(ctx, { paquetes: true, literales: false, dist: regla !== 'dist' });

/** El contexto contra el que se mide un caso con su regla puesta (el de `dist`, sobre imports puros). */
export const conDistPara = (ctx, regla) => (regla === 'dist' ? conDist(ctx, 'ninguna') : ctx);

export function quitaRegla(ctx, regla) {
  if (regla === 'dist') return conDist(ctx, regla);
  if (['paquetes', 'literales'].includes(regla)) return grafoCon(ctx, { paquetes: regla !== 'paquetes', literales: regla !== 'literales', dist: true });
  return { ...ctx, reglas: { globales: regla !== 'globales', sinDueno: regla !== 'sinDueno' } };
}

export function casosSello(raiz) {
  const gate = { nombre: 'g', comando: 'npm run g' };
  const leidos = ['a.mjs', 'b.json'];
  const bytes = { 'a.mjs': 'uno', 'b.json': '{}' };
  const llave = (g = gate, lee = (a) => Buffer.from(bytes[a]), node = 'v26.13.0') => llaveDeGate(g, leidos, raiz, node, lee);
  const base = llave();
  return [
    ['control: mismas entradas, misma llave', llave() === base],
    ['cambiar una entrada invalida el sello', llave(gate, (a) => Buffer.from(a === 'b.json' ? '{"x":1}' : bytes[a])) !== base],
    ['cambiar el comando invalida el sello', llave({ ...gate, comando: 'npm run g -- --otro' }) !== base],
    ['cambiar la versión de Node invalida el sello', llave(gate, undefined, 'v26.13.1') !== base],
    ['un archivo que desaparece invalida el sello', llave(gate, (a) => { if (a === 'a.mjs') throw new Error('no'); return Buffer.from(bytes[a]); }) !== base],
  ];
}

export function casosPoblaciones() {
  const r = cuentaPoblaciones({ resultados: [{ nombre: 'a', estado: 'paso' }], noSeleccionados: ['b'], sellados: ['c'] });
  return [
    ['«no seleccionado» y «sellado» nunca suman como pasó', r.pasaron.length === 1],
    ['una corrida con algo saltado no es completa (no sella el árbol)', r.completo === false],
    ['control: todo corrido y verde es completo', cuentaPoblaciones({ resultados: [{ nombre: 'a', estado: 'paso' }] }).completo === true],
  ];
}

/** Corre todo e imprime; true si cada caso da lo esperado y cada regla quitada lo pone rojo. */
export function pruebaSelector(ctx) {
  let bien = true;
  for (const [nombre, delta, ok, regla] of casosSelector(ctx)) {
    const con = ok(selecciona({ cambiados: delta, ...conDistPara(ctx, regla) }));
    const sin = ok(selecciona({ cambiados: delta, ...quitaRegla(ctx, regla) }));
    bien &&= con && !sin;
    console.log(`  ${con ? verde('✓') : rojo('✗')} ${nombre} · sin la regla «${regla}»: ${sin ? rojo('sigue verde (la siembra no muerde)') : verde('ROJO')}`);
  }
  for (const [nombre, ok] of [...casosSello(process.cwd()), ...casosPoblaciones()]) {
    bien &&= ok;
    console.log(`  ${ok ? verde('✓') : rojo('✗')} ${nombre}`);
  }
  console.log(bien ? verde('\nSelector, sello y poblaciones: todas las siembras en su sitio.') : rojo('\nAlguna siembra no da lo esperado.'));
  return bien;
}
