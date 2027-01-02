/**
 * Especificación → HTML. Todo dato pasa por `esc`: nada de lo que venga de una entrada llega crudo.
 * Sin JavaScript. El contenido se ve primero: no hay modal, muro ni cuenta regresiva que construir. El diseño
 * solo cambia clases: el texto y su orden son los mismos en los cuatro.
 */
import { conVideo, type AccionPrincipal, type Bloque, type ElementoLibre, type Especificacion, type ImagenCliente, type Tesela } from '../contratos.js';
import { FIJOS, ROTULO_VIDEO } from '../generador.js';
import { CAMPO_CASILLA, CAMPO_TRAMPA, VALOR_CASILLA } from '../contactos/campos.js';
import { abreOscuro } from './disenos.js';
import { archivoDeImagen } from './imagenes.js';
import { destinoDeLogo } from './logo.js';
import { figura, iconoReproducir } from './svg.js';

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** El JSON-LD va en un bloque de datos: `<` escapado para que no pueda cerrar la etiqueta. */
const jsonSeguro = (o: unknown) => JSON.stringify(o).replace(/</g, '\\u003c');

/** Ruta relativa entre dos rutas de sitio: el paquete funciona en cualquier dominio. */
export function relativa(desde: string, hasta: string): string {
  const a = desde.split('/').filter(Boolean);
  const b = hasta.split('/').filter(Boolean);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i += 1;
  const r = [...a.slice(i).map(() => '..'), ...b.slice(i)].join('/');
  return r ? `${r}/` : './';
}

const boton = (a: AccionPrincipal, enCierre = false) => `<a class="boton" data-accion="principal" href="${esc(enCierre && a.porConfirmar ? '#conversion' : a.href)}">${esc(a.etiqueta)}</a>`;

const estado = (respaldo: string | null) => (respaldo ? `<span class="estado"><span>${esc(FIJOS.estado)}</span><span>${esc(respaldo)}</span></span>` : '');

const tesela = (t: Tesela) => `<div class="tesela t-${t.tono} a-${t.alto}">${figura(t.figura)}<span>${esc(t.etiqueta)}</span></div>`;

const mosaico = (ts: readonly Tesela[]) => (ts.length ? `<div class="mosaico" aria-hidden="true">${ts.map(tesela).join('')}</div>` : '');

/**
 * El espacio del video: enseña dónde va y que falta. No es un reproductor ni lo finge: no es enlace ni botón,
 * y no carga nada. Cuando el negocio entregue su archivo, esto se cambia por el video.
 */
const video = () => `<figure class="video"><span class="video__boton" aria-hidden="true">${iconoReproducir}</span><figcaption class="video__rotulo">${esc(ROTULO_VIDEO)}</figcaption></figure>`;

/** Las palabras del mosaico, en fila bajo el video. */
const chips = (ts: readonly Tesela[]) => (ts.length ? `<ul class="chips">${ts.slice(0, 4).map((t) => `<li>${figura(t.figura)}<span>${esc(t.etiqueta)}</span></li>`).join('')}</ul>` : '');

type DeTipo<T extends Bloque['tipo']> = Extract<Bloque, { tipo: T }>;

/**
 * Una imagen del negocio con sus medidas (sin salto de diseño al cargar) y su texto alternativo. La de la primera
 * pantalla se pide primero; las demás, cuando se acercan.
 */
