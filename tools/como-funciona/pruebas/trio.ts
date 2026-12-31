/**
 * El trío entero en proceso, con un agente fijo: el plan del enjambre (dependencias, clases y modelos, tope de
 * concurrencia y presupuesto), el reintento con observaciones, la conversación retomada y la escalada.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { agenteFijo, type Agente, type PeticionAgente } from '../../trio/dist/agente/index.js';
import { armaTrio, departamentoComoFunciona, explica, planDe, type OpcionesTrio } from '../dist/index.js';
import { CITA_FALSA, TRABAJADOR, explicacion, hallazgos, modelo, porTipo, repoDeJuguete, temporal } from './_ayuda.ts';

const repo = repoDeJuguete();
const dormir = async () => {};

function trio(responde: (p: PeticionAgente, n: number) => unknown, extra: Partial<OpcionesTrio> = {}) {
  const agente = agenteFijo(responde);
  const t = armaTrio({ repo, raiz: temporal('cf-trio-'), agente, modelo, costea: () => 0.01, trabajador: TRABAJADOR, dormir, ...extra });
  return { t, agente };
}

const PREGUNTA = '¿Cómo funciona el contador de visitas?';
const esCritico = (v: PeticionAgente) => /Revisas la arquitectura/.test(v.prompt);

test('explicar con dos ángulos: los exploradores en el ligero, y el explicador cuando terminaron los dos', async () => {
  const { t, agente } = trio((p) => porTipo(p, {}));
  const inf = await explica(t, { pregunta: PREGUNTA, angulos: ['el conteo', 'el reinicio'] });
  assert.equal(inf.fase, 'lista', inf.rechazo ?? '');
  assert.deepEqual(inf.tareas.map((x) => `${x.tipo}:${x.estado}`), ['explorar:aprobada', 'explorar:aprobada', 'explicar:aprobada']);
  assert.deepEqual(agente.vistas.map((v) => v.modelo), ['modelo-ligero', 'modelo-ligero', 'modelo-razonamiento'], 'el explicador va después');
  assert.ok(agente.vistas.every((v) => v.prompt.startsWith(TRABAJADOR)), 'cada encargo abre con trabajador.md');
  const alExplicador = agente.vistas[2]!;
  assert.equal(alExplicador.prompt.split('```json').length - 1, 2, 'le llegan los hallazgos de los dos, leídos del volumen');
  assert.match(alExplicador.prompt, /reinicia no guarda nada/);
  assert.ok(inf.explicacion && readFileSync(inf.explicacion, 'utf8').includes('## Cómo funciona'));
  assert.equal(inf.gasto.llamadas, 3);
  assert.equal(inf.enjambre?.estado, 'completo');
  assert.equal(inf.enjambre?.si_falla, 'sigue');
});

test('sin ángulos: el plan es solo el explicador (la pregunta simple de pstack)', async () => {
  const { t, agente } = trio((p) => porTipo(p, {}));
  const inf = await explica(t, { pregunta: PREGUNTA });
  assert.equal(inf.fase, 'lista');
  assert.deepEqual(inf.tareas.map((x) => x.tipo), ['explicar']);
  assert.match(agente.vistas[0]!.prompt, /ninguno: la pregunta es simple/);
});

test('el plan: cada sub-tarea con su clase, los críticos tras el explicador y los exploradores, y «sigue»', () => {
  const s = { id: 's-1', inquilino: 'laboratorio', departamento: 'como-funciona', fase: 'nueva', pregunta: null, vista_previa: null, datos: {}, tareas: [], rechazo: null };
  const p = planDe(s, { pregunta: PREGUNTA, angulos: ['a1a', 'b2b'], modo: 'criticar', riesgo: false, intentos_max: 2, presupuesto_usd: 7 }, 3);
  assert.deepEqual(p.sub_tareas.map((x) => `${x.task_id}:${x.limites?.clase}`), [
    'cf-explorar-s1-1:busqueda-y-exploracion', 'cf-explorar-s1-2:busqueda-y-exploracion', 'cf-explicar-s1-1:diseno-de-arquitectura',
    'cf-criticar-s1-1:diseno-de-arquitectura', 'cf-criticar-s1-2:revision-de-codigo',
  ]);
  assert.deepEqual(p.sub_tareas[2]!.depende_de, ['cf-explorar-s1-1', 'cf-explorar-s1-2']);
  assert.deepEqual(p.sub_tareas[3]!.depende_de, ['cf-explorar-s1-1', 'cf-explorar-s1-2', 'cf-explicar-s1-1']);
  assert.deepEqual([p.fan_out_max, p.presupuesto_usd, p.si_falla], [3, 7, 'sigue']);
});

test('criticar: dos críticos de niveles distintos tras el explicador, sin la opinión de nadie; con riesgo, los dos en gobernanza', async () => {
  const leido = { ...hallazgos(), archivos_leidos: ['src/contador.ts', 'src/solo-lo-leyo-el-explorador.ts'] };
  const { t, agente } = trio((p) => porTipo(p, { explorar: leido }));
  const inf = await explica(t, { pregunta: PREGUNTA, angulos: ['el conteo'], modo: 'criticar' });
  assert.equal(inf.fase, 'lista');
  const criticos = agente.vistas.filter(esCritico);
  assert.ok(criticos.every((v) => v.prompt.includes('src/solo-lo-leyo-el-explorador.ts')), 'las rutas de los exploradores llegan por la dependencia');
  assert.deepEqual(criticos.map((v) => v.modelo).sort(), ['modelo-capaz', 'modelo-razonamiento']);
  assert.deepEqual(agente.vistas.slice(-2).map(esCritico), [true, true], 'los críticos van al final');
  assert.ok(criticos.every((v) => v.prompt.includes('El contador suma visitas') && v.prompt.includes('src/contador.ts')), 'reciben el mapa y las rutas');

  const conRiesgo = trio((p) => porTipo(p, {}));
  await explica(conRiesgo.t, { pregunta: PREGUNTA, modo: 'criticar', riesgo: true });
  const r = conRiesgo.agente.vistas.filter(esCritico).map((v) => v.modelo);
  assert.deepEqual(r, ['modelo-razonamiento', 'modelo-razonamiento']);
});

test('de cero: una cita falsa se rechaza, vuelve con la observación en el encargo entero y el segundo intento pasa', async () => {
  const { t, agente } = trio((p) => {
    const segundo = p.prompt.includes('Lo que el Supervisor rechazó');
    return porTipo(p, { explicar: segundo ? explicacion() : explicacion(CITA_FALSA) });
  }, { retomar: false });
  const inf = await explica(t, { pregunta: PREGUNTA });
  assert.equal(inf.fase, 'lista');
  assert.equal(inf.tareas[0]!.intentos, 2);
  assert.match(agente.vistas[1]!.prompt, /citas_existen: src\/contador\.ts:2: .*export function resta/);
  assert.ok(agente.vistas[1]!.prompt.startsWith(TRABAJADOR), 'sin retomar, el segundo intento lleva el encargo entero');
  assert.ok(agente.vistas.every((v) => v.sesion === undefined), 'sin retomar, ninguna sesión se guarda');
  assert.deepEqual(inf.tareas[0]!.intentosGasto.map((x) => [x.intento, x.llamadas]), [[1, 1], [2, 1]]);
});

test('por defecto retoma: el segundo intento sigue la conversación y solo manda lo que el Supervisor rechazó', async () => {
  const { t, agente } = trio((p) => porTipo(p, { explicar: p.prompt.startsWith('El Supervisor rechazó') ? explicacion() : explicacion(CITA_FALSA) }));
  const inf = await explica(t, { pregunta: PREGUNTA });
  assert.equal(inf.fase, 'lista', inf.rechazo ?? '');
  const [primero, segundo] = agente.vistas;
  assert.equal(primero!.sesion, `laboratorio/${inf.tareas[0]!.task_id}`);
  assert.equal(segundo!.sesion, primero!.sesion);
  assert.ok(primero!.prompt.startsWith(TRABAJADOR));
  assert.match(segundo!.prompt, /^El Supervisor rechazó tu entrega anterior[\s\S]*citas_existen: src\/contador\.ts:2/);
  assert.ok(!segundo!.prompt.includes(TRABAJADOR), 'el encargo ya está en la conversación');
});

test('un explorador que no pasa no detiene a los demás: el explicador trabaja con lo aprobado', async () => {
  const { t, agente } = trio((p) => porTipo(p, { explorar: p.prompt.includes('el reinicio') ? hallazgos(CITA_FALSA) : hallazgos() }));
  const inf = await explica(t, { pregunta: PREGUNTA, angulos: ['el conteo', 'el reinicio'], intentos_max: 1 });
  assert.equal(inf.fase, 'lista', inf.rechazo ?? '');
  assert.deepEqual(inf.tareas.map((x) => `${x.tipo}:${x.estado}`), ['explorar:aprobada', 'explorar:escalada', 'explicar:aprobada']);
  assert.equal(agente.vistas.at(-1)!.prompt.split('```json').length - 1, 1, 'solo el hallazgo aprobado');
});

test('ningún explorador pasa: el explicador no llama a nadie y la solicitud se rechaza diciendo por qué', async () => {
  const { t, agente } = trio((p) => porTipo(p, { explorar: hallazgos(CITA_FALSA) }));
  const inf = await explica(t, { pregunta: PREGUNTA, angulos: ['el conteo'], intentos_max: 2 });
  assert.equal(inf.fase, 'rechazada');
  assert.match(inf.rechazo ?? '', /ningún explorador pasó el Supervisor/);
  assert.deepEqual(inf.tareas.map((x) => `${x.tipo}:${x.estado}`), ['explorar:escalada', 'explicar:escalada']);
  assert.equal(agente.vistas.length, 2, 'los dos intentos del explorador; el explicador, ninguno');
});

test('sin explicación aprobada, los críticos no llaman a nadie', async () => {
  const { t, agente } = trio((p) => porTipo(p, { explicar: explicacion(CITA_FALSA) }));
  const inf = await explica(t, { pregunta: PREGUNTA, modo: 'criticar', intentos_max: 1 });
  assert.equal(inf.fase, 'rechazada');
  assert.match(inf.rechazo ?? '', /el explicador no pasó/);
  assert.ok(inf.tareas.filter((x) => x.tipo === 'criticar').every((x) => x.estado === 'escalada' && /sin explicación aprobada/.test(x.motivo ?? '')));
  assert.equal(agente.vistas.filter(esCritico).length, 0);
});

test('el presupuesto del plan: agotado, no se lanza nada más y el rechazo lo dice', async () => {
  const { t, agente } = trio((p) => porTipo(p, {}));
  const inf = await explica(t, { pregunta: PREGUNTA, angulos: ['el conteo', 'el reinicio'], presupuesto_usd: 0.015 });
  assert.equal(inf.fase, 'rechazada');
  assert.match(inf.rechazo ?? '', /presupuesto agotado/);
  assert.equal(inf.enjambre?.estado, 'escalado');
  assert.equal(agente.vistas.length, 2, 'los exploradores sí; el explicador ya no');
});

test('nunca más tareas a la vez que Ejecutores', async () => {
  const fijo = agenteFijo((p) => porTipo(p, {}));
  let enVuelo = 0;
  let maximo = 0;
  const lento: Agente = {
    ...fijo,
    async corre(p) {
      enVuelo += 1; maximo = Math.max(maximo, enVuelo);
      await new Promise((r) => setTimeout(r, 15));
      enVuelo -= 1;
      return fijo.corre(p);
    },
  };
  const t = armaTrio({ repo, raiz: temporal('cf-trio-'), agente: lento, modelo, costea: () => 0.01, trabajador: TRABAJADOR, paralelo: 2, dormir: (ms) => new Promise((r) => setTimeout(r, Math.min(ms, 2))) });
  const inf = await explica(t, { pregunta: PREGUNTA, angulos: ['a1a', 'b2b', 'c3c', 'd4d'] });
  assert.equal(inf.fase, 'lista', inf.rechazo ?? '');
  assert.equal(maximo, 2);
  assert.equal(fijo.vistas.length, 5);
});

test('una clase sin modelo no hereda nada: la tarea falla y se escala', async () => {
  const agente = agenteFijo((p) => porTipo(p, {}));
  const t = armaTrio({ repo, raiz: temporal('cf-trio-'), agente, modelo: () => { throw new Error('clase sin modelo'); }, costea: () => null, trabajador: TRABAJADOR, dormir });
  const inf = await explica(t, { pregunta: PREGUNTA });
  assert.equal(inf.tareas[0]!.estado, 'escalada');
  assert.match(inf.tareas[0]!.motivo ?? '', /clase sin modelo/);
  assert.equal(agente.vistas.length, 0);
});

test('entrada inválida, con más de cuatro ángulos o sin presupuesto válido: rechazo sin llamar a nadie', async () => {
  const { t, agente } = trio((p) => porTipo(p, {}));
  assert.equal((await explica(t, { pregunta: 'x' })).fase, 'rechazada');
  assert.equal((await explica(t, { pregunta: PREGUNTA, angulos: ['a1a', 'b2b', 'c3c', 'd4d', 'e5e'] })).fase, 'rechazada');
  assert.equal((await explica(t, { pregunta: PREGUNTA, opinion: 'creo que está mal' })).fase, 'rechazada', 'no hay dónde poner un ancla');
  assert.equal((await explica(t, { pregunta: PREGUNTA, presupuesto_usd: 0 })).fase, 'rechazada');
  assert.equal((await explica(t, { pregunta: PREGUNTA, presupuesto_usd: 50 })).fase, 'rechazada');
  assert.equal(agente.vistas.length, 0);
});

test('mientras el plan corre, llamar no lo cierra; ya en lista, llamar no la cambia', async () => {
  const d = departamentoComoFunciona({ volumen: temporal(), lee: async () => null });
  const base = { id: 's', inquilino: 'laboratorio', departamento: 'como-funciona', pregunta: null, vista_previa: null, tareas: [], rechazo: null };
  const corriendo = { ...base, fase: 'en_enjambre', datos: { enjambre: { plan: { sub_tareas: [], orden: [], avisos: [] }, estado: 'corriendo' } } };
  const paso = await d.avanza(corriendo, {});
  assert.equal(paso.tipo, 'pregunta');
  assert.equal((paso as { fase: string }).fase, 'en_enjambre');
  const lista = await d.avanza({ ...base, fase: 'lista', datos: { explicacion: 'x' } }, {});
  assert.deepEqual([lista.tipo, (lista as { fase: string }).fase], ['tareas', 'lista']);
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
