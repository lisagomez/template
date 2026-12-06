/**
 * Los componentes del anuncio con el kernel: la consulta revisada contra el glosario de Meta, la lectura de la respuesta
 * de Insights (un hueco no es cero), la recuperación de la verdad plantada con reparto al azar y la trampa de la
 * correlación con el reparto de Meta (la contraprueba de la recuperación: la misma comprobación cae).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADVERTENCIA_CORRELACIONAL, analizaComponentes, consultaDeComponente, estimaGrupos, leeComponentes, leeVentasMeta, type AnalisisDeComponentes } from '../dist/index.js';
import { ACCION_PLANTADA, TITULOS_PLANTADOS, conversionEsperada, respuestaDeTitulos, type Entrega } from '../dist/sinteticos/index.js';

const SEMILLAS = [7, 8, 9];
const MEJOR = TITULOS_PLANTADOS.reduce((a, b) => (b.efecto > a.efecto ? b : a)).id;
const analiza = (entrega: Entrega, semilla: number): AnalisisDeComponentes =>
  analizaComponentes(leeComponentes(respuestaDeTitulos({ semilla, entrega }), 'title_asset', ACCION_PLANTADA, { ausenteEsCero: true }), { dimension: 'title_asset', accion: ACCION_PLANTADA, semilla: 3 });
const ganador = (a: AnalisisDeComponentes) => a.componentes.reduce((x, y) => ((y.probMejor ?? -1) > (x.probMejor ?? -1) ? y : x)).componente;

/** ¿Recupera la verdad? El mejor plantado arriba en cada semilla y los rangos del 90 % cubren la conversión real. */
function recupera(entrega: Entrega): string[] {
  const fallos: string[] = [];
  let cubiertos = 0, total = 0;
  for (const semilla of SEMILLAS) {
    const a = analiza(entrega, semilla);
    if (ganador(a) !== MEJOR) fallos.push(`semilla ${semilla}: arriba quedó ${a.componentes.find((c) => c.componente === ganador(a))?.etiqueta}, no el mejor plantado`);
    for (const c of a.componentes) {
      const verdad = conversionEsperada(TITULOS_PLANTADOS.find((t) => t.id === c.componente)!, entrega) * 1000;
      const r = c.conversionesPorMilImpresiones!;
      total += 1;
      if (r[0] <= verdad && verdad <= r[2]) cubiertos += 1;
    }
  }
  if (cubiertos < total - 1) fallos.push(`los rangos del 90 % cubren ${cubiertos} de ${total}`);
  return fallos;
}

test('consulta: la de un componente pasa la revisión del glosario; un desglose fuera del catálogo no se arma', () => {
  const c = consultaDeComponente('title_asset');
  assert.equal(c.parametros.breakdowns, 'title_asset');
  assert.equal(c.parametros.fields, 'ad_id,ad_name,date_start,date_stop,impressions,clicks,spend,actions,action_values');
  assert.throws(() => consultaDeComponente('headline_asset'), /catálogo/);
});

test('lectura: suma por componente sin tomar huecos como cero; una fila sin el desglose no se adivina', () => {
  const r = respuestaDeTitulos({ semilla: 7, entrega: 'al-azar' });
  const filas = leeComponentes(r, 'title_asset', ACCION_PLANTADA, { ausenteEsCero: true });
  assert.equal(filas.length, r.data.length);
  const id = TITULOS_PLANTADOS[0]!.id;
  const directo = r.data.filter((f) => (f.title_asset as { id: string }).id === id).reduce((s, f) => s + Number(f.impressions), 0);
  assert.equal(filas.filter((f) => f.componente === id).reduce((s, f) => s + f.impressions!, 0), directo);
  // Sin «ausente es cero», el día sin compras queda como hueco y el componente no se mide.
  const conHueco = { data: r.data.map((f, i) => (i === 0 ? { ...f, actions: undefined, action_values: undefined } : f)) };
  const a = analizaComponentes(leeComponentes(conHueco, 'title_asset', ACCION_PLANTADA), { dimension: 'title_asset', accion: ACCION_PLANTADA, semilla: 3 });
  const tocado = a.componentes.find((c) => c.componente === (r.data[0]!.title_asset as { id: string }).id)!;
  assert.equal(tocado.estado, 'no_medido');
  assert.match(tocado.motivo ?? '', /hueco no se toma como cero/);
  assert.throws(() => leeComponentes({ data: [{ impressions: '10' }] }, 'title_asset', ACCION_PLANTADA), /no trae el desglose title_asset/);
});

