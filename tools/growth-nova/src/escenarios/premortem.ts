/**
 * El pre-mortem → choques (fase 5). Sin modelo: un estructurador determinista lee cada frase de la respuesta («imagine
 * que dentro de un año esto salió mal: ¿qué pasó?», Klein, HBR, 2007) y la vuelve un choque del Estratega 360
 * (`tools/estratega-360/src/choques.ts`) con su mes y su tamaño. Lo que no se puede estructurar NO se adivina: se dice
 * qué falta (el mes, el tamaño o el eslabón) y queda fuera hasta que quien decide lo complete.
 *
 * Cada choque cita la frase que lo origina, con su huella. Quien decide lo confirma en la misma tarea A2A.
 */
import { huellaTexto } from '../comun/huella.js';
import type { Eslabon, SegmentoDeclarado } from '../expediente/campos.js';

export type ChoqueEstructurado =
  | { readonly tipo: 'sale-aliado'; readonly parte: string }
  | { readonly tipo: 'pide-margen'; readonly parte: string; readonly pct: number }
  | { readonly tipo: 'paga-tarde'; readonly pagador: string; readonly meses: number }
  | { readonly tipo: 'pierde-cliente'; readonly segmento: string; readonly pct: number }
  | { readonly tipo: 'sube-cac'; readonly pct: number };

export interface ChoqueCitado {
  readonly id: string;
  readonly escenario: string;
  /** Meses después del corte; el mes calendario lo pone la derivación del caso. */
  readonly mesesDespuesDelCorte: number;
  readonly choque: ChoqueEstructurado;
  readonly cita: string;
  readonly huellaCita: string;
}

export interface NoEstructurado { readonly cita: string; readonly falta: string }

export interface LecturaPremortem { readonly choques: readonly ChoqueCitado[]; readonly sinEstructurar: readonly NoEstructurado[] }

const norma = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const raiz = (s: string) => norma(s).split(/\s+/).filter((w) => w.length > 4).map((w) => w.slice(0, 6));

function mesDe(f: string): number | null {
  const m = /\bmes (\d{1,2})\b/.exec(f) ?? /\ba los (\d{1,2}) meses\b/.exec(f) ?? /\ben (\d{1,2}) meses\b/.exec(f);
  return m ? Number(m[1]) : null;
}
const pctDe = (f: string): number | null => { const m = /(\d{1,3})\s*%/.exec(f); return m ? Number(m[1]) / 100 : /\bel doble\b/.test(f) ? 1 : null; };

/** El eslabón que nombra la frase: por su nombre (palabras largas), no por un id. */
function eslabonEn(f: string, eslabones: readonly Eslabon[]): Eslabon | null {
  return eslabones.find((e) => raiz(e.nombre.replace(/\(.*\)/, '')).some((r) => f.includes(r))) ?? null;
}
const segmentoEn = (f: string, segs: readonly SegmentoDeclarado[]): SegmentoDeclarado | null => segs.find((s) => raiz(s.nombre).some((r) => f.includes(r))) ?? null;

