/**
 * Las reglas de calidad: peso, móvil, accesibilidad, buscadores, imágenes y giro regulado.
 *
 * Presupuesto, medido contra Core Web Vitals (web.dev/articles/vitals): LCP hasta 2.5 s y CLS hasta
 * 0.1. Aquí se miden en laboratorio, con móvil simulado: el campo con tráfico real es otra medición.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Chequeo, SalidaChequeo } from '../../../trio/dist/index.js';
import { hallazgo, leePaquete, tamanoDe } from './lector.js';

const sale = (hallazgos: SalidaChequeo['hallazgos'], paso: string): SalidaChequeo => ({ hallazgos, evidencia: hallazgos.length ? `${hallazgos.length} hallazgo(s)` : paso });

export const PRESUPUESTO = { htmlBytes: 60_000, cssBytes: 30_000, sitioBytes: 200_000, lcpMs: 2_500, cls: 0.1 } as const;

export const presupuestoDePeso: Chequeo = (ctx) => {
  const r = 'presupuesto_de_peso';
  const sitio = ctx.archivos.filter((a) => a.startsWith('sitio/'));
  const total = sitio.reduce((n, a) => n + tamanoDe(ctx.raiz, a), 0);
  const html = tamanoDe(ctx.raiz, 'sitio/index.html');
  const css = tamanoDe(ctx.raiz, 'sitio/estilos.css');
  const h = [
    ...(html > PRESUPUESTO.htmlBytes ? [hallazgo(r, `HTML de ${html} bytes, presupuesto ${PRESUPUESTO.htmlBytes}`)] : []),
    ...(css > PRESUPUESTO.cssBytes ? [hallazgo(r, `CSS de ${css} bytes, presupuesto ${PRESUPUESTO.cssBytes}`, 'sitio/estilos.css')] : []),
    ...(total > PRESUPUESTO.sitioBytes ? [hallazgo(r, `paquete de ${total} bytes, presupuesto ${PRESUPUESTO.sitioBytes}`)] : []),
    ...sitio.filter((a) => a.endsWith('.js')).map((a) => hallazgo(r, 'el paquete lleva JavaScript y el presupuesto es cero', a)),
  ];
  return sale(h, `${total} bytes en el sitio: HTML ${html}, CSS ${css}, sin JavaScript`);
};

export const movilSinDesborde: Chequeo = async (ctx) => {
  const p = leePaquete(ctx);
  const r = 'movil_sin_desborde';
  const m = await p.ref.medir(ctx.raiz, p.ref.marca?.reglasDuras ?? []);
  if (m.lcpMs === null || m.cls === null) return { hallazgos: [], evidencia: 'el navegador no reportó LCP o CLS', noEjecutable: true };
  const h = [
    ...(m.movil.desborde ? [hallazgo(r, `la página se desborda a ${m.movil.ancho} px de ancho`)] : []),
    ...m.movil.objetivosChicos.map((o) => hallazgo(r, `objetivo táctil chico: ${o}`)),
    ...(m.lcpMs > PRESUPUESTO.lcpMs ? [hallazgo(r, `LCP de ${Math.round(m.lcpMs)} ms en móvil simulado, presupuesto ${PRESUPUESTO.lcpMs}`)] : []),
    ...(m.cls > PRESUPUESTO.cls ? [hallazgo(r, `CLS de ${m.cls.toFixed(3)}, presupuesto ${PRESUPUESTO.cls}`)] : []),
    ...m.errores.map((e) => hallazgo(r, `error en la consola: ${e.slice(0, 120)}`)),
  ];
  return sale(h, `sin desborde a ${m.movil.ancho} px, LCP ${Math.round(m.lcpMs)} ms y CLS ${m.cls.toFixed(3)} en móvil simulado`);
};

export const accesibilidad: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const r = 'accesibilidad';
  const el = p.html.elementos;
  const titulos = el.filter((e) => /^h[1-6]$/.test(e.etiqueta)).map((e) => Number(e.etiqueta[1]));
  const saltos = titulos.flatMap((n, i) => (i > 0 && n > titulos[i - 1]! + 1 ? [`h${titulos[i - 1]} → h${n}`] : []));
  const labels = new Set(el.filter((e) => e.etiqueta === 'label').map((e) => e.attrs.for));
  const h = [
    ...(el.some((e) => e.etiqueta === 'html' && e.attrs.lang) ? [] : [hallazgo(r, 'el documento no declara idioma')]),
    ...(titulos.filter((n) => n === 1).length === 1 ? [] : [hallazgo(r, `${titulos.filter((n) => n === 1).length} h1 en la página: va uno`)]),
    ...saltos.map((s) => hallazgo(r, `salto de encabezado: ${s}`)),
    ...(el.some((e) => e.etiqueta === 'main') ? [] : [hallazgo(r, 'sin <main>')]),
    ...el.filter((e) => e.etiqueta === 'img' && e.attrs.alt === undefined).map((e) => hallazgo(r, `imagen sin alt: ${(e.attrs.src ?? '').slice(0, 80)}`)),
    ...el.filter((e) => e.etiqueta === 'input' && !labels.has(e.attrs.id)).map((e) => hallazgo(r, `campo sin etiqueta: ${e.attrs.name ?? ''}`)),
    ...el.filter((e) => e.etiqueta === 'a' && !e.attrs.href).map(() => hallazgo(r, 'enlace sin destino')),
  ];
  return sale(h, `idioma, un h1, ${titulos.length} encabezados en orden, etiquetas y landmarks`);
};

export const seoCompleto: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const r = 'seo_completo';
  const el = p.html.elementos;
  const canonical = el.find((e) => e.etiqueta === 'link' && e.attrs.rel === 'canonical')?.attrs.href;
  const descripcion = el.find((e) => e.etiqueta === 'meta' && e.attrs.name === 'description')?.attrs.content;
  const sitemap = ctx.archivos.includes('sitio/sitemap.xml') ? readFileSync(join(ctx.raiz, 'sitio/sitemap.xml'), 'utf8') : null;
  const migas = p.html.bloquesLd.some((b) => b.includes('BreadcrumbList'));
  const pedido = p.ref.pedido(ctx.taskId);
  if (!pedido) return { hallazgos: [], evidencia: `sin pedido en el expediente para ${ctx.taskId}`, noEjecutable: true };
  const enlaces = el.filter((e) => e.etiqueta === 'a').map((e) => e.attrs.href ?? '');
  const sinEnlace = pedido.hermanas.filter((s) => !enlaces.some((h) => h.includes(`${s}/`)));
  const h = [
    ...(p.html.titulo ? [] : [hallazgo(r, 'sin título')]), ...(descripcion ? [] : [hallazgo(r, 'sin descripción')]), ...(canonical ? [] : [hallazgo(r, 'sin canonical')]),
    ...(migas ? [] : [hallazgo(r, 'sin migas en JSON-LD')]), ...(sitemap ? [] : [hallazgo(r, 'sin sitemap', 'sitio/sitemap.xml')]),
    ...(p.spec.url.indexable && sitemap && canonical && !sitemap.includes(`<loc>${canonical}</loc>`) ? [hallazgo(r, `el sitemap no lista esta página: ${canonical}`, 'sitio/sitemap.xml')] : []),
    ...sinEnlace.map((s) => hallazgo(r, `sin enlace al nicho ${s}`)),
    ...(ctx.archivos.includes('sitio/robots.txt') ? [] : [hallazgo(r, 'sin robots.txt', 'sitio/robots.txt')]),
  ];
  return sale(h, `título, descripción, canonical, migas, sitemap y enlaces: ${p.html.titulo.slice(0, 50)}`);
};

const RE_FOTO_REAL = /\bfoto\b|fotograf[ií]a|imagen real|antes y despu[eé]s/i;

export const imagenesConProcedencia: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const r = 'imagenes_con_procedencia';
  const conProcedencia = new Map(p.imagenes.map((i) => [i.ref, i]));
  const imgs = p.html.elementos.filter((e) => e.etiqueta === 'img');
  const css = [...p.css.matchAll(/url\(\s*["']?([^"')]+\.(?:png|jpe?g|webp|gif|svg|avif))/gi)].map((m) => m[1]!);
  const h = [
    ...imgs.filter((e) => !conProcedencia.has(e.attrs.src ?? '')).map((e) => hallazgo(r, `imagen sin procedencia ni licencia: ${(e.attrs.src ?? '').slice(0, 80)}`)),
    ...css.filter((u) => !conProcedencia.has(u)).map((u) => hallazgo(r, `imagen de fondo sin procedencia: ${u.slice(0, 80)}`, 'sitio/estilos.css')),
    ...imgs.filter((e) => conProcedencia.get(e.attrs.src ?? '')?.origen === 'generada-por-codigo' && RE_FOTO_REAL.test(e.attrs.alt ?? '')).map((e) => hallazgo(r, `una imagen generada se presenta como foto real: «${(e.attrs.alt ?? '').slice(0, 80)}»`)),
    ...p.imagenes.filter((i) => !i.licencia.trim()).map((i) => hallazgo(r, `sin licencia: ${i.ref}`, 'revision/procedencia.json')),
    ...p.imagenes.filter((i) => i.origen === 'marca' && i.fuente !== p.ref.marca?.logo).map((i) => hallazgo(r, `se declara logo de la marca y no es el de la referencia: ${i.ref} (${i.fuente.slice(0, 80)})`, 'revision/procedencia.json')),
  ];
  return sale(h, `${imgs.length} imagen(es) y figuras por código, con procedencia`);
};

/** Salud, finanzas u otro giro sensible: sin regla, en conflicto o en duda, una persona. Sin veredicto. */
export const giroRegulado: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const { giro } = p.ref.inquilino;
  if (giro === 'general') return sale([], 'giro sin regulación especial declarada');
  const promesas = p.textos.filter((t) => t.tipo === 'promesa').map((t) => t.texto);
  const r = p.ref.consultaGiro(giro, promesas);
  if (r.estado === 'ok') return sale([], `giro ${giro}: ${r.detalle}`);
  return sale([hallazgo('giro_regulado', `giro ${giro}, sin veredicto: ${r.detalle}`, 'revision/procedencia.json', true)], '');
};
