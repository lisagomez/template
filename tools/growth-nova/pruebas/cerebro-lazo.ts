/**
 * PRP-025, fase 6: el lazo dinámico de punta a punta.
 *  - ocho semanas de una clínica sintética: lote → propuestas → decisiones plantadas → órdenes aplicadas o no → lote
 *    siguiente → seguimiento → propuestas nuevas, por el camino de la skill y con el supervisor cada semana;
 *  - «aplicada» acierta donde el export lo muestra (una pausa a media semana se ve con la semana siguiente), y dice «no se
 *    puede saber» donde no; el presupuesto movido o bajado se lee del gasto diario;
 *  - el resultado cae del lado de lo plantado o no es concluyente; la temporada refuta una orden aplicada, y por eso todo
 *    seguimiento dice «antes y después, no causa»;
 *  - lo no decidido queda superado, lo que tiene una orden abierta no se vuelve a proponer, y la orden vence con su lote;
 *  - una corrida repetida da las mismas huellas, y la evidencia de las réplicas se reproduce;
 *  - por el CLI y la base, el mismo lazo da las mismas entregas, con el seguimiento en el paquete y en el listado.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ANTES_Y_DESPUES, cargaCatalogo, conUmbrales, ordenDe, sigue, supervisaPropuestas, type Propuesta } from '../dist/cerebro/index.js';
import { huella } from '../dist/comun/huella.js';
import { correLazo, ladoDe, lunesDeLaSemana, mideSeguimiento, observaLazo, plantaDe, semillaDeReplica, type Lazo, type Politica, type QueHace } from '../dist/laboratorio/index.js';
import { CAMPANAS_CLINICA, type Cambio } from '../dist/sinteticos/index.js';
import { A, aplicando, cargaClinica, decide, limpia, mundo, pide } from './_mundo.ts';

const CAT = cargaCatalogo();
const DIA = 864e5;

/** La política de la clínica del lazo: por anuncio, aplicar a tiempo, aplicar tarde, aprobar sin aplicar o rechazar. */
const POLITICA: Politica = (p) => {
  const q: Record<string, QueHace> = {
    '120240000000030031': { decision: 'aprueba', aplica: true },
    '120240000000030012': { decision: 'aprueba', aplica: true, diasTarde: 3 },
    '120240000000030041': { decision: 'aprueba', aplica: false },
    '120240000000030022': { decision: 'rechaza' },
  };
  if (p.tipo === 'pausar_anuncio') return q[p.objeto.id] ?? null;
  if (p.tipo === 'mejorar_asistencia') return { decision: 'aprueba', aplica: true, asistencia: 0.9 };
  if (p.tipo === 'medir_incrementalidad') return { decision: 'aprueba', aplica: true };
  return null;
};
const OPCIONES = { semilla: 1, desde: 4, hasta: 11, politica: POLITICA } as const;
const L: Lazo = correLazo(OPCIONES);
const de = (l: Lazo, tipo: string, objeto?: string) => l.seguidos.filter((x) => x.seguimiento.tipo === tipo && (objeto == null || x.seguimiento.objeto === objeto));

test('ocho semanas: lote → propuestas → decisiones → órdenes → lote siguiente → seguimiento → propuestas nuevas', () => {
  assert.equal(L.semanas.length, 8, 'al menos seis lotes semanales');
  assert.ok(L.ordenes.length >= 4, `${L.ordenes.length} órdenes`);
  assert.ok(L.ordenes.some((o) => o.aplica) && L.ordenes.some((o) => !o.aplica), 'unas se aplican y otras no');
  assert.ok(L.cambios.some((c) => c.tipo === 'pausa') && L.cambios.some((c) => c.tipo === 'asistencia'), 'lo aplicado entra a la clínica');
  // Cada orden se sigue desde la semana siguiente hasta que vence con su lote (30 días), y después no.
  for (const o of L.ordenes) {
    const semanas = L.semanas.map((s, i) => ({ w: OPCIONES.desde + i, s })).filter(({ s }) => s.entrega.seguimiento.some((x) => x.orden === o.orden.orden)).map(({ w }) => w);
    const esperadas = L.semanas.map((_, i) => OPCIONES.desde + i).filter((w) => w > o.semana && (w - o.semana) * 7 * DIA < 30 * DIA);
    assert.deepEqual(semanas, esperadas, `${o.orden.orden} (${o.orden.tipo}, semana ${o.semana})`);
  }
  // Con lo aplicado, cambian las propuestas: el anuncio pausado ya no está activo y no se compara.
  const pausados = L.ordenes.filter((o) => o.aplica && o.orden.tipo === 'pausar_anuncio').map((o) => o.orden.objeto.id);
  const ultima = L.semanas.at(-1)!.entrega;
  assert.ok(pausados.length && !ultima.propuestas.some((p) => p.objetos.pausa.some((a) => pausados.includes(a))), 'se vuelve a proponer pausar un anuncio ya pausado');
});

