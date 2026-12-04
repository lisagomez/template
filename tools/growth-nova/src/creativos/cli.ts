#!/usr/bin/env node
/**
 * Componentes del anuncio desde la terminal. No llama a Meta ni usa token:
 *   consulta --dimension title_asset [--nivel ad]       la consulta de Insights a pedir, revisada contra el glosario
 *   analiza --entrada respuesta.json --dimension title_asset --accion offsite_conversion.fb_pixel_purchase
 *           [--ausente-es-cero] [--semilla 1] [--salida analisis.json]
 * `analiza` lee la respuesta que alguien ya bajó (una página, una lista de páginas o la lista de filas).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { analizaComponentes, consultaDeComponente, leeComponentes, type EstimacionDeComponente } from './componentes.js';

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
  console.error('uso: consulta --dimension <desglose> | analiza --entrada <respuesta.json> --dimension <desglose> --accion <action_type>');
  process.exitCode = 2;
}

try { principal(); } catch (e) { console.error((e as Error).message); process.exitCode = 1; }
