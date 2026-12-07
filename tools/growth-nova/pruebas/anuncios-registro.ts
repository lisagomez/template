/**
 * PRP-024, fase 3: el registro de entregas. Cada respuesta del agente queda anotada con las huellas del lote, del código,
 * del glosario y del resultado, sin una cifra ni un nombre del cliente; `verifica` re-ejecuta desde el lote y coincide.
 * Contrapruebas: otra semilla, otro margen, otro glosario o un byte cambiado en el kernel dan «no coincide». El registro
 * solo crece, y la huella del margen no se encuentra recorriendo los márgenes sin la llave del lote.
 */
import assert from 'node:assert/strict';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { AlmacenDeAnuncios, aplicaMigracion, ROL_ANALISIS } from '../dist/pglite/index.js';
import {
  CODIGO_DE_PROPUESTAS, CODIGO_DEL_ANALISIS, huellaDelCodigo, preparaLote, registroConReales, SKILLS_ANUNCIOS, verificaEntrega,
  type Ambito, type LoteGuardado, type LoteListo, type TipoDelAnalisis,
} from '../dist/index.js';
import { manejadorAnuncios } from '../dist/a2a/index.js';
import { ACCION_PLANTADA, respuestaDePruebaAB, respuestaDeTitulos, ventasPlantadas } from '../dist/sinteticos/index.js';
import { enInquilino } from '../../trio/dist/pglite/index.js';

const bytes = (x: unknown) => new TextEncoder().encode(JSON.stringify(x));
const AHORA = new Date('2026-12-05T12:00:00.000Z');
const CANARIO = 'CANARIO-R3G1';
const MARGEN = '0.4';

const ficticio = JSON.parse(readFileSync(new URL('../datos/inquilinos/agencia-lumbre.json', import.meta.url), 'utf8')) as Record<string, unknown>;
const real = (id: string) => ({ ...ficticio, id, agencia: 'agencia-uno', ficticio: false, cliente: { id: `cl-${id}`, nombre: 'Cliente sintético', ficticio: false } });
const inquilinos = registroConReales([ficticio], [real('ws-cafe-norte'), real('ws-cafe-sur')]);
const A: Ambito = { agencia: 'agencia-uno', espacio: 'ws-cafe-norte' };
const B: Ambito = { agencia: 'agencia-uno', espacio: 'ws-cafe-sur' };
const SKILL: Record<TipoDelAnalisis, string> = { componentes: SKILLS_ANUNCIOS[0], prueba_ab: SKILLS_ANUNCIOS[1], conciliacion: SKILLS_ANUNCIOS[2] };

/** El canario en los nombres que la fila ya trae: un campo que la consulta no pide rechazaría el export (RF-123). */
const nombresCanarios = (f: Record<string, unknown>) => Object.fromEntries(['campaign_name', 'adset_name', 'ad_name'].filter((k) => k in f).map((k) => [k, CANARIO]));
const conCanario = <T extends { data: Record<string, unknown>[] }>(r: T): T => ({ ...r, data: r.data.map((f) => ({ ...f, ...nombresCanarios(f) })) });
const comunes = { plazoDias: 30, cargadoPor: 'laboratorio', ahora: AHORA };

/** La conciliación con la compra medida todo el periodo (`ausenteEsCero`): sin eso no hay rentabilidad, y ni la semilla
 * ni el margen mueven la salida (ver la última prueba). */
function lotes(): Record<TipoDelAnalisis, LoteListo> {
  const v = ventasPlantadas({ semilla: 1 });
  const ab = respuestaDePruebaAB({ semilla: 1 });
  return {
    componentes: preparaLote({ ...comunes, lectura: { tipo: 'componentes', dimension: 'title_asset', accion: ACCION_PLANTADA, ausenteEsCero: true }, export: bytes(conCanario(respuestaDeTitulos({ semilla: 1, entrega: 'al-azar' }))) }),
    prueba_ab: preparaLote({ ...comunes, lectura: { tipo: 'prueba_ab', accion: ACCION_PLANTADA }, export: bytes({ ...ab, insights: conCanario(ab.insights) }) }),
    conciliacion: preparaLote({ ...comunes, lectura: { tipo: 'conciliacion', accion: ACCION_PLANTADA, ausenteEsCero: true }, export: bytes(conCanario(v.insights)), registro: bytes(v.registro), margen: MARGEN, baseMargen: 'sin IVA' }),
  };
}

