/**
 * La estructura que garantiza la honestidad, leída del código (lazos L1 y L2):
 *  - L1 nada se reimplementa: el núcleo importa las piezas que ya existen y no define su propia copia;
 *  - L2 la verdad plantada no se filtra: el núcleo nunca importa `sinteticos/` ni `laboratorio/`, la verdad no importa
 *    nada, y misma semilla → mismos datos;
 *  - el núcleo no importa React, Next ni Supabase; el SDK de A2A solo en ./a2a y ./laboratorio; PGlite solo en ./pglite;
 *    archivos ≤ 500 líneas.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fallosDe, lazo } from './_comun.ts';
import { cfdiDeLaPyme, observaCanales, VERDAD } from '../dist/sinteticos/index.js';
import { huella } from '../dist/index.js';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const archivos = (dir: string): string[] => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? archivos(join(dir, n)) : n.endsWith('.ts') ? [join(dir, n)] : []));
interface Fuente { readonly ruta: string; readonly texto: string; readonly imports: readonly string[] }
/** Los módulos que importa un archivo: con `from`, y también el import suelto (`import '../x.js'`), que el revisor fresco vio pasar (S28). */
const importsDe = (t: string) => [...t.matchAll(/(?:^|\n)\s*(?:(?:import|export)[^'"]*from\s+|import\s+)'([^']+)'/g)].map((m) => m[1]!);
const TODOS: readonly Fuente[] = archivos(SRC).map((f) => { const texto = readFileSync(f, 'utf8'); return { ruta: relative(SRC, f), texto, imports: importsDe(texto) }; });

/** Lo que ya existe y se IMPORTA: la pieza, el nombre, y que nadie en growth-nova lo defina otra vez. */
const PIEZAS: readonly (readonly [pieza: string, nombre: string])[] = [
  ['trio', 'creaOrquestador'], ['trio', 'creaServicioA2A'], ['trio', 'creaSupervisor'], ['trio', 'deSolicitud'], ['trio', 'enInquilino'],
  ['plataforma', 'aSkills'], ['plataforma', 'aToolsList'], ['plataforma', 'aAyuda'], ['plataforma', 'trazador'], ['plataforma', 'servidorColector'], ['plataforma', 'errorVisible'],
  ['estratega-360', 'validaCaso'], ['estratega-360', 'estrategiaEnEscenarios'], ['estratega-360', 'registraEleccion'],
  ['crecimiento-demostrado', 'gammaDesdeFuentes'], ['crecimiento-demostrado', 'ejecutaPlan'], ['crecimiento-demostrado', 'verificaNarracion'], ['crecimiento-demostrado', 'generador'],
  ['asesor-ventas', 'analizarReunion'], ['sala-a2a', 'registraAprobacion'], ['sala-a2a', 'aprobado'], ['pymes-marketing', 'calendarioDe30Dias'],
];

function nadaSeReimplementa(fuentes: readonly Fuente[]): string[] {
  const fallos: string[] = [];
  for (const [pieza, nombre] of PIEZAS) {
    const importa = fuentes.some((f) => f.imports.some((i) => i.includes(`/${pieza}/dist/`)) && new RegExp(`\\b${nombre}\\b`).test(f.texto));
    const define = fuentes.filter((f) => new RegExp(`(function|const|class)\\s+${nombre}\\b`).test(f.texto)).map((f) => f.ruta);
    if (!importa) fallos.push(`${nombre} de ${pieza} no se importa`);
    if (define.length) fallos.push(`${nombre} se redefine en ${define.join(', ')}`);
  }
  return fallos;
}

lazo('L01', 'nada se reimplementa', () => nadaSeReimplementa(TODOS),
  () => nadaSeReimplementa([...TODOS, { ruta: 'copia.ts', texto: 'export function validaCaso(x: unknown) { return x }', imports: [] }]));

/**
 * El camino del inquilino real vive en `laboratorio/` pero corre con datos de un cliente: es núcleo para esta regla, y no
 * puede tocar `sinteticos/` (PRP-024, «L2 extendido»; el revisor fresco vio que `laboratorio/` entero quedaba fuera).
 */
const CAMINO_REAL = ['laboratorio/anuncios-cli.ts', 'laboratorio/a2a-local.ts', 'laboratorio/trazas-locales.ts', 'laboratorio/meta-cli.ts'];
const esNucleo = (f: Fuente) => !/^(sinteticos|laboratorio)\//.test(f.ruta);
const sinSinteticos = (f: Fuente) => esNucleo(f) || CAMINO_REAL.includes(f.ruta);

function laVerdadNoSeFiltra(fuentes: readonly Fuente[]): string[] {
  const fugas = fuentes.filter(sinSinteticos).flatMap((f) => f.imports.filter((i) => /sinteticos|laboratorio/.test(i)).map((i) => `${f.ruta} → ${i}`));
  const leeVerdad = fuentes.filter(sinSinteticos).filter((f) => /verdad/i.test(f.imports.join(' '))).map((f) => f.ruta);
  const verdad = fuentes.find((f) => f.ruta === 'sinteticos/verdad.ts');
  return [...fugas, ...leeVerdad.map((r) => `${r} lee la verdad`), ...(verdad && verdad.imports.length ? ['la verdad importa algo del sistema'] : []),
    ...fallosDe([huella(cfdiDeLaPyme()) === huella(cfdiDeLaPyme()), 'misma semilla, otros CFDI'], [huella(observaCanales(VERDAD.semilla)) === huella(observaCanales(VERDAD.semilla)), 'misma semilla, otros canales'])];
}

lazo('L02', 'la verdad plantada no se filtra', () => laVerdadNoSeFiltra(TODOS),
  () => laVerdadNoSeFiltra([...TODOS, { ruta: 'bayes/trampa.ts', texto: "import { VERDAD } from '../sinteticos/verdad.js'", imports: ['../sinteticos/verdad.js'] }]));

test('L02 extendido: el CLI del inquilino real no importa los sintéticos (contraprueba: si lo hace, se ve)', () => {
  assert.deepEqual(laVerdadNoSeFiltra(TODOS.filter((f) => CAMINO_REAL.includes(f.ruta))), []);
  assert.equal(CAMINO_REAL.filter((r) => TODOS.some((f) => f.ruta === r)).length, CAMINO_REAL.length, 'los archivos existen: la regla no vigila nombres viejos');
  const sembrado = TODOS.map((f) => (f.ruta === 'laboratorio/anuncios-cli.ts' ? { ...f, imports: [...f.imports, '../sinteticos/index.js'] } : f));
  assert.deepEqual(laVerdadNoSeFiltra(sembrado).filter((x) => x.startsWith('laboratorio/')), ['laboratorio/anuncios-cli.ts → ../sinteticos/index.js']);
});

/**
 * PRP-026: la conexión con Meta (`meta/`) solo la importan el CLI del laboratorio y el simulado. El agente A2A
 * (`laboratorio/a2a-local.ts`), el núcleo del análisis y el cerebro no la ven, así que el token nunca entra a su proceso.
 */
const IMPORTAN_META = ['laboratorio/meta-cli.ts', 'laboratorio/meta-simulado.ts'];
const metaFueraDeSuSitio = (fuentes: readonly Fuente[]): string[] =>
  fuentes.filter((f) => !f.ruta.startsWith('meta/') && !IMPORTAN_META.includes(f.ruta)).flatMap((f) => f.imports.filter((i) => /(^|\/)meta\//.test(i)).map((i) => `${f.ruta} → ${i}`));

test('la conexión con Meta solo entra por el CLI del laboratorio y el simulado (contraprueba: el agente o el núcleo que la importan se ven)', () => {
  assert.deepEqual(metaFueraDeSuSitio(TODOS), []);
  assert.ok(TODOS.some((f) => f.ruta === 'laboratorio/meta-simulado.ts' && f.imports.some((i) => i.includes('/meta/'))), 'la regla mira imports que existen');
  for (const ruta of ['laboratorio/a2a-local.ts', 'a2a/anuncios.ts', 'anuncios/lotes.ts', 'cerebro/semanas.ts', 'creativos/componentes.ts', 'index.ts']) {
    const sembrado = TODOS.map((f) => (f.ruta === ruta ? { ...f, imports: [...f.imports, '../meta/cliente.js'] } : f));
    assert.deepEqual(metaFueraDeSuSitio(sembrado), [`${ruta} → ../meta/cliente.js`], ruta);
  }
});

/** PGlite (y el almacén del trío) solo en ./pglite: el núcleo y el agente no cargan una base. */
const pgliteFueraDeSuEntrada = (fuentes: readonly Fuente[]): string[] =>
  fuentes.filter((f) => !f.ruta.startsWith('pglite/')).flatMap((f) => f.imports.filter((i) => i.startsWith('@electric-sql/pglite') || i.includes('trio/dist/pglite')).map((i) => `${f.ruta} → ${i}`));

test('PGlite solo entra por ./pglite (contraprueba: un import desde el núcleo se detecta)', () => {
  assert.deepEqual(pgliteFueraDeSuEntrada(TODOS), []);
  assert.equal(pgliteFueraDeSuEntrada([...TODOS, { ruta: 'anuncios/trampa.ts', texto: '', imports: ['@electric-sql/pglite'] }]).length, 1);
});

test('el núcleo no importa React, Next ni Supabase; el SDK de A2A no entra al núcleo; archivos ≤ 500 líneas', () => {
  const prohibidos = TODOS.flatMap((f) => f.imports.filter((i) => /^(react|next|@supabase)/.test(i) || (i.includes('trio/dist/a2a') && esNucleo(f) && !f.ruta.startsWith('a2a/'))).map((i) => `${f.ruta} → ${i}`));
  assert.deepEqual(prohibidos, []);
  assert.deepEqual(pgliteFueraDeSuEntrada(TODOS), []);
  assert.deepEqual(TODOS.filter((f) => f.texto.split('\n').length > 500).map((f) => f.ruta), []);
  assert.ok(!/service_role/i.test(TODOS.map((f) => f.texto).join('\n')), 'C7: sin service_role');
});
