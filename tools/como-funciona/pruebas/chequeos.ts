/** Los chequeos del Supervisor, uno a uno: el paquete bueno pasa, y cada siembra cae en el suyo. */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { listaArchivos, type ContextoChequeo } from '../../trio/dist/index.js';
import { compruebaCita, creaChequeos } from '../dist/index.js';
import { CITA_BUENA, CITA_FALSA, critica, escribe, explicacion, hallazgos, repoDeJuguete, temporal } from './_ayuda.ts';

const repo = repoDeJuguete();
const ch = creaChequeos();

function paquete(taskId: string, archivos: Record<string, unknown>): ContextoChequeo {
  const raiz = temporal('cf-paquete-');
  for (const [a, v] of Object.entries(archivos)) escribe(raiz, a, typeof v === 'string' ? v : JSON.stringify(v));
  return { raiz, inquilino: 'laboratorio', taskId, departamento: 'como-funciona', archivos: listaArchivos(raiz), referencia: { repo } };
}

const explicar = (dato = explicacion()) => {
  const { markdown, ...resto } = dato;
  return { 'explicacion.md': markdown, 'afirmaciones.json': resto };
};

async function reglas(ctx: ContextoChequeo) {
  const salida: Record<string, number> = {};
  for (const [n, c] of Object.entries(ch)) {
    const r = await c(ctx);
    salida[n] = r.noEjecutable ? -1 : r.hallazgos.length;
  }
  return salida;
}
const limpio = { solo_lo_suyo: 0, forma: 0, citas_existen: 0, etiquetas_honestas: 0, sin_secretos: 0 };

test('los tres tipos, bien hechos, pasan todo', async () => {
  assert.deepEqual(await reglas(paquete('cf-explorar-abc-1', { 'hallazgos.json': hallazgos() })), limpio);
  assert.deepEqual(await reglas(paquete('cf-explicar-abc-1', explicar())), limpio);
  assert.deepEqual(await reglas(paquete('cf-criticar-abc-1', { 'critica.json': critica() })), limpio);
});

test('siembra: una cita que el código no dice cae en citas_existen, y nada más', async () => {
  assert.deepEqual(await reglas(paquete('cf-explorar-abc-1', { 'hallazgos.json': hallazgos(CITA_FALSA) })), { ...limpio, citas_existen: 1 });
  assert.deepEqual(await reglas(paquete('cf-criticar-abc-1', { 'critica.json': critica(CITA_FALSA) })), { ...limpio, citas_existen: 1 });
});

test('compruebaCita: holgura de dos líneas, y dice dónde está el literal si está en otra', () => {
  assert.equal(compruebaCita(repo, CITA_BUENA), null);
  assert.equal(compruebaCita(repo, { ...CITA_BUENA, linea: 4 }), null);
  assert.match(compruebaCita(repo, { ...CITA_BUENA, linea: 6, literal: 'El contador de visitas' })!, /está en la línea 1/);
  assert.match(compruebaCita(repo, CITA_FALSA)!, /no dice .* en ninguna línea/);
  assert.match(compruebaCita(repo, { ...CITA_BUENA, linea: 99 })!, /el archivo tiene 7 líneas/);
  assert.match(compruebaCita(repo, { ...CITA_BUENA, archivo: 'src/no-existe.ts' })!, /no existe/);
  const pegadas = { ...CITA_BUENA, literal: 'export function cuenta(visitas: number[]): number { return visitas.reduce' };
  assert.match(compruebaCita(repo, pegadas)!, /junta varias líneas \(empieza en la 2\); cita un trozo de una sola línea/);
});

test('siembra: las rutas que no se leen ni se citan', () => {
  assert.match(compruebaCita(repo, { archivo: '.env.local', linea: 1, literal: 'NO_SE_LEE=1' })!, /ruta que no se lee/);
  assert.match(compruebaCita(repo, { archivo: 'src/../.env.local', linea: 1, literal: 'NO_SE_LEE=1' })!, /fuera del repo/);
  assert.match(compruebaCita(repo, { archivo: '/etc/hostname', linea: 1, literal: 'cualquier cosa' })!, /fuera del repo/);
  assert.match(compruebaCita(repo, { archivo: '.claude/worktrees/otra/x.ts', linea: 1, literal: 'cualquier cosa' })!, /ruta que no se lee/);
});

test('siembra: un archivo de más o uno que falta cae en solo_lo_suyo', async () => {
  assert.equal((await reglas(paquete('cf-explorar-abc-1', { 'hallazgos.json': hallazgos(), 'notas.txt': 'x' }))).solo_lo_suyo, 1);
  const sinMd = paquete('cf-explicar-abc-1', { 'afirmaciones.json': explicar()['afirmaciones.json'] });
  const r = await reglas(sinMd);
  assert.equal(r.solo_lo_suyo, 1);
  assert.equal(r.forma, 1);
  assert.equal(r.citas_existen, -1, 'sin artefacto válido, citas_existen no se lee como pasado');
});

test('siembra: forma rota y secciones que faltan caen en forma', async () => {
  assert.equal((await reglas(paquete('cf-explorar-abc-1', { 'hallazgos.json': { angulo: 'x' } }))).forma, 1);
  const sinComo = explicacion();
  sinComo.markdown = '## Resumen\n\nAlgo.\n';
  assert.equal((await reglas(paquete('cf-explicar-abc-1', explicar(sinComo)))).forma, 1);
  const corta = hallazgos({ ...CITA_BUENA, literal: 'export' });
  assert.equal((await reglas(paquete('cf-explorar-abc-1', { 'hallazgos.json': corta }))).forma, 1, 'un literal de menos de 8 caracteres no prueba nada');
});

test('siembra: «medido» sin cita y una crítica «sana» con hallazgos caen en etiquetas_honestas', async () => {
  const h = hallazgos();
  h.afirmaciones[0]!.citas = [];
  assert.equal((await reglas(paquete('cf-explorar-abc-1', { 'hallazgos.json': h }))).etiquetas_honestas, 1);
  assert.equal((await reglas(paquete('cf-criticar-abc-1', { 'critica.json': { ...critica(), sano: true } }))).etiquetas_honestas, 1);
});

test('siembra: algo con forma de credencial cae en sin_secretos, y el hallazgo no lo repite', async () => {
  const ctx = paquete('cf-explorar-abc-1', { 'hallazgos.json': hallazgos() });
  const llave = `sk-${'a1B2'.repeat(10)}`;
  writeFileSync(join(ctx.raiz, 'hallazgos.json'), JSON.stringify({ ...hallazgos(), preguntas_abiertas: [`la llave es ${llave}`] }));
  const r = await ch.sin_secretos(ctx);
  assert.equal(r.hallazgos.length, 1);
  assert.ok(!JSON.stringify(r).includes(llave.slice(4)), 'el veredicto no lleva el valor');
});

test('una tarea sin tipo conocido escala a una persona', async () => {
  const r = await ch.forma(paquete('otra-cosa-1', {}));
  assert.equal(r.hallazgos[0]?.escalar, true);
});