function estructura(f: string, eslabones: readonly Eslabon[], segs: readonly SegmentoDeclarado[]): { choque: ChoqueEstructurado; escenario: string } | { falta: string } {
  if (/\b(se fue|se va|nos dejo|dejo de (vender|comprar)|se cambio)\b/.test(f) && !/cliente mas grande/.test(f)) {
    const e = eslabonEn(f, eslabones);
    if (!e) return { falta: 'el eslabón que se va (no lo reconozco entre los de su red)' };
    if (e.tipo !== 'aliado_vertical' || !e.segmento) return { falta: `«${e.nombre}» no es un aliado vertical con segmento: su salida se modela como «pide más margen»; dígame cuánto` };
    return { choque: { tipo: 'sale-aliado', parte: e.id }, escenario: `se-va-${e.id.toLowerCase()}` };
  }
  if (/\b(pidio mas|subio su (comision|tarifa|fee))\b/.test(f)) {
    const e = eslabonEn(f, eslabones);
    const pct = pctDe(f);
    if (!e) return { falta: 'el eslabón que pide más' };
    if (pct === null) return { falta: 'cuánto más pide (un porcentaje)' };
    return { choque: { tipo: 'pide-margen', parte: e.id, pct }, escenario: `pide-${e.id.toLowerCase()}` };
  }
  const tarde = /\bpag(aban|an|aron|aria) a (\d{1,3}) dias\b/.exec(f);
  if (tarde) {
    const s = segmentoEn(f, segs);
    if (!s) return { falta: 'quién paga tarde (el tipo de cliente)' };
    const meses = Math.ceil((Number(tarde[2]) - s.diasDeCobro) / 30);
    if (meses < 1) return { falta: 'un plazo mayor al que ya tiene' };
    return { choque: { tipo: 'paga-tarde', pagador: `pag-${s.id}`, meses }, escenario: `paga-tarde-${s.id.toLowerCase()}` };
  }
  if (/cliente mas grande/.test(f)) {
    const s = segmentoEn(f, segs);
    const pct = pctDe(f);
    if (!s || pct === null) return { falta: s ? 'qué parte de sus clientes era (un porcentaje)' : 'de qué tipo de cliente era' };
    return { choque: { tipo: 'pierde-cliente', segmento: s.id, pct }, escenario: `pierde-${s.id.toLowerCase()}` };
  }
  if (/\b(publicidad|anuncios|conseguir clientes|adquirir)\b/.test(f) && /\b(subio|costo|cuesta)\b/.test(f)) {
    const pct = pctDe(f);
    if (pct === null) return { falta: 'cuánto subió (un porcentaje o «el doble»)' };
    return { choque: { tipo: 'sube-cac', pct }, escenario: 'sube-cac' };
  }
  return { falta: 'qué pasó en términos de la cadena (quién se fue, quién pagó tarde, qué subió)' };
}

export function leePremortem(texto: string, eslabones: readonly Eslabon[], segs: readonly SegmentoDeclarado[]): LecturaPremortem {
  const frases = texto.split(/(?<=[.;])\s+/).map((x) => x.trim()).filter(Boolean);
  const choques: ChoqueCitado[] = [];
  const sinEstructurar: NoEstructurado[] = [];
  for (const cita of frases) {
    const f = norma(cita);
    const mes = mesDe(f);
    const r = estructura(f, eslabones, segs);
    if ('falta' in r) { sinEstructurar.push({ cita, falta: r.falta }); continue; }
    if (mes === null) { sinEstructurar.push({ cita, falta: 'en qué mes pasó (meses después de hoy)' }); continue; }
    choques.push({ id: `pm${choques.length + 1}`, escenario: r.escenario, mesesDespuesDelCorte: mes, choque: r.choque, cita, huellaCita: huellaTexto(cita) });
  }
  return { choques, sinEstructurar };
}

/** El texto de la confirmación: lo que entendió, choque por choque, y lo que no pudo estructurar. */
export function textoDeConfirmacion(l: LecturaPremortem): string {
  const lineas = l.choques.map((c) => `${c.id} · «${c.cita}» → ${describe(c)} en el mes ${c.mesesDespuesDelCorte} (escenario ${c.escenario})`);
  const faltas = l.sinEstructurar.map((s) => `sin estructurar · «${s.cita}»: falta ${s.falta}`);
  return ['De su pre-mortem entendí esto. ¿Lo confirma? Si algo está mal, corríjalo con sus palabras.', ...lineas, ...faltas].join('\n');
}

export function describe(c: ChoqueCitado): string {
  const x = c.choque;
  if (x.tipo === 'sale-aliado') return `se va el aliado ${x.parte}`;
  if (x.tipo === 'pide-margen') return `${x.parte} pide ${Math.round(x.pct * 100)} % más`;
  if (x.tipo === 'paga-tarde') return `${x.pagador} paga ${x.meses} mes(es) más tarde`;
  if (x.tipo === 'pierde-cliente') return `el segmento ${x.segmento} pierde ${Math.round(x.pct * 100)} % de sus clientes`;
  return `el costo de adquisición sube ${Math.round(x.pct * 100)} %`;
}
