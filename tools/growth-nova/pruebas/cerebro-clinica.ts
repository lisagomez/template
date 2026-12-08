/**
 * PRP-025, fase 1: la clínica sintética y su lectura.
 *  - la línea base: las tres skills del análisis (PRP-024) dan las mismas huellas que en main;
 *  - la clínica sintética trae plantado el caso del prototipo (el anuncio más barato es el que se cansa);
 *  - el aviso de RF-103 solo entre etapas iguales, y sin etapas no hay lectura;
 *  - «no se paga» solo con lo observado, y el valor de vida aparte;
 *  - el embudo: esquema estricto, cuadre con el registro y sumas;
 *  - la frecuencia tal como la da Meta, nunca promediada ni recalculada;
 *  - cada cifra con su término del glosario o su fórmula (RF-129, RF-130).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { entrada } from '../../glosario-meta/dist/index.js';
import {
  cuadraConRegistro, leeClinica, leeContactosDeMeta, leeEmbudo, leeLecturaClinica, leeSemanasDeAnuncio, resumeEmbudo,
  TERMINOS_CLINICA, TERMINOS_EMBUDO, TERMINOS_SEMANA_DE_ANUNCIO,
} from '../dist/cerebro/index.js';
import { analizaComponentes, leeComponentes } from '../dist/creativos/componentes.js';
import { analizaPruebaAB, celdasDe, leePruebaAB } from '../dist/creativos/estudio-ab.js';
import { concilia, leeRegistro, leeVentasMeta } from '../dist/creativos/conciliacion.js';
import { huella } from '../dist/comun/huella.js';
import {
  ACCION_LEAD, ACCION_MENSAJE, ACCION_PLANTADA, CASO_DEL_PROTOTIPO, clinicaPlantada, MARGEN_CLINICA, respuestaDePruebaAB, respuestaDeTitulos, ventasPlantadas,
} from '../dist/sinteticos/index.js';

const ACCIONES = [ACCION_LEAD, ACCION_MENSAJE];
const LECTURA = { tipo: 'clinica', acciones: ACCIONES, etapaMeta: 'contacto', etapaRegistro: 'paciente_nuevo', ausenteEsCero: true };
const ULTIMAS = { desde: '2026-11-02', hasta: '2026-11-23' };
const c = clinicaPlantada({ semilla: 1 });
const meta = leeContactosDeMeta(c.diario, ACCIONES, { ausenteEsCero: true });
const registro = leeRegistro(c.registro);
const semanas = leeSemanasDeAnuncio(c.semanal, ACCIONES, { ausenteEsCero: true });

test('línea base: las tres skills del análisis dan las mismas huellas que en main (el cerebro envuelve, no reescribe)', () => {
  const x = { semilla: 1, muestras: 4000 };
  const comp = analizaComponentes(leeComponentes(respuestaDeTitulos({ semilla: 1, entrega: 'al-azar' }), 'title_asset', ACCION_PLANTADA, { ausenteEsCero: true }), { dimension: 'title_asset', accion: ACCION_PLANTADA, ...x });
  const p = respuestaDePruebaAB({ semilla: 1 });
  const porcentajes = Object.fromEntries(celdasDe(p.celdas).map((k: { id: string; porcentaje: number | null }) => [k.id, k.porcentaje]));
  const ab = analizaPruebaAB(leePruebaAB(p, ACCION_PLANTADA, { ausenteEsCero: true }), { accion: ACCION_PLANTADA, porcentajes, ...x });
  const v = ventasPlantadas({ semilla: 1 });
  const con = concilia(leeVentasMeta(v.insights, ACCION_PLANTADA, { ausenteEsCero: true }), leeRegistro(v.registro), { margen: 0.37, ...x });
  // Anotadas el 2026-12-06 sobre origin/main 18182aff, antes de la primera línea del cerebro.
  assert.deepEqual({ componentes: huella(comp), prueba_ab: huella(ab), conciliacion: huella(con) }, {
    componentes: 'sha256:d4751769ad3136483bc24952b31b5e8ac071117f26be80cba777b0bf40030854',
    prueba_ab: 'sha256:410e4ca79699dd8885c7c5b9d0a618b8c92aca65dac340a52ccf9598bfb5f088',
    conciliacion: 'sha256:c5c4db2e436503506fecb209008c1ededff680efabae74e74aa4ae4b21189e33',
  });
});

test('la clínica sintética: misma semilla, misma salida; otra semilla, otra', () => {
  assert.equal(huella(clinicaPlantada({ semilla: 1 })), huella(c));
  assert.notEqual(huella(clinicaPlantada({ semilla: 2 })), huella(c));
});

test('el caso del prototipo está plantado: en limpieza, el anuncio más barato por contacto es el que se cansa', () => {
  const de = (id: string) => semanas.filter((s) => s.anuncio === id);
  const costo = (xs: typeof semanas) => xs.reduce((a, s) => a + s.gasto, 0) / xs.reduce((a, s) => a + s.contactos!, 0);
  const [a, b] = [de(CASO_DEL_PROTOTIPO.cansado), de(CASO_DEL_PROTOTIPO.otro)];
  assert.ok(costo(a.slice(-4)) < costo(b.slice(-4)), 'el cansado no es el más barato en las últimas cuatro semanas');
  assert.ok(a.at(-1)!.frecuencia! >= 3.5 && b.at(-1)!.frecuencia! < 3, 'la frecuencia no separa al cansado del otro');
  const tasa = (xs: typeof semanas) => xs.reduce((s, x) => s + x.clics, 0) / xs.reduce((s, x) => s + x.impresiones, 0);
  assert.ok(tasa(a.slice(-4)) < 0.85 * tasa(a.slice(0, 4)), 'los clics del cansado no bajan');
  assert.ok(tasa(b.slice(-4)) > 0.85 * tasa(b.slice(0, 4)), 'los clics del otro también bajan');
});

test('RF-103 entre etapas distintas: no hay aviso de «Meta se atribuye más»; hay pacientes por contacto con su intervalo', () => {
  const l = leeClinica(meta, registro, leeLecturaClinica(LECTURA), { margen: MARGEN_CLINICA });
  assert.ok(!l.avisos.some((a: string) => /Meta se atribuye más de lo registrado/.test(a)), l.avisos.join('\n'));
  assert.match(l.avisos[0], /etapas distintas/);
  const [lo, hi] = l.pacientesPorContacto!.intervalo;
  assert.ok(lo < l.total.pacientes / l.total.contactos! && l.total.pacientes / l.total.contactos! < hi);
  // Contraprueba: la conciliación a secas, sobre los mismos datos, da el aviso en falso.
  assert.ok(concilia(meta, registro).avisos.some((a: string) => /Meta se atribuye más de lo registrado/.test(a)), 'la conciliación ya no daba el aviso: la prueba no distingue');
  // Entre etapas iguales el aviso sigue: si Meta cuenta pacientes y cuenta más que el registro, algo cuenta de más.
  const iguales = leeClinica(meta, registro, leeLecturaClinica({ ...LECTURA, etapaMeta: 'paciente_nuevo' }));
  assert.ok(iguales.avisos.some((a: string) => /Meta se atribuye más de lo registrado/.test(a)));
  assert.equal(iguales.pacientesPorContacto, null);
});

test('sin etapas declaradas no hay lectura, y una etapa que no existe tampoco', () => {
  const sin = (clave: string) => Object.fromEntries(Object.entries(LECTURA).filter(([k]) => k !== clave));
  assert.throws(() => leeLecturaClinica(sin('etapaMeta')), /etapaMeta/);
  assert.throws(() => leeLecturaClinica(sin('etapaRegistro')), /etapaRegistro/);
  assert.throws(() => leeLecturaClinica({ ...LECTURA, etapaRegistro: 'contacto' }), /etapaRegistro/);
  assert.throws(() => leeLecturaClinica({ ...LECTURA, margen: 0.4 }), /margen/);
  assert.throws(() => leeLecturaClinica({ ...LECTURA, acciones: [] }), /acciones/);
});

test('«no se paga» solo con lo observado; el valor de vida sale aparte, como supuesto, y no lo cambia', () => {
  const poco = { ...registro, ventas: registro.ventas.map((v) => ({ ...v, total: Math.round(v.total * 5) / 100 })) };
  const vida = { porPaciente: 1_000_000, fuente: 'lo que dijo la clínica, sin base' };
  const sin = leeClinica(meta, poco, leeLecturaClinica(LECTURA), { margen: MARGEN_CLINICA });
  const con = leeClinica(meta, poco, leeLecturaClinica(LECTURA), { margen: MARGEN_CLINICA, valorDeVida: vida });
  assert.equal(sin.concluyente!.tipo, 'no-se-paga');
  assert.deepEqual(con.concluyente, sin.concluyente, 'el valor de vida movió lo concluyente');
  assert.equal(con.valorDeVida!.supuesto, true);
  assert.match(con.valorDeVida!.texto, /Supuesto, no observado.*No entra a lo concluyente/);
  // Contraprueba: con lo cobrado de verdad, el MER pasa el equilibrio y no hay «no se paga», ni un «se paga».
  const real = leeClinica(meta, registro, leeLecturaClinica(LECTURA), { margen: MARGEN_CLINICA });
  assert.equal(real.concluyente!.tipo, 'sin-veredicto');
  assert.match(real.concluyente!.texto, /no dice que se pague/);
  assert.throws(() => leeClinica(meta, registro, leeLecturaClinica(LECTURA), { margen: 0 }), /margen/);
  assert.throws(() => leeClinica(meta, registro, leeLecturaClinica(LECTURA), { margen: 0.4, valorDeVida: { porPaciente: 5000, fuente: ' ' } }), /fuente/);
});

test('el embudo tiene esquema estricto: cada error por su campo', () => {
  const base = leeEmbudo(c.embudo);
  const con = (cambio: (f: (typeof base.filas)[number]) => object) => ({ ...c.embudo, filas: [cambio({ ...base.filas[0]! }), ...base.filas.slice(1)] });
  assert.throws(() => leeEmbudo(con((f) => ({ ...f, llegaron: f.agendadas + 1 }))), /llegaron/);
  assert.throws(() => leeEmbudo(con((f) => ({ ...f, iniciaron: f.llegaron + 1 }))), /iniciaron/);
  assert.throws(() => leeEmbudo(con((f) => ({ ...f, dijeronAnuncio: f.llegaron + 1 }))), /dijeronAnuncio/);
  assert.throws(() => leeEmbudo(con((f) => ({ ...f, semana: '2026-09-08' }))), /lunes/);
  assert.throws(() => leeEmbudo(con((f) => ({ ...f, paciente: 'Ana' }))), /paciente/);
  assert.throws(() => leeEmbudo({ ...c.embudo, filas: [...c.embudo.filas, c.embudo.filas[0]] }), /repetidas/);
  assert.throws(() => leeEmbudo({ ...c.embudo, metaAsistencia: { valor: 0.75 } }), /base/);
});

test('el embudo cuadra con el registro de RF-104; uno alterado o de otro periodo, no', () => {
  const e = leeEmbudo(c.embudo);
  assert.deepEqual(cuadraConRegistro(e, registro), { cuadra: true, periodo: true, diferencias: [] });
  const f0 = e.filas[0]!;
  const alterado = { ...e, filas: [{ ...f0, agendadas: f0.agendadas + 1, llegaron: f0.llegaron + 1, iniciaron: f0.iniciaron + 1 }, ...e.filas.slice(1)] };
  const r = cuadraConRegistro(alterado, registro);
  assert.equal(r.cuadra, false);
  assert.deepEqual(r.diferencias.map((d: { semana: string }) => d.semana), [f0.semana]);
  assert.equal(cuadraConRegistro({ ...e, hasta: '2026-11-22' }, registro).cuadra, false);
});

test('las sumas del embudo cuadran: las campañas suman lo de anuncios, y el gasto es el del export diario', () => {
  const r = resumeEmbudo(leeEmbudo(c.embudo), semanas, ULTIMAS);
  for (const k of ['gasto', 'contactos', 'agendadas', 'llegaron', 'iniciaron', 'cobrado'] as const) {
    const suma = r.campanas.reduce((s, x) => s + (x[k] ?? 0), 0);
    assert.ok(Math.abs(suma - (r.deAnuncios[k] ?? 0)) < 0.01, `${k}: ${suma} contra ${r.deAnuncios[k]}`);
  }
  const diario = (c.diario.data as { date_start: string; spend: string }[]).filter((f) => f.date_start >= ULTIMAS.desde && f.date_start <= '2026-11-29');
  assert.ok(Math.abs(diario.reduce((s, f) => s + Number(f.spend), 0) - r.deAnuncios.gasto) < 0.05);
  // Las personas que hicieron clic son las del campo único de Meta, no los clics (S11 del revisor de la fase 8).
  const semanal = (c.semanal.data as { date_start: string; clicks: string; unique_inline_link_clicks: string }[]).filter((f) => f.date_start >= ULTIMAS.desde && f.date_start <= '2026-11-29');
  const unicos = semanal.reduce((s, f) => s + Number(f.unique_inline_link_clicks), 0);
  assert.notEqual(unicos, semanal.reduce((s, f) => s + Number(f.clicks), 0), 'los sintéticos no distinguen clics de personas: la prueba sería ciega');
  assert.equal(r.deAnuncios.clicsUnicos, unicos);
  for (const x of [...r.campanas, r.deAnuncios, r.sinCampana]) assert.ok(x.agendadas >= x.llegaron && x.llegaron >= x.iniciaron);
  assert.equal(r.sinCampana.costoPorCita, null, 'lo que no viene de una campaña no tiene costo por cita');
  assert.ok(Math.abs(r.deAnuncios.costoPorCita! - r.deAnuncios.gasto / r.deAnuncios.agendadas) < 1e-9);
});

test('la frecuencia es la que da Meta: no se recalcula, y las filas que llevarían a promediarla se rechazan', () => {
  const filas = c.semanal.data as Record<string, string>[];
  const i = filas.findIndex((f) => Math.abs(Number(f.frequency) - Number(f.impressions) / Number(f.reach)) > 1e-3);
  assert.ok(i >= 0, 'la clínica sintética no separa la frecuencia de Meta de impresiones ÷ alcance');
  assert.equal(semanas[i]!.frecuencia, Number(filas[i]!.frequency));
  const una = (cambio: Record<string, unknown>) => ({ data: [{ ...filas[0], ...cambio }] });
  assert.throws(() => leeSemanasDeAnuncio(una({ date_stop: filas[0]!.date_start }), ACCIONES), /time_increment=7/);
  assert.throws(() => leeSemanasDeAnuncio(una({ hourly_stats_aggregated_by_advertiser_time_zone: '00:00:00 - 00:59:59' }), ACCIONES), /horario/);
  assert.throws(() => leeSemanasDeAnuncio(una({ frequency: '0' }), ACCIONES), /frecuencia 0/);
  assert.throws(() => leeSemanasDeAnuncio(una({ account_id: 'act_1' }), ACCIONES), /no pide/);
  assert.throws(() => leeSemanasDeAnuncio({ data: [filas[0], filas[0]] }, ACCIONES), /repite la semana/);
});

test('cada cifra tiene su término: entrada del glosario o fórmula propia (RF-129, RF-130)', () => {
  for (const t of [...TERMINOS_CLINICA, ...TERMINOS_EMBUDO, ...TERMINOS_SEMANA_DE_ANUNCIO]) {
    if ('glosario' in t) assert.doesNotThrow(() => entrada(t.glosario), `${t.campo}: ${t.glosario} no está en el glosario`);
    else assert.ok(t.formula.length > 10, `${t.campo} sin fórmula`);
  }
  const campos = (ts: readonly { campo: string }[]) => new Set(ts.map((t) => t.campo));
  const numericos = (o: object) => Object.entries(o).filter(([, v]) => typeof v === 'number' || (v && typeof v === 'object' && 'media' in v)).map(([k]) => k);
  const l = leeClinica(meta, registro, leeLecturaClinica(LECTURA), { margen: MARGEN_CLINICA });
  const deClinica = [...numericos(l.total), 'pacientesPorContacto', 'equilibrio', 'contribucionPorPaciente'];
  const deEmbudo = numericos(resumeEmbudo(leeEmbudo(c.embudo), semanas, ULTIMAS).deAnuncios);
  const deSemana = numericos(semanas[0]!);
  for (const [ks, ts] of [[deClinica, TERMINOS_CLINICA], [deEmbudo, TERMINOS_EMBUDO], [deSemana, TERMINOS_SEMANA_DE_ANUNCIO]] as const) {
    const faltan = ks.filter((k) => !campos(ts).has(k));
    assert.deepEqual(faltan, [], `cifras sin término: ${faltan.join(', ')}`);
  }
});

test('la regla de Meta sobre conversiones personalizadas de salud está en el glosario, con su cita y lo que no dice', () => {
  const e = entrada('regla_conversiones_personalizadas_salud');
  assert.match(e.definicion.url, /^https:\/\/developers\.facebook\.com\//);
  assert.match(e.definicion.texto, /September 2, 2025.*health conditions/);
  assert.ok(e.trampas.some((t: string) => /México/.test(t)), 'no dice que la página calla dónde aplica');
});
