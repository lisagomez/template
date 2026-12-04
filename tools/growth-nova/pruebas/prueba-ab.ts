/**
 * La prueba A/B de Meta con el kernel: las lecturas, la lectura de celdas e Insights (una fila sin celda no se adivina),
 * la recuperación de la verdad plantada con el público repartido al azar, la contraprueba con una prueba informal (la
 * misma comprobación cae), la prueba A/A (sin diferencia real, los rangos cubren el cero) y la evolución día por día.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CITAS_PRUEBA_AB, DIAS_MINIMOS_META, UMBRAL_META, analizaPruebaAB, consultaDePruebaAB, leePruebaAB, type AnalisisDePruebaAB } from '../dist/index.js';
import { ACCION_PLANTADA, CELDAS_PLANTADAS, cambioDeCostoPlantado, respuestaDePruebaAB, type Reparto } from '../dist/sinteticos/index.js';

const CONTROL = CELDAS_PLANTADAS.find((c) => c.esControl)!.celda;
const MEJOR = CELDAS_PLANTADAS.reduce((a, b) => (b.titulo.efecto > a.titulo.efecto ? b : a)).celda;
const analiza = (o: { semilla: number; reparto?: Reparto; efectos?: number[]; dias?: number }): AnalisisDePruebaAB =>
  analizaPruebaAB(leePruebaAB(respuestaDePruebaAB(o), ACCION_PLANTADA, { ausenteEsCero: true }), { accion: ACCION_PLANTADA, semilla: 3, control: CONTROL });

/** ¿Recupera la verdad? La mejor plantada arriba en cada semilla y los rangos del cambio frente al control cubren el real. */
function recupera(reparto: Reparto, semillas = [7, 8, 9], efectos?: number[]): { fallos: string[]; cubiertos: number; total: number } {
  const fallos: string[] = [];
  let cubiertos = 0, total = 0;
  for (const semilla of semillas) {
    const a = analiza({ semilla, reparto, efectos });
    if (!efectos && a.ganador?.celda !== MEJOR) fallos.push(`semilla ${semilla}: arriba quedó ${a.ganador?.etiqueta}, no la mejor plantada`);
    for (const c of a.celdas.filter((x) => !x.esControl)) {
      const verdad = cambioDeCostoPlantado(CELDAS_PLANTADAS.find((x) => x.celda === c.componente)!, reparto, efectos);
      total += 1;
      if (c.cambioCostoVsControl![0] <= verdad && verdad <= c.cambioCostoVsControl![2]) cubiertos += 1;
    }
  }
  if (cubiertos < total - 1) fallos.push(`los rangos del 90 % cubren ${cubiertos} de ${total}`);
  return { fallos, cubiertos, total };
}

test('consulta: las celdas con los campos del ejemplo de lectura de Meta, los Insights diarios y nada de token', () => {
  const [celdas, insights, ...resto] = consultaDePruebaAB();
  assert.equal(celdas!.get, '/<AD_STUDY_ID>/cells');
  assert.equal(celdas!.parametros.fields, 'name,treatment_percentage,campaigns,adsets,adaccounts');
  assert.equal((insights!.parametros as { time_increment: number }).time_increment, 1);
  assert.equal(resto.length, 2);
  assert.ok(consultaDePruebaAB().every((p) => !JSON.stringify(p).includes('token')));
});

