/**
 * PRP-025, fase 7: la vista del laboratorio, sin el navegador (el recorrido con Playwright vive en
 * `src/features/cerebro-anuncios/pruebas/recorrido.mjs`).
 *  - la clínica del prototipo sale como en la fase 2: el anuncio cansado en «vigilar» y nada le manda presupuesto;
 *  - decidir una propuesta, avanzar una semana y ver su seguimiento: aplicada si la clínica sintética la aplicó, no si
 *    no, y «no se puede saber» donde el export no lo muestra; el mismo seco que el CLI, y el seco no escribe;
 *  - cada cifra del tablero sale de las lecturas que cita la entrega: con otra huella no hay tablero, y con otra semilla
 *    ninguna cifra se queda fija (contraprueba: una cifra fija sembrada se caza);
 *  - un workspace que no es sintético se rechaza en la vista, antes que en la skill;
 *  - se decide solo en el presente, y una semana anterior se mira sin las órdenes de después (la base las esconde), y sin
 *    las anulaciones de después: la skill la ve igual que antes de anular (hallazgo H1 del revisor de la fase 8);
 *  - una orden que el export ya muestra aplicada no se anula (H4), y un escrito que dice lo contrario no decide (H3);
 *  - nunca «100 %»; una corrida repetida da las mismas propuestas, y `verifica` reproduce la entrega de la vista.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abreBaseEnMemoria } from '../dist/pglite/index.js';
import {
  cambio, compruebaRastro, inquilinoSintetico, LecturaSinRastro, porcentaje, VistaDelCerebro, type Cifra, type SemanaDeLaVista, type Tablero,
} from '../dist/laboratorio/index.js';
import { CASO_DEL_PROTOTIPO, clinicaPlantada } from '../dist/sinteticos/index.js';
import type { Propuesta } from '../dist/cerebro/salida.js';

const PERSONA = 'clinica-sintetica';

async function vista(o: ConstructorParameters<typeof VistaDelCerebro>[1] = {}) {
  const b = await abreBaseEnMemoria();
  return { b, v: new VistaDelCerebro(b.almacen, o) };
}
async function mira(v: VistaDelCerebro, semilla: number, n: number): Promise<SemanaDeLaVista> {
  const s = await v.semana(semilla, n);
  assert.ok(s.ok, `semana ${n}: ${JSON.stringify(s)}`);
  return s;
}
const actuar = (s: SemanaDeLaVista, tipo: string, objeto?: string): Propuesta => {
  const p = s.propuestas.propuestas.find((x) => x.semaforo === 'actuar' && x.tipo === tipo && (!objeto || x.objeto.id === objeto));
  assert.ok(p, `no hay ${tipo} ${objeto ?? ''} para aprobar la semana del ${s.semana.lunes}`);
  return p;
};
const pedido = (s: SemanaDeLaVista, p: Pick<Propuesta, 'huella' | 'id'>, accion: 'aprueba' | 'rechaza' | 'anula', motivo: string | null = null, escrito = `${accion === 'aprueba' ? 'Apruebo' : 'Rechazo'} ${p.id}`) =>
  ({ semilla: s.clinica.semilla, semana: s.semana.n, propuesta: p.huella, accion, motivo, escrito, persona: PERSONA });
/** «100 %» con cualquier espacio, también el de no separación (`\s` lo incluye), como lo caza el supervisor. */
const SIN_100 = /(^|[^0-9.,])100([.,]0+)?\s*%/;

test('la clínica del prototipo sale como en la fase 2: el anuncio cansado vigila y nada le manda presupuesto', async () => {
  const { b, v } = await vista();
  const s = await mira(v, 2, 12);
  const renovar = s.propuestas.propuestas.filter((p) => p.tipo === 'renovar_anuncio');
  assert.deepEqual(renovar.map((p) => [p.objeto.id, p.semaforo]), [[CASO_DEL_PROTOTIPO.cansado, 'vigilar']]);
  const otra = s.propuestas.propuestas.find((p) => p.tipo === 'pausar_anuncio' && p.objeto.id === CASO_DEL_PROTOTIPO.otro);
  assert.equal(otra?.semaforo, 'esperar', 'pausar el otro anuncio (y mandarle el presupuesto al cansado) no espera');
  assert.match(otra!.espera!, new RegExp(`${CASO_DEL_PROTOTIPO.cansado}.*cansado`));
  assert.equal(s.nombres[CASO_DEL_PROTOTIPO.cansado], 'Limpieza · A');
  assert.ok(s.tablero.cansancio.some((x) => x.anuncio === CASO_DEL_PROTOTIPO.cansado && x.puntos.length === 12));
  assert.equal(s.tablero.numeros.length, 4);
  assert.ok(!SIN_100.test(JSON.stringify(s)), 'la vista dice «100 %»');
  await b.cierra();
});

