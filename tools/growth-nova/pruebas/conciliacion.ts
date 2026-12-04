/**
 * Lo que Meta se atribuye frente a las ventas registradas: la lectura (sin mezclar configuraciones de atribución, un hueco no
 * es cero), el cuadre semana por semana, la alarma cuando Meta cuenta de más (y su contraprueba), el ROAS de equilibrio con
 * valores cerrados, los cuatro veredictos con verdad plantada, la cobertura del ROAS y el límite: cuadrar no ve la
 * incrementalidad.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITAS_CONCILIACION, concilia, consultaDeVentasMeta, leeRegistro, leeVentasMeta, lunesDe, rentabilidad, roasDeEquilibrio, type Conciliacion } from '../dist/index.js';
import { ACCION_PLANTADA, ventasPlantadas } from '../dist/sinteticos/index.js';

type Mundo = Parameters<typeof ventasPlantadas>[0];
const cuadra = (o: Mundo, margen?: number): Conciliacion => {
  const m = ventasPlantadas(o);
  return concilia(leeVentasMeta(m.insights, ACCION_PLANTADA, { ausenteEsCero: true }), leeRegistro(m.registro), { margen, semilla: 3 });
};

test('consulta: gasto, compras y valor por conjunto y día, con su configuración de atribución, y nada de token', () => {
  const [c, ...resto] = consultaDeVentasMeta();
  assert.equal(resto.length, 0);
  assert.equal(c!.parametros.level, 'adset');
  assert.equal(c!.parametros.time_increment, 1);
  assert.ok(c!.parametros.fields.split(',').includes('attribution_setting'));
  assert.ok(!JSON.stringify(consultaDeVentasMeta()).includes('token'));
  assert.ok(Object.values(CITAS_CONCILIACION).every((x) => /^https:\/\/developers\.facebook\.com\//.test(x.url)));
});

test('lectura: suma los conjuntos por día; no mezcla configuraciones de atribución; el registro se valida; un hueco no es cero', () => {
  const m = ventasPlantadas({ semilla: 7 });
  const meta = leeVentasMeta(m.insights, ACCION_PLANTADA, { ausenteEsCero: true });
  assert.equal(meta.dias.length, 28);
  const directo = m.insights.data.reduce((a, f) => a + Number(f.spend), 0);
  assert.ok(Math.abs(meta.dias.reduce((a, d) => a + d.gasto, 0) - directo) < 1e-6);
  const mezcla = { data: m.insights.data.map((f, i) => ({ ...f, attribution_setting: i % 2 ? 'A' : 'B' })) };
  assert.throws(() => leeVentasMeta(mezcla, ACCION_PLANTADA), /mezcla configuraciones de atribución/);
  assert.throws(() => leeVentasMeta({ data: [{ ...m.insights.data[0], date_stop: '2026-11-30' }] }, ACCION_PLANTADA), /time_increment=1/);
  assert.throws(() => leeRegistro({ ...m.registro, ventas: [{ fecha: '2/11/2026', total: 10 }] }), /no es válido/);
  assert.throws(() => leeRegistro({ ...m.registro, ventas: [{ fecha: '2026-12-25', total: 10 }] }), /fuera del periodo/);
  assert.equal(leeRegistro({ desde: '2026-11-02', hasta: '2026-11-02', ventas: [{ fecha: '2026-11-02', total: 10 }] }).ventas[0]!.pedidos, 1);
  const conHueco = { data: m.insights.data.map((f, i) => (i === 0 ? { ...f, actions: undefined, action_values: undefined } : f)) };
  const sinCero = concilia(leeVentasMeta(conHueco, ACCION_PLANTADA), leeRegistro(m.registro));
  assert.equal(sinCero.semanas[0]!.comprasMeta, null);
  assert.ok(sinCero.avisos.some((a) => a.includes('sin medir')));
});

test('cuadre: lunes a domingo, cada semana suma lo suyo y el total es la suma de las semanas', () => {
  assert.equal(lunesDe('2026-11-08'), '2026-11-02');
  assert.equal(lunesDe('2026-11-09'), '2026-11-09');
  const m = ventasPlantadas({ semilla: 7 });
  const c = cuadra({ semilla: 7 });
  assert.deepEqual(c.semanas.map((s) => s.semana), ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23']);
  assert.ok(c.semanas.every((s) => s.dias === 7 && s.diasConMeta === 7));
  for (const k of ['gasto', 'comprasMeta', 'pedidos', 'ventas'] as const) assert.ok(Math.abs(c.semanas.reduce((a, s) => a + s[k]!, 0) - (c.total[k] as number)) < 1e-6, k);
  assert.equal(c.total.pedidos, m.registro.ventas.reduce((a, v) => a + v.pedidos, 0));
  assert.equal(c.total.comprasMeta, m.verdad.reduce((a, v) => a + v.atribuidas, 0));
  assert.ok(c.total.mer! >= c.total.roasMeta!);
});

test('cuando Meta cuenta compras de más, la alarma se prende; sin repetidas, no (contraprueba)', () => {
  const inflado = cuadra({ semilla: 7, duplicadas: 0.8, organicasPorDia: 0.3 });
  assert.ok(inflado.semanas.filter((s) => s.excede).length >= 3);
  assert.ok(inflado.avisos.some((a) => a.includes('cuenta de más')));
  for (const semilla of [7, 8, 9]) {
    const limpio = cuadra({ semilla, organicasPorDia: 0.3 });
    assert.ok(limpio.semanas.every((s) => !s.excede), `semilla ${semilla}`);
    assert.ok(!limpio.avisos.some((a) => a.includes('cuenta de más')));
  }
});

test('equilibrio con valores cerrados: 1 ÷ margen, la probabilidad de pasar y la contribución por cada mil', () => {
  assert.equal(roasDeEquilibrio(0.4), 2.5);
  assert.throws(() => roasDeEquilibrio(0), RangeError);
  assert.throws(() => roasDeEquilibrio(1.2), RangeError);
  assert.throws(() => roasDeEquilibrio(Number.NaN), RangeError);
  const l = rentabilidad([1, 2, 3, 4], 0.4);
  assert.equal(l.equilibrio, 2.5);
  assert.equal(l.probSobreEquilibrio, 0.5);
  assert.deepEqual(l.contribucionPorMil.map(Math.round), [-600, 200, 600]);
});

test('veredictos con verdad plantada: se paga según Meta, no según Meta, incierto, y no se paga ni con todas las ventas', () => {
  assert.equal(cuadra({ semilla: 7, comprasPorMil: 3 }, 0.6).veredicto!.tipo, 'se-paga-segun-meta');
  assert.equal(cuadra({ semilla: 7, comprasPorMil: 1 }, 0.4).veredicto!.tipo, 'no-se-paga-segun-meta');
  assert.equal(cuadra({ semilla: 7, comprasPorMil: 3 }, 0.4).veredicto!.tipo, 'incierto');
  const ruina = cuadra({ semilla: 7, comprasPorMil: 0.5, organicasPorDia: 0.2 }, 0.4);
  assert.equal(ruina.veredicto!.tipo, 'no-se-paga');
  assert.ok(ruina.total.mer! < 2.5);
  assert.equal(cuadra({ semilla: 7 }).veredicto, null);
});

test('el rango del ROAS de Meta cubre el ROAS plantado', () => {
  let cubre = 0;
  const semillas = [7, 8, 9, 10, 11, 12];
  for (const semilla of semillas) {
    const real = ventasPlantadas({ semilla }).roasReal;
    const [lo, , hi] = cuadra({ semilla }, 0.4).rentabilidad!.roas;
    if (lo <= real && real <= hi) cubre += 1;
  }
  assert.ok(cubre >= semillas.length - 1, `cubre ${cubre} de ${semillas.length}`);
});

test('el límite: con 20 % o 90 % de incrementalidad plantada, el cuadre sale idéntico (cuadrar no mide causa)', () => {
  const poca = ventasPlantadas({ semilla: 7, incremental: 0.2 }), mucha = ventasPlantadas({ semilla: 7, incremental: 0.9 });
  assert.notDeepEqual(poca.verdad, mucha.verdad);
  assert.deepEqual(cuadra({ semilla: 7, incremental: 0.2 }, 0.4), cuadra({ semilla: 7, incremental: 0.9 }, 0.4));
  assert.ok(cuadra({ semilla: 7 }).alcance.includes('Atribución, no causa'));
});

test('CLI: arma la consulta sin llamar a Meta y cuadra un registro guardado', () => {
  const cli = fileURLToPath(new URL('../dist/creativos/cli.js', import.meta.url));
  const consulta = spawnSync(process.execPath, [cli, 'consulta-ventas'], { encoding: 'utf8' });
  assert.equal(consulta.status, 0, consulta.stderr);
  assert.match(consulta.stdout, /GET \/<AD_ACCOUNT_ID>\/insights/);
  const dir = mkdtempSync(join(tmpdir(), 'concilia-'));
  const m = ventasPlantadas({ semilla: 7 });
  writeFileSync(join(dir, 'meta.json'), JSON.stringify(m.insights));
  writeFileSync(join(dir, 'ventas.json'), JSON.stringify(m.registro));
  const salida = join(dir, 'semanas.json');
  const r = spawnSync(process.execPath, [cli, 'concilia', '--insights', join(dir, 'meta.json'), '--registro', join(dir, 'ventas.json'), '--accion', ACCION_PLANTADA, '--margen', '0.4', '--ausente-es-cero', '--salida', salida], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const escrito = JSON.parse(readFileSync(salida, 'utf8')) as { rows: { semana: string }[]; meta: { label: string }[] };
  assert.equal(escrito.rows.length, 4);
  assert.ok(escrito.meta.some((x) => x.label === 'Citas de Meta'));
  const malo = spawnSync(process.execPath, [cli, 'concilia', '--insights', join(dir, 'meta.json'), '--registro', join(dir, 'ventas.json'), '--accion', ACCION_PLANTADA, '--margen', 'cuarenta'], { encoding: 'utf8' });
  assert.equal(malo.status, 1);
  assert.match(malo.stderr, /margen de contribución/);
});