test('las constantes salen de las citas de Meta: 65 % para ganar y 7 días como mínimo', () => {
  assert.match(CITAS_PRUEBA_AB.umbral.texto, new RegExp(`${UMBRAL_META * 100} percent`));
  assert.match(CITAS_PRUEBA_AB.duracion.texto, new RegExp(`at least ${DIAS_MINIMOS_META} days`));
  assert.ok(Object.values(CITAS_PRUEBA_AB).every((c) => /^https:\/\/(www|developers)\.facebook\.com\//.test(c.url)));
});

test('lectura: cada fila en su celda por conjunto; una fila sin celda o una celda vacía no se adivinan; un hueco no es cero', () => {
  const r = respuestaDePruebaAB({ semilla: 7 });
  const filas = leePruebaAB(r, ACCION_PLANTADA, { ausenteEsCero: true });
  assert.equal(filas.length, r.insights.data.length);
  const c = CELDAS_PLANTADAS[1]!;
  const directo = r.insights.data.filter((f) => f.adset_id === c.conjunto).reduce((s, f) => s + Number(f.impressions), 0);
  assert.equal(filas.filter((f) => f.componente === c.celda).reduce((s, f) => s + f.impressions!, 0), directo);
  const ajena = { ...r, insights: { data: [...r.insights.data, { ...r.insights.data[0]!, adset_id: '999' }] } };
  assert.throws(() => leePruebaAB(ajena, ACCION_PLANTADA), /cae en 0 celdas/);
  assert.throws(() => leePruebaAB({ ...r, celdas: { data: [{ id: '1', name: 'A' }, { id: '2', name: 'B' }] } }, ACCION_PLANTADA), /no trae conjuntos/);
  const conHueco = { ...r, insights: { data: r.insights.data.map((f, i) => (i === 0 ? { ...f, actions: undefined } : f)) } };
  const a = analizaPruebaAB(leePruebaAB(conHueco, ACCION_PLANTADA), { accion: ACCION_PLANTADA, semilla: 3, control: CONTROL });
  assert.equal(a.celdas.find((x) => x.componente === CONTROL)!.estado, 'no_medido');
  assert.ok(a.avisos.some((x) => /hueco no se toma como cero/.test(x)));
});

test('con el público repartido al azar recupera la verdad plantada: la mejor arriba y los rangos cubren el cambio real', () => {
  assert.deepEqual(recupera('al-azar').fallos, []);
});

test('contraprueba: en una prueba informal (sin reparto al azar) la misma comprobación cae', () => {
  const { fallos } = recupera('informal');
  assert.ok(fallos.some((f) => f.includes('no la mejor plantada')), `la trampa no apareció: ${fallos.join('; ')}`);
});

test('prueba A/A: sin diferencia real, los rangos del cambio frente al control cubren el cero casi siempre', () => {
  const { cubiertos, total } = recupera('al-azar', [7, 8, 9, 10, 11], [1, 1, 1]);
  assert.equal(total, 10);
  assert.ok(cubiertos >= 8, `cubren ${cubiertos} de ${total}`);
});

test('evolución: el último día es el análisis completo, el primero no decide y una prueba corta trae el aviso de Meta', () => {
  const a = analiza({ semilla: 7 });
  assert.equal(a.dias, 21);
  assert.equal(a.evolucion.length, 21 * CELDAS_PLANTADAS.length);
  for (const c of a.celdas) assert.equal(a.evolucion.find((p) => p.dia === 21 && p.celda === c.componente)!.probMejor, c.probMejor);
  assert.equal(a.evolucion.find((p) => p.dia === 1)!.decidido, false);
  assert.ok(a.diaDecisionKernel != null && a.diaDecisionKernel > 1);
  assert.equal(a.ganador!.reglaMeta, a.ganador!.probMejor >= UMBRAL_META);
  assert.ok(analiza({ semilla: 7, dias: 5 }).avisos.some((x) => x.includes(`al menos ${DIAS_MINIMOS_META}`)));
});

test('CLI: arma las lecturas sin llamar a Meta y analiza una prueba guardada', () => {
  const cli = fileURLToPath(new URL('../dist/creativos/cli.js', import.meta.url));
  const consulta = spawnSync(process.execPath, [cli, 'consulta-ab'], { encoding: 'utf8' });
  assert.equal(consulta.status, 0, consulta.stderr);
  assert.match(consulta.stdout, /GET \/<AD_STUDY_ID>\/cells/);
  const dir = mkdtempSync(join(tmpdir(), 'prueba-ab-'));
  writeFileSync(join(dir, 'prueba.json'), JSON.stringify(respuestaDePruebaAB({ semilla: 7 })));
  const [celdas, evolucion] = [join(dir, 'celdas.json'), join(dir, 'evolucion.json')];
  const r = spawnSync(process.execPath, [cli, 'analiza-ab', '--entrada', join(dir, 'prueba.json'), '--accion', ACCION_PLANTADA, '--control', CONTROL, '--ausente-es-cero', '--salida', celdas, '--evolucion', evolucion], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const escrito = JSON.parse(readFileSync(celdas, 'utf8')) as { rows: { es_control: boolean; porcentaje: number }[]; meta: { label: string }[] };
  assert.equal(escrito.rows.length, CELDAS_PLANTADAS.length);
  assert.deepEqual(escrito.rows.map((x) => x.porcentaje), CELDAS_PLANTADAS.map((c) => c.porcentaje));
  assert.ok(escrito.meta.some((m) => m.label === 'Alcance'));
  assert.equal((JSON.parse(readFileSync(evolucion, 'utf8')) as { rows: unknown[] }).rows.length, 21 * CELDAS_PLANTADAS.length);
});
