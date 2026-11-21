/**
 * El verificador de hechos y del guion. Es código, no un modelo: lo que no tiene fuente no entra.
 * Reglas: cada respaldo es un fragmento literal de su fuente; cada cifra de un hecho está en su fragmento;
 * lo sensible lleva dos fuentes de dominios distintos; cada frase cita hechos que existen, sus cifras salen de ellos
 * y, si toca algo sensible, lo atribuye.
 */
import { cifrasDe, normalizaParaCotejo, valorEscrito } from './cifras.js';
import type { Expediente, Fuente, Guion, Hallazgo, Hecho } from './tipos.js';

/** Una cifra con escala dicha con palabras («un millón», «dos mil millones») no se puede cotejar: va con dígitos. */
const CIFRA_EN_PALABRAS = /\b(un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|veinte|treinta|cuarenta|cincuenta|cien|cientos|mil)\s+(mil\s+)?(mill[oó]n(es)?|billones?)\b/i;

const ATRIBUCION = /\b(seg[uú]n|de acuerdo con|report[oó]|inform[oó]|afirm[oó]|declar[oó]|public[oó]|escribi[oó]|dijo|reconoci[oó])\b/i;

function hallazgo(regla: string, donde: string, detalle: string): Hallazgo {
  return { regla, donde, detalle, bloquea: true };
}

/** Cifras que respaldan un hecho: las de sus fragmentos (en el idioma de cada fuente) y su año. */
export function cifrasDelHecho(h: Hecho, fuentes: ReadonlyMap<string, Fuente>): Set<string> {
  const s = new Set<string>();
  for (const r of h.respaldos) {
    const f = fuentes.get(r.fuente);
    if (f) for (const c of cifrasDe(r.fragmento, f.idioma)) s.add(c);
  }
  if (h.anio) for (const c of cifrasDe(h.anio, 'es')) s.add(c);
  return s;
}

function verificaRespaldos(h: Hecho, fuentes: ReadonlyMap<string, Fuente>, out: Hallazgo[]): void {
  if (h.respaldos.length === 0) out.push(hallazgo('hecho-sin-fuente', h.id, 'el hecho no trae ningún respaldo'));
  for (const r of h.respaldos) {
    const f = fuentes.get(r.fuente);
    if (!f) { out.push(hallazgo('fuente-inexistente', h.id, `la fuente ${r.fuente} no está en el expediente`)); continue; }
    if (r.fragmento.trim().length < 12) out.push(hallazgo('fragmento-corto', h.id, 'el fragmento es demasiado corto para probar algo'));
    else if (!normalizaParaCotejo(f.texto).includes(normalizaParaCotejo(r.fragmento)))
      out.push(hallazgo('fragmento-no-literal', h.id, `el fragmento no aparece tal cual en ${f.dominio}`));
  }
}

/** Dominio raíz: en.wikipedia.org y es.wikipedia.org son la misma fuente, no dos independientes. */
export function dominioRaiz(dominio: string): string {
  const partes = dominio.toLowerCase().replace(/^www\./, '').split('.');
  const dobles = new Set(['co.uk', 'com.mx', 'com.br', 'com.au', 'co.jp', 'org.uk']);
  const dos = partes.slice(-2).join('.');
  return dobles.has(dos) ? partes.slice(-3).join('.') : dos;
}

function verificaSensible(h: Hecho, fuentes: ReadonlyMap<string, Fuente>, out: Hallazgo[]): void {
  if (!h.sensible) return;
  const raices = new Set(h.respaldos.map((r) => fuentes.get(r.fuente)?.dominio).filter((d): d is string => Boolean(d)).map(dominioRaiz));
  if (raices.size < 2) out.push(hallazgo('sensible-una-fuente', h.id, 'toca la reputación de alguien y no tiene dos fuentes independientes (dominios raíz distintos)'));
}

