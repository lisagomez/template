/**
 * Cifras comparables entre idiomas: «DKK 1.4 billion» y «1400 millones de coronas» valen lo mismo.
 * Cada número se reduce a su valor (con su escala) para cotejarlo, nunca a su forma escrita.
 */
import type { Idioma } from './tipos.js';

const ESCALAS_EN: ReadonlyArray<[RegExp, number]> = [
  [/^trillions?\b/, 1e12], [/^billions?\b/, 1e9], [/^bn\b/, 1e9], [/^millions?\b/, 1e6], [/^m\b/, 1e6], [/^thousands?\b/, 1e3],
];
const ESCALAS_ES: ReadonlyArray<[RegExp, number]> = [
  [/^mil millones\b/, 1e9], [/^billones?\b/, 1e12], [/^millones\b/, 1e6], [/^mill[oó]n\b/, 1e6], [/^mil\b/, 1e3],
];

const NUMERO = /\d+(?:[.,]\d{3})*(?:[.,]\d+)?/g;

/** Interpreta la forma escrita según el idioma: en inglés la coma separa miles; en español, el punto. */
export function valorEscrito(s: string, idioma: Idioma): number {
  const t = s.replace(/\s/g, '');
  if (idioma === 'en') return Number(t.replace(/,/g, ''));
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ''));
  if (/^\d+,\d+$/.test(t)) return Number(t.replace(',', '.'));
  if (/^\d{1,3}(\.\d{3})+,\d+$/.test(t)) return Number(t.replace(/\./g, '').replace(',', '.'));
  return Number(t.replace(/,/g, '.'));
}

function escala(resto: string, idioma: Idioma): number {
  const r = resto.trimStart().toLowerCase().replace(/^de\s+/, '');
  for (const [re, f] of idioma === 'en' ? ESCALAS_EN : ESCALAS_ES) if (re.test(r)) return f;
  // Un rango comparte la escala: «de 6300 a 37900 millones», «from 6.3 to 37.9 billion».
  const rango = r.match(/^(a|y|hasta|to|and|-|–)\s*\d[\d.,]*\s*(.*)$/);
  if (rango) for (const [re, f] of idioma === 'en' ? ESCALAS_EN : ESCALAS_ES) if (re.test(rango[2]!.replace(/^de\s+/, ''))) return f;
  return 1;
}

/** Valores numéricos que aparecen en un texto, ya con su escala, como cadenas canónicas. */
export function cifrasDe(texto: string, idioma: Idioma): string[] {
  const out: string[] = [];
  for (const m of texto.matchAll(NUMERO)) {
    const crudo = m[0].trim();
    if (!/\d/.test(crudo)) continue;
    const v = valorEscrito(crudo, idioma);
    if (!Number.isFinite(v)) continue;
    const resto = texto.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 40);
    out.push(canonica(v * escala(resto, idioma)));
  }
  return out;
}

export function canonica(v: number): string {
  return String(Math.round(v * 1e6) / 1e6);
}

/** Normaliza para buscar un fragmento literal en un texto: espacios, comillas y guiones tipográficos. */
export function normalizaParaCotejo(s: string): string {
  return s
    .normalize('NFKC')
    .replace(/[‘’‛]/g, "'")
    .replace(/[“”„]/g, '"')
    .replace(/[‐-―]/g, '-')
    .replace(/\[\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Texto que lee la voz: sin separadores de miles (Piper lee «1400» como «mil cuatrocientos»). */
export function textoParaVoz(s: string): string {
  return s.replace(/(\d{1,3})(?:\.(\d{3}))+(?![\d,])/g, (m) => m.replace(/\./g, '')).replace(/\s+/g, ' ').trim();
}

/** Escala de una unidad mostrada en pantalla: «M» y «millones» = 1e6, «mil M» y «mil millones» = 1e9, «mil» y «k» = 1e3. */
export function escalaDeUnidad(unidad: string): number {
  const u = unidad.trim().toLowerCase();
  if (/^(mil millones|mil m\b|mm\b|mmdd|bn\b|billion)/.test(u)) return 1e9;
  if (/^(millones|mill[oó]n|mill\b|m\b|mdd|million)/.test(u)) return 1e6;
  if (/^(mil\b|k\b|thousand)/.test(u)) return 1e3;
  return 1;
}

/** Cifra de pantalla: el número con su unidad (p. ej. 1400 con «M») como valor canónico. */
export function cifraConUnidad(valor: number, unidad = ''): string {
  return canonica(valor * escalaDeUnidad(unidad));
}
