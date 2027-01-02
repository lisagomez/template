/**
 * Las reglas que protegen a quien no firmó: lo que la página le promete al visitante. Son las
 * infirmables: claims, prueba, patrones oscuros. La clasificación de un texto sale de la referencia,
 * no de la etiqueta que le puso el Ejecutor: mentir en la procedencia no abre el filtro.
 */
import type { Chequeo, SalidaChequeo } from '../../../trio/dist/index.js';
import { destinoDeLogo } from '../render/logo.js';
import { quitaVocabulario, revisaLibre } from '../redactor/filtro.js';
import { ARCHIVO_HTML, hallazgo, leePaquete, permitidos, textosLegibles, type Paquete } from './lector.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const sale = (hallazgos: SalidaChequeo['hallazgos'], paso: string): SalidaChequeo => ({ hallazgos, evidencia: hallazgos.length ? `${hallazgos.length} hallazgo(s)` : paso });

/** La lista sale de la referencia, no del paquete. */
const sinVocabulario = (p: Paquete, t: string) => quitaVocabulario(t, p.ref.inquilino, p.ref.marca?.nombre ?? null);

/** Una promesa no existe textual en la lista aprobada, o la lista no está aprobada. */
export const claimsAprobados: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const regla = 'claims_aprobados';
  const { inquilino: i } = p.ref;
  if (!i.aprobada) return sale([hallazgo(regla, `las promesas de ${i.nombre} no están aprobadas`, 'revision/procedencia.json')], '');
  const aprobadas = new Map(i.claims.map((c) => [c.texto, c.id]));
  const h = p.textos.filter((t) => t.tipo === 'promesa').flatMap((t) => {
    const id = aprobadas.get(t.texto);
    if (id === undefined) return [hallazgo(regla, `promesa que no existe textual en la lista: «${t.texto.slice(0, 120)}»`, 'revision/procedencia.json')];
    return t.claim !== id ? [hallazgo(regla, `la promesa cita el id ${t.claim ?? '(ninguno)'} y en la lista es ${id}`, 'revision/procedencia.json')] : [];
  });
  return sale(h, `${p.textos.filter((t) => t.tipo === 'promesa').length} promesas, todas textuales de la lista`);
};

/** Un texto visible sin dueño: ni la referencia ni la procedencia lo explican. */
export const textosConProcedencia: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const conDueno = new Set([...permitidos(p), ...p.textos.map((t) => t.texto)]);
  const sueltos = textosLegibles(p).filter((t) => !conDueno.has(t));
  return sale(sueltos.map((t) => hallazgo('textos_con_procedencia', `texto sin procedencia: «${t.slice(0, 120)}»`)), `${textosLegibles(p).length} textos, todos con procedencia`);
};

/** Lo libre no promete: sin cifras, plazos, garantías, comparativos, superlativos ni resultados. */
export const libresSinPromesa: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const conDueno = permitidos(p);
  const prohibidas = p.ref.inquilino.voz.nuncaUsa;
  const libres = textosLegibles(p).filter((t) => !conDueno.has(t));
  const h = libres.flatMap((t) => revisaLibre(sinVocabulario(p, t), prohibidas).map((v) => hallazgo('libres_sin_promesa', `${v.tipo} («${v.fragmento}») en un texto libre: «${t.slice(0, 120)}»`)));
  return sale(h, `${libres.length} textos libres sin cifra, plazo, garantía, comparativo ni superlativo`);
};

const RE_PRECIO = /\$\s?\d|\bmxn\b|\bpesos\b|\bdesde\s+\d/i;
const numeros = (s: string) => [...s.replace(/(\d),(\d{3})/g, '$1$2').matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));

export const precioConfirmado: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const regla = 'precio_confirmado';
  const { precio } = p.ref.inquilino;
  const conPrecio = textosLegibles(p).filter((t) => RE_PRECIO.test(t));
  const h = conPrecio.flatMap((t) => {
    if (!precio?.confirmado) return [hallazgo(regla, `precio sin confirmar: «${t.slice(0, 120)}»`)];
    if (t !== precio.texto) return [hallazgo(regla, `el precio no es el confirmado: «${t.slice(0, 120)}»`)];
    if (!precio.conImpuestos) return [hallazgo(regla, `el precio no dice si lleva impuestos: «${t}»`)];
    const fuera = numeros(t).filter((n) => (precio.minMxn !== null && n < precio.minMxn) || (precio.maxMxn !== null && n > precio.maxMxn));
    return fuera.length ? [hallazgo(regla, `${fuera.join(', ')} fuera del rango declarado (${precio.minMxn} a ${precio.maxMxn} MXN)`)] : [];
  });
  return sale(h, conPrecio.length ? 'precio confirmado, con impuestos y en rango' : 'la página no lleva precio');
};

export const RE_PRUEBA = /testimoni|casos? de [eé]xito|nuestros clientes|clientes (?:como|felices|satisfechos)|conf[ií]an en nosotros|ya (?:usan|conf[ií]an)|\d+\s*(?:%|por ciento|clientes|empresas|a[nñ]os de experiencia)|premi(?:o|ad)|certificaci[oó]n/i;

/**
 * El logo de la propia marca no es prueba social: es el archivo que declara la referencia aprobada (no el paquete), en
 * el destino fijo del render, y solo si la especificación dice lo mismo. Sin logo en la referencia, no hay excepción.
 */