test('lo no decidido queda superado; lo que tiene una orden abierta no se vuelve a proponer', () => {
  for (let i = 1; i < L.semanas.length; i++) {
    const antes = new Set(L.semanas[i - 1]!.entrega.propuestas.map((p) => p.huella));
    assert.ok(!L.semanas[i]!.entrega.propuestas.some((p) => antes.has(p.huella)), `la semana ${L.semanas[i]!.hasta} repite una propuesta de la anterior`);
    const abiertas = L.semanas[i]!.entrega.seguimiento;
    const repetida = L.semanas[i]!.entrega.propuestas.find((p) => abiertas.some((x) => x.tipo === p.tipo && x.objeto === p.objeto.id));
    assert.equal(repetida, undefined, 'se volvió a proponer lo que tiene una orden abierta');
  }
});

test('«aplicada» acierta donde el export lo muestra: a tiempo, a media semana (se ve con la siguiente) y sin aplicar', () => {
  const pausas = de(L, 'pausar_anuncio');
  assert.ok(pausas.length);
  for (const x of pausas) assert.equal(x.seguimiento.aplicada, x.aplicadaVisible ? 'si' : 'no', `${x.seguimiento.objeto} con el export hasta ${x.hasta}`);
  const tarde = de(L, 'pausar_anuncio', '120240000000030012').map((x) => x.seguimiento.aplicada);
  assert.deepEqual(tarde.slice(0, 2), ['no', 'si'], 'a media semana: con impresiones esa semana, sin ellas la siguiente');
  assert.ok(de(L, 'pausar_anuncio', '120240000000030041').every((x) => x.seguimiento.aplicada === 'no'), 'aprobada y sin aplicar');
  const [sinAplicar] = de(L, 'pausar_anuncio', '120240000000030041');
  assert.match(sinAplicar!.seguimiento.comoSeSabe, /sigue con impresiones/);
  // Lo que el export no muestra no se supone.
  for (const t of ['mejorar_asistencia', 'medir_incrementalidad']) {
    const xs = de(L, t);
    assert.ok(xs.length, `sin ${t} en el lazo`);
    for (const x of xs) { assert.equal(x.seguimiento.aplicada, 'no_se_puede_saber'); assert.match(x.seguimiento.comoSeSabe, /no se puede saber con este export/); }
  }
});

test('el resultado cae del lado de lo plantado, o no es concluyente; todo seguimiento dice «antes y después, no causa»', () => {
  for (const x of L.seguidos) {
    assert.equal(x.seguimiento.alcance, ANTES_Y_DESPUES);
    const o = x.seguimiento.observado;
    if (x.metrica == null || !o || x.seguimiento.resultado === 'no_concluyente') continue;
    assert.equal(x.seguimiento.resultado, ladoDe(x.metrica, o.umbral, x.seRefutaSi), `${x.seguimiento.tipo} ${x.seguimiento.objeto}`);
  }
  const resultado = (tipo: string, objeto?: string) => de(L, tipo, objeto).map((x) => x.seguimiento.resultado);
  assert.ok(resultado('mejorar_asistencia').every((r) => r === 'se_sostiene'), 'la asistencia llevada al 90 %: un efecto grande');
  assert.equal(resultado('pausar_anuncio', '120240000000030041')[0], 'no_concluyente', 'sin aplicar, el efecto plantado es menor que el ruido');
  assert.ok(resultado('medir_incrementalidad').every((r) => r === 'no_se_puede_saber'));
  // Una semana de una pausa rara vez alcanza el nivel del catálogo: se dice «no concluyente», no se adivina.
  assert.ok(resultado('pausar_anuncio').includes('no_concluyente'));
  // El rango es el del catálogo, y el texto dice el nivel y la regla.
  const [x] = de(L, 'mejorar_asistencia');
  assert.match(x!.seguimiento.texto, new RegExp(`rango del ${CAT.metodo.nivelDelSeguimiento * 100} %\\). La regla: no bajar de [\\d.]+ %\\. Se sostiene\\.`));
});