/** Verifica el expediente entero. Lista vacía = cada hecho está probado por su fuente. */
const ANIO = /^(1[89]|20)\d\d$/;
const escalaEs = (u?: string) => (!u ? 1 : /mil millones/i.test(u) ? 1e9 : /mill/i.test(u) ? 1e6 : /mil/i.test(u) ? 1e3 : 1);

/**
 * Un porcentaje de cambio que no cuadra con las dos cifras que da el propio hecho: «un aumento del 600 %, pasando de 6300
 * millones a 37900 millones» es +502 %. Medido el 2026-11-20: el crítico bloqueó ese dato en 5 de 9 rondas, en frases
 * distintas, porque el error viene de la fuente. No se sabe cuál de los números está mal, así que el hecho no se usa.
 * Tolera el redondeo (5 puntos o el 10 %) y no confunde un rango de años («de 2003 a 2004») con dos cifras.
 */
export function porcentajeIncoherente(texto: string): { dice: number; dan: number } | null {
  const p = /(\d+(?:[.,]\d+)?)\s?%/.exec(texto);
  const r = /\bde\s+(\d[\d.,]*)(\s*(?:mil millones|millones|mill[oó]n|mil)\b)?\s+a\s+(\d[\d.,]*)(\s*(?:mil millones|millones|mill[oó]n|mil)\b)?/i.exec(texto);
  if (!p || !r) return null;
  if (!r[2] && !r[4] && ANIO.test(r[1]!) && ANIO.test(r[3]!)) return null;
  const a = valorEscrito(r[1]!, 'es') * escalaEs(r[2] ?? r[4]), b = valorEscrito(r[3]!, 'es') * escalaEs(r[4] ?? r[2]);
  if (!(a > 0) || !Number.isFinite(b)) return null;
  const dice = valorEscrito(p[1]!, 'es') * (/\b(cay|baj|redu|dismin|descen|perdi|recort)/i.test(texto) ? -1 : 1);
  const dan = Math.round(((b - a) / a) * 100);
  return Math.abs(dan - dice) > Math.max(5, Math.abs(dice) * 0.1) ? { dice, dan } : null;
}

export function verificaExpediente(e: Expediente): Hallazgo[] {
  const fuentes = new Map(e.fuentes.map((f) => [f.id, f]));
  const out: Hallazgo[] = [];
  const ids = new Set<string>();
  for (const h of e.hechos) {
    if (ids.has(h.id)) out.push(hallazgo('hecho-duplicado', h.id, 'id repetido'));
    ids.add(h.id);
    verificaRespaldos(h, fuentes, out);
    verificaSensible(h, fuentes, out);
    const respaldo = cifrasDelHecho(h, fuentes);
    for (const c of cifrasDe(h.texto, 'es'))
      if (!respaldo.has(c)) out.push(hallazgo('cifra-sin-respaldo', h.id, `la cifra ${c} del hecho no está en su fragmento`));
    const pi = porcentajeIncoherente(h.texto);
    if (pi) out.push(hallazgo('porcentaje-incoherente', h.id, `dice ${pi.dice} % y sus propias cifras dan ${pi.dan} %`));
  }
  return out;
}

