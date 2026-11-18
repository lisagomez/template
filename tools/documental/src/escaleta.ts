/**
 * Verificación de la escaleta: lo que se ve en pantalla también sale de un hecho.
 * Cifras, series y años en pantalla salen de los hechos citados; una cita es literal; una imagen no nombra a nadie.
 */
import { cifraConUnidad, cifrasDe, normalizaParaCotejo } from './cifras.js';
import { cifrasDelHecho } from './hechos.js';
import { TIPOS_DE_PLANO, type Escaleta, type Expediente, type Guion, type Hallazgo, type Plano } from './tipos.js';

const REQUERIDOS: Readonly<Record<string, readonly string[]>> = {
  apertura: [], capitulo: ['anio', 'titulo'], titular: ['texto'], cifra: ['valor', 'etiqueta'],
  grafica: ['serie', 'titulo'], 'linea-tiempo': ['hitos'], documento: ['texto'], cita: ['texto'],
  comparacion: ['izquierda', 'derecha'], imagen: ['imagen'], cierre: ['texto'], miniatura: ['texto'],
};
const CON_DATOS = new Set(['cifra', 'grafica', 'linea-tiempo', 'comparacion', 'documento', 'cita', 'titular']);

function h(regla: string, donde: string, detalle: string): Hallazgo {
  return { regla, donde, detalle, bloquea: true };
}