test('la temporada refuta una orden aplicada: antes y después no es causa (contraprueba: sin temporada, se sostiene)', () => {
  // Con cuatro veces el gasto, una semana alcanza para que la pausa con un efecto grande sea concluyente.
  const grandes = CAMPANAS_CLINICA.map((c) => ({ ...c, gastoPorDia: c.gastoPorDia * 4 }));
  const pausa: Politica = (p) => (p.tipo === 'pausar_anuncio' ? { decision: 'aprueba', aplica: true } : null);
  const corre = (temporada: Cambio[]) => de(correLazo({ semilla: 1, desde: 4, hasta: 5, campanas: grandes, temporada, politica: pausa }), 'pausar_anuncio', '120240000000030031')[0]!;
  const sin = corre([]), con = corre([{ tipo: 'temporada', factor: 0.5, desde: lunesDeLaSemana(5) }]);
  assert.equal(sin.seguimiento.resultado, 'se_sostiene');
  assert.equal(con.seguimiento.aplicada, 'si', 'la orden se aplicó igual');
  assert.equal(con.seguimiento.resultado, 'refutada');
  assert.equal(ladoDe(con.metrica!, con.seguimiento.observado!.umbral, con.seRefutaSi), 'refutada', 'la verdad plantada también cae del lado refutado');
  assert.equal(con.seguimiento.alcance, ANTES_Y_DESPUES);
});

test('el presupuesto se lee del gasto diario: mover (con un catálogo de prueba) y bajar el gasto (una clínica que no se paga)', () => {
  const mover = conUmbrales(CAT, { pausar_anuncio: { probMejor: null }, mover_presupuesto: { probMejor: 0.9, diferencia: 0.15 } }, '0.0.0-prueba-mover');
  const m = correLazo({ semilla: 1, desde: 4, hasta: 8, catalogo: mover, politica: (p, w) => (p.tipo === 'mover_presupuesto' ? { decision: 'aprueba', aplica: w % 2 === 0 } : null) });
  const movidas = de(m, 'mover_presupuesto');
  assert.ok(movidas.some((x) => x.seguimiento.aplicada === 'si') && movidas.some((x) => x.seguimiento.aplicada === 'no'), movidas.map((x) => x.seguimiento.aplicada).join(','));
  for (const x of movidas) assert.equal(x.seguimiento.aplicada, x.aplicadaVisible ? 'si' : 'no');
  assert.ok(movidas.every((x) => x.seguimiento.observado?.metrica === 'lo cobrado por cada mil gastados en el conjunto'));

  const baratas = CAMPANAS_CLINICA.map((c) => ({ ...c, ticket: c.ticket * 0.08 }));
  const b = correLazo({ semilla: 1, desde: 4, hasta: 6, campanas: baratas, politica: (p, w) => (p.tipo === 'bajar_gasto' ? { decision: 'aprueba', aplica: w === 4 } : null) });
  const bajadas = de(b, 'bajar_gasto');
  assert.ok(bajadas.length && bajadas.every((x) => x.seguimiento.aplicada === (x.aplicadaVisible ? 'si' : 'no')));
  // El MER es observado: se compara tal cual, sin rango, y nunca sale «no concluyente».
  for (const x of bajadas) {
    const r = x.seguimiento.observado!.rango;
    assert.ok(r[0] === r[1] && r[1] === r[2], 'el MER va sin rango');
    assert.notEqual(x.seguimiento.resultado, 'no_concluyente');
  }
});

test('una corrida repetida da las mismas huellas; otra semilla, otras', () => {
  const otra = correLazo(OPCIONES);
  assert.deepEqual(otra.semanas.map((s) => s.huellaResultado), L.semanas.map((s) => s.huellaResultado));
  assert.equal(huella(otra.seguidos), huella(L.seguidos));
  assert.notDeepEqual(correLazo({ ...OPCIONES, semilla: 2, hasta: 6 }).semanas.map((s) => s.huellaResultado), L.semanas.slice(0, 3).map((s) => s.huellaResultado));
});