/** Verifica el guion contra el expediente: hechos citados, cifras y atribución. */
export function verificaGuion(g: Guion, e: Expediente): Hallazgo[] {
  const fuentes = new Map(e.fuentes.map((f) => [f.id, f]));
  const hechos = new Map(e.hechos.map((h) => [h.id, h]));
  const capitulos = new Set(g.capitulos.map((c) => c.id));
  const out: Hallazgo[] = [];
  for (const f of g.frases) {
    if (!capitulos.has(f.capitulo)) out.push(hallazgo('capitulo-inexistente', f.id, `capítulo ${f.capitulo}`));
    if (f.hechos.length === 0) { out.push(hallazgo('frase-sin-hecho', f.id, f.texto)); continue; }
    const citados = f.hechos.map((id) => hechos.get(id));
    citados.forEach((h, i) => { if (!h) out.push(hallazgo('hecho-inexistente', f.id, `cita ${f.hechos[i]}, que no está en el expediente`)); });
    const validos = citados.filter((h): h is Hecho => Boolean(h));
    const respaldo = new Set(validos.flatMap((h) => [...cifrasDelHecho(h, fuentes), ...cifrasDe(h.texto, 'es')]));
    for (const c of cifrasDe(f.texto, 'es'))
      if (!respaldo.has(c)) out.push(hallazgo('cifra-sin-respaldo', f.id, `dice ${c} y ningún hecho citado la respalda`));
    if (CIFRA_EN_PALABRAS.test(f.texto)) out.push(hallazgo('cifra-en-palabras', f.id, 'una cifra con escala va con dígitos («1 millón»), para poder cotejarla'));
    if (validos.some((h) => h.sensible) && !ATRIBUCION.test(f.texto))
      out.push(hallazgo('sensible-sin-atribucion', f.id, 'cita un hecho sensible sin atribuirlo («según…»)'));
  }
  for (const c of g.capitulos) {
    if (!c.anio) continue;
    const anios = new Set(g.frases.filter((f) => f.capitulo === c.id).flatMap((f) => f.hechos).map((id) => hechos.get(id)).flatMap((h) => (h ? [h.anio, ...cifrasDe(h.texto, 'es')] : [])));
    if (!anios.has(c.anio)) out.push(hallazgo('anio-de-capitulo-sin-hecho', c.id, `la tarjeta dice ${c.anio} y ningún hecho del capítulo lo respalda`));
  }
  return out;
}

/**
 * Lo que va fuera de las frases también se dice en pantalla o en la descripción: título, tesis, resumen y miniatura.
 * Sus cifras salen de los hechos que el guion cita (nada de «un millón al día» sin fuente).
 */
export function verificaTextosLibres(g: Guion, e: Expediente): Hallazgo[] {
  const fuentes = new Map(e.fuentes.map((f) => [f.id, f]));
  const citados = new Set(g.frases.flatMap((f) => f.hechos));
  const respaldo = new Set(e.hechos.filter((h) => citados.has(h.id)).flatMap((h) => [...cifrasDelHecho(h, fuentes), ...cifrasDe(h.texto, 'es')]));
  const out: Hallazgo[] = [];
  for (const [donde, texto] of [['titulo', g.titulo], ['tesis', g.tesis], ['resumen', g.resumen ?? ''], ['miniatura', g.miniatura ?? '']] as const)
  {
    for (const c of cifrasDe(texto, 'es')) if (!respaldo.has(c)) out.push(hallazgo('cifra-sin-respaldo', donde, `dice ${c} y ningún hecho del guion la respalda`));
    if (CIFRA_EN_PALABRAS.test(texto)) out.push(hallazgo('cifra-en-palabras', donde, 'una cifra con escala va con dígitos, para poder cotejarla'));
  }
  return out;
}

/** Estructura del género (medida sobre la referencia): prólogo, capítulos por hito, contrapunto, cierre. */
export function verificaEstructura(g: Guion, palabrasObjetivo: readonly [number, number]): Hallazgo[] {
  const out: Hallazgo[] = [];
  const tipos = g.capitulos.map((c) => c.tipo);
  const actos = tipos.filter((t) => t === 'acto').length;
  if (tipos[0] !== 'prologo') out.push(hallazgo('sin-prologo', 'guion', 'el primer capítulo debe ser el prólogo con la tesis'));
  if (!tipos.includes('contrapunto')) out.push(hallazgo('sin-contrapunto', 'guion', 'falta el acto que da la mejor versión del otro lado'));
  if (tipos[tipos.length - 1] !== 'cierre') out.push(hallazgo('sin-cierre', 'guion', 'el último capítulo debe ser el cierre'));
  if (actos < 4 || actos > 7) out.push(hallazgo('actos-fuera-de-rango', 'guion', `${actos} actos; se piden de 4 a 7 por hito`));
  const palabras = g.frases.reduce((n, f) => n + f.texto.split(/\s+/).filter(Boolean).length, 0);
  if (palabras < palabrasObjetivo[0] || palabras > palabrasObjetivo[1])
    out.push(hallazgo('largo-fuera-de-rango', 'guion', `${palabras} palabras; se piden ${palabrasObjetivo[0]}–${palabrasObjetivo[1]}`));
  for (const c of g.capitulos)
    if (!g.frases.some((f) => f.capitulo === c.id)) out.push(hallazgo('capitulo-vacio', c.id, 'capítulo sin frases'));
  return out;
}