/** Las cifras que un plano pone en pantalla, sea cual sea su tipo. */
export function cifrasEnPantalla(p: Plano): string[] {
  const d = p.datos as Record<string, unknown>;
  const textos: string[] = [];
  const directas: string[] = [];
  if (p.tipo === 'cifra') directas.push(cifraConUnidad(Number(d.valor), String(d.sufijo ?? '')));
  if (p.tipo === 'grafica') for (const s of (d.serie as Array<{ x: unknown; y: unknown }>) ?? []) { textos.push(String(s.x)); directas.push(cifraConUnidad(Number(s.y), String(d.unidad ?? ''))); }
  if (p.tipo === 'linea-tiempo') for (const x of (d.hitos as Array<{ anio: unknown; texto: unknown }>) ?? []) textos.push(String(x.anio), String(x.texto ?? ''));
  if (p.tipo === 'comparacion') for (const l of [d.izquierda, d.derecha] as Array<Record<string, unknown>>) textos.push(String(l?.valor ?? ''), String(l?.nota ?? ''));
  // La cita no entra aquí: se exige literal a su fragmento, y con eso sus cifras quedan probadas en su idioma.
  if (['titular', 'documento'].includes(p.tipo)) textos.push(String(d.texto ?? ''), String(d.sub ?? ''));
  return [...directas, ...textos.flatMap((t) => cifrasDe(t.replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2'), 'es'))];
}

/** Nombres propios del expediente: una indicación de imagen no puede contener ninguno. */
export function nombresPropios(e: Expediente): Set<string> {
  const corpus = e.hechos.map((x) => x.texto).join(' ');
  const minusculas = new Set((corpus.match(/\b[a-záéíóúñ][\p{L}'’-]{2,}/gu) ?? []).map((w) => w.toLowerCase()));
  const s = new Set<string>();
  for (const m of corpus.matchAll(/\b([A-ZÁÉÍÓÚÑ][\p{L}'’-]{2,})/gu)) {
    const w = m[1]!.toLowerCase();
    if (!minusculas.has(w)) s.add(w);
  }
  return s;
}

function verificaDatos(p: Plano, donde: string, e: Expediente, out: Hallazgo[]): void {
  const fuentes = new Map(e.fuentes.map((f) => [f.id, f]));
  const hechos = p.hechos.map((id) => e.hechos.find((x) => x.id === id));
  if (CON_DATOS.has(p.tipo) && p.hechos.length === 0) out.push(h('pantalla-sin-hecho', donde, `${p.tipo} sin hecho que lo respalde`));
  hechos.forEach((x, i) => { if (!x) out.push(h('hecho-inexistente', donde, String(p.hechos[i]))); });
  const respaldo = new Set(hechos.flatMap((x) => (x ? [...cifrasDelHecho(x, fuentes), ...cifrasDe(x.texto, 'es')] : [])));
  for (const c of cifrasEnPantalla(p)) if (!respaldo.has(c)) out.push(h('cifra-en-pantalla-sin-respaldo', donde, `${p.tipo} muestra ${c}`));
  if (p.tipo === 'cita') {
    const t = normalizaParaCotejo(String((p.datos as Record<string, unknown>).texto ?? ''));
    const literal = hechos.some((x) => x?.respaldos.some((r) => normalizaParaCotejo(r.fragmento).includes(t)));
    if (!literal) out.push(h('cita-no-literal', donde, 'la cita no está tal cual en el fragmento de su hecho'));
  }
}

function verificaImagen(id: string, indicacion: string, nombres: Set<string>, out: Hallazgo[]): void {
  const palabras = indicacion.toLowerCase().match(/[\p{L}'’-]+/gu) ?? [];
  const nombrada = palabras.find((w) => nombres.has(w));
  if (nombrada) out.push(h('imagen-nombra-entidad', id, `la indicación nombra «${nombrada}» (personas y marcas reales no se generan)`));
  if (/\b(logo|logotipo|face of|retrato de|portrait of)\b/i.test(indicacion)) out.push(h('imagen-pide-marca-o-rostro', id, indicacion.slice(0, 80)));
}

function fichaDeHecho(frase: string, idHecho: string | undefined, e: Expediente, lamina: Plano['lamina']): Plano | null {
  const x = e.hechos.find((y) => y.id === idHecho);
  if (!x) return null;
  return { frase, tipo: 'documento', lamina, hechos: [x.id], datos: { texto: x.texto.slice(0, 180), subrayar: '' } };
}

/**
 * Sanea la escaleta: un plano que no verifica se cambia por la ficha de su hecho (que verifica por construcción),
 * una imagen sin archivo o con indicación prohibida se cambia igual, y toda frase sin plano recibe la ficha de su hecho.
 */
export function saneaEscaleta(es: Escaleta, g: Guion, e: Expediente, imagenesDisponibles: ReadonlySet<string>): Escaleta {
  const nombres = nombresPropios(e);
  const imagenes = Object.fromEntries(Object.entries(es.imagenes).filter(([id, ind]) => {
    const malos: Hallazgo[] = [];
    verificaImagen(id, ind, nombres, malos);
    return malos.length === 0 && imagenesDisponibles.has(id);
  }));
  const frases = new Map(g.frases.map((f) => [f.id, f]));
  const planos: Plano[] = [];
  for (const p of es.planos) {
    const f = frases.get(p.frase);
    if (!f) continue;
    const malos: Hallazgo[] = [];
    const tipoValido = (TIPOS_DE_PLANO as readonly string[]).includes(p.tipo);
    if (tipoValido) { for (const k of REQUERIDOS[p.tipo] ?? []) if ((p.datos as Record<string, unknown>)[k] === undefined) malos.push(h('dato-faltante', '', k)); verificaDatos(p, '', e, malos); }
    const imagenMala = p.tipo === 'imagen' && !imagenes[String((p.datos as Record<string, unknown>).imagen)];
    if (tipoValido && malos.length === 0 && !imagenMala) { planos.push(p); continue; }
    const ficha = fichaDeHecho(p.frase, p.hechos.find((id) => e.hechos.some((x) => x.id === id)) ?? f.hechos[0], e, p.lamina);
    if (ficha) planos.push(ficha);
  }
  for (const f of g.frases)
    if (!planos.some((p) => p.frase === f.id)) { const ficha = fichaDeHecho(f.id, f.hechos[0], e, 'papel'); if (ficha) planos.push(ficha); }
  const orden = new Map(g.frases.map((f, i) => [f.id, i]));
  return { imagenes, planos: planos.map((p, i) => ({ p, i })).sort((a, b) => (orden.get(a.p.frase)! - orden.get(b.p.frase)!) || a.i - b.i).map((x) => x.p) };
}

/** Verifica la escaleta completa contra el guion y el expediente. */
export function verificaEscaleta(es: Escaleta, g: Guion, e: Expediente): Hallazgo[] {
  const out: Hallazgo[] = [];
  const frases = new Set(g.frases.map((f) => f.id));
  const nombres = nombresPropios(e);
  es.planos.forEach((p, i) => {
    const donde = `plano ${i + 1} (${p.frase})`;
    if (!frases.has(p.frase)) out.push(h('frase-inexistente', donde, p.frase));
    if (!(TIPOS_DE_PLANO as readonly string[]).includes(p.tipo)) { out.push(h('tipo-desconocido', donde, p.tipo)); return; }
    for (const k of REQUERIDOS[p.tipo] ?? []) if ((p.datos as Record<string, unknown>)[k] === undefined) out.push(h('dato-faltante', donde, `${p.tipo} sin «${k}»`));
    if (p.tipo === 'imagen' && !es.imagenes[String((p.datos as Record<string, unknown>).imagen)]) out.push(h('imagen-sin-indicacion', donde, String((p.datos as Record<string, unknown>).imagen)));
    verificaDatos(p, donde, e, out);
  });
  for (const f of g.frases) if (!es.planos.some((p) => p.frase === f.id)) out.push(h('frase-sin-plano', f.id, 'ninguna imagen acompaña la frase'));
  for (const [id, ind] of Object.entries(es.imagenes)) verificaImagen(id, ind, nombres, out);
  const tipos = new Set(es.planos.map((p) => p.tipo));
  if (tipos.size < 6) out.push(h('poca-variedad', 'escaleta', `${tipos.size} tipos de plano; se piden al menos 6`));
  return out;
}