test('el supervisor juzga también el seguimiento: una cifra retocada o lenguaje causal no pasan', () => {
  const i = L.semanas.findIndex((s) => s.entrega.seguimiento.some((x) => x.observado));
  const s = L.semanas[i]!;
  const k = s.entrega.seguimiento.findIndex((x) => x.observado);
  const retoca = (cambio: (t: string) => string) => ({ ...s.entrega, seguimiento: s.entrega.seguimiento.map((x, j) => (j === k ? { ...x, texto: cambio(x.texto) } : x)) });
  const juicio = (e: unknown) => supervisaPropuestas(e, s.lecturas, CAT, s.previas);
  assert.deepEqual(juicio(s.entrega).hallazgos, []);
  const reglas = (e: unknown) => [...new Set(juicio(e).hallazgos.map((h) => h.regla))].sort();
  assert.ok(reglas(retoca((t) => t.replace(/de ([\d.]+)/, (_, n: string) => `de ${(Number(n) + 0.1).toFixed(1)}`))).includes('cifra_derivada'));
  assert.ok(reglas(retoca((t) => `${t} Subió porque se pausó el anuncio.`)).includes('causal_sin_azar'));
  // En ninguna fila, aplicada o no: el supervisor no deja pasar causa en el seguimiento de nadie (S12 del revisor de la fase 8).
  const aplicadas = new Set<string>();
  for (const w of L.semanas) {
    w.entrega.seguimiento.forEach((x, j) => {
      const e = { ...w.entrega, seguimiento: w.entrega.seguimiento.map((y, jj) => (jj === j ? { ...y, texto: `${y.texto} Subió porque se pausó el anuncio.` } : y)) };
      const r = supervisaPropuestas(e, w.lecturas, CAT, w.previas).hallazgos.map((h) => h.regla);
      assert.ok(r.includes('causal_sin_azar'), `${x.orden} (aplicada: ${x.aplicada}) dejó pasar lenguaje causal`);
      aplicadas.add(x.aplicada);
    });
  }
  assert.ok(aplicadas.has('si') && aplicadas.has('no'), `el lazo no trae filas aplicadas y sin aplicar: ${[...aplicadas]}`);
  // Sin el rótulo, la entrega no pasa su esquema.
  const sinRotulo = { ...s.entrega, seguimiento: s.entrega.seguimiento.map((x, j) => (j === k ? { ...x, alcance: 'antes y después' } : x)) };
  assert.deepEqual(reglas(sinRotulo), ['esquema']);
});

test('una asistencia con el rango casi en 100 % no se escribe «100 %»: se trunca, y el supervisor la deja pasar', () => {
  const l = correLazo({ semilla: 1, desde: 4, hasta: 5, politica: (p) => (p.tipo === 'mejorar_asistencia' ? { decision: 'aprueba', aplica: true, asistencia: 0.999 } : null) });
  const [x] = de(l, 'mejorar_asistencia');
  assert.ok(x!.seguimiento.observado!.rango[2] >= 0.9995, 'el rango no llega cerca de 1: la prueba no ejercita el truncado');
  assert.match(x!.seguimiento.texto, / a 99\.9 %/);
  assert.doesNotMatch(x!.seguimiento.texto, /100(\.0)? %/);
});

