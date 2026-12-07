/**
 * PRP-024, fase 4: el CLI del laboratorio (`anuncios-carga`, `-pide`, `-verifica`, `-borra`) y el borrado con
 * constancia. En pantalla nunca va el canario ni una cifra del lote; tras borrar, el contenido del lote no está en
 * ningún archivo de la base, WAL incluido, y la contraprueba muestra que antes sí estaba (la búsqueda no es ciega).
 * La constancia lleva solo huellas y conteos; el borrado va en seco salvo --aplicar --confirmada-por; un solo proceso
 * abre la base; y un error muestra su código, con el detalle en la carpeta del workspace.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { abreBase } from '../dist/pglite/index.js';
import { deContenido, hallaEnArchivos, testigosDe } from '../dist/index.js';
import { ACCION_PLANTADA, ventasPlantadas } from '../dist/sinteticos/index.js';
import { A, CANARIO, MARGEN, VENTA_CANARIA, cargaDos, conInquilino, entregaDe, limpia, loteDe, mundo } from './_anuncios.ts';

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
    assert.match(aplica.salida, /; 0 paquete\(s\) del lote borrados/, 'componentes no tenía paquetes');
    // El paquete se va con su lote: no se queda en la carpeta después del plazo (revisor fresco, hallazgo 6).
    const otro = (await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', l.conciliacion, '--motivo', 'plazo', '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena'))!;
    assert.match(otro.salida, /; 1 paquete\(s\) del lote borrados de la carpeta del workspace/);
    assert.ok(!existsSync(paquete), 'el paquete del lote borrado ya no está');
  } finally { m.limpia(); }
});

/**
 * Una búsqueda propia de la prueba, escrita aparte de `hallaEnArchivos`: si las dos compartieran un punto ciego (el WAL,
 * por ejemplo), la prueba lo heredaría (revisor fresco, S13). Devuelve las rutas relativas donde aparece el texto.
 */
function dondeAparece(dir: string, texto: string): string[] {
  const aguja = Buffer.from(texto, 'utf8');
  return readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile())
    .map((d) => join(d.parentPath, d.name)).filter((f) => readFileSync(f).includes(aguja)).map((f) => f.slice(dir.length + 1));
}

