/**
 * PRP-024, fase 4: el CLI del laboratorio (`anuncios-carga`, `-pide`, `-verifica`, `-borra`) y el borrado con
 * constancia. En pantalla nunca va el canario ni una cifra del lote; tras borrar, el contenido del lote no está en
 * ningún archivo de la base, WAL incluido, y la contraprueba muestra que antes sí estaba (la búsqueda no es ciega).
 * La constancia lleva solo huellas y conteos; el borrado va en seco salvo --aplicar --confirmada-por; un solo proceso
 * abre la base; y un error muestra su código, con el detalle en la carpeta del workspace.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { abreBase } from '../dist/pglite/index.js';
import { deContenido, hallaEnArchivos, hogarDe, testigosDe, type Ambito } from '../dist/index.js';
import { ejecutaAnuncios } from '../dist/laboratorio/anuncios-cli.js';
import { ACCION_PLANTADA, respuestaDeTitulos, ventasPlantadas } from '../dist/sinteticos/index.js';

const REPO = fileURLToPath(new URL('../../../', import.meta.url));
const AHORA = new Date('2026-12-05T12:00:00.000Z');
const CANARIO = 'CANARIO-BORRA-QX';
const VENTA_CANARIA = 98765.4321;
const MARGEN = '0.37';
const A: Ambito = { agencia: 'agencia-uno', espacio: 'ws-cafe-norte' };

const ficticio = JSON.parse(readFileSync(new URL('../datos/inquilinos/agencia-lumbre.json', import.meta.url), 'utf8')) as Record<string, unknown>;

/** Un GROWTH_NOVA_HOME desechable fuera del repo, con un workspace real y los archivos del cliente con sus canarios. */
function mundo() {
  const home = mkdtempSync(join(tmpdir(), 'gn-home-'));
  const archivos = mkdtempSync(join(tmpdir(), 'gn-cliente-'));
  const h = hogarDe(home, REPO);
  const corre = (...args: string[]) => ejecutaAnuncios(args, { home, repo: REPO, ahora: () => AHORA });
  const v = ventasPlantadas({ semilla: 1 });
  const registro = { ...v.registro, ventas: v.registro.ventas.map((x: { total: number }, i: number) => (i === 3 ? { ...x, total: VENTA_CANARIA } : x)) };
  const titulos = respuestaDeTitulos({ semilla: 1, entrega: 'al-azar' });
  const primero = (titulos.data[0] as { title_asset: { id: string } }).title_asset.id;
  const conCanario = { data: titulos.data.map((f) => {
    const t = f.title_asset as { id: string; text: string };
    return t.id === primero ? { ...f, title_asset: { ...t, text: `${CANARIO} ${t.text}` } } : f;
  }) };
  const ruta = (n: string, x: unknown) => { const p = join(archivos, n); writeFileSync(p, JSON.stringify(x)); return p; };
  const f = { insights: ruta('meta.json', v.insights), registro: ruta('ventas.json', registro), titulos: ruta('titulos.json', conCanario) };
  return { home, h, corre, f, limpia: () => { rmSync(home, { recursive: true, force: true }); rmSync(archivos, { recursive: true, force: true }); } };
}

async function conInquilino(m: ReturnType<typeof mundo>) {
  await m.corre('anuncios-verifica', '--inquilino', A.espacio, '--entrega', 'x'); // crea las carpetas
  writeFileSync(join(m.h.inquilinos, `${A.espacio}.json`), JSON.stringify({ ...ficticio, id: A.espacio, agencia: A.agencia, ficticio: false, cliente: { id: 'cl-1', nombre: 'Cliente sintético', ficticio: false } }));
}

const loteDe = (salida: string) => /lote-[0-9a-f-]{36}/.exec(salida)![0];
const entregaDe = (salida: string) => /entrega-[0-9a-f-]{36}/.exec(salida)![0];