test('la evidencia del seguimiento se reproduce, y con el nivel del catálogo cumple el criterio del laboratorio (contraprueba: sin rango, no)', () => {
  const E = JSON.parse(readFileSync(new URL('../evidencia/seguimiento-cerebro.json', import.meta.url), 'utf8')) as {
    n: number; semilla: number; metodo: Record<string, string>; reproducible: { replicas: number; huella: string };
    versiones: { catalogo: { version: string } }; medida: ReturnType<typeof mideSeguimiento>;
  };
  for (const k of ['replicas', 'lazo', 'politica', 'verdad', 'aplicada', 'veredicto', 'banda', 'sinRango']) assert.ok(E.metodo[k]?.length, `sin método: ${k}`);
  assert.equal(E.versiones.catalogo.version, CAT.version, 'la evidencia es de otro catálogo');
  const obs = Array.from({ length: E.reproducible.replicas }, (_, r) => observaLazo(semillaDeReplica(E.semilla, r)));
  assert.equal(huella(obs), E.reproducible.huella, 'la medida no se reproduce');
  const { aplicada, veredictos } = E.medida;
  assert.ok(E.n >= 200 && veredictos.ordenes >= 500, 'pocas réplicas');
  assert.equal(aplicada.aciertos, aplicada.lecturas, '«aplicada» no acierta siempre donde el export lo muestra');
  const elegido = veredictos.porNivel.find((v) => v.nivel === CAT.metodo.nivelDelSeguimiento)!;
  assert.ok(elegido.tasaAlRevesDeConcluyentes!.banda[1] <= CAT.criterio.topeDeDaninas, `al revés hasta ${elegido.tasaAlRevesDeConcluyentes!.banda[1]}`);
  assert.ok(veredictos.sinRango.tasaAlReves!.banda[0] > CAT.criterio.topeDeDaninas, 'sin rango debería decir al revés más que el tope');
  assert.ok(mideSeguimiento(obs).veredictos.ordenes > 0);
});

const diaMas = (s: string, n: number) => new Date(Date.parse(s) + n * DIA).toISOString().slice(0, 10);

test('por el CLI y la base: el mismo lazo da las mismas entregas; el seguimiento va en el paquete y, en códigos, en el listado', async () => {
  const m = await mundo();
  try {
    const cambios: Cambio[] = [];
    const huellas: string[] = [];
    let anulaAplicada: string | null = null;
    const desde = OPCIONES.desde, hasta = desde + 5;
    for (let w = desde; w <= hasta; w++) {
      m.fija(new Date(Date.parse(diaMas(lunesDeLaSemana(w), 7)) + 12 * 3600e3));
      const l = await cargaClinica(m, A, m.clinica(OPCIONES.semilla, { semanas: w, cambios: [...cambios] }));
      const { paquete, actuar } = await pide(m, A, [l.semanas, l.clinica, l.embudo]);
      huellas.push(huella(paquete.propuestas));
      // Una orden que el export ya muestra aplicada no se anula, tampoco por el CLI (H4 del revisor de la fase 8). En seco: no cambia el lazo.
      const si = paquete.propuestas.seguimiento.find((x) => x.aplicada === 'si');
      if (si && !anulaAplicada) anulaAplicada = (await decide(m, A, { huella: si.propuesta }, 'anula', m.escrito(`Anulo la orden de ${si.id}`), '--motivo', 'cambio_de_plan')).salida;
      if (paquete.propuestas.seguimiento.length) {
        assert.match(paquete.mensaje, /^Lo que ya aprobó:$/m);
        for (const x of paquete.propuestas.seguimiento) assert.ok(paquete.mensaje.includes(`• ${x.id} (orden ${x.orden}): ${x.comoSeSabe} ${x.texto}`), x.orden);
        assert.ok(paquete.mensaje.includes(ANTES_Y_DESPUES));
      }
      for (const p of actuar as Propuesta[]) {
        const q = POLITICA(p, w);
        if (!q) continue;
        const rechaza = q.decision === 'rechaza';
        const r = await decide(m, A, p, q.decision, m.escrito(`${rechaza ? 'Rechazo' : 'Apruebo'} ${p.id}`), ...(rechaza ? ['--motivo', 'prefiere_esperar'] : []), ...aplicando);
        assert.equal(r.codigo, 0, r.salida);
        if (q.decision === 'aprueba' && q.aplica) cambios.push(...(plantaDe(ordenDe(p), q, diaMas(p.refutacion!.revisaConSemana, q.diasTarde ?? 0), CAMPANAS_CLINICA) ?? []));
      }
    }
    assert.deepEqual(huellas, correLazo({ ...OPCIONES, hasta }).semanas.map((s) => s.huellaResultado), 'el CLI y la base no dan las mismas entregas que el lazo');
    // En pantalla, el seguimiento va en códigos: ni sus textos ni una cifra.
    const lista = await m.corre('anuncios-propuestas', '--inquilino', A.espacio);
    assert.equal(lista.codigo, 0, lista.salida);
    assert.match(lista.salida, /O-[0-9a-f]{12} +pausar_anuncio +sha256:[0-9a-f]{64} +vigente {2}· aplicada: (si|no) · regla: (se_sostiene|refutada|no_concluyente)/);
    assert.match(lista.salida, /medir_incrementalidad .*vigente {2}· aplicada: no_se_puede_saber · regla: no_se_puede_saber/);
    // La vencida ya no se sigue: sale sin códigos.
    assert.match(lista.salida, /O-[0-9a-f]{12} +mejorar_asistencia +sha256:[0-9a-f]{64} +vencida$/m);
    assert.ok(limpia(lista.salida) && !/%|por cada mil|\$|rango del/.test(lista.salida), lista.salida);
    assert.ok(anulaAplicada, 'el lazo no trajo una orden aplicada: la prueba no distingue');
    assert.match(anulaAplicada, /\(orden-aplicada\)/, anulaAplicada);
  } finally { m.limpia(); }
});

