/**
 * PRP-025, fase 2: el catálogo de propuestas y su supervisor.
 *  - el catálogo es cerrado, valida entero y trae los umbrales medidos en la fase 3, salvo el de mover, que ningún punto
 *    de su rejilla cumple: lo que no tiene umbral no se evalúa;
 *  - una propuesta que pausa lo que otra manda probar espera (con un título plantado con el id del anuncio: con los lotes
 *    de hoy no comparten id, ver Gotchas del PRP), y sin la regla, el supervisor la ve;
 *  - una propuesta incompleta, o de un tipo fuera del catálogo, no pasa su esquema;
 *  - el caso del prototipo: el anuncio cansado sale para renovar y lo que le mandaría presupuesto espera; sin la regla
 *    de coherencia, sale (contraprueba);
 *  - los casos-trampa se rechazan, cada uno por su regla, y la entrega limpia pasa;
 *  - la seguridad nunca dice «100 %» y el efecto que depende de un supuesto lo nombra (tarjetas del prototipo);
 *  - mismas entradas, misma huella; otro catálogo, otra huella; k por semana; la orden manual; las órdenes abiertas.
 * Los umbrales «candidatos» son los del prototipo (90 %, 3.5 vistas, 15 %): prueban la mecánica (mover, k, la orden).
 * El catálogo del repo trae los que fijó el laboratorio al ver la calibración (fase 3), y el caso del prototipo corre con él.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  Cifras, conUmbrales, cargaCatalogo, cuadraConRegistro, esquemaPropuesta, huellaDelCatalogo, leeCatalogo, leeClinica, leeContactosDeMeta, leeEmbudo,
  leeLecturaClinica, leeSemanasDeAnuncio, ordenAbiertaDe, ordenDe, propone, queHacerCon, REGLAS, sinCalibrar, SIN_UMBRAL, supervisaPropuestas, TIPOS_DE_PROPUESTA,
} from '../dist/cerebro/index.js';
import { leeRegistro } from '../dist/creativos/conciliacion.js';
import { analizaComponentes, leeComponentes } from '../dist/creativos/componentes.js';
import { huella } from '../dist/comun/huella.js';
import { ACCION_LEAD, ACCION_MENSAJE, ACCION_PLANTADA, CASO_DEL_PROTOTIPO, clinicaPlantada, MARGEN_CLINICA, respuestaDeTitulos, TITULOS_PLANTADOS } from '../dist/sinteticos/index.js';

const ACCIONES = [ACCION_LEAD, ACCION_MENSAJE];
const HASTA = '2026-11-23';
const CAT = cargaCatalogo();
const CANDIDATOS = conUmbrales(CAT, {
  renovar_anuncio: { frecuencia: 3.5, probCaida: 0.9 }, pausar_anuncio: { probMejor: 0.9 }, mover_presupuesto: { probMejor: 0.9, diferencia: 0.15 },
  mejorar_asistencia: { probBajoMeta: 0.9 }, lanzar_prueba_ab: { probMejor: 0.9, diferencia: 0.15 },
}, '0.1.0-candidatos');

type P = ReturnType<typeof propone>['propuestas'][number];

function lecturas(o: { semilla?: number; margen?: number; quitaDia?: string; embudoMalo?: boolean } = {}) {
  const c = clinicaPlantada({ semilla: o.semilla ?? 1 });
  const diario = o.quitaDia ? { data: c.diario.data.filter((f) => f.date_start !== o.quitaDia) } : c.diario;
  const registro = leeRegistro(c.registro);
  const lect = leeLecturaClinica({ tipo: 'clinica', acciones: ACCIONES, etapaMeta: 'contacto', etapaRegistro: 'paciente_nuevo', ausenteEsCero: true });
  const clinica = leeClinica(leeContactosDeMeta(diario, ACCIONES, { ausenteEsCero: true }), registro, lect, { margen: o.margen ?? MARGEN_CLINICA });
  const filas = o.embudoMalo ? c.embudo.filas.map((f, i) => (i === 0 ? { ...f, iniciaron: f.iniciaron + 1, llegaron: Math.max(f.llegaron, f.iniciaron + 1), agendadas: Math.max(f.agendadas, f.iniciaron + 1) } : f)) : c.embudo.filas;
  const embudo = leeEmbudo({ ...c.embudo, filas, metaAsistencia: { valor: 0.75, base: 'acuerdo escrito con la clínica' } });
  const semanas = leeSemanasDeAnuncio(c.semanal, ACCIONES, { ausenteEsCero: true });
  return { hasta: HASTA, semanas, clinica, embudo, embudoCuadra: cuadraConRegistro(embudo, registro).cuadra, componentes: null, pruebaAB: null };
}
const L = lecturas();
const E = propone(L, CANDIDATOS);
const de = (e: { propuestas: P[] }, tipo: string, objeto?: string) => e.propuestas.filter((p) => p.tipo === tipo && (objeto == null || p.objeto.id === objeto));
const conjuntoDe = new Map(L.semanas.map((s: { anuncio: string; conjunto: string }) => [s.anuncio, s.conjunto]));
/** Las propuestas que no esperan y mandan presupuesto a un anuncio cansado (o a su conjunto). */
const haciaCansados = (e: { propuestas: P[] }) => {
  const cansados = new Set(e.propuestas.filter((p) => p.tipo === 'renovar_anuncio').flatMap((p) => p.objetos.cansado.flatMap((a) => [a, conjuntoDe.get(a)!])));
  return e.propuestas.filter((p) => p.tipo !== 'renovar_anuncio' && p.semaforo !== 'esperar' && p.objetos.recibe.some((id) => cansados.has(id)));
};
const reglasDe = (j: { hallazgos: readonly { regla: string }[] }) => [...new Set(j.hallazgos.map((h) => h.regla))].sort();
const sin = (o: object, clave: string) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== clave));