async function laboratorio() {
  const db = new PGlite();
  await aplicaMigracion(db);
  const almacen = new AlmacenDeAnuncios(db);
  const l = lotes();
  for (const x of Object.values(l)) await almacen.carga(A, x);
  const agente = manejadorAnuncios(almacen, inquilinos);
  const pide = async (a: Ambito, tipo: TipoDelAnalisis, lote: string) => {
    const r = await agente({ inquilino: a.espacio, skill: SKILL[tipo], datos: { lote }, taskId: 't', contextId: 'c', persona: false });
    assert.equal(r.estado, 'completada', `${tipo}: ${r.motivo}`);
    return (r.artefactos ?? []).find((x) => x.nombre === 'entrega')!.datos as { entrega: string; huellaResultado: string };
  };
  return { db, almacen, l, pide };
}

test('cada respuesta queda anotada con sus huellas, sin una cifra ni un nombre; verifica re-ejecuta y coincide en las tres skills', async () => {
  const { almacen, l, pide } = await laboratorio();
  for (const tipo of ['componentes', 'prueba_ab', 'conciliacion'] as const) {
    const recibo = await pide(A, tipo, l[tipo].lote);
    const [e] = await almacen.entregas(A, l[tipo].lote);
    assert.ok(e, tipo);
    assert.deepEqual([e.entrega, e.huellaResultado], [recibo.entrega, recibo.huellaResultado], `${tipo}: el recibo es la fila del registro`);
    assert.deepEqual([e.skill, e.huellaExport, e.huellaRegistro, e.huellaMargen], [SKILL[tipo], l[tipo].huellaExport, l[tipo].huellaRegistro, l[tipo].huellaMargen]);
    assert.deepEqual([e.semilla, e.muestras, e.node], [1, 4000, process.version]);
    assert.match(e.huellaCodigo, /^sha256:[0-9a-f]{64}$/);
    const texto = JSON.stringify(e);
    assert.ok(!texto.includes(CANARIO) && !Object.values(e).includes(MARGEN), `${tipo}: el registro lleva contenido del cliente`);
    assert.deepEqual(await almacen.verifica(A, e.entrega), { coincide: true, diferencias: [], avisos: [] }, tipo);
  }
});

