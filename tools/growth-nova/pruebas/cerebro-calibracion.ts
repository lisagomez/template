/**
 * PRP-025, fase 3: la calibración del cerebro contra la verdad plantada.
 *  - la evidencia trae n, semilla, tamaños, método y la curva de cada tipo con umbral, en toda la rejilla, y se midió
 *    con el método del catálogo: su ventana y sus semanas por lado (S27 y S28 del revisor de la fase 8);
 *  - se reproduce: las primeras réplicas, corridas otra vez, dan la misma huella;
 *  - contraprueba: con los umbrales en cero, la tasa dañina sube, en cada tipo;
 *  - más umbral, nunca más propuestas (la curva es monótona);
 *  - un umbral que fije el catálogo es un punto medido de la rejilla: ninguno se pone a ojo.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { cargaCatalogo, TIPOS_DE_PROPUESTA } from '../dist/cerebro/index.js';
import { huella } from '../dist/comun/huella.js';
import { calibraCerebro, curvas, observaReplica, punto, REJILLA, semillaDeReplica, TAMANOS_CALIBRACION, type CurvaDeTipo } from '../dist/laboratorio/calibracion-cerebro.js';

const EVIDENCIA = JSON.parse(readFileSync(new URL('../evidencia/calibracion-cerebro.json', import.meta.url), 'utf8')) as {
  n: number; semilla: number; muestras: number; tamanos: unknown; rejilla: unknown; metodo: Record<string, string>;
  reproducible: { replicas: number; huella: string; huellaCurvas: string }; tipos: CurvaDeTipo[];
  contraprueba: { tipo: string; cero: CurvaDeTipo['curva'][number]; prototipo: CurvaDeTipo['curva'][number] }[];
};
const CAT = cargaCatalogo();
const CON_UMBRAL = ['lanzar_prueba_ab', 'mejorar_asistencia', 'mover_presupuesto', 'pausar_anuncio', 'renovar_anuncio'];
const tamanoDeRejilla = (c: CurvaDeTipo) => Object.keys(c.curva[0]!.umbral).map((k) => (REJILLA as Record<string, readonly number[]>)[k === 'frecuencia' ? 'frecuencia' : k === 'diferencia' ? 'diferencia' : 'prob']!.length).reduce((a, b) => a * b, 1);

test('la evidencia trae n, semilla, tamaños, método y la curva de cada tipo con umbral, en toda la rejilla', () => {
  assert.ok(EVIDENCIA.n >= 1000, `n = ${EVIDENCIA.n}`);
  assert.equal(typeof EVIDENCIA.semilla, 'number');
  assert.equal(EVIDENCIA.muestras, 4000);
  assert.deepEqual(EVIDENCIA.tamanos, TAMANOS_CALIBRACION);
  // Los umbrales valen con el método con que se midieron: otra ventana u otras semanas por lado en el catálogo es otra calibración.
  assert.equal(TAMANOS_CALIBRACION.ventanaSemanas, CAT.metodo.ventanaSemanas, 'el catálogo y la calibración no usan la misma ventana');
  assert.equal(TAMANOS_CALIBRACION.semanasPorLado, CAT.metodo.semanasPorLado, 'el catálogo y la calibración no usan las mismas semanas por lado');
  assert.deepEqual(EVIDENCIA.rejilla, REJILLA);
  for (const k of ['replicas', 'medida', 'propuesta', 'tasas', 'banda', 'cero']) assert.ok(EVIDENCIA.metodo[k]?.length, `sin método: ${k}`);
  assert.deepEqual(EVIDENCIA.tipos.map((c) => c.tipo).sort(), CON_UMBRAL);
  for (const c of EVIDENCIA.tipos) {
    assert.equal(c.curva.length, tamanoDeRejilla(c), `${c.tipo}: la curva no cubre la rejilla`);
    assert.ok(c.casos > 0 && c.oportunidades > 0, `${c.tipo}: sin casos u oportunidades`);
    assert.deepEqual(Object.keys(c.curva[0]!.umbral).sort(), Object.keys(CAT.tipos[c.tipo].umbrales).sort(), `${c.tipo}: barre otros umbrales que los del catálogo`);
    for (const p of c.curva) {
      assert.ok(p.daninas <= p.propuestas && p.utiles <= c.oportunidades);
      for (const t of [p.tasaDanina, p.tasaUtil]) if (t) assert.ok(t.banda[0] <= t.media && t.media <= t.banda[1], `${c.tipo}: la banda no contiene la tasa`);
    }
  }
});

test('la evidencia se reproduce: las primeras réplicas, corridas otra vez, dan la misma huella y las mismas curvas', () => {
  const { replicas, huella: esperada, huellaCurvas } = EVIDENCIA.reproducible;
  const obs = Array.from({ length: replicas }, (_, r) => observaReplica(semillaDeReplica(EVIDENCIA.semilla, r)));
  assert.equal(huella(obs), esperada, 'la medida no se reproduce');
  assert.equal(huella(curvas(obs)), huellaCurvas, 'el barrido no se reproduce');
  assert.notEqual(huella(Array.from({ length: replicas }, (_, r) => observaReplica(semillaDeReplica(EVIDENCIA.semilla + 1, r)))), esperada, 'otra semilla da la misma huella: la prueba no distingue');
});

test('contraprueba: con los umbrales en cero, la tasa dañina sube en cada tipo', () => {
  assert.deepEqual(EVIDENCIA.contraprueba.map((x) => x.tipo).sort(), CON_UMBRAL);
  for (const { tipo, cero, prototipo } of EVIDENCIA.contraprueba) {
    assert.ok(cero.tasaDanina && prototipo.tasaDanina, `${tipo}: sin tasa`);
    assert.ok(cero.tasaDanina.media > prototipo.tasaDanina.media, `${tipo}: en cero ${cero.tasaDanina.media}, con los del prototipo ${prototipo.tasaDanina.media}`);
    assert.ok(cero.propuestas >= prototipo.propuestas, `${tipo}: el cero propone menos`);
  }
});

test('más umbral, nunca más propuestas, y cada banda contiene su tasa (corrida chica, en vivo)', () => {
  const r = calibraCerebro({ n: 12, semilla: 99 });
  for (const c of r.tipos) {
    const claves = Object.keys(c.curva[0]!.umbral);
    for (const p of c.curva) for (const k of claves) {
      const mayores = c.curva.filter((q) => claves.every((j) => (j === k ? q.umbral[j]! > p.umbral[j]! : q.umbral[j] === p.umbral[j])));
      for (const q of mayores) assert.ok(q.propuestas <= p.propuestas, `${c.tipo}: ${JSON.stringify(q.umbral)} propone más que ${JSON.stringify(p.umbral)}`);
    }
    for (const p of c.curva) for (const t of [p.tasaDanina, p.tasaUtil]) if (t) assert.ok(t.banda[0] <= t.media && t.media <= t.banda[1], `${c.tipo}: la banda no contiene la tasa`);
  }
  assert.equal(huella(calibraCerebro({ n: 12, semilla: 99 })), huella(r), 'misma semilla, otra calibración');
});

test('un umbral que fije el catálogo es un punto medido de la rejilla: ninguno se pone a ojo', () => {
  for (const t of TIPOS_DE_PROPUESTA) {
    const fijados = Object.entries(CAT.tipos[t].umbrales as Record<string, number | null>).filter(([, v]) => v != null);
    if (!fijados.length) continue;
    const c = EVIDENCIA.tipos.find((x) => x.tipo === t);
    assert.ok(c, `${t} tiene umbral sin curva medida`);
    assert.doesNotThrow(() => punto(c, Object.fromEntries(fijados as [string, number][])), `${t}: ${JSON.stringify(fijados)} no es un punto medido`);
  }
  // Contraprueba: un valor fuera de la rejilla no es un punto medido.
  assert.throws(() => punto(EVIDENCIA.tipos.find((x) => x.tipo === 'pausar_anuncio')!, { probMejor: 0.93 }), /no hay punto/);
});

test('cada umbral fijado cumple el criterio del catálogo en la evidencia, y un tipo sin umbral es porque ninguno lo cumple', () => {
  const tope = CAT.criterio.topeDeDaninas;
  const valido = (k: string, v: number) => (k === 'frecuencia' ? v > 1 : v > 0 && v < 1);
  for (const c of EVIDENCIA.tipos) {
    const umbrales = CAT.tipos[c.tipo].umbrales as Record<string, number | null>;
    const cumplen = c.curva.filter((p) => Object.entries(p.umbral).every(([k, v]) => valido(k, v)) && p.tasaDanina && p.tasaDanina.banda[1] <= tope);
    if (Object.values(umbrales).some((v) => v == null)) {
      assert.deepEqual(cumplen, [], `${c.tipo} queda sin umbral y un punto de su rejilla cumple el criterio`);
      continue;
    }
    const fijado = punto(c, umbrales as Record<string, number>);
    assert.ok(fijado.tasaDanina && fijado.tasaDanina.banda[1] <= tope, `${c.tipo}: su umbral da dañinas hasta ${fijado.tasaDanina?.banda[1]}`);
    // El criterio también pide el que más acierta: ningún punto que cumpla acierta más.
    const mejor = Math.max(...cumplen.map((p) => p.tasaUtil!.media));
    assert.equal(fijado.tasaUtil!.media, mejor, `${c.tipo}: hay un umbral que cumple y acierta más`);
  }
  // Contraprueba: el del prototipo para renovar (3.5 vistas, 90 %) no cumple.
  const renovar = EVIDENCIA.tipos.find((x) => x.tipo === 'renovar_anuncio')!;
  assert.ok(punto(renovar, { frecuencia: 3.5, probCaida: 0.9 }).tasaDanina!.banda[1] > tope);
});