async function cargaDos(m: ReturnType<typeof mundo>) {
  const c = (await m.corre('anuncios-carga', '--inquilino', A.espacio, '--tipo', 'conciliacion', '--insights', m.f.insights, '--registro', m.f.registro,
    '--accion', ACCION_PLANTADA, '--ausente-es-cero', '--margen', MARGEN, '--base', 'sin IVA', '--plazo-dias', '30', '--persona', 'laboratorio'))!;
  assert.equal(c.codigo, 0, c.salida);
  const t = (await m.corre('anuncios-carga', '--inquilino', A.espacio, '--tipo', 'componentes', '--insights', m.f.titulos, '--dimension', 'title_asset',
    '--accion', ACCION_PLANTADA, '--ausente-es-cero', '--plazo-dias', '30', '--persona', 'laboratorio'))!;
  assert.equal(t.codigo, 0, t.salida);
  return { conciliacion: loteDe(c.salida), componentes: loteDe(t.salida), salidas: [c.salida, t.salida] };
}

const limpia = (s: string) => !s.includes(CANARIO) && !s.includes(String(VENTA_CANARIA)) && !s.includes(MARGEN);

test('los cuatro comandos sobre datos con canario: en pantalla ni el canario ni una cifra; el paquete, en la carpeta del workspace', async () => {
  const m = mundo();
  try {
    await conInquilino(m);
    const l = await cargaDos(m);
    const pide = (await m.corre('anuncios-pide', '--inquilino', A.espacio, '--skill', 'conciliacion', '--lote', l.conciliacion))!;
    assert.equal(pide.codigo, 0, pide.salida);
    const paquete = /paquete: (.+)$/m.exec(pide.salida)![1]!;
    assert.ok(paquete.startsWith(m.h.workspaces), 'el paquete vive en la carpeta del workspace');
    assert.equal(statSync(paquete).mode & 0o777, 0o600);
    assert.notEqual(JSON.parse(readFileSync(paquete, 'utf8')).analisis.rentabilidad, null);
    const verifica = (await m.corre('anuncios-verifica', '--inquilino', A.espacio, '--entrega', entregaDe(pide.salida)))!;
    assert.equal(verifica.codigo, 0, verifica.salida);
    assert.match(verifica.salida, /coincide/);
    const seco = (await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', l.componentes, '--motivo', 'peticion', '--persona', 'laboratorio'))!;
    const aplica = (await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', l.componentes, '--motivo', 'peticion', '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena'))!;
    for (const s of [...l.salidas, pide.salida, verifica.salida, seco.salida, aplica.salida]) assert.ok(limpia(s), `salió contenido del cliente en pantalla: ${s.slice(0, 80)}`);
  } finally { m.limpia(); }
});

test('tras borrar, el contenido del lote no está en ningún archivo de la base, WAL incluido (contraprueba: antes sí estaba)', async () => {
  const m = mundo();
  try {
    await conInquilino(m);
    const l = await cargaDos(m);
    const canarios = [CANARIO, String(VENTA_CANARIA)];
    assert.deepEqual(hallaEnArchivos(m.h.base, canarios).sort(), [...canarios].sort(), 'antes de borrar la búsqueda los ve: no es ciega');
    for (const lote of [l.conciliacion, l.componentes]) {
      const r = (await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', lote, '--motivo', 'plazo', '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena'))!;
      assert.equal(r.codigo, 0, r.salida);
      assert.match(r.salida, /[1-9]\d* testigos buscados en los archivos de la base, 0 hallados/);
    }
    assert.deepEqual(hallaEnArchivos(m.h.base, canarios), []);
    const pide = (await m.corre('anuncios-pide', '--inquilino', A.espacio, '--skill', 'conciliacion', '--lote', l.conciliacion))!;
    assert.match(pide.salida, /rechazada: no existe para este inquilino/);
  } finally { m.limpia(); }
});

test('la constancia lleva solo huellas y conteos; borrar en seco no borra; el registro de entregas sigue entero', async () => {
  const m = mundo();
  try {
    await conInquilino(m);
    const l = await cargaDos(m);
    const pide = (await m.corre('anuncios-pide', '--inquilino', A.espacio, '--skill', 'conciliacion', '--lote', l.conciliacion))!;
    const seco = (await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', l.conciliacion, '--motivo', 'peticion', '--persona', 'laboratorio', '--aplicar'))!;
    assert.match(seco.salida, /^EN SECO/, 'sin --confirmada-por no borra');
    assert.equal((await m.corre('anuncios-verifica', '--inquilino', A.espacio, '--entrega', entregaDe(pide.salida)))!.codigo, 0, 'el lote sigue vivo');
    await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', l.conciliacion, '--motivo', 'peticion', '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena');
    const base = await abreBase(m.h.base);
    try {
      const [c] = await base.almacen.constancias(A);
      assert.deepEqual(Object.keys(c!).sort(), ['en', 'filas', 'hallados', 'huellaExport', 'huellaRegistro', 'lote', 'motivo', 'persona', 'testigos']);
      assert.ok(limpia(JSON.stringify(c)));
      assert.deepEqual([c!.motivo, c!.hallados, c!.filas > 0, c!.testigos > 0], ['peticion', 0, true, true]);
      assert.equal((await base.almacen.entregas(A)).length, 1, 'borrar el lote no toca el registro de entregas');
    } finally { await base.cierra(); }
  } finally { m.limpia(); }
});

test('un solo proceso abre la base: con ella abierta, el CLI se niega; al cerrarla, vuelve a poder', async () => {
  const m = mundo();
  try {
    await conInquilino(m);
    const base = await abreBase(m.h.base);
    try {
      const r = (await m.corre('anuncios-verifica', '--inquilino', A.espacio, '--entrega', 'x'))!;
      assert.match(r.salida, /la base ya está abierta/);
    } finally { await base.cierra(); }
    assert.match((await m.corre('anuncios-verifica', '--inquilino', A.espacio, '--entrega', 'x'))!.salida, /no existe/);
  } finally { m.limpia(); }
});

test('un error de carga: en pantalla su código y una traza; el detalle, en la carpeta del workspace', async () => {
  const m = mundo();
  try {
    await conInquilino(m);
    const v = ventasPlantadas({ semilla: 1 });
    const conCliente = join(m.home, '..', `ventas-${Date.now()}.json`);
    writeFileSync(conCliente, JSON.stringify({ ...v.registro, ventas: v.registro.ventas.map((x: object) => ({ ...x, cliente: CANARIO })) }));
    try {
      const r = (await m.corre('anuncios-carga', '--inquilino', A.espacio, '--tipo', 'conciliacion', '--insights', m.f.insights, '--registro', conCliente,
        '--accion', ACCION_PLANTADA, '--margen', MARGEN, '--base', 'sin IVA', '--plazo-dias', '30', '--persona', 'laboratorio'))!;
      assert.equal(r.codigo, 1);
      assert.match(r.salida, /falló \([a-z-]+\) · t25-dat-004 · traza [0-9a-f]{16}/);
      assert.ok(limpia(r.salida));
      const errores = readFileSync(join(m.h.workspaces, A.agencia, A.espacio, 'errores.jsonl'), 'utf8');
      assert.match(errores, /"detalle"/);
    } finally { rmSync(conCliente, { force: true }); }
  } finally { m.limpia(); }
});

test('testigos: textos y números propios del lote; fuera de los archivos del contenido no cuentan (un número en postgresql.conf)', () => {
  const t = testigosDe([JSON.stringify({ filas: [{ etiqueta: `${CANARIO} hola`, fecha: '2026-11-02', spend: 900.66, clics: 15000, corto: 'abc', accion: ACCION_PLANTADA }] })], JSON.stringify({ accion: ACCION_PLANTADA }));
  assert.deepEqual(t.sort(), [`${CANARIO} hola`, '15000', '900.66'].sort(), 'sin fechas, sin textos cortos y sin lo que queda en la lectura');
  const dir = mkdtempSync(join(tmpdir(), 'gn-testigos-'));
  try {
    for (const d of ['pg_wal', 'base/5']) mkdirSync(join(dir, d), { recursive: true });
    writeFileSync(join(dir, 'postgresql.conf'), 'algo = 15000\n');
    for (const f of ['pg_wal/000000010000000000000001', 'base/5/16388', 'base/5/16388.1', 'base/5/16388_fsm', 'base/5/16399']) writeFileSync(join(dir, f), CANARIO);
    const contenido = deContenido(dir, ['base/5/16388']);
    assert.deepEqual(['pg_wal/000000010000000000000001', 'base/5/16388', 'base/5/16388.1', 'base/5/16388_fsm', 'base/5/16399', 'postgresql.conf'].map((f) => contenido(join(dir, f))), [true, true, true, true, false, false]);
    assert.deepEqual(hallaEnArchivos(dir, ['15000', CANARIO], (f) => !contenido(f)).sort(), ['15000', CANARIO].sort(), 'fuera del contenido: el número de la config y el canario de otra tabla');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