test('decidir, avanzar una semana y ver el seguimiento: aplicada si la clínica la aplicó, no si no, y lo que el export no muestra', async () => {
  const { b, v } = await vista();
  const s8 = await mira(v, 2, 8);
  const [p1, p2] = [actuar(s8, 'pausar_anuncio', '120240000000030031'), actuar(s8, 'pausar_anuncio', '120240000000030012')];
  const asis = actuar(s8, 'mejorar_asistencia');
  // El seco es el de `anuncios-decide` y no escribe.
  const seco = await v.seco(pedido(s8, p1, 'aprueba'));
  assert.ok(seco.ok && seco.texto.startsWith(`EN SECO: ${PERSONA} aprobaría ${p1.id} (pausar_anuncio)`), JSON.stringify(seco));
  assert.equal((await mira(v, 2, 8)).ordenes.length, 0, 'el seco escribió algo');
  // El escrito que no cita el id, un rechazo sin motivo y un pedido mal formado no se registran.
  assert.deepEqual(await v.aplica(pedido(s8, p1, 'aprueba', null, `Apruebo ${p2.id}`), 'laboratorio').then((r) => !r.ok && r.codigo), 'escrito-no-cita');
  assert.deepEqual(await v.aplica(pedido(s8, p1, 'aprueba', null, `Rechazo ${p1.id}: ya lo probamos`), 'laboratorio').then((r) => !r.ok && r.codigo), 'escrito-contrario');
  assert.match(seco.ok ? seco.texto : '', new RegExp(`cita ${p1.id} y dice: aprueba`));
  assert.deepEqual(await v.aplica(pedido(s8, asis, 'rechaza'), 'laboratorio').then((r) => !r.ok && r.codigo), 'motivo-invalido');
  assert.deepEqual(await v.aplica({ ...pedido(s8, p1, 'aprueba'), persona: 'Dra. Norte' }, 'laboratorio').then((r) => !r.ok && r.codigo), 'pedido-invalido');
  assert.deepEqual(await v.aplica(pedido(s8, p1, 'aprueba'), 'Dra. Norte').then((r) => !r.ok && r.codigo), 'persona-invalida');
  for (const p of [p1, p2]) assert.ok((await v.aplica(pedido(s8, p, 'aprueba'), 'laboratorio')).ok);
  assert.ok((await v.aplica(pedido(s8, asis, 'rechaza', 'prefiere_esperar'), 'laboratorio')).ok);
  assert.deepEqual(await v.aplica(pedido(s8, asis, 'rechaza', 'prefiere_esperar'), 'laboratorio').then((r) => !r.ok && r.codigo), 'ya-decidida');
  const otra = await mira(v, 2, 8);
  assert.deepEqual(otra.ordenes.map((o) => [o.id, o.estado, o.simulada]).sort(), [p1, p2].map((p) => [p.id, 'vigente', null]).sort());
  assert.deepEqual(otra.estados[asis.huella], { es: 'rechazada', motivo: 'prefiere_esperar' });
  // La clínica aplica solo la primera.
  const o1 = otra.ordenes.find((o) => o.id === p1.id)!;
  assert.ok((await v.simulaAplicada(2, o1.orden)).ok);
  assert.equal((await v.simulaAplicada(2, o1.orden).then((r) => !r.ok && r.codigo)), 'ya-aplicada');
  const s9 = await mira(v, 2, 9);
  const sigue = (p: Propuesta) => s9.propuestas.seguimiento.find((x) => x.id === p.id);
  assert.equal(sigue(p1)?.aplicada, 'si');
  assert.equal(sigue(p2)?.aplicada, 'no');
  for (const x of s9.propuestas.seguimiento) assert.match(x.alcance, /^Antes y después, no causa/);
  assert.ok(s9.ordenes.every((o) => o.seguimiento != null), 'una orden vigente sin su seguimiento');
  // La que el export ya muestra aplicada no se anula: su seguimiento sigue (H4). La que no, sí.
  const anula = (p: Propuesta) => ({ ...pedido(s9, p, 'anula', 'cambio_de_plan'), escrito: `Anulo la orden de ${p.id}` });
  assert.equal(await v.aplica(anula(p1), 'laboratorio').then((r) => !r.ok && r.codigo), 'orden-aplicada');
  assert.ok((await v.aplica(anula(p2), 'laboratorio')).ok);
  await b.cierra();
});