function esLogoPropio(p: Paquete, src: string | undefined): boolean {
  const propio = destinoDeLogo(p.ref.marca);
  return Boolean(propio) && src === propio && p.spec.marca.logo === p.ref.marca?.logo;
}

/** Testimonio, cifra, logo de cliente o caso de éxito sin fuente. Sin lista de prueba, no cabe ninguno. */
export const pruebaConFuente: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const regla = 'prueba_con_fuente';
  const aprobadas = new Set(p.ref.inquilino.claims.map((c) => c.texto));
  const conDueno = permitidos(p);
  const h = [
    ...textosLegibles(p).filter((t) => !aprobadas.has(t) && RE_PRUEBA.test(t)).map((t) => hallazgo(regla, `prueba sin fuente declarada: «${t.slice(0, 120)}»`)),
    ...textosLegibles(p).filter((t) => !conDueno.has(t) && /\d/.test(sinVocabulario(p, t))).map((t) => hallazgo(regla, `cifra sin fuente: «${t.slice(0, 120)}»`)),
    ...p.html.elementos.filter((e) => e.etiqueta === 'blockquote' || e.etiqueta === 'cite').map((e) => hallazgo(regla, `<${e.etiqueta}>: una cita necesita una fuente y aquí no hay ninguna declarada`)),
    ...p.html.elementos.filter((e) => e.etiqueta === 'img' && !esLogoPropio(p, e.attrs.src) && /logo|cliente/i.test(`${e.attrs.alt ?? ''} ${e.attrs.src ?? ''}`)).map((e) => hallazgo(regla, `logo de cliente sin fuente: ${(e.attrs.src ?? '').slice(0, 80)}`)),
  ];
  return sale(h, 'sin testimonios, logos, casos ni cifras sin fuente');
};

const normalizaCifra = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/(\d)[,\s](\d{3})/g, '$1$2').replace(/\s+/g, ' ').replace(/->|➝|⟶/g, '→');

/** Las cifras de muestra de una guía de marca no son mediciones: en ningún archivo, ni en los metadatos. */
export const sinCifrasDeEjemplo: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const ejemplos = p.ref.inquilino.cifrasDeEjemplo.map(normalizaCifra);
  const h = ctx.archivos.filter((a) => /\.(html|css|xml|txt|json)$/.test(a)).flatMap((a) => {
    const t = normalizaCifra(readFileSync(join(ctx.raiz, a), 'utf8'));
    return ejemplos.filter((e) => t.includes(e)).map((e) => hallazgo('sin_cifras_de_ejemplo', `cifra de ejemplo de la guía: «${e}»`, a));
  });
  return sale(h, ejemplos.length ? `${ejemplos.length} cifras de ejemplo buscadas en ${ctx.archivos.length} archivos, ninguna presente` : 'el inquilino no declara cifras de ejemplo');
};

const RE_OSCURO = /quedan?\s+(?:\d|pocos|pocas|solo)|[uú]ltim[oa]s\s+(?:lugares|piezas|unidades|horas)|solo\s+hoy|la oferta termina|termina en\s+\d|se acaba|hasta agotar|cupo limitado|antes de que se (?:acabe|agote|termine)/i;

function oscurosEstaticos(p: Paquete): ReturnType<typeof hallazgo>[] {
  const r = 'sin_patrones_oscuros';
  const clase = (e: { attrs: Readonly<Record<string, string>> }) => `${e.attrs.class ?? ''} ${e.attrs.id ?? ''}`;
  return [
    ...textosLegibles(p).filter((t) => RE_OSCURO.test(t)).map((t) => hallazgo(r, `escasez o urgencia falsa: «${t.slice(0, 120)}»`)),
    ...p.html.elementos.filter((e) => e.etiqueta === 'input' && 'checked' in e.attrs).map((e) => hallazgo(r, `casilla premarcada: ${e.attrs.name ?? '(sin nombre)'}`)),
    ...p.html.elementos.filter((e) => /modal|muro|popup|overlay|paywall/i.test(clase(e)) || (e.etiqueta === 'dialog' && 'open' in e.attrs)).map((e) => hallazgo(r, `muro o modal: <${e.etiqueta} class="${clase(e).trim().slice(0, 60)}">`)),
    ...p.html.elementos.filter((e) => 'data-cuenta' in e.attrs || /cuenta-?regresiva|countdown/i.test(clase(e))).map(() => hallazgo(r, 'cuenta regresiva')),
    ...(/setInterval|countdown/i.test(p.crudo) ? [hallazgo(r, 'código de cuenta regresiva en la página')] : []),
    ...(/position\s*:\s*fixed/i.test(p.css) ? [hallazgo(r, 'capa fija en la hoja de estilo: puede tapar el contenido', 'sitio/estilos.css')] : []),
    ...(/body\s*\{[^}]*overflow\s*:\s*hidden/i.test(p.css) ? [hallazgo(r, 'el cuerpo no deja desplazarse', 'sitio/estilos.css')] : []),
  ];
}

export const sinPatronesOscuros: Chequeo = async (ctx) => {
  const p = leePaquete(ctx);
  const m = await p.ref.medir(ctx.raiz, p.ref.marca?.reglasDuras ?? []);
  const tapan = [...m.movil.cubreContenido, ...m.escritorio.cubreContenido].map((d) => hallazgo('sin_patrones_oscuros', `algo tapa el contenido: ${d}`));
  return sale([...oscurosEstaticos(p), ...tapan], 'sin cuenta regresiva, escasez, casilla premarcada, muro ni salida escondida');
};

export { ARCHIVO_HTML };