test('contrapruebas: otra semilla, otro margen, otro glosario o un byte cambiado en el kernel dan «no coincide»', async () => {
  const { almacen, l, pide } = await laboratorio();
  await pide(A, 'conciliacion', l.conciliacion.lote);
  const [e] = await almacen.entregas(A, l.conciliacion.lote);
  const lote = (await almacen.lee(A, l.conciliacion.lote)) as LoteGuardado;
  assert.equal(verificaEntrega(e!, lote, { llave: l.conciliacion.llave }).coincide, true, 'sin cambios coincide');

  assert.deepEqual(verificaEntrega({ ...e!, semilla: 2 }, lote).diferencias, ['resultado'], 'otra semilla');
  assert.deepEqual(verificaEntrega(e!, { ...lote, margen: '0.5' }, { llave: l.conciliacion.llave }).diferencias, ['margen', 'resultado'], 'otro margen');
  assert.deepEqual(verificaEntrega(e!, { ...lote, margen: '0.5' }).diferencias, ['resultado'], 'otro margen, sin la llave: lo ve el resultado');
  assert.deepEqual(verificaEntrega({ ...e!, huellaGlosario: 'sha256:otra' }, lote).diferencias, ['glosario'], 'otra definición');

  const dir = mkdtempSync(join(tmpdir(), 'gn-codigo-'));
  try {
    const copias = CODIGO_DEL_ANALISIS.map((r, i) => { const d = join(dir, `${i}-${basename(r)}`); cpSync(r, d, { recursive: true }); return d; });
    assert.equal(huellaDelCodigo(copias), e!.huellaCodigo, 'la huella es del contenido, no de dónde vive');
    const kernel = join(copias[0]!, readdirSync(copias[0]!).filter((f) => f.endsWith('.js')).sort()[0]!);
    const b = readFileSync(kernel);
    b[b.length - 2] = b[b.length - 2]! ^ 1;
    writeFileSync(kernel, b);
    const cambiada = huellaDelCodigo(copias);
    assert.notEqual(cambiada, e!.huellaCodigo);
    assert.deepEqual(verificaEntrega(e!, lote, { codigo: cambiada }).diferencias, ['codigo'], 'un byte en dist/bayes');
    assert.equal((await almacen.verifica(A, e!.entrega, cambiada))?.coincide, false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('con un hueco que no es cero no hay rentabilidad: el margen no mueve el resultado y solo la llave del lote lo ve', async () => {
  const v = ventasPlantadas({ semilla: 1 });
  const l = preparaLote({ ...comunes, lectura: { tipo: 'conciliacion', accion: ACCION_PLANTADA }, export: bytes(v.insights), registro: bytes(v.registro), margen: MARGEN, baseMargen: 'sin IVA' });
  const db = new PGlite();
  await aplicaMigracion(db);
  const almacen = new AlmacenDeAnuncios(db);
  await almacen.carga(A, l);
  const r = await manejadorAnuncios(almacen, inquilinos)({ inquilino: A.espacio, skill: SKILL.conciliacion, datos: { lote: l.lote }, taskId: 't', contextId: 'c', persona: false });
  assert.equal((r.artefactos ?? []).find((x) => x.nombre === 'analisis')?.datos.rentabilidad, null);
  const [e] = await almacen.entregas(A);
  const lote = (await almacen.lee(A, l.lote)) as LoteGuardado;
  assert.deepEqual(verificaEntrega(e!, { ...lote, margen: '0.5' }).diferencias, [], 'sin la llave, otro margen pasa: el resultado no lo usa');
  assert.deepEqual(verificaEntrega(e!, { ...lote, margen: '0.5' }, { llave: l.llave }).diferencias, ['margen'], 'con la llave, no');
});

test('el registro solo crece: cada pedido agrega una fila y no toca las anteriores; el agente no lo lee', async () => {
  const { db, almacen, l, pide } = await laboratorio();
  await pide(A, 'prueba_ab', l.prueba_ab.lote);
  const antes = await almacen.entregas(A);
  await pide(A, 'prueba_ab', l.prueba_ab.lote);
  await pide(A, 'componentes', l.componentes.lote);
  const despues = await almacen.entregas(A);
  assert.equal(despues.length, antes.length + 2);
  assert.deepEqual(despues.slice(0, antes.length), antes);
  assert.equal(despues[0]!.huellaResultado, despues[1]!.huellaResultado, 'el mismo lote da el mismo resultado');
  assert.notEqual(despues[0]!.entrega, despues[1]!.entrega, 'pero es otra entrega');
  await assert.rejects(enInquilino(db, { 'app.agencia': A.agencia, 'app.espacio': A.espacio }, ROL_ANALISIS, (tx) => tx.query('select * from gn_entregas')), /permission denied/);
});

test('aislamiento del registro: el workspace B, de la misma agencia, no ve ni verifica las entregas de A', async () => {
  const { almacen, l, pide } = await laboratorio();
  await pide(A, 'conciliacion', l.conciliacion.lote);
  const [e] = await almacen.entregas(A);
  assert.deepEqual(await almacen.entregas(B), []);
  assert.equal(await almacen.verifica(B, e!.entrega), null);
});

test('sin anotación no hay entrega: si el registro falla, la respuesta es fallida y no lleva el análisis', async () => {
  const { almacen, l } = await laboratorio();
  const agente = manejadorAnuncios({ lee: (a, x) => almacen.lee(a, x), anota: async () => { throw new Error('registro caído'); } }, inquilinos);
  const r = await agente({ inquilino: A.espacio, skill: SKILL.conciliacion, datos: { lote: l.conciliacion.lote }, taskId: 't', contextId: 'c', persona: false });
  assert.deepEqual(r, { estado: 'fallida', motivo: 'el análisis falló; el detalle no sale por esta vía' });
});

test('la huella del margen no se encuentra recorriendo los márgenes de 0.001 a 1 sin la llave del lote (contraprueba: con la llave, sí)', () => {
  const l = lotes().conciliacion;
  const candidatos = Array.from({ length: 1000 }, (_, i) => (i + 1) / 1000).flatMap((m) => [String(m), m.toFixed(3), m.toFixed(2)]);
  const otra = randomBytes(32);
  const sinLlave = candidatos.filter((m) => [`sha256:${createHash('sha256').update(m).digest('hex')}`, `hmac-sha256:${createHmac('sha256', otra).update(m).digest('hex')}`].includes(l.huellaMargen!));
  assert.deepEqual(sinLlave, []);
  const conLlave = candidatos.filter((m) => `hmac-sha256:${createHmac('sha256', l.llave!).update(m).digest('hex')}` === l.huellaMargen);
  assert.ok(conLlave.includes(MARGEN), 'la búsqueda sí lo encuentra con la llave: la prueba no es ciega');
});

/** Los archivos que carga de verdad el análisis: el cierre de los imports relativos desde `dist/anuncios/entrega.js`. */
function cierreDeImports(desde: string): string[] {
  const vistos = new Set<string>();
  const pila = [desde];
  while (pila.length) {
    const f = pila.pop()!;
    if (vistos.has(f)) continue;
    vistos.add(f);
    for (const m of readFileSync(f, 'utf8').matchAll(/(?:^|\n)\s*(?:import|export)[^;]*?from\s+['"](\.[^'"]+)['"]/g)) pila.push(resolve(dirname(f), m[1]!));
  }
  return [...vistos];
}
const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
/** Lo que el análisis importa sin calcular con ello: solo aporta la versión, que va aparte en cada entrega. */
const SIN_CALCULO = [/^growth-nova\/dist\/contrato\.js$/, /^plataforma\/dist\//];
const faltanDesde = (desde: string, raices: readonly string[]) => cierreDeImports(join(TOOLS, desde))
  .filter((f) => !raices.some((r) => !relative(r, f).startsWith('..')))
  .map((f) => relative(TOOLS, f)).filter((f) => !SIN_CALCULO.some((x) => x.test(f))).sort();
const faltanEnLaHuella = (raices: readonly string[]) => faltanDesde('growth-nova/dist/anuncios/entrega.js', raices);

test('la huella del código cubre todo lo que el análisis importa para calcular (contraprueba: solo dist/anuncios deja fuera el kernel)', () => {
  assert.deepEqual(faltanEnLaHuella(CODIGO_DEL_ANALISIS), []);
  const corta = faltanEnLaHuella([join(TOOLS, 'growth-nova/dist/anuncios')]);
  assert.ok(corta.some((f) => f.startsWith('growth-nova/dist/bayes/')) && corta.some((f) => f.startsWith('crecimiento-demostrado/dist/')), corta.slice(0, 5).join(', '));
  // El análisis no arrastra el cerebro (PRP-025): sus entregas no cambian de huella cuando cambia el cerebro.
  assert.ok(!cierreDeImports(join(TOOLS, 'growth-nova/dist/anuncios/entrega.js')).some((f) => f.includes('/dist/cerebro/')), 'el análisis importa el cerebro');
});

test('la huella del código de las propuestas cubre lo que el cerebro importa para proponer (contraprueba: la del análisis deja fuera el cerebro)', () => {
  const desde = 'growth-nova/dist/anuncios/propuestas.js';
  assert.deepEqual(faltanDesde(desde, CODIGO_DE_PROPUESTAS), []);
  const corta = faltanDesde(desde, CODIGO_DEL_ANALISIS);
  assert.ok(corta.some((f) => f.startsWith('growth-nova/dist/cerebro/')), corta.slice(0, 5).join(', '));
});
