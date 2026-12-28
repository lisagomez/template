/**
 * El redactor de un caso que sale de una conversación (RF-122). Quita nombres, teléfonos, correos, direcciones y
 * números de pedido o de cita, y devuelve cuántos quitó de cada tipo, nunca cuáles (como la cuarentena por tipos de
 * `tools/soporte-sap/src/anonimiza.ts`; el código es propio porque las entidades son otras).
 * No decide solo: no lo encuentra todo (un apodo, una calle sin número), y por eso la persona confirma caso por caso
 * que ya no identifica a nadie (RF-123). Ante la duda quita de más: un caso con «[nombre]» de sobra sigue sirviendo.
 */
export type DatoQuitado = 'nombre' | 'telefono' | 'correo' | 'direccion' | 'pedido' | 'cita';

/** Lo que el cliente ya sabe de quien escribe: los nombres de sus fichas, las direcciones de entrega y sus ids. */
export interface Conocidos { nombres: string[]; direcciones: string[]; pedidos: string[]; citas: string[] }

export interface Desidentificado { texto: string; quitados: Partial<Record<DatoQuitado, number>> }

const escapa = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const VOCALES: Record<string, string> = { a: '[aá]', e: '[eé]', i: '[ií]', o: '[oó]', u: '[uúü]', n: '[nñ]' };
/** Un nombre conocido, sin importar acentos ni mayúsculas, como palabra entera. */
const comoPalabra = (s: string) => new RegExp(`(?<![\\p{L}\\d])${[...escapa(s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase())].map((c) => VOCALES[c] ?? c).join('')}(?![\\p{L}\\d])`, 'giu');

const CORREO = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const FOLIO = /\b(pedido|orden|folio|cita|reservaci[oó]n)(\s*(?:n[uú]m(?:ero)?\.?|no\.?|#|:)?\s*)([A-Za-z]{0,10}[-_]?\d[\w-]*)/giu;
const CALLE = /\b(calle|c\/|av\.?|avenida|blvd\.?|bulevar|boulevard|calzada|privada|priv\.|andador|callej[oó]n|carretera|col\.?|colonia|fracc?\.?|fraccionamiento|manzana|mz\.?|lote|lt\.?)\s+[^\n,;:]{0,40}?#?\s*\d+[a-z]?\b/giu;
const CP = /\bc\.?\s?p\.?\s*\d{5}\b/giu;
const TELEFONO = /\+?\(?\d[\d\s().-]{5,}\d/g;
/** «Soy Lucía Ramírez»: el nombre con mayúscula, sin la bandera `i` (con ella, `\p{Lu}` también acepta minúsculas). */
const SE_LLAMA = /\b([Mm]e llamo|[Mm]i nombre es|[Ss]oy)\s+(\p{Lu}\p{Ll}+(?:\s+\p{Lu}\p{Ll}+){0,2})/gu;
/** «me llamo lucía»: tras «me llamo» va un nombre aunque venga en minúsculas. */
const ME_LLAMO = /\b([Mm]e llamo|[Mm]i nombre es)\s+(\p{L}+)/gu;

export function desidentifica(texto: string, c: Conocidos): Desidentificado {
  const quitados: Partial<Record<DatoQuitado, number>> = {};
  const cuenta = (tipo: DatoQuitado) => { quitados[tipo] = (quitados[tipo] ?? 0) + 1; return `[${tipo === 'telefono' ? 'teléfono' : tipo === 'direccion' ? 'dirección' : tipo}]`; };
  let t = texto.replace(CORREO, () => cuenta('correo'));
  for (const id of [...c.pedidos, ...c.citas].filter((x) => x.length >= 3).sort((a, b) => b.length - a.length)) {
    t = t.replace(new RegExp(escapa(id), 'g'), () => cuenta(c.citas.includes(id) ? 'cita' : 'pedido'));
  }
  t = t.replace(FOLIO, (_m, que: string, sep: string) => `${que}${sep}${cuenta(/cita|reserva/i.test(que) ? 'cita' : 'pedido')}`);
  for (const d of c.direcciones.filter((x) => x.trim().length >= 5)) t = t.replace(comoPalabra(d.trim()), () => cuenta('direccion'));
  t = t.replace(CALLE, () => cuenta('direccion')).replace(CP, () => cuenta('direccion'));
  t = t.replace(TELEFONO, (m) => ((m.match(/\d/g) ?? []).length >= 7 ? cuenta('telefono') : m));
  t = t.replace(SE_LLAMA, (_m, dice: string) => `${dice} ${cuenta('nombre')}`).replace(ME_LLAMO, (_m, dice: string) => `${dice} ${cuenta('nombre')}`);
  const partes = c.nombres.flatMap((n) => n.split(/\s+/)).filter((p) => p.length >= 3);
  for (const p of [...new Set(partes)].sort((a, b) => b.length - a.length)) t = t.replace(comoPalabra(p), () => cuenta('nombre'));
  return { texto: t, quitados };
}

/** ¿Encontró algo? Para rechazar un caso que todavía identifica, diciendo qué tipos y no qué datos. */
export const resumenQuitados = (q: Desidentificado['quitados']) => Object.entries(q).map(([tipo, n]) => `${n} ${tipo}`).join(', ');