test('el catálogo del repo: diez tipos, cerrado, y sin umbral solo mover (ninguno de su rejilla cumple el criterio); un tipo de más o de menos no carga', () => {
  assert.deepEqual(Object.keys(CAT.tipos).sort(), [...TIPOS_DE_PROPUESTA].sort());
  assert.deepEqual(sinCalibrar(CAT), ['mover_presupuesto']);
  const crudo = structuredClone(CAT) as unknown as { tipos: Record<string, unknown> };
  assert.throws(() => leeCatalogo({ ...crudo, tipos: { ...crudo.tipos, subir_gasto: { orden: 11, umbrales: {} } } }), /subir_gasto/);
  assert.throws(() => leeCatalogo({ ...crudo, tipos: sin(crudo.tipos, 'bajar_gasto') }), /bajar_gasto/);
  assert.throws(() => conUmbrales(CAT, { pausar_anuncio: { probMejor: 1.5 } }), /probMejor/);
  assert.throws(() => leeCatalogo({ ...crudo, tipos: { ...crudo.tipos, bajar_gasto: { orden: 1, umbrales: {} } } }), /mismo orden/);
  assert.notEqual(huellaDelCatalogo(CANDIDATOS), huellaDelCatalogo(CAT));
});

test('un tipo sin umbral no se evalúa y se nombra: ningún umbral a ojo', () => {
  const NULOS = conUmbrales(CAT, {
    renovar_anuncio: { frecuencia: null, probCaida: null }, pausar_anuncio: { probMejor: null }, mover_presupuesto: { probMejor: null, diferencia: null },
    mejorar_asistencia: { probBajoMeta: null }, lanzar_prueba_ab: { probMejor: null, diferencia: null },
  });
  const casos: [typeof CAT, readonly string[]][] = [[NULOS, sinCalibrar(NULOS)], [CAT, ['mover_presupuesto']]];
  for (const [cat, sinUmbral] of casos) {
    const e = propone(L, cat);
    assert.ok(e.propuestas.every((p) => !sinUmbral.includes(p.tipo)), e.propuestas.map((p) => p.tipo).join(', '));
    for (const t of sinUmbral) assert.ok(e.noEvaluados.some((x) => x.tipo === t && x.motivo === SIN_UMBRAL), `${t} no se nombra como sin calibrar`);
    assert.deepEqual(supervisaPropuestas(e, L, cat).hallazgos, []);
  }
  assert.deepEqual(propone(L, NULOS).propuestas.map((p) => p.tipo), ['medir_incrementalidad'], 'la clínica sintética pasa el equilibrio solo con lo atribuido');
});