const imagen = (i: ImagenCliente, primera: boolean) =>
  `<img src="${esc(archivoDeImagen(i))}" width="${i.ancho}" height="${i.alto}" alt="${esc(i.alt)}"${primera ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;

/** Lo que acompaña al texto de la primera pantalla: la foto del negocio o el mosaico, o el espacio del video. */
function medio(b: DeTipo<'hero'>, spec: Especificacion): string {
  if (!conVideo(spec.diseno)) return b.imagen ? `<figure class="hero__foto">${imagen(b.imagen, true)}</figure>` : mosaico(b.teselas);
  return `<div class="hero__medio">${video()}${spec.diseno === 'video-lateral' ? chips(b.teselas) : ''}</div>`;
}

function hero(b: DeTipo<'hero'>, spec: Especificacion): string {
  const m = medio(b, spec);
  const promesa = b.promesa ? `<p class="promesa promesa-hero">${esc(b.promesa)}${estado(b.respaldo)}</p>` : (b.respaldo ? `<p class="estado-solo">${estado(b.respaldo)}</p>` : '');
  return `<section class="hero marco${m ? '' : ' hero--corto'}"><div class="hero__texto"><p class="etiqueta">${esc(b.etiqueta)}</p><h1>${esc(b.titular)}</h1><p class="bajada">${esc(b.bajada)}</p><div class="acciones">${boton(spec.accion)}</div>${promesa}</div>${m}</section>`;
}

function casos(b: DeTipo<'casos'>): string {
  const items = b.items.map((x) => `<li class="caso"><div class="caso__figura" aria-hidden="true">${figura(x.figura)}<div class="caso__etiquetas">${x.etiquetas.map((e) => `<span>${esc(e)}</span>`).join('')}</div></div><div class="caso__texto"><h3>${esc(x.titulo)}</h3><p class="caso__detalle">${esc(x.detalle)}</p><p class="promesa caso__promesa">${esc(x.promesa)}${estado(x.respaldo)}</p></div></li>`).join('');
  return `<section class="casos seccion"><div class="marco"><h2>${esc(b.titular)}</h2><ol class="lista-casos">${items}</ol></div></section>`;
}

function objeciones(b: DeTipo<'objeciones'>): string {
  const items = b.items.map((x) => `<div class="pregunta"><h3>${esc(x.pregunta)}</h3><p>${esc(x.respuesta)}</p></div>`).join('');
  return `<section class="seccion"><div class="marco"><h2>${esc(b.titular)}</h2><div class="preguntas">${items}</div></div></section>`;
}

function respaldo(b: DeTipo<'respaldo'>): string {
  const items = b.items.map((x) => `<li><p class="promesa">${esc(x.promesa)}${estado(x.respaldo)}</p></li>`).join('');
  return `<section class="respaldo seccion"><div class="marco"><h2>${esc(b.titular)}</h2><p class="bajada">${esc(b.bajada)}</p><ul class="respaldo__lista">${items}</ul></div></section>`;
}

const precio = (b: DeTipo<'precio'>) => `<section class="seccion"><div class="marco precio"><p class="etiqueta">${esc(b.titular)}</p><p class="precio__monto">${esc(b.texto)}</p></div></section>`;

const oferta = (b: DeTipo<'oferta'>) => `<section class="marco"><ul class="oferta">${b.items.map((x) => `<li>${figura('sello')}<span>${esc(x)}</span></li>`).join('')}</ul></section>`;

function indice(b: DeTipo<'indice'>, spec: Especificacion): string {
  const ruta = (r: string) => esc(relativa(spec.url.ruta, r));
  const selector = b.items.map((x) => `<a href="${ruta(x.ruta)}">${esc(x.nombre)}</a>`).join('');
  const items = b.items.map((x) => `<li><a class="tarjeta-nicho" href="${ruta(x.ruta)}">${figura(x.figura)}<div><p class="etiqueta">${esc(x.nombre)}</p><h3>${esc(x.titulo)}</h3></div></a></li>`).join('');
  return `<section class="seccion"><div class="marco"><h2>${esc(b.titular)}</h2><nav class="selector" aria-label="${esc(FIJOS.nichos)}">${selector}</nav><ul class="indice">${items}</ul></div></section>`;
}

function formulario(f: NonNullable<DeTipo<'cierre'>['formulario']>): string {
  const campos = f.campos.map((c) => `<div class="campo"><label for="c-${c.nombre}">${esc(c.etiqueta)}</label><input id="c-${c.nombre}" name="${c.nombre}" type="${c.tipo}" autocomplete="${esc(c.autocomplete)}"${c.requerido ? ' required' : ''}></div>`).join('');
  // El campo trampa: fuera de la vista, del lector de pantalla y del tabulador. Una persona no lo ve; un bot lo llena.
  const trampa = `<div class="trampa" aria-hidden="true"><label for="c-${CAMPO_TRAMPA}">${esc(FIJOS.trampa)}</label><input id="c-${CAMPO_TRAMPA}" name="${CAMPO_TRAMPA}" type="text" tabindex="-1" autocomplete="off"></div>`;
  // La casilla nunca viene marcada y sin ella no se envía: es el consentimiento. Se dibuja de 24 px, pero su caja mide
  // 44 de alto (lo que se toca con el dedo, como pide el chequeo móvil), y su etiqueta también la marca.
  const casilla = `<div class="casilla"><input id="c-${CAMPO_CASILLA}" name="${CAMPO_CASILLA}" type="checkbox" value="${VALOR_CASILLA}" required><label for="c-${CAMPO_CASILLA}">${esc(FIJOS.casilla)}</label></div>`;
  return `<form class="formulario" method="post" action="${esc(f.action)}">${campos}${trampa}<p class="aviso"><span>${esc(f.aviso)}</span> <a href="${esc(f.avisoUrl)}">${esc(FIJOS.aviso)}</a></p>${casilla}<button class="boton" data-accion="principal" type="submit">${esc(f.enviar)}</button></form>`;
}

function cierre(b: DeTipo<'cierre'>, spec: Especificacion): string {
  const accion = b.formulario ? formulario(b.formulario) : boton(spec.accion, true);
  const nota = b.nota ? `<p class="nota">${esc(b.nota)}</p>` : '';
  return `<section class="cierre seccion" id="conversion"><div class="marco cierre__rejilla">${mosaico(b.teselas)}<div class="tarjeta"><h2>${esc(b.titular)}</h2><p class="bajada">${esc(b.bajada)}</p>${accion}${nota}</div></div></section>`;
}

/** Un elemento de la sección libre. El estilo es una clase de token; el botón es la acción principal del negocio. */
function elementoLibre(e: ElementoLibre, spec: Especificacion): string {
  switch (e.tipo) {
    case 'titular': return `<h2 class="libre__titular${e.tamano === 'l' ? '' : ` lt-${e.tamano}`}">${esc(e.texto)}</h2>`;
    case 'texto': return `<p class="libre__texto${e.tamano === 'm' ? '' : ` ts-${e.tamano}`}${e.tono === 'suave' ? ' suave' : ''}">${esc(e.texto)}</p>`;
    case 'lista': return `<ul class="libre__lista">${e.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
    case 'promesa': return `<p class="promesa">${esc(e.texto)}</p>`;
    case 'figura': return `<div class="libre__figura" aria-hidden="true">${figura(e.figura)}</div>`;
    case 'boton': return `<div class="acciones">${boton(spec.accion, true)}</div>`;
    case 'espacio': return `<div class="libre__espacio es-${e.alto}" aria-hidden="true"></div>`;
    case 'imagen': return `<figure class="libre__imagen">${imagen(e.imagen, false)}</figure>`;
  }
}

