/**
 * Revisiones deterministas de lo que una frase afirma de más, antes de pagarle al crítico. Medido el 2026-11-20 sobre 129
 * bloqueantes del crítico: el 43 % citan un superlativo, una dramatización, una generalización o un lapso de tiempo.
 *
 * - El estilo lo decide un motor de reglas que el proyecto INYECTA (`RevisorDeEstilo`): el núcleo no depende de él.
 * - Los lapsos («quince años después», «una década antes») se comprueban aquí, con los años de la frase anterior, de la
 *   propia frase y de sus hechos: se marca solo la cuenta que no sale, no la expresión.
 */
import type { Expediente, Guion, Hallazgo } from './tipos.js';

/** Lo que el motor de reglas dice de una frase dado lo que dicen sus hechos (`apoyo`); null si no la bloquea. */
export type RevisorDeEstilo = (texto: string, apoyo: string) => { readonly regla: string; readonly palabras: readonly string[] } | null;

const hallazgo = (regla: string, donde: string, detalle: string): Hallazgo => ({ regla, donde, detalle, bloquea: true });

/** Las frases y la cabecera que el revisor bloquea; la cabecera se apoya en todos los hechos que cita el guion. */
export function revisaEstilo(g: Guion, x: Expediente, revisor: RevisorDeEstilo): Hallazgo[] {
  const texto = new Map(x.hechos.map((h) => [h.id, h.texto]));
  const apoyo = (ids: readonly string[]) => ids.map((id) => texto.get(id) ?? '').join(' ');
  const todos = apoyo([...new Set(g.frases.flatMap((f) => f.hechos))]);
  const piezas: Array<[string, string, string]> = [
    ['titulo', g.titulo, todos], ['tesis', g.tesis, todos], ...(g.resumen ? [['resumen', g.resumen, todos] as [string, string, string]] : []),
    ...g.frases.map((f) => [f.id, f.texto, apoyo(f.hechos)] as [string, string, string]),
  ];
  const out: Hallazgo[] = [];
  for (const [donde, t, a] of piezas) {
    const r = revisor(t, a);
    if (r) out.push(hallazgo('estilo-sin-respaldo', donde, `${r.regla}: «${r.palabras.join('», «')}» y ningún hecho citado lo dice`));
  }
  return out;
}

const NUMEROS: Record<string, number> = {
  un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12,
  trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50,
};
const sinAcentos = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const LAPSO = /(?<![\p{L}\d])(\d{1,3}|[a-z]+)\s+(anos?|decadas?)\s+(despues|antes|mas tarde|atras)(?![\p{L}\d])/u;
const APROXIMADO = /(?<![\p{L}\d])(casi|mas de|unos|unas|alrededor de|cerca de|poco mas de|menos de|aproximadamente)\s+(\d{1,3}|[a-z]+)\s+(anos?|decadas?)/u;
const ANIO = /(?<!\d)(1[89]\d\d|20\d\d)(?!\d)/g;

/** Años que separa un lapso escrito («quince años después» = 15, «una década antes» = 10), o null. */
export function lapsoEnAnios(texto: string): number | null {
  return lapso(texto)?.anios ?? null;
}

function lapso(texto: string): { anios: number; hacia: 1 | -1 } | null {
  const t = sinAcentos(texto);
  if (APROXIMADO.test(t)) return null;
  const m = LAPSO.exec(t);
  if (!m) return null;
  const n = /^\d+$/.test(m[1]!) ? Number(m[1]) : NUMEROS[m[1]!];
  return n === undefined ? null : { anios: n * (m[2]!.startsWith('decada') ? 10 : 1), hacia: m[3] === 'antes' || m[3] === 'atras' ? -1 : 1 };
}

/**
 * Un lapso que no cuadra con ningún par de años de su contexto (la frase anterior del capítulo, la propia frase y sus
 * hechos). Medido el 2026-11-20: «Quince años después» entre 1932 y 1949, «Dos años antes, en 1960» tras 1958 y «una
 * década antes» entre 2004 y 2009 fueron bloqueantes del crítico; «Dos años después, en 1934» tras 1932 no lo es.
 */
export function lapsosQueNoCuadran(g: Pick<Guion, 'frases'>, x: Expediente): Hallazgo[] {
  const anioDe = new Map(x.hechos.filter((h) => /^\d{4}$/.test(h.anio ?? '')).map((h) => [h.id, Number(h.anio)]));
  const out: Hallazgo[] = [];
  let capitulo = '', previos: number[] = [];
  for (const f of g.frases) {
    if (f.capitulo !== capitulo) { capitulo = f.capitulo; previos = []; }
    const propios = [...[...f.texto.matchAll(ANIO)].map((m) => Number(m[0])), ...f.hechos.map((id) => anioDe.get(id)).filter((a): a is number => a !== undefined)];
    const l = lapso(f.texto);
    // Con la frase anterior cuenta la dirección («antes» = un año anterior a la referencia); dentro de la frase, la distancia.
    const pares = [...previos.flatMap((p) => propios.map((q) => (q - p) * (l?.hacia ?? 1))), ...propios.flatMap((a, i) => propios.slice(i + 1).filter((b) => b !== a).map((b) => Math.abs(a - b)))];
    if (l && pares.length && !pares.includes(l.anios)) {
      const anclas = [...new Set([...previos, ...propios])];
      out.push(hallazgo('lapso-que-no-cuadra', f.id, `dice ${l.anios} años ${l.hacia < 0 ? 'antes' : 'después'} y sus años (${anclas.join(', ')}) no se separan así`));
    }
    if (propios.length) previos = [...new Set(propios)];
  }
  return out;
}