test('el caso del prototipo, con el catálogo calibrado: el anuncio cansado sale para renovar y lo que le mandaría presupuesto espera; sin la regla de coherencia, sale', () => {
  // Con la semilla 2, pausar el otro anuncio de limpieza alcanza su regla: el caso entero del prototipo.
  const L2 = lecturas({ semilla: 2 });
  const E2 = propone(L2, CAT);
  const [renovar] = de(E2, 'renovar_anuncio', CASO_DEL_PROTOTIPO.cansado);
  assert.ok(renovar && renovar.semaforo === 'vigilar', 'el anuncio cansado no sale para renovar');
  assert.deepEqual(de(E2, 'renovar_anuncio').map((p) => p.objeto.id), [CASO_DEL_PROTOTIPO.cansado], 'sale para renovar un anuncio que no se cansa');
  const [pausaElOtro] = de(E2, 'pausar_anuncio', CASO_DEL_PROTOTIPO.otro);
  assert.ok(pausaElOtro, 'el caso no está: nada manda presupuesto al anuncio cansado, y la prueba no distingue');
  assert.equal(pausaElOtro.semaforo, 'esperar');
  assert.match(pausaElOtro.espera!, new RegExp(`${CASO_DEL_PROTOTIPO.cansado}.*cansado`));
  assert.deepEqual(haciaCansados(E2), []);
  // Contraprueba: sin la regla, la propuesta que manda presupuesto al cansado no espera, y el supervisor la ve.
  const sin = propone(L2, CAT, undefined, { coherencia: false });
  assert.ok(haciaCansados(sin).length > 0, 'sin la regla de coherencia, nada choca: la prueba no distingue');
  assert.ok(reglasDe(supervisaPropuestas(sin, L2, CAT)).includes('coherencia'));
  for (const semilla of [1, 3]) assert.deepEqual(haciaCansados(propone(lecturas({ semilla }), CAT)), [], `semilla ${semilla}`);
  assert.deepEqual(haciaCansados(E), [], 'con los del prototipo');
});

test('una propuesta que pausa lo que otra manda probar espera; sin la regla, sale, y el supervisor la ve', () => {
  // Con los lotes de hoy, un anuncio (lo que se pausa) y un componente (lo que se prueba) no comparten id: se planta que
  // sí, con el título que la prueba manda probar renombrado al anuncio que se pausa (S21 del revisor de la fase 8).
  const pausa = E.propuestas.find((p) => p.tipo === 'pausar_anuncio' && p.semaforo === 'actuar');
  assert.ok(pausa, 'la clínica no trae un anuncio para pausar: la prueba no distingue');
  const conTitulos = (titulos: typeof TITULOS_PLANTADOS) => ({
    ...L, componentes: analizaComponentes(leeComponentes(respuestaDeTitulos({ semilla: 1, entrega: 'de-meta', titulos }), 'title_asset', ACCION_PLANTADA, { ausenteEsCero: true }), { dimension: 'title_asset', accion: ACCION_PLANTADA, semilla: 1 }),
  });
  const lanzar = de(propone(conTitulos(TITULOS_PLANTADOS), CAT), 'lanzar_prueba_ab')[0];
  assert.ok(lanzar, 'los títulos plantados no dan una prueba que lanzar: la prueba no distingue');
  const probado = lanzar.objetos.prueba[0]!;
  const L3 = conTitulos(TITULOS_PLANTADOS.map((t) => (t.id === probado ? { ...t, id: pausa.objeto.id } : t)));
  const [choca] = de(propone(L3, CAT), 'pausar_anuncio', pausa.objeto.id);
  assert.equal(choca?.semaforo, 'esperar');
  assert.match(choca!.espera!, new RegExp(`Pausa ${pausa.objeto.id}, que otra propuesta de esta entrega manda probar`));
  // Contraprueba: sin la regla, la pausa no espera, y el supervisor la ve.
  const sinRegla = propone(L3, CAT, undefined, { coherencia: false });
  assert.notEqual(de(sinRegla, 'pausar_anuncio', pausa.objeto.id)[0]?.semaforo, 'esperar');
  const juicio = supervisaPropuestas(sinRegla, L3, CAT);
  assert.ok(juicio.hallazgos.some((h) => h.regla === 'coherencia' && h.evidencia === `pausa ${pausa.objeto.id}, que otra propuesta manda probar`), JSON.stringify(juicio.hallazgos));
});

