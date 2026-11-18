/**
 * Escaleta sin modelo: planos elegidos por regla a partir de los hechos de cada frase. No inventa nada (todo lo que muestra
 * es texto o cifra de un hecho citado), así que verifica por construcción. Sirve cuando no hay saldo para la escaleta con
 * modelo, y como red: con ella el estudio entrega aunque el director de arte no esté.
 */
import { cifrasDe } from './cifras.js';
import { cifrasDelHecho } from './hechos.js';
import type { Escaleta, Expediente, Frase, Guion, Hecho, Lamina, Plano } from './tipos.js';

const esAnio = (c: string) => /^(1[89]\d\d|20\d\d)$/.test(c);

function cifraVisible(c: string): { valor: number; sufijo: string } {
  const v = Number(c);
  if (Math.abs(v) >= 1e6) return { valor: Math.round((v / 1e6) * 10) / 10, sufijo: ' M' };
  return { valor: v, sufijo: '' };
}

function primeraCifra(h: Hecho, x: Expediente): string | undefined {
  const fuentes = new Map(x.fuentes.map((f) => [f.id, f]));
  // La cifra protagonista es la de mayor magnitud que no sea un año; un día del mes («el 7 de junio») no lo es.
  const dias = new Set([...h.texto.matchAll(/\b(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b/gi)].map((m) => String(Number(m[1]))));
  const delTexto = cifrasDe(h.texto, 'es').filter((c) => !esAnio(c) && !dias.has(c) && Math.abs(Number(c)) >= 10);
  const respaldo = cifrasDelHecho(h, fuentes);
  return delTexto.filter((c) => respaldo.has(c) || cifrasDe(h.texto, 'es').includes(c)).sort((a, b) => Math.abs(Number(b)) - Math.abs(Number(a)))[0];
}

const corto = (t: string, n: number) => (t.length <= n ? t : `${t.slice(0, t.lastIndexOf(' ', n))}…`);

function planoDeFrase(f: Frase, k: number, i: number, g: Guion, x: Expediente, lam: Lamina, primeraDelCapitulo: boolean): Plano {
  const hechos = f.hechos.map((id) => x.hechos.find((h) => h.id === id)).filter((h): h is Hecho => Boolean(h));
  const h = hechos[k % Math.max(1, hechos.length)] ?? hechos[0]!;
  const cap = g.capitulos.find((c) => c.id === f.capitulo)!;
  if (cap.tipo === 'prologo' && i === 0 && k === 0) return { frase: f.id, tipo: 'apertura', lamina: 'carbon', hechos: [h.id], datos: {} };
  if (primeraDelCapitulo && k === 0 && cap.tipo !== 'prologo') {
    const delAnio = cap.anio ? x.hechos.find((y) => y.anio === cap.anio) : undefined;
    return { frase: f.id, tipo: 'titular', lamina: lam, hechos: delAnio ? [h.id, delAnio.id] : [h.id], datos: { texto: corto(cap.titulo, 28).replace(/\d[\d.,]*/g, '').trim(), ...(delAnio ? { sub: cap.anio } : {}) } };
  }
  const c = primeraCifra(h, x);
  if (c && (k + i) % 2 === 0) return { frase: f.id, tipo: 'cifra', lamina: lam, hechos: [h.id], datos: { ...cifraVisible(c), etiqueta: corto(h.texto, 70), clave: c.slice(0, 4) } };
  const anios = [...new Set(x.hechos.filter((y) => y.anio && g.frases.some((z) => z.capitulo === f.capitulo && z.hechos.includes(y.id))).map((y) => y.anio!))].sort().slice(0, 4);
  if (anios.length >= 2 && h.anio && anios.includes(h.anio) && (i + k) % 3 === 1) {
    const conAnio = anios.map((a) => x.hechos.find((y) => y.anio === a && g.frases.some((z) => z.capitulo === f.capitulo && z.hechos.includes(y.id)))!);
    return { frase: f.id, tipo: 'linea-tiempo', lamina: 'papel', hechos: conAnio.map((y) => y.id), datos: { hitos: conAnio.map((y) => ({ anio: y.anio, texto: corto(y.texto, 60) })), actual: anios.indexOf(h.anio) } };
  }
  const frag = h.respaldos[0]?.fragmento ?? '';
  if ((i + k) % 4 === 3 && frag.length <= 150) return { frase: f.id, tipo: 'cita', lamina: 'papel', hechos: [h.id], datos: { texto: frag, atribucion: x.fuentes.find((s) => s.id === h.respaldos[0]?.fuente)?.dominio ?? '' } };
  return { frase: f.id, tipo: 'documento', lamina: 'papel', hechos: [h.id], datos: { texto: corto(h.texto, 170), subrayar: '' } };
}

/** Una escaleta completa por regla: `planosPorFrase` decide cuántos planos lleva cada frase según su voz. */
export function escaletaSinModelo(g: Guion, x: Expediente, planos: (frase: string) => number): Escaleta {
  const out: Plano[] = [];
  let previo = '';
  g.frases.forEach((f, i) => {
    const cap = g.capitulos.find((c) => c.id === f.capitulo)!;
    const lam: Lamina = cap.caida || cap.tipo === 'prologo' ? 'carbon' : 'papel';
    const n = Math.max(1, planos(f.id));
    for (let k = 0; k < n; k++) out.push(planoDeFrase(f, k, i, g, x, lam, f.capitulo !== previo));
    previo = f.capitulo;
  });
  return { planos: out, imagenes: {} };
}
