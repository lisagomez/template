#!/usr/bin/env node
/**
 * Componentes del anuncio desde la terminal. No llama a Meta ni usa token:
 *   consulta --dimension title_asset [--nivel ad]       la consulta de Insights a pedir, revisada contra el glosario
 *   analiza --entrada respuesta.json --dimension title_asset --accion offsite_conversion.fb_pixel_purchase
 *           [--ausente-es-cero] [--semilla 1] [--salida analisis.json]
 *   consulta-ab                                          las lecturas de una prueba A/B de Meta (celdas e Insights)
 *   analiza-ab --entrada prueba.json --accion offsite_conversion.fb_pixel_purchase [--control <celda>]
 *              [--ausente-es-cero] [--semilla 1] [--salida celdas.json] [--evolucion evolucion.json]
 * `analiza` lee la respuesta que alguien ya bajó (una página, una lista de páginas o la lista de filas); `analiza-ab`,
 * un JSON `{celdas, insights}` con la respuesta de `/<AD_STUDY_ID>/cells` y la de los Insights diarios.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { analizaComponentes, consultaDeComponente, leeComponentes, type EstimacionDeComponente } from './componentes.js';
import { ALCANCE_PRUEBA_AB, UMBRAL_META, analizaPruebaAB, celdasDe, consultaDePruebaAB, leePruebaAB, type AnalisisDePruebaAB } from './estudio-ab.js';

const args = process.argv.slice(2);
const opcion = (n: string): string | undefined => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const exige = (n: string): string => { const v = opcion(n); if (!v) throw new Error(`falta --${n}`); return v; };
const r = (x: number | null | undefined, d = 2) => (x == null ? null : Math.round(x * 10 ** d) / 10 ** d);
const tri = (n: string, t: readonly [number, number, number] | null, f = 1, d = 2): Record<string, number | null> => ({ [`${n}_lo`]: r(t ? t[0] * f : null, d), [n]: r(t ? t[1] * f : null, d), [`${n}_hi`]: r(t ? t[2] * f : null, d) });

type Celda = string | number | null;

function fila(c: EstimacionDeComponente): Record<string, Celda> {
  return {
    componente: c.componente, etiqueta: c.etiqueta, estado: c.estado, motivo: c.motivo,
    impresiones: c.impresiones, clics: c.clics, gasto: r(c.gasto), conversiones: c.conversiones, valor: r(c.valor),
    ...tri('ctr', c.ctr, 100), ...tri('conv_mil_imp', c.conversionesPorMilImpresiones, 1, 3), ...tri('costo_conversion', c.costoPorConversion), ...tri('roas', c.roas),
    p_mejor_pct: r(c.probMejor == null ? null : c.probMejor * 100), perdida_esperada: r(c.perdidaEsperada, 4), reparto_sugerido_pct: r(c.repartoSugerido == null ? null : c.repartoSugerido * 100),
  };
}

function principal(): void {
  const cmd = args[0];
  if (cmd === 'consulta') {
    const c = consultaDeComponente(exige('dimension'), (opcion('nivel') ?? 'ad') as 'campaign' | 'adset' | 'ad');
    console.log(`GET /<ID_DE_${c.nivel.toUpperCase()}>/insights`);
    for (const [k, v] of Object.entries(c.parametros)) console.log(`  ${k}=${v}`);
    console.log('  (más time_range o date_preset, y el token de la cuenta, que este CLI nunca pide)');
    return;
  }
  if (cmd === 'analiza') {
    const dim = exige('dimension'), accion = exige('accion'), entrada = exige('entrada');
    const filas = leeComponentes(JSON.parse(readFileSync(entrada, 'utf8')), dim, accion, { ausenteEsCero: args.includes('--ausente-es-cero') });
    const a = analizaComponentes(filas, { dimension: dim, accion, semilla: Number(opcion('semilla') ?? 1) });
    const rows = a.componentes.map(fila);
    console.table(rows.map((x) => ({ etiqueta: x.etiqueta, conversiones: x.conversiones, costo: x.costo_conversion, rango: `${x.costo_conversion_lo}–${x.costo_conversion_hi}`, p_mejor: x.p_mejor_pct, estado: x.estado })));
    console.log(a.decision ? `${a.decision.tipo}: ${a.decision.porque}` : 'sin decisión: hacen falta dos componentes medidos');
    console.log(a.advertencia);
    const salida = opcion('salida');
    if (salida) {
      const meta = [
        { label: 'Modelo', value: 'Impresiones por cada mil gastados ~ Gamma-Poisson; conversión por impresión ~ Beta-Binomial (Jeffreys); θ = conversiones por cada mil gastados; Thompson y pérdida esperada del kernel de Growth NOVA (umbral 2 % del mejor). Intervalos creíbles del 90 %.' },
        { label: 'Decisión', value: a.decision ? `${a.decision.tipo}: ${a.decision.porque}` : 'sin decisión' },
        { label: 'Advertencia', value: a.advertencia },
        { label: 'Entrada', value: `${basename(entrada)} · ${dim} · ${accion}${args.includes('--ausente-es-cero') ? ' · ausente = 0' : ''}` },
      ];
      writeFileSync(salida, JSON.stringify({ rows, meta }));
      console.log(`→ ${salida}`);
    }
    return;
  }
  if (cmd === 'consulta-ab') {
    for (const p of consultaDePruebaAB()) {
      console.log(`GET ${p.get}   (${p.que})`);
      for (const [k, v] of Object.entries(p.parametros)) console.log(`  ${k}=${v}`);
    }
    console.log('  (más time_range con las fechas de la prueba, y el token de la cuenta, que este CLI nunca pide)');
    return;
  }
  if (cmd === 'analiza-ab') return analizaAB();
  console.error('uso: consulta --dimension <desglose> | analiza --entrada <respuesta.json> --dimension <desglose> --accion <action_type> | consulta-ab | analiza-ab --entrada <prueba.json> --accion <action_type> [--control <celda>]');
  process.exitCode = 2;
}

function analizaAB(): void {
  const accion = exige('accion'), entrada = exige('entrada');
  const prueba = JSON.parse(readFileSync(entrada, 'utf8')) as { celdas: unknown; insights: unknown };
  const porcentajes = Object.fromEntries(celdasDe(prueba.celdas).map((c) => [c.id, c.porcentaje]));
  const a = analizaPruebaAB(leePruebaAB(prueba, accion, { ausenteEsCero: args.includes('--ausente-es-cero') }), { accion, control: opcion('control'), porcentajes, semilla: Number(opcion('semilla') ?? 1) });
  const rows = a.celdas.map((c): Record<string, Celda | boolean> => ({
    ...fila(c), porcentaje: c.porcentaje, es_control: c.esControl,
    ...tri('cambio_costo_pct', c.cambioCostoVsControl, 100, 1),
    p_mas_barata_pct: r(c.probMasBarataQueControl == null ? null : c.probMasBarataQueControl * 100),
    regla_meta: c.probMejor != null && c.probMejor >= UMBRAL_META,
  }));
  console.table(rows.map((x) => ({ celda: x.etiqueta, conversiones: x.conversiones, costo: x.costo_conversion, rango: `${x.costo_conversion_lo}–${x.costo_conversion_hi}`, p_mejor: x.p_mejor_pct, vs_control: x.cambio_costo_pct == null ? '' : `${x.cambio_costo_pct} % (${x.cambio_costo_pct_lo}–${x.cambio_costo_pct_hi})` })));
  console.log(resumenAB(a));
  for (const aviso of a.avisos) console.log(`aviso: ${aviso}`);
  console.log(a.alcance);
  const meta = [
    { label: 'Modelo', value: `Las celdas de la prueba con el estimador de los componentes: impresiones por cada mil gastados ~ Gamma-Poisson; conversión por impresión ~ Beta-Binomial (Jeffreys). Probabilidad de ser la mejor y pérdida esperada del kernel de Growth NOVA (umbral 2 % del mejor); regla de Meta: ganador con ${UMBRAL_META * 100} % o más. Intervalos creíbles del 90 %.` },
    { label: 'Decisión', value: resumenAB(a) },
    { label: 'Alcance', value: ALCANCE_PRUEBA_AB },
    { label: 'Entrada', value: `${basename(entrada)} · ${accion}${a.control ? ` · control ${a.control}` : ''}${args.includes('--ausente-es-cero') ? ' · ausente = 0' : ''}` },
  ];
  const salida = opcion('salida');
  if (salida) { writeFileSync(salida, JSON.stringify({ rows, meta })); console.log(`→ ${salida}`); }
  const evolucion = opcion('evolucion');
  if (evolucion) {
    const filas = a.evolucion.map((p) => ({ dia: p.dia, fecha: p.fecha, celda: p.celda, etiqueta: p.etiqueta, p_mejor_pct: r(p.probMejor == null ? null : p.probMejor * 100), perdida_esperada: r(p.perdidaEsperada, 4), decidido: p.decidido }));
    writeFileSync(evolucion, JSON.stringify({ rows: filas, meta }));
    console.log(`→ ${evolucion}`);
  }
}

function resumenAB(a: AnalisisDePruebaAB): string {
  if (!a.ganador) return 'sin ganador: hacen falta dos celdas medidas';
  const g = a.ganador;
  const dia = (d: number | null) => (d == null ? 'no se sostuvo' : `desde el día ${d} de ${a.dias}`);
  return `${g.etiqueta}: ${Math.round(g.probMejor * 1000) / 10} % de ser la mejor. Regla de Meta (${UMBRAL_META * 100} %): ${g.reglaMeta ? 'ganador' : 'sin ganador'}, ${dia(a.diaDecisionMeta)}. Kernel (pérdida esperada): ${a.decision?.tipo ?? 'sin decisión'}, ${dia(a.diaDecisionKernel)}.`;
}

try { principal(); } catch (e) { console.error((e as Error).message); process.exitCode = 1; }