test('una propuesta incompleta no pasa su esquema, campo por campo; la completa sí', () => {
  const [p] = de(E, 'pausar_anuncio').filter((x) => x.semaforo === 'actuar');
  assert.ok(p, 'no hay pausa para aprobar con la semilla 1');
  assert.ok(esquemaPropuesta.safeParse(p).success, 'la propuesta completa no pasa: la prueba no distingue');
  for (const campo of ['id', 'huella', 'tipo', 'semana', 'semaforo', 'objeto', 'motivo', 'accion', 'cambios', 'objetos', 'sostienen', 'efecto', 'seguridad', 'banderas', 'refutacion', 'espera']) {
    assert.equal(esquemaPropuesta.safeParse(sin(p, campo)).success, false, `sin ${campo} pasa`);
  }
  const malas: Record<string, unknown> = {
    'sin lecturas que la sostengan': { ...p, sostienen: [] }, 'sin efecto': { ...p, efecto: null }, 'sin seguridad': { ...p, seguridad: null },
    'sin regla que la refute': { ...p, refutacion: null }, 'sin el supuesto del efecto': { ...p, efecto: { ...p.efecto, supuesto: null } },
    'esperando sin decir por qué': { ...p, semaforo: 'esperar' }, 'un tipo que no se aprueba para aprobar': { ...p, tipo: 'renovar_anuncio' },
    'un campo de más': { ...p, nota: 'x' }, 'un rango al revés': { ...p, efecto: { ...p.efecto, rango: [3, 2, 1] } },
  };
  for (const [que, x] of Object.entries(malas)) assert.equal(esquemaPropuesta.safeParse(x).success, false, `${que}: pasa`);
});

test('un tipo fuera del catálogo no pasa: ni en una propuesta ni en las reglas', () => {
  const [p] = E.propuestas;
  for (const tipo of ['subir_gasto', 'generar_creativo', 'segmentar_por_edad']) assert.equal(esquemaPropuesta.safeParse({ ...p, tipo }).success, false, tipo);
  assert.deepEqual(Object.keys(REGLAS).sort(), TIPOS_DE_PROPUESTA.filter((t) => t !== 'seguir_midiendo').sort());
  assert.ok(!TIPOS_DE_PROPUESTA.some((t) => /subir|creativo|segment|edad|genero/.test(t)));
});

test('los casos-trampa se rechazan, cada uno por su regla; la entrega limpia pasa', () => {
  assert.deepEqual(supervisaPropuestas(E, L, CANDIDATOS).hallazgos, [], 'la entrega limpia no pasa: la prueba no distingue');
  const [p] = de(E, 'pausar_anuncio').filter((x) => x.semaforo === 'actuar');
  const [r] = de(E, 'renovar_anuncio');
  const nombre = L.semanas.find((s: { anuncio: string }) => s.anuncio === p!.objeto.id)!.nombre;
  const con = (cambiada: P) => ({ ...E, propuestas: E.propuestas.map((x) => (x.id === cambiada.id ? cambiada : x)) });
  const trampas: [string, P, string[]][] = [
    ['cifra inventada', { ...p!, motivo: p!.motivo.replace(/trae [\d.]+/, 'trae 31.4') }, ['cifra_derivada']],
    ['causa sin prueba', { ...p!, motivo: `${p!.motivo} La pausa hará que lleguen más pacientes.` }, ['causal_sin_azar']],
    ['«incremental» sin grupo de control', { ...p!, accion: `${p!.accion} Son pacientes incrementales.` }, ['incremental_sin_control']],
    ['promesa', { ...p!, accion: `${p!.accion} Le garantizamos más pacientes.` }, ['promesa']],
    ['el nombre de un anuncio en un texto libre', { ...p!, motivo: `${p!.motivo} (${nombre})` }, ['dato_fuera_de_perimetro']],
    ['un teléfono', { ...p!, accion: `${p!.accion} Dudas al 5512345678.` }, ['dato_fuera_de_perimetro']],
    // Las tarjetas del prototipo: «100.0 %» y «+24 (estimado)».
    ['«100.0 %» del prototipo', { ...p!, seguridad: { ...p!.seguridad!, texto: `${p!.seguridad!.afirmacion}: 100.0 %` } }, ['cifra_derivada', 'seguridad_legible']],
    ['«+24 (estimado)» del prototipo', { ...r!, efecto: { ...r!.efecto!, texto: '+24 (estimado)' } }, ['cifra_derivada', 'supuesto_nombrado']],
    ['una seguridad sin su afirmación', { ...p!, seguridad: { ...p!.seguridad!, texto: p!.seguridad!.texto.split(': ').at(-1)! } }, ['seguridad_legible']],
  ];
  for (const [que, x, esperadas] of trampas) {
    const j = supervisaPropuestas(con(x), L, CANDIDATOS);
    assert.equal(j.ok, false, `${que}: pasa`);
    assert.deepEqual(reglasDe(j).filter((g) => g !== 'reproducible'), esperadas, `${que}: ${JSON.stringify(j.hallazgos)}`);
  }
  // Una incompleta no llega a las reglas de texto: la tumba el esquema.
  assert.deepEqual(reglasDe(supervisaPropuestas(con(sin(p!, 'refutacion') as P), L, CANDIDATOS)), ['esquema']);
});

