/**
 * Rúbrica del género, medida contra la referencia (MagnatesMedia, medido con REA el 2026-11-18):
 * prólogo de 36 s con tesis, capítulos por año, contrapunto, 148 palabras/min. El ritmo de cortes es referencia declarada.
 */
import type { Composicion, Guion, Hallazgo } from './tipos.js';

export interface Rubrica {
  readonly duracionSeg: number;
  readonly prologoSeg: number;
  readonly capitulosPorHito: number;
  readonly contrapunto: boolean;
  readonly palabras: number;
  readonly palabrasPorMinuto: number;
  readonly escenas: number;
  readonly cambioVisualMedioSeg: number;
  readonly planoMasLargoSeg: number;
  readonly tiposDePlano: number;
}

export const REFERENCIA = {
  prologoMaxSeg: 40,
  capitulosPorHito: [5, 7] as const,
  palabrasPorMinuto: [140, 160] as const,
  cambioVisualSeg: [2, 6] as const,
  planoMaxSeg: 8,
  tiposMin: 6,
  duracionSeg: [480, 720] as const,
};

export function midaRubrica(g: Guion, c: Composicion): Rubrica {
  const prologo = c.capitulos.find((x) => x.tipo === 'prologo');
  const palabras = g.frases.reduce((n, f) => n + f.texto.split(/\s+/).filter(Boolean).length, 0);
  const largos = c.escenas.map((s) => s.fin - s.inicio);
  const r = (x: number) => Math.round(x * 100) / 100;
  return {
    duracionSeg: r(c.duracion),
    prologoSeg: r(prologo ? prologo.fin - prologo.inicio : 0),
    capitulosPorHito: g.capitulos.filter((x) => x.tipo === 'acto' || x.tipo === 'contrapunto').length,
    contrapunto: g.capitulos.some((x) => x.tipo === 'contrapunto'),
    palabras,
    palabrasPorMinuto: r(palabras / (c.duracion / 60)),
    escenas: c.escenas.length,
    cambioVisualMedioSeg: r(c.duracion / Math.max(1, c.escenas.length)),
    planoMasLargoSeg: r(Math.max(...largos)),
    tiposDePlano: new Set(c.escenas.map((s) => s.tipo)).size,
  };
}

function fuera(regla: string, detalle: string): Hallazgo {
  return { regla, donde: 'rubrica', detalle, bloquea: true };
}

export function evaluaRubrica(r: Rubrica): Hallazgo[] {
  const R = REFERENCIA;
  const out: Hallazgo[] = [];
  const dentro = (v: number, [a, b]: readonly [number, number]) => v >= a && v <= b;
  if (r.prologoSeg > R.prologoMaxSeg) out.push(fuera('prologo-largo', `${r.prologoSeg} s; referencia ≤ ${R.prologoMaxSeg} s`));
  if (!dentro(r.capitulosPorHito, R.capitulosPorHito)) out.push(fuera('capitulos-por-hito', `${r.capitulosPorHito}; referencia 5–7`));
  if (!r.contrapunto) out.push(fuera('sin-contrapunto', 'falta el acto de contrapunto'));
  if (!dentro(r.palabrasPorMinuto, R.palabrasPorMinuto)) out.push(fuera('ritmo-de-narracion', `${r.palabrasPorMinuto} p/min; referencia 140–160`));
  if (!dentro(r.cambioVisualMedioSeg, R.cambioVisualSeg)) out.push(fuera('cambio-visual', `${r.cambioVisualMedioSeg} s de media; referencia 2–6 s`));
  if (r.planoMasLargoSeg > R.planoMaxSeg) out.push(fuera('plano-largo', `${r.planoMasLargoSeg} s; máximo ${R.planoMaxSeg} s`));
  if (r.tiposDePlano < R.tiposMin) out.push(fuera('poca-variedad', `${r.tiposDePlano} tipos de plano; mínimo ${R.tiposMin}`));
  if (!dentro(r.duracionSeg, R.duracionSeg)) out.push(fuera('duracion', `${r.duracionSeg} s; se piden 8–12 min`));
  return out;
}