test('la frecuencia del cansancio es la que da Meta para cada semana, no impresiones ÷ alcance', async () => {
  const { b, v } = await vista();
  const s = await mira(v, 2, 12);
  // El export de esa misma clínica, crudo: la frecuencia de Meta de cada semana del anuncio cansado (S32 del revisor de la fase 8).
  const crudo = (clinicaPlantada({ semilla: 2, semanas: 12 }).semanal.data as { ad_id: string; date_start: string; frequency: string; impressions: string; reach: string }[])
    .filter((f) => f.ad_id === CASO_DEL_PROTOTIPO.cansado);
  const serie = s.tablero.cansancio.find((x) => x.anuncio === CASO_DEL_PROTOTIPO.cansado)!;
  assert.equal(serie.puntos.length, crudo.length);
  assert.ok(crudo.some((f) => Math.abs(Number(f.frequency) - Number(f.impressions) / Number(f.reach)) > 1e-6), 'los sintéticos no distinguen la frecuencia de Meta de impresiones ÷ alcance: la prueba sería ciega');
  for (const p of serie.puntos) assert.equal(p.frecuencia?.valor, Number(crudo.find((f) => f.date_start === p.semana)!.frequency), p.semana);
  await b.cierra();
});

test('el CTR del cansancio es el `ctr` del glosario de cada semana: todos los clics entre impresiones, como proporción', async () => {
  const { b, v } = await vista();
  const s = await mira(v, 2, 12);
  const crudo = (clinicaPlantada({ semilla: 2, semanas: 12 }).semanal.data as { ad_id: string; date_start: string; clicks: string; impressions: string }[])
    .filter((f) => f.ad_id === CASO_DEL_PROTOTIPO.cansado);
  const serie = s.tablero.cansancio.find((x) => x.anuncio === CASO_DEL_PROTOTIPO.cansado)!;
  assert.equal(serie.puntos.length, crudo.length);
  for (const p of serie.puntos) {
    const f = crudo.find((x) => x.date_start === p.semana)!;
    assert.ok(p.ctr, p.semana);
    assert.ok(Math.abs(p.ctr.valor - Number(f.clicks) / Number(f.impressions)) < 1e-12, `${p.semana}: ${p.ctr.valor}`);
    assert.match(p.ctr.texto, /^\d+\.\d{2} %$/, p.ctr.texto);
  }
  await b.cierra();
});

test('lo que el export no muestra no se simula, y su seguimiento dice que no se puede saber', async () => {
  const { b, v } = await vista();
  const s = await mira(v, 2, 12);
  const medir = actuar(s, 'medir_incrementalidad');
  assert.ok((await v.aplica(pedido(s, medir, 'aprueba'), 'laboratorio')).ok);
  const o = (await mira(v, 2, 12)).ordenes.find((x) => x.id === medir.id)!;
  assert.equal(o.seSimula, false);
  assert.equal(await v.simulaAplicada(2, o.orden).then((r) => !r.ok && r.codigo), 'no-se-simula');
  assert.equal((await mira(v, 2, 13)).propuestas.seguimiento.find((x) => x.id === medir.id)?.aplicada, 'no_se_puede_saber');
  await b.cierra();
});