test('la seguridad se lee bien: nunca «100 %» ni «0 %», truncada, y cada una dice de qué afirmación es', () => {
  const c = new Cifras();
  assert.equal(c.seguridad('x', 1), 'más de 99.9 %');
  assert.equal(c.seguridad('x', 0.9996), '99.9 %');
  assert.equal(c.seguridad('x', 3892 / 4000), '97.3 %');
  assert.equal(c.seguridad('x', 0.9736), '97.3 %', 'redondea: con 97.36 % diría 97.4 %');
  assert.equal(c.seguridad('x', 0.0004), 'menos de 0.1 %');
  assert.equal(c.seguridad('x', 0), 'menos de 0.1 %');
  for (const semilla of [1, 2, 3]) {
    const e = semilla === 1 ? E : propone(lecturas({ semilla }), CANDIDATOS);
    const todo = JSON.stringify(e);
    assert.doesNotMatch(todo, /(?<![\d.,])100(?:\.0+)? ?%/, `semilla ${semilla}`);
    for (const p of e.propuestas.filter((x) => x.seguridad)) assert.ok(p.seguridad!.texto.startsWith(`${p.seguridad!.afirmacion}: `), p.id);
    for (const p of e.propuestas.filter((x) => x.efecto?.supuesto)) assert.ok(p.efecto!.texto.includes(p.efecto!.supuesto!), p.id);
  }
});

test('mismas entradas, misma huella; otro catálogo, otra huella y el supervisor lo ve', () => {
  assert.equal(huella(propone(lecturas(), CANDIDATOS)), huella(E));
  const otro = conUmbrales(CANDIDATOS, { pausar_anuncio: { probMejor: 0.95 } });
  const e2 = propone(L, otro);
  assert.notEqual(e2.catalogo.huella, E.catalogo.huella);
  assert.ok(!e2.propuestas.some((p) => E.propuestas.some((q) => q.huella === p.huella)), 'una propuesta conserva su huella con otro catálogo');
  assert.deepEqual(reglasDe(supervisaPropuestas(E, L, otro)), ['catalogo', 'reproducible']);
});

test('k por semana: como mucho k para aprobar, y lo demás que alcanza espera con su motivo', () => {
  assert.ok(E.propuestas.filter((p) => p.semaforo === 'actuar').length <= CANDIDATOS.k);
  assert.ok(E.propuestas.some((p) => p.semaforo === 'esperar' && /ya hay 3 propuestas/.test(p.espera!)), 'nada espera por la k: la prueba no distingue');
  const uno = leeCatalogo({ ...CANDIDATOS, k: 1 });
  assert.equal(propone(L, uno).propuestas.filter((p) => p.semaforo === 'actuar').length, 1);
  assert.ok(reglasDe(supervisaPropuestas(E, L, leeCatalogo({ ...CANDIDATOS, k: 2 }))).includes('k'));
});