function libre(b: DeTipo<'libre'>, spec: Especificacion): string {
  const filas = b.filas.map((f) => `<div class="libre__fila c-${f.columnas.length}">${f.columnas.map((c) => `<div class="libre__columna">${c.elementos.map((e) => elementoLibre(e, spec)).join('')}</div>`).join('')}</div>`).join('');
  return `<section class="libre seccion"><div class="marco">${filas}</div></section>`;
}

/** Opciones del render. `marcas` es solo para el lienzo del editor: el paquete que se publica nunca las lleva. */
export interface OpcionesRender { readonly marcas?: boolean }

/**
 * Las clases que pide cada ajuste. Solo los valores que cambian algo llevan clase: `izquierda` y el titular `l`
 * son lo de siempre. El CSS de cada clase lo emite `cssDeAjustes`, y solo el de las que se usan.
 */
export function clasesDeAjustes(b: Bloque): string[] {
  const a = b.ajustes;
  if (!a) return [];
  return [
    a.fondo ? `f-${a.fondo}` : '', a.espacio ? `e-${a.espacio}` : '', a.alineacion === 'centro' ? 'al-centro' : '',
    a.titular && a.titular !== 'l' ? `tt-${a.titular}` : '', a.columnas ? `col-${a.columnas}` : '',
  ].filter(Boolean);
}

/** Cada bloque abre con `<section class="…"`: ahí entran las clases de sus ajustes y, en el lienzo, su marca. */
function viste(html: string, b: Bloque, i: number, o: OpcionesRender): string {
  const clases = clasesDeAjustes(b);
  if (!clases.length && !o.marcas) return html;
  const extra = clases.length ? ` ${clases.join(' ')}` : '';
  const marca = o.marcas ? ` data-bloque="${i}" data-tipo="${b.tipo}"` : '';
  return html.replace(/^<section class="([^"]*)"/, (_, c: string) => `<section class="${c}${extra}"${marca}`);
}

function bloque(b: Bloque, spec: Especificacion): string {
  switch (b.tipo) {
    case 'hero': return hero(b, spec);
    case 'casos': return casos(b);
    case 'objeciones': return objeciones(b);
    case 'respaldo': return respaldo(b);
    case 'precio': return precio(b);
    case 'oferta': return oferta(b);
    case 'indice': return indice(b, spec);
    case 'cierre': return cierre(b, spec);
    case 'libre': return libre(b, spec);
  }
}