test('tras borrar, el contenido del lote no está en ningún archivo de la base, WAL incluido (contraprueba: antes sí estaba)', async () => {
  const m = mundo();
  try {
    await conInquilino(m);
    const l = await cargaDos(m);
    const canarios = [CANARIO, String(VENTA_CANARIA)];
    assert.deepEqual(hallaEnArchivos(m.h.base, canarios).sort(), [...canarios].sort(), 'antes de borrar la búsqueda los ve: no es ciega');
    for (const c of canarios) assert.ok(dondeAparece(m.h.base, c).some((f) => f.startsWith('pg_wal/')), `antes de borrar, ${c} está en el WAL: la búsqueda propia lo ve`);
    for (const lote of [l.conciliacion, l.componentes]) {
      const r = (await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', lote, '--motivo', 'plazo', '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena'))!;
      assert.equal(r.codigo, 0, r.salida);
      assert.match(r.salida, /[1-9]\d* testigos buscados en los archivos de la base, 0 hallados/);
    }
    assert.deepEqual(hallaEnArchivos(m.h.base, canarios), []);
    assert.deepEqual(canarios.flatMap((c) => dondeAparece(m.h.base, c)), [], 'y la búsqueda propia de la prueba, tampoco');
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
      assert.deepEqual(Object.keys(c!).sort(), ['en', 'filas', 'hallados', 'huellaExport', 'huellaRegistro', 'lote', 'motivo', 'ordenes', 'persona', 'testigos']);
      assert.ok(limpia(JSON.stringify(c)));
      assert.deepEqual([c!.motivo, c!.hallados, c!.filas > 0, c!.testigos > 0, c!.ordenes], ['peticion', 0, true, true, 0]);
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
      assert.match(r.salida, /falló \([a-z-]+\) · t25-dat-004 · traza [0-9a-f]{32}/);
      assert.ok(limpia(r.salida));
      const errores = readFileSync(join(m.h.workspaces, A.agencia, A.espacio, 'errores.jsonl'), 'utf8');
      assert.match(errores, /"detalle"/);
      // Un detalle que sí lleva un valor del cliente (la fecha de una venta fuera del periodo): en el archivo, no en
      // pantalla. Con el campo de más, zod nombra la clave y no el valor, y la prueba no veía el detalle (revisor, S32).
      const FECHA = '2031-07-19';
      writeFileSync(conCliente, JSON.stringify({ ...v.registro, ventas: [...v.registro.ventas, { fecha: FECHA, total: 1, pedidos: 1 }] }));
      const r2 = (await m.corre('anuncios-carga', '--inquilino', A.espacio, '--tipo', 'conciliacion', '--insights', m.f.insights, '--registro', conCliente,
        '--accion', ACCION_PLANTADA, '--margen', MARGEN, '--base', 'sin IVA', '--plazo-dias', '30', '--persona', 'laboratorio'))!;
      assert.equal(r2.codigo, 1, r2.salida);
      assert.ok(!r2.salida.includes(FECHA), `el detalle salió en pantalla: ${r2.salida}`);
      assert.ok(readFileSync(join(m.h.workspaces, A.agencia, A.espacio, 'errores.jsonl'), 'utf8').includes(FECHA), 'el detalle, con la fecha, en la carpeta del workspace');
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

test('un testigo que también está en lo que queda de la tabla (su persona, la de otro lote, una huella) no cuenta: el borrado se verifica', async () => {
  // Una huella hex de 64 caracteres puede traer un número de cinco cifras del lote, por azar: antes, eso daba «NO
  // verificado» en ~1 de cada 20 borrados con varios lotes. Aquí la coincidencia se planta en `--persona`, que queda en
  // la tabla como las huellas: la del propio lote («Nueva colección») y la de otro («Te lo apartamos 24 horas»).
  const m = mundo();
  try {
    await conInquilino(m);
    const carga = async (persona: string, ...args: string[]) => {
      const r = (await m.corre('anuncios-carga', '--inquilino', A.espacio, ...args, '--accion', ACCION_PLANTADA, '--ausente-es-cero', '--plazo-dias', '30', '--persona', persona))!;
      assert.equal(r.codigo, 0, r.salida);
      return loteDe(r.salida);
    };
    const titulos = await carga('Nueva colección', '--tipo', 'componentes', '--insights', m.f.titulos, '--dimension', 'title_asset');
    await carga('Te lo apartamos 24 horas', '--tipo', 'conciliacion', '--insights', m.f.insights, '--registro', m.f.registro, '--margen', MARGEN, '--base', 'sin IVA');
    const r = (await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', titulos, '--motivo', 'peticion', '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena'))!;
    assert.equal(r.codigo, 0, r.salida);
    assert.match(r.salida, /^Borrado con constancia: .* 0 hallados;/);
  } finally { m.limpia(); }
});

test('un lote sin testigos propios (el mismo export cargado dos veces) no se da por verificado: «NO verificable»', async () => {
  const m = mundo();
  try {
    await conInquilino(m);
    const carga = async () => loteDe((await m.corre('anuncios-carga', '--inquilino', A.espacio, '--tipo', 'componentes', '--insights', m.f.titulos, '--dimension', 'title_asset',
      '--accion', ACCION_PLANTADA, '--ausente-es-cero', '--plazo-dias', '30', '--persona', 'laboratorio'))!.salida);
    const uno = await carga();
    await carga();
    const r = (await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', uno, '--motivo', 'peticion', '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena'))!;
    assert.equal(r.codigo, 1, r.salida);
    assert.match(r.salida, /^Vaciado con constancia, pero NO verificable: .* 0 testigos buscados/);
  } finally { m.limpia(); }
});

test('un error antes de saber el workspace (un registro de inquilino roto) no imprime su texto: va su código, y el detalle a GROWTH_NOVA_HOME', async () => {
  const m = mundo();
  try {
    await conInquilino(m);
    writeFileSync(join(m.h.inquilinos, 'roto.json'), `{"id": "ws-roto", "nombre": “${CANARIO} Cafetería”}`); // comillas tipográficas: JSON inválido
    const r = (await m.corre('anuncios-verifica', '--inquilino', A.espacio, '--entrega', 'x'))!;
    assert.equal(r.codigo, 1);
    assert.ok(!r.salida.includes(CANARIO), `el texto del registro salió en pantalla: ${r.salida}`);
    const traza = /falló · t25-[a-z]{3}-\d{3} · traza ([0-9a-f]{32})/.exec(r.salida)?.[1];
    assert.ok(traza, r.salida);
    const linea = readFileSync(join(m.h.raiz, 'errores.jsonl'), 'utf8').split('\n').find((l) => l.includes(traza));
    assert.match(linea ?? '', /"detalle":".*not valid JSON/, 'el detalle, con su traza, en GROWTH_NOVA_HOME');
    rmSync(join(m.h.inquilinos, 'roto.json'));
    assert.match((await m.corre('anuncios-verifica', '--inquilino', 'ws-no-existe', '--entrega', 'x'))!.salida, /inquilino sin registrar: ws-no-existe/, 'un inquilino que no existe sí se nombra');
  } finally { m.limpia(); }
});