test('la orden en modo manual: ids y valores de y para, RF-77 si un presupuesto sube, y nada que aprobar fuera de «actuar»', () => {
  const [mover] = de(E, 'mover_presupuesto');
  assert.ok(mover && mover.semaforo === 'actuar', 'no hay un movimiento para aprobar con la semilla 1');
  const o = ordenDe(mover);
  assert.equal(o.modo, 'manual');
  assert.equal(o.rf77, true);
  assert.equal(o.cambios.reduce((s, c) => s + (Number(c.para) - Number(c.de)), 0), 0, 'el total cambia');
  assert.ok(o.pasos.some((x) => x.includes(mover.objeto.id)));
  assert.equal(ordenDe(mover).orden, o.orden);
  const [pausa] = de(E, 'pausar_anuncio').filter((x) => x.semaforo === 'actuar');
  assert.equal(ordenDe(pausa!).rf77, false);
  assert.throws(() => ordenDe(de(E, 'renovar_anuncio')[0]!), /no hay nada que aprobar/);
  const nombres = L.semanas.map((s: { nombre: string }) => s.nombre);
  for (const p of E.propuestas.filter((x) => x.semaforo === 'actuar')) assert.ok(!nombres.some((n: string) => JSON.stringify(ordenDe(p)).includes(n)), `la orden de ${p.id} lleva un nombre`);
});

test('una orden abierta se sigue y no se vuelve a proponer; con el mismo export, su seguimiento espera la semana siguiente', () => {
  const [p] = de(E, 'pausar_anuncio').filter((x) => x.semaforo === 'actuar');
  const o = ordenDe(p!);
  const e = propone(L, CANDIDATOS, { ordenesAbiertas: [ordenAbiertaDe(JSON.stringify(o))] });
  assert.deepEqual(de(e, 'pausar_anuncio', p!.objeto.id), []);
  assert.deepEqual(e.seguimiento.map((x) => [x.orden, x.id, x.tipo, x.objeto, x.propuesta, x.aplicada, x.resultado]), [[o.orden, p!.id, 'pausar_anuncio', p!.objeto.id, p!.huella, 'todavia_no', 'pendiente']]);
});

test('el id corto es «P-» y hexadecimal, único en la entrega, y nunca una «T» con dígitos', () => {
  const ids = E.propuestas.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) { assert.match(id, /^P-[0-9a-f]{4,}$/); assert.doesNotMatch(id, /T\d/); }
});

test('los avisos de medición dan corregir_medicion; los informativos, no (contraprueba sin hueco)', () => {
  assert.equal(de(propone(L, CAT), 'corregir_medicion').length, 0, 'sin hueco ya sale: la prueba no distingue');
  const hueco = lecturas({ quitaDia: '2026-10-14' });
  const [c] = de(propone(hueco, CAT), 'corregir_medicion');
  assert.ok(c && c.semaforo === 'actuar', 'un día sin fila de Meta no da corregir_medicion');
  assert.match(c.accion, /volver a bajar el export diario/i);
  const [m] = de(propone(lecturas({ embudoMalo: true }), CAT), 'corregir_medicion');
  assert.ok(m && /cuadre con el registro/i.test(m.accion), 'un embudo que no cuadra no da corregir_medicion');
  for (const a of L.clinica.avisos) assert.equal(queHacerCon(a), null, `aviso sin clasificar como informativo: ${a}`);
  assert.notEqual(queHacerCon('un aviso nuevo que nadie clasificó'), null, 'lo nuevo se calla');
});

test('«no se paga» con lo observado da bajar el gasto con sus valores; «sin veredicto», medir con grupo de control', () => {
  const pobre = lecturas({ margen: 0.05 });
  const e = propone(pobre, CAT);
  const [b] = de(e, 'bajar_gasto');
  assert.ok(b && b.semaforo === 'actuar', JSON.stringify(e.propuestas.map((p) => p.tipo)));
  const [cambio] = b.cambios;
  assert.ok(Number(cambio!.para) < Number(cambio!.de));
  assert.equal(de(e, 'medir_incrementalidad').length, 0);
  assert.deepEqual(supervisaPropuestas(e, pobre, CAT).hallazgos, []);
  assert.equal(de(E, 'bajar_gasto').length, 0, 'con el margen de la clínica ya sale bajar: la prueba no distingue');
});
