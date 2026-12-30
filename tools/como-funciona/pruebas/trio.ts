/** El trío entero en proceso, con un agente fijo: fases, clases y modelos, reintento con observaciones y escalada. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { agenteFijo, type PeticionAgente } from '../dist/index.js';
import { armaTrio, explica } from '../dist/index.js';
import { CITA_FALSA, TRABAJADOR, explicacion, hallazgos, modelo, porTipo, repoDeJuguete, temporal } from './_ayuda.ts';

const repo = repoDeJuguete();
const dormir = async () => {};

function trio(responde: (p: PeticionAgente, n: number) => unknown) {
  const agente = agenteFijo(responde);
  const t = armaTrio({ repo, raiz: temporal('cf-trio-'), agente, modelo, costea: () => 0.01, trabajador: TRABAJADOR, dormir });
  return { t, agente };
}

const PREGUNTA = '¿Cómo funciona el contador de visitas?';

test('explicar con dos ángulos: dos exploradores en el ligero, un explicador en el de razonamiento, lista', async () => {
  const { t, agente } = trio((p) => porTipo(p, {}));
  const inf = await explica(t, { pregunta: PREGUNTA, angulos: ['el conteo', 'el reinicio'] });
  assert.equal(inf.fase, 'lista', inf.rechazo ?? '');
  assert.deepEqual(inf.tareas.map((x) => `${x.tipo}:${x.estado}`), ['explorar:aprobada', 'explorar:aprobada', 'explicar:aprobada']);
  assert.deepEqual(agente.vistas.map((v) => v.modelo).sort(), ['modelo-ligero', 'modelo-ligero', 'modelo-razonamiento']);
  assert.ok(agente.vistas.every((v) => v.prompt.startsWith(TRABAJADOR)), 'cada encargo abre con trabajador.md');
  const alExplicador = agente.vistas.find((v) => v.modelo === 'modelo-razonamiento')!;
  assert.match(alExplicador.prompt, /reinicia no guarda nada/, 'los hallazgos aprobados llegan al explicador');
  assert.ok(inf.explicacion && readFileSync(inf.explicacion, 'utf8').includes('## Cómo funciona'));
  assert.equal(inf.gasto.llamadas, 3);
});

test('sin ángulos: solo el explicador (la pregunta simple de pstack)', async () => {
  const { t, agente } = trio((p) => porTipo(p, {}));
  const inf = await explica(t, { pregunta: PREGUNTA });
  assert.equal(inf.fase, 'lista');
  assert.deepEqual(inf.tareas.map((x) => x.tipo), ['explicar']);
  assert.match(agente.vistas[0]!.prompt, /ninguno: la pregunta es simple/);
});

test('criticar: dos críticos de niveles distintos, sin la opinión de nadie; con riesgo, los dos en gobernanza', async () => {
  const { t, agente } = trio((p) => porTipo(p, {}));
  const inf = await explica(t, { pregunta: PREGUNTA, angulos: ['el conteo'], modo: 'criticar' });
  assert.equal(inf.fase, 'lista');
  const criticos = agente.vistas.filter((v) => /Revisas la arquitectura/.test(v.prompt));
  assert.deepEqual(criticos.map((v) => v.modelo).sort(), ['modelo-capaz', 'modelo-razonamiento']);
  assert.ok(criticos.every((v) => v.prompt.includes('El contador suma visitas') && v.prompt.includes('src/contador.ts')), 'reciben el mapa y las rutas');

  const conRiesgo = trio((p) => porTipo(p, {}));
  await explica(conRiesgo.t, { pregunta: PREGUNTA, modo: 'criticar', riesgo: true });
  const r = conRiesgo.agente.vistas.filter((v) => /Revisas la arquitectura/.test(v.prompt)).map((v) => v.modelo);
  assert.deepEqual(r, ['modelo-razonamiento', 'modelo-razonamiento']);
});

test('una cita falsa se rechaza, vuelve con la observación y el segundo intento pasa', async () => {
  const { t, agente } = trio((p) => {
    const segundo = p.prompt.includes('Lo que el Supervisor rechazó');
    return porTipo(p, { explicar: segundo ? explicacion() : explicacion(CITA_FALSA) });
  });
  const inf = await explica(t, { pregunta: PREGUNTA });
  assert.equal(inf.fase, 'lista');
  assert.equal(inf.tareas[0]!.intentos, 2);
  assert.match(agente.vistas[1]!.prompt, /citas_existen: src\/contador\.ts:2: .*export function resta/);
});

test('siempre falsa: se escala al tope de intentos y la solicitud se rechaza diciendo por qué', async () => {
  const { t, agente } = trio((p) => porTipo(p, { explorar: hallazgos(CITA_FALSA) }));
  const inf = await explica(t, { pregunta: PREGUNTA, angulos: ['el conteo'], intentos_max: 2 });
  assert.equal(inf.fase, 'rechazada');
  assert.match(inf.rechazo ?? '', /ningún explorador pasó el Supervisor/);
  assert.equal(inf.tareas[0]!.estado, 'escalada');
  assert.equal(agente.vistas.length, 2);
});

test('una clase sin modelo no hereda nada: la tarea falla y se escala', async () => {
  const agente = agenteFijo((p) => porTipo(p, {}));
  const t = armaTrio({ repo, raiz: temporal('cf-trio-'), agente, modelo: () => { throw new Error('clase sin modelo'); }, costea: () => null, trabajador: TRABAJADOR, dormir });
  const inf = await explica(t, { pregunta: PREGUNTA });
  assert.equal(inf.tareas[0]!.estado, 'escalada');
  assert.match(inf.tareas[0]!.motivo ?? '', /clase sin modelo/);
  assert.equal(agente.vistas.length, 0);
});

test('entrada inválida o con más de cuatro ángulos: rechazo sin llamar a nadie', async () => {
  const { t, agente } = trio((p) => porTipo(p, {}));
  assert.equal((await explica(t, { pregunta: 'x' })).fase, 'rechazada');
  assert.equal((await explica(t, { pregunta: PREGUNTA, angulos: ['a1a', 'b2b', 'c3c', 'd4d', 'e5e'] })).fase, 'rechazada');
  assert.equal((await explica(t, { pregunta: PREGUNTA, opinion: 'creo que está mal' })).fase, 'rechazada', 'no hay dónde poner un ancla');
  assert.equal(agente.vistas.length, 0);
});

test('«todavía no» no rechaza: con una tarea en vuelo, la fase sigue y se puede volver a llamar', async () => {
  const { departamentoComoFunciona } = await import('../dist/index.js');
  const fila = { task_id: 'cf-explorar-abc-1', inquilino: 'laboratorio', solicitud_id: 's', departamento: 'como-funciona', estado: 'en_ejecucion', intentos: 1, tarea: {}, resultado: null, veredicto: null, huella: null, motivo: null };
  const d = departamentoComoFunciona({ volumen: temporal(), lee: async () => fila as never });
  const s = { id: 's', inquilino: 'laboratorio', departamento: 'como-funciona', fase: 'explorando', pregunta: null, vista_previa: null, datos: { entrada: { pregunta: PREGUNTA, angulos: ['el conteo'] } }, tareas: ['cf-explorar-abc-1'], rechazo: null };
  const paso = await d.avanza(s, {});
  assert.equal(paso.tipo, 'pregunta');
  assert.equal((paso as { fase: string }).fase, 'explorando');
});

test('el esquema del literal prohíbe juntar líneas', async () => {
  const { esquemaCita } = await import('../dist/index.js');
  assert.ok(esquemaCita.safeParse({ archivo: 'a.ts', linea: 1, literal: 'una sola línea, bien' }).success);
  assert.ok(!esquemaCita.safeParse({ archivo: 'a.ts', linea: 1, literal: 'dos líneas\npegadas aquí' }).success);
});

test('una cita con el texto exacto y la línea corrida se corrige en el motor y pasa al primer intento', async () => {
  const corrida = { archivo: 'src/contador.ts', linea: 6, literal: 'export function cuenta(' };
  const { t, agente } = trio((p) => porTipo(p, { explicar: explicacion(corrida) }));
  const inf = await explica(t, { pregunta: PREGUNTA });
  assert.equal(inf.fase, 'lista');
  assert.equal(inf.tareas[0]!.intentos, 1);
  const escrita = JSON.parse(readFileSync(inf.tareas[0]!.archivos.find((a) => a.endsWith('afirmaciones.json'))!, 'utf8'));
  assert.equal(escrita.afirmaciones[0].citas[0].linea, 2);
  assert.equal(agente.vistas.length, 1);
});

test('una cita parafraseada no se corrige: el Supervisor la rechaza igual', async () => {
  const { t } = trio((p) => porTipo(p, { explicar: explicacion(CITA_FALSA) }));
  const inf = await explica(t, { pregunta: PREGUNTA, intentos_max: 1 });
  assert.equal(inf.tareas[0]!.estado, 'escalada');
});