test('se decide solo en el presente; una semana anterior se mira sin las órdenes de después', async () => {
  const { b, v } = await vista();
  const s12 = await mira(v, 2, 12);
  const p = actuar(s12, 'pausar_anuncio');
  assert.ok((await v.aplica(pedido(s12, p, 'aprueba'), 'laboratorio')).ok);
  const s11 = await mira(v, 2, 11);
  assert.equal(s11.semana.soloLectura, true);
  assert.equal(s11.semana.presente, 12);
  assert.deepEqual(s11.ordenes, [], 'una orden de la semana 12 aparece en la 11');
  // Lo esconde la base: las órdenes abiertas que lee la skill son las emitidas a esa hora.
  assert.deepEqual(s11.propuestas.seguimiento, [], 'la skill siguió en la semana 11 una orden de la 12');
  const q = actuar(s11, 'pausar_anuncio');
  assert.equal(await v.aplica(pedido(s11, q, 'aprueba'), 'laboratorio').then((r) => !r.ok && r.codigo), 'solo-el-presente');
  // De vuelta en el presente, la orden sigue ahí. Se anula en la semana 13, y en la 12 se ve como estaba: vigente.
  const antes = await mira(v, 2, 12);
  assert.deepEqual(antes.ordenes.map((o) => o.id), [p.id]);
  const s13 = await mira(v, 2, 13);
  assert.ok((await v.aplica({ ...pedido(s13, p, 'anula', 'cambio_de_plan'), escrito: `Anulo ${p.id}` }, 'laboratorio')).ok);
  assert.deepEqual((await mira(v, 2, 13)).ordenes.map((o) => o.estado), ['anulada']);
  const despues = await mira(v, 2, 12);
  assert.deepEqual(despues.ordenes.map((o) => o.estado), ['vigente'], 'una anulación de después se ve en la semana 12');
  // Y la skill tampoco la ve anulada (H1): otra entrega de la semana 12, con el mismo resultado y los mismos recordatorios.
  assert.notEqual(despues.entrega.id, antes.entrega.id, 'la semana 12 no se volvió a pedir: la prueba no distingue');
  assert.equal(despues.entrega.huellaResultado, antes.entrega.huellaResultado, 'una anulación de después cambia lo que la skill ve en la semana 12');
  assert.deepEqual(despues.recordatorios, antes.recordatorios);
  await b.cierra();
});

/** Las cifras del tablero, por su camino: `numeros.0.actual`, `campanas.2.gasto`… */
function cifras(x: unknown, camino = ''): Map<string, number> {
  const fuera = new Map<string, number>();
  if (x && typeof x === 'object') {
    const c = x as Partial<Cifra>;
    if (typeof c.valor === 'number' && typeof c.texto === 'string') return new Map([[camino, c.valor]]);
    for (const [k, y] of Object.entries(x)) for (const [kk, n] of cifras(y, camino ? `${camino}.${k}` : k)) fuera.set(kk, n);
  }
  return fuera;
}
/** Las cifras que no cambian con la semilla: las del método (la ventana del catálogo y la meta escrita) y ninguna más. */
const DEL_METODO = new Set(['ventana.semanas', 'meta.asistencia']);
function fijas(tableros: readonly Tablero[]): string[] {
  const [primero, ...resto] = tableros.map((t) => cifras(t));
  return [...primero!].filter(([k, n]) => !DEL_METODO.has(k) && resto.every((m) => m.get(k) === n)).map(([k]) => k);
}

test('cada cifra del tablero sale de la entrega: con otra semilla ninguna se queda fija, y con otra huella no hay tablero', async () => {
  const { b, v } = await vista();
  const semanas = await Promise.all([2, 3, 5, 7].map((s) => mira(v, s, 12)));
  const tableros = semanas.map((s) => s.tablero);
  assert.ok(cifras(tableros[0]).size > 100, 'el tablero casi no trae cifras: la prueba no distingue');
  assert.deepEqual(fijas(tableros), [], 'una cifra que no cambia con la semilla: escrita a mano');
  // Contraprueba: una cifra fija sembrada en los cuatro tableros se caza.
  const sembrados = tableros.map((t) => ({ ...t, numeros: t.numeros.map((x, i) => (i ? x : { ...x, actual: { valor: 540, texto: '$540' } })) }));
  assert.deepEqual(fijas(sembrados), ['numeros.0.actual']);
  // El rastro: la entrega cita cada lectura por su huella, y una lectura tocada no da tablero.
  const s = semanas[0]!;
  assert.throws(() => compruebaRastro({ hasta: s.propuestas.semana, semanas: [], clinica: null, embudo: null, embudoCuadra: null, componentes: null, pruebaAB: null }, s.propuestas), LecturaSinRastro);
  await b.cierra();
});