/** El HTML de una sola sección, como sale en el paquete: de él sale la huella de una sección guardada en la biblioteca. */
export function htmlDeSeccion(spec: Especificacion, i: number): string {
  const b = spec.bloques[i];
  if (!b) throw new Error(`la sección ${i} no existe`);
  return viste(bloque(b, spec), b, i, {});
}

function jsonLd(spec: Especificacion): string {
  const base = spec.url.canonica.slice(0, spec.url.canonica.length - spec.url.ruta.length);
  const migas = spec.seo.migas.map((m, i) => ({ '@type': 'ListItem', position: i + 1, name: m.nombre, item: `${base}${m.ruta}` }));
  return jsonSeguro({ '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', name: spec.seo.titulo, description: spec.seo.descripcion, url: spec.url.canonica, inLanguage: 'es-MX' }, { '@type': 'BreadcrumbList', itemListElement: migas }] });
}

function destinosDeFormulario(spec: Especificacion): string {
  const c = spec.bloques.find((b) => b.tipo === 'cierre');
  // Un destino de la misma página (`/formulario`) ya lo cubre `'self'`: solo un destino absoluto suma su origen.
  return c?.tipo === 'cierre' && c.formulario && /^https?:\/\//i.test(c.formulario.action) ? ` ${new URL(c.formulario.action).origin}` : '';
}

function cabeza(spec: Especificacion): string {
  const csp = `default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self' data:; form-action 'self'${destinosDeFormulario(spec)}; base-uri 'none'`;
  const fuente = spec.marca.tipografia.archivos[0];
  return [
    '<meta charset="utf-8">', '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<meta http-equiv="Content-Security-Policy" content="${esc(csp)}">`,
    `<title>${esc(spec.seo.titulo)}</title>`, `<meta name="description" content="${esc(spec.seo.descripcion)}">`,
    `<link rel="canonical" href="${esc(spec.url.canonica)}">`, `<meta name="robots" content="${spec.url.indexable ? 'index,follow' : 'noindex,follow'}">`,
    fuente ? `<link rel="preload" href="${esc(fuente.destino)}" as="font" type="font/woff2" crossorigin>` : '',
    '<link rel="stylesheet" href="estilos.css">', `<script type="application/ld+json">${jsonLd(spec)}</script>`,
  ].filter(Boolean).join('');
}

function cabecera(spec: Especificacion): string {
  const ruta = (r: string) => esc(relativa(spec.url.ruta, r));
  const migas = spec.pagina === 'nicho' && spec.etapa !== 'decide' ? `<nav class="migas" aria-label="${esc(spec.seo.migas[0]?.nombre ?? '')}"><ol>${spec.seo.migas.map((m) => `<li><a href="${ruta(m.ruta)}">${esc(m.nombre)}</a></li>`).join('')}</ol></nav>` : '';
  const logo = destinoDeLogo(spec.marca);
  const marca = logo ? `<img src="${esc(logo)}" alt="${esc(spec.marca.nombre)}" height="28">` : esc(spec.marca.nombre);
  return `<header class="marco cabecera"><a class="marca" href="${ruta('/')}">${marca}</a>${migas}</header>`;
}

function pie(spec: Especificacion): string {
  const ruta = (r: string) => esc(relativa(spec.url.ruta, r));
  const hermanas = spec.seo.hermanas.length ? `<div><p>${esc(FIJOS.tambien)}</p><nav class="pie__nav" aria-label="${esc(FIJOS.tambien)}">${spec.seo.hermanas.map((h) => `<a href="${ruta(h.ruta)}">${esc(h.nombre)}</a>`).join('')}</nav></div>` : '';
  const ficticia = spec.ficticia ? `<p>${esc(FIJOS.ficticia)}</p>` : '';
  return `<footer class="marco pie">${hermanas}<p>${esc(spec.marca.nombre)}</p>${ficticia}</footer>`;
}

export function pagina(spec: Especificacion, o: OpcionesRender = {}): string {
  const clase = `d-${spec.diseno}${abreOscuro(spec.diseno) ? ' oscuro' : ''}`;
  const bloques = spec.bloques.map((b, i) => viste(bloque(b, spec), b, i, o)).join('');
  return `<!doctype html><html lang="es-MX"><head>${cabeza(spec)}</head><body class="${clase}"><a class="saltar" href="#contenido">${esc(FIJOS.saltar)}</a>${cabecera(spec)}<main id="contenido">${bloques}</main>${pie(spec)}</body></html>\n`;
}