export function contarPalabras(g: Guion): number {
  return g.frases.reduce((n, f) => n + f.texto.split(/\s+/).filter(Boolean).length, 0);
}

const palabrasDe = (t: string) => new Set(t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9]{4,}/g) ?? []);

/**
 * Reparación determinista (no inventa nada): a una frase cuya cifra no respaldan sus hechos se le cita el hecho del
 * expediente que SÍ la contiene (el más parecido a la frase); del resumen se quita la oración con una cifra sin respaldo.
 * Lo que no tiene hecho en el expediente sigue siendo un hallazgo: vuelve al guionista.
 */
export function reparaGuion(g: Guion, e: Expediente): Guion {
  const fuentes = new Map(e.fuentes.map((f) => [f.id, f]));
  const cifrasDe2 = new Map(e.hechos.map((h) => [h.id, new Set([...cifrasDelHecho(h, fuentes), ...cifrasDe(h.texto, 'es')])]));
  const frases = g.frases.map((f) => {
    const citadas = new Set(f.hechos.flatMap((id) => [...(cifrasDe2.get(id) ?? [])]));
    const faltan = cifrasDe(f.texto, 'es').filter((c) => !citadas.has(c));
    if (faltan.length === 0) return f;
    const pf = palabrasDe(f.texto);
    const extra = new Set(f.hechos);
    for (const c of faltan) {
      const candidatos = e.hechos.filter((h) => cifrasDe2.get(h.id)?.has(c));
      const mejor = candidatos.sort((a, b) => [...palabrasDe(b.texto)].filter((w) => pf.has(w)).length - [...palabrasDe(a.texto)].filter((w) => pf.has(w)).length)[0];
      if (mejor) extra.add(mejor.id);
    }
    return { ...f, hechos: [...extra] };
  });
  const capitulos = g.capitulos.map((c) => {
    if (!c.anio) return c;
    const delCap = frases.filter((f) => f.capitulo === c.id).flatMap((f) => f.hechos).map((id) => e.hechos.find((h) => h.id === id)).filter((h): h is Hecho => Boolean(h));
    if (delCap.some((h) => h.anio === c.anio || cifrasDe(h.texto, 'es').includes(c.anio!))) return c;
    const cuenta = new Map<string, number>();
    for (const h of delCap) if (h.anio) cuenta.set(h.anio, (cuenta.get(h.anio) ?? 0) + 1);
    const mejor = [...cuenta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    return mejor ? { ...c, anio: mejor } : { id: c.id, titulo: c.titulo, tipo: c.tipo, ...(c.caida ? { caida: c.caida } : {}) };
  });
  const reparado = { ...g, frases, capitulos };
  const sinRespaldo = new Set(verificaTextosLibres(reparado, e).filter((h) => h.donde === 'resumen').map((h) => h.detalle.match(/dice (\S+)/)?.[1] ?? ''));
  if (sinRespaldo.size && g.resumen) {
    const oraciones = g.resumen.split(/(?<=[.!?])\s+/).filter((o) => !cifrasDe(o, 'es').some((c) => sinRespaldo.has(c)) && !CIFRA_EN_PALABRAS.test(o));
    return { ...reparado, resumen: oraciones.join(' ') || g.tesis };
  }
  return reparado;
}