test('un workspace que no es sintético se rechaza en la vista, antes que en la skill', async () => {
  for (const real of [{ ficticio: false }, { cliente: { id: 'cl-x', nombre: 'Clínica', ficticio: false } }]) {
    const { b, v } = await vista({ inquilino: (e) => ({ ...(inquilinoSintetico(e) as object), ...real }) });
    const r = await v.semana(2, 8);
    assert.deepEqual(!r.ok && r.codigo, 'solo-ficticios', JSON.stringify(r));
    assert.deepEqual(await v.simulaAplicada(2, 'O-000000000000').then((x) => !x.ok && x.codigo), 'sin-orden');
    await b.cierra();
  }
  const { b, v } = await vista();
  for (const [semilla, n] of [[0, 8], [2.5, 8], [2, 3], [2, 17]] as const) assert.equal((await v.semana(semilla, n)).ok, false, `${semilla}, ${n}`);
  await b.cierra();
});

test('una corrida repetida da las mismas propuestas, `verifica` reproduce la entrega, y empezar de nuevo es otro workspace', async () => {
  const [x, y] = [await vista(), await vista()];
  const [a, c] = [await mira(x.v, 3, 10), await mira(y.v, 3, 10)];
  assert.deepEqual(a.propuestas.propuestas.map((p) => p.huella), c.propuestas.propuestas.map((p) => p.huella));
  const ver = await x.b.almacen.verifica({ agencia: 'laboratorio-cerebro', espacio: a.clinica.espacio }, a.entrega.id);
  assert.equal(ver?.coincide, true, JSON.stringify(ver));
  assert.ok((await x.v.aplica(pedido(a, actuar(a, 'pausar_anuncio'), 'aprueba'), 'laboratorio')).ok);
  assert.ok((await x.v.reinicia(3)).ok);
  const d = await mira(x.v, 3, 4);
  assert.notEqual(d.clinica.espacio, a.clinica.espacio);
  assert.deepEqual([d.ordenes.length, d.semana.presente], [0, 4]);
  await Promise.all([x.b.cierra(), y.b.cierra()]);
});

test('los recordatorios: qué decidir, qué falta aplicar, cuándo se revisa, qué dio y cuándo vence', async () => {
  const { b, v } = await vista();
  const s8 = await mira(v, 2, 8);
  const de = (s: SemanaDeLaVista, id: string) => s.recordatorios.filter((r) => 'id' in r && r.id === id).map((r) => r.que).sort();
  assert.deepEqual(s8.recordatorios.filter((r) => r.que === 'decidir').map((r) => r.id), s8.propuestas.propuestas.filter((p) => p.semaforo === 'actuar').map((p) => p.id));
  const p = actuar(s8, 'pausar_anuncio', '120240000000030031');
  assert.ok((await v.aplica(pedido(s8, p, 'aprueba'), 'laboratorio')).ok);
  const otra = await mira(v, 2, 8);
  assert.deepEqual(de(otra, p.id), ['aplicar', 'revisar', 'vence']);
  const o = otra.ordenes.find((x) => x.id === p.id)!;
  assert.deepEqual(otra.recordatorios.flatMap((r) => (r.que === 'revisar' ? [r.semana] : [])), [o.revisaCon]);
  assert.deepEqual(otra.recordatorios.flatMap((r) => (r.que === 'vence' ? [r.dia] : [])), [o.venceEn.slice(0, 10)]);
  // Aplicada, la semana de su revisión trae lo que dio, y ya no hay que recordarle a la clínica que la aplique.
  assert.ok((await v.simulaAplicada(2, o.orden)).ok);
  const s9 = await mira(v, 2, 9);
  assert.equal(s9.semana.lunes, o.revisaCon);
  assert.deepEqual(de(s9, p.id), ['resultado', 'vence']);
  await b.cierra();
});

test('las cifras se escriben sin «100 %»', () => {
  assert.equal(porcentaje(0.99996).texto, 'más de 99.9 %');
  assert.equal(porcentaje(1).texto, 'todos');
  assert.equal(porcentaje(0.00001).texto, 'menos de 0.1 %');
  assert.equal(porcentaje(0.6604).texto, '66.0 %');
  assert.deepEqual([cambio(2, 1)?.texto, cambio(0, 5)?.texto, cambio(1.02, 1)?.texto, cambio(1, 0)], ['el doble', 'a cero', '+2.0 %', null]);
  for (const t of [porcentaje(0.99996).texto, cambio(2, 1)!.texto]) assert.ok(!SIN_100.test(t), t);
  // Contraprueba del patrón: lo caza con espacio normal, sin espacio y con el de no separación.
  for (const t of ['100 %', '100%', '100\u00a0%', '100\u202f%', '100.0 %']) assert.ok(SIN_100.test(t), JSON.stringify(t));
});