test('los tipos que el lazo no ejercita: corregir la medición se ve en los avisos; lanzar o cerrar una prueba, y medir, no se suponen', () => {
  const s = L.semanas[2]!;
  const orden = (tipo: Propuesta['tipo'], revisa: string, refutacion: Partial<Propuesta['refutacion'] & object> = {}) => ({
    orden: 'O-000000000000', id: 'P-0000', tipo, objeto: 'cuenta', propuesta: `sha256:${'0'.repeat(64)}`, cambios: [],
    refutacion: { metrica: 'm', objeto: 'cuenta', seRefutaSi: 'sigue_el_aviso' as const, umbral: null, revisaConSemana: revisa, texto: 't', ...refutacion },
  });
  const fija = { semilla: 1, muestras: 4000 }, nivel = CAT.metodo.nivelDelSeguimiento;
  const conAviso = { ...s.lecturas, clinica: { ...s.lecturas.clinica!, avisos: ['2026-09-09 sin fila de Meta'] } };
  const corregida = sigue(orden('corregir_medicion', s.hasta), s.lecturas, fija, nivel).seguimiento;
  const sinCorregir = sigue(orden('corregir_medicion', s.hasta), conAviso, fija, nivel).seguimiento;
  assert.deepEqual([corregida.aplicada, corregida.resultado], ['si', 'se_sostiene']);
  assert.deepEqual([sinCorregir.aplicada, sinCorregir.resultado], ['no', 'refutada']);
  const antes = sigue(orden('corregir_medicion', diaMas(s.hasta, 7)), conAviso, fija, nivel).seguimiento;
  assert.deepEqual([antes.aplicada, antes.resultado], ['todavia_no', 'pendiente'], 'antes de la semana de revisión, nada');
  for (const tipo of ['lanzar_prueba_ab', 'cerrar_prueba_ab', 'medir_incrementalidad'] as const) {
    const x = sigue(orden(tipo, s.hasta, { seRefutaSi: 'no_aparece' }), s.lecturas, fija, nivel).seguimiento;
    assert.deepEqual([x.aplicada, x.resultado], ['no_se_puede_saber', 'no_se_puede_saber'], tipo);
    assert.match(x.comoSeSabe, /no se puede saber con este export/);
  }
  assert.throws(() => sigue(orden('renovar_anuncio', s.hasta), s.lecturas, fija, nivel), /no da orden/);
});

test('la clínica sintética: el presupuesto del anuncio pausado se queda en su conjunto, como en Meta', () => {
  const pausa = L.ordenes.find((o) => o.aplica && o.orden.tipo === 'pausar_anuncio' && o.cambios?.[0]?.desde === o.orden.refutacion.revisaConSemana)!;
  const c = CAMPANAS_CLINICA.find((x) => x.anuncios.some((a) => a.id === pausa.orden.objeto.id))!;
  const semana = L.semanas.find((s) => s.hasta === pausa.orden.refutacion.revisaConSemana)!;
  const filas = semana.lecturas.semanas!.filter((f) => f.conjunto === c.conjunto && f.semana === semana.hasta);
  const gasto = filas.reduce((t, f) => t + f.gasto, 0);
  assert.ok(Math.abs(gasto / (7 * c.gastoPorDia) - 1) < 0.15, `el conjunto gastó ${gasto} con un anuncio pausado`);
  assert.equal(filas.find((f) => f.anuncio === pausa.orden.objeto.id)!.gasto, 0);
});