test('con reparto al azar (un experimento) recupera la verdad plantada: el mejor arriba y los rangos la cubren', () => {
  assert.deepEqual(recupera('al-azar'), []);
});

test('contraprueba: con el reparto de Meta la misma comprobación cae, y cada análisis lo advierte', () => {
  const fallos = recupera('de-meta');
  assert.ok(fallos.some((f) => f.includes('no el mejor plantado')), `la trampa no apareció: ${fallos.join('; ')}`);
  for (const semilla of SEMILLAS) assert.equal(analiza('de-meta', semilla).advertencia, ADVERTENCIA_CORRELACIONAL);
});

test('CLI: arma la consulta sin llamar a Meta y analiza una respuesta guardada', () => {
  const cli = fileURLToPath(new URL('../dist/creativos/cli.js', import.meta.url));
  const consulta = spawnSync(process.execPath, [cli, 'consulta', '--dimension', 'body_asset'], { encoding: 'utf8' });
  assert.equal(consulta.status, 0, consulta.stderr);
  assert.match(consulta.stdout, /breakdowns=body_asset/);
  const dir = mkdtempSync(join(tmpdir(), 'creativos-'));
  writeFileSync(join(dir, 'respuesta.json'), JSON.stringify(respuestaDeTitulos({ semilla: 7, entrega: 'al-azar' })));
  const salida = join(dir, 'analisis.json');
  const analisis = spawnSync(process.execPath, [cli, 'analiza', '--entrada', join(dir, 'respuesta.json'), '--dimension', 'title_asset', '--accion', ACCION_PLANTADA, '--ausente-es-cero', '--salida', salida], { encoding: 'utf8' });
  assert.equal(analisis.status, 0, analisis.stderr);
  const escrito = JSON.parse(readFileSync(salida, 'utf8')) as { rows: { componente: string; p_mejor_pct: number }[]; meta: { label: string; value: string }[] };
  assert.equal(escrito.rows.length, TITULOS_PLANTADOS.length);
  assert.ok(escrito.meta.some((m) => m.label === 'Advertencia' && m.value === ADVERTENCIA_CORRELACIONAL));
});

test('agrupar las filas es lineal: 60,000 filas de un solo grupo o de un solo día tardan menos de 1 s (PRP-024, fase 7)', () => {
  // Copiar la lista del grupo en cada fila era cuadrático: 40 de los 65 ms del análisis con 13,500 filas, y 20 s con 60,000
  // en un grupo (medido el 2026-12-06). Agregando tarda milisegundos; el segundo de margen absorbe una máquina lenta.
  const N = 60_000;
  const filas = Array.from({ length: N }, () => ({ componente: 'unico', etiqueta: 'unico', fecha: null, impressions: 1000, clicks: 10, spend: 1, conversiones: 1, valor: 1 }));
  let t = performance.now();
  const g = estimaGrupos(filas, { semilla: 1, muestras: 50 });
  assert.equal(g.componentes[0]!.impresiones, 1000 * N);
  assert.ok(performance.now() - t < 1000, `agrupar ${N} filas de un componente tardó ${Math.round(performance.now() - t)} ms`);
  const dia = { date_start: '2026-11-02', date_stop: '2026-11-02', spend: '1.00' };
  t = performance.now();
  const v = leeVentasMeta({ data: Array.from({ length: N }, () => dia) }, ACCION_PLANTADA, { ausenteEsCero: true });
  assert.equal(v.dias.length, 1);
  assert.ok(performance.now() - t < 1000, `agrupar ${N} filas de un día tardó ${Math.round(performance.now() - t)} ms`);
});
