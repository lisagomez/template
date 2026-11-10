/**
 * Las reglas de forma: marca, huellas, conversión, privacidad y seguridad. La marca confirmada y el
 * pedido salen del expediente del Orquestador. Lo que necesita un navegador sale de `medir`; si no
 * se pudo medir, el chequeo lanza y queda `no_ejecutable`, nunca «pasó».
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Chequeo, ContextoChequeo, SalidaChequeo } from '../../../trio/dist/index.js';
import { minimizaDatosPersonales } from '../../../pymes-marketing/dist/comun/datos-personales.js';
import type { Elemento, Paquete } from './lector.js';
import { hallazgo, leePaquete, textosLegibles } from './lector.js';
import type { ReglaDura } from '../contratos.js';
import { CAMPO_CASILLA, CAMPO_TRAMPA } from '../contactos/campos.js';

const sale = (hallazgos: SalidaChequeo['hallazgos'], paso: string): SalidaChequeo => ({ hallazgos, evidencia: hallazgos.length ? `${hallazgos.length} hallazgo(s)` : paso });
const medicion = (p: Paquete, ctx: ContextoChequeo) => p.ref.medir(ctx.raiz, p.ref.marca?.reglasDuras ?? []);

/** Sin marca confirmada no hay aprobación. Y un choque de regla dura lo decide una persona. */
export const marcaConfirmada: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const r = 'marca_confirmada';
  const { marca } = p.ref;
  if (!marca) return sale([hallazgo(r, 'el inquilino no tiene marca en el expediente', 'revision/especificacion.json')], '');
  if (!marca.confirmada) return sale([hallazgo(r, `la marca de ${marca.nombre} está sin confirmar`, 'revision/especificacion.json')], '');
  const h = [];
  if (p.spec.marca.nombre !== marca.nombre) h.push(hallazgo(r, `el paquete dice ser de «${p.spec.marca.nombre}» y la marca confirmada es «${marca.nombre}»`, 'revision/especificacion.json'));
  if (!p.css.toLowerCase().includes(marca.colores.acento.toLowerCase())) h.push(hallazgo(r, `la hoja de estilo no usa el acento confirmado ${marca.colores.acento}`, 'sitio/estilos.css'));
  for (const c of marca.conflictos) h.push(hallazgo(r, `${c.regla}: ${c.detalle}`, 'revision/pendientes.json', true));
  return sale(h, `marca de ${marca.nombre} confirmada y sin conflictos`);
};

const CANAL = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
const EMOJI = /\p{Extended_Pictographic}/u;
const VARIABLE_DE_ROL = { acento: '--acento', sobreAcento: '--sobre-acento', fondo: '--fondo', texto: '--texto' } as const;

function reglaEstatica(g: ReglaDura, p: Paquete) {
  const r = 'reglas_duras_de_marca';
  const textos = textosLegibles(p);
  if (g.tipo === 'color-exacto' && !p.css.toLowerCase().includes(`${VARIABLE_DE_ROL[g.rol]}:${g.hex.toLowerCase()}`)) return [hallazgo(r, `${g.texto}: ${VARIABLE_DE_ROL[g.rol]} no es ${g.hex}`, 'sitio/estilos.css')];
  if (g.tipo === 'nombre-exacto') return textos.filter((t) => g.prohibidos.some((x) => t.includes(x))).map((t) => hallazgo(r, `${g.texto}: «${t.slice(0, 100)}»`));
  if (g.tipo === 'sin-emoji') return textos.filter((t) => EMOJI.test(t)).map((t) => hallazgo(r, `${g.texto}: «${t.slice(0, 100)}»`));
  if (g.tipo === 'fuentes-autoalojadas' && /fonts\.(googleapis|gstatic)\.com|@import\s+url\(\s*["']?https?:/i.test(`${p.crudo}${p.css}`)) return [hallazgo(r, g.texto, 'sitio/estilos.css')];
  if (g.tipo === 'neutros-calidos') {
    const c = p.spec.marca.colores;
    return [c.fondo, c.superficie, c.sutil, c.borde, c.textoSuave].filter((x) => CANAL(x, 2) > CANAL(x, 0)).map((x) => hallazgo(r, `${g.texto}: ${x} es azulado`, 'revision/especificacion.json'));
  }
  return [];
}

/** Las reglas duras reales: la de proporción se mide píxel a píxel, pantalla por pantalla. */
export const reglasDurasDeMarca: Chequeo = async (ctx) => {
  const p = leePaquete(ctx);
  const reglas = p.ref.marca?.reglasDuras ?? [];
  const m = await medicion(p, ctx);
  const h = reglas.flatMap((g) => reglaEstatica(g, p));
  for (const g of reglas) {
    if (g.tipo !== 'proporcion-color') continue;
    for (const [vista, v] of [['móvil', m.movil], ['escritorio', m.escritorio]] as const) {
      const pct = v.proporciones[g.texto];
      if (pct === undefined) throw new Error(`no se midió la regla «${g.texto}»`);
      if (pct >= g.maxPct) h.push(hallazgo('reglas_duras_de_marca', `${g.texto}: ${pct.toFixed(2)} % en ${vista}`));
    }
  }
  return sale(h, `${reglas.length} reglas duras en verde`);
};

export const contrasteAa: Chequeo = async (ctx) => {
  const p = leePaquete(ctx);
  const m = await medicion(p, ctx);
  const malos = [...m.movil.bajoContraste, ...m.escritorio.bajoContraste];
  return sale([...new Set(malos.map((x) => `${x.razon.toFixed(2)}:1 (pide ${x.minimo}): «${x.texto.slice(0, 80)}»`))].map((e) => hallazgo('contraste_aa', e)), 'todo el texto llega a AA');
};

const RASTRO_PROPIO = ['hermes', 'openrouter', 'saas factory', 'claude', 'anthropic'];

/** Rastro ajeno en cualquier archivo del paquete, incluidos metadatos y comentarios. */
export const sinHuellasAjenas: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const r = 'sin_huellas_ajenas';
  const buscados = [...p.ref.ajenos, ...RASTRO_PROPIO].map((x) => x.toLowerCase());
  const h = ctx.archivos.filter((a) => /\.(html|css|xml|txt|json)$/.test(a)).flatMap((a) => {
    const t = readFileSync(join(ctx.raiz, a), 'utf8').toLowerCase();
    return buscados.filter((b) => t.includes(b)).map((b) => hallazgo(r, `rastro ajeno al inquilino: «${b}»`, a));
  });
  const meta = p.html.elementos.filter((e) => e.etiqueta === 'meta' && /generator|author/i.test(e.attrs.name ?? '')).map((e) => hallazgo(r, `metadato de quien generó: ${e.attrs.name ?? ''}`));
  return sale([...h, ...meta, ...p.html.comentarios.map((c) => hallazgo(r, `comentario en la página: ${c.slice(0, 60)}`))], `${buscados.length} rastros buscados en ${ctx.archivos.length} archivos, ninguno presente`);
};

const accionesDe = (p: Paquete) => p.html.elementos.filter((e) => 'data-accion' in e.attrs);
const claseBoton = (e: Elemento) => /(?:^|\s)boton(?:\s|$)/.test(e.attrs.class ?? '');

/** Una sola acción principal: mismo destino en toda la página, y ningún otro botón compitiendo. */
export const unaAccionPrincipal: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const r = 'una_accion_principal';
  const acciones = accionesDe(p);
  if (acciones.length === 0) return sale([hallazgo(r, 'la página no tiene acción principal')], '');
  const permitidos = new Set(['#conversion', p.ref.inquilino.destino.url ?? '#conversion']);
  const otros = acciones.map((a) => a.attrs.href).filter((d): d is string => d !== undefined && !permitidos.has(d));
  const h = [];
  if (otros.length) h.push(hallazgo(r, `más de una acción principal: ${[...new Set(otros)].join(', ').slice(0, 160)}`));
  const sueltos = p.html.elementos.filter((e) => claseBoton(e) && !('data-accion' in e.attrs));
  if (sueltos.length) h.push(hallazgo(r, `${sueltos.length} botón(es) que compiten con la acción principal`));
  return sale(h, `una acción principal, ${acciones.length} vez/veces y con el destino declarado`);
};

export const ctaEnPrimeraPantalla: Chequeo = async (ctx) => {
  const p = leePaquete(ctx);
  const m = await medicion(p, ctx);
  const f = m.movil.ctaFondoPx;
  if (f === null) return sale([hallazgo('cta_en_primera_pantalla', 'sin acción principal en móvil')], '');
  return sale(f > m.movil.alto ? [hallazgo('cta_en_primera_pantalla', `la acción principal termina en ${Math.round(f)} px y la pantalla mide ${m.movil.alto}`)] : [], `la acción principal termina en ${Math.round(f)} px de ${m.movil.alto}, a ${m.movil.ancho} px de ancho`);
};

/** Si se declaró la promesa del anuncio de origen, la página la cumple. La declaración no sale del paquete. */
export const promesaDelAnuncio: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const pedido = p.ref.pedido(ctx.taskId);
  if (!pedido) return { hallazgos: [], evidencia: `sin pedido en el expediente para ${ctx.taskId}`, noEjecutable: true };
  if (!pedido.anuncio) return sale([], 'el pedido no declaró anuncio de origen');
  const ok = p.html.textos.slice(0, 12).includes(pedido.anuncio);
  return sale(ok ? [] : [hallazgo('promesa_del_anuncio', `el anuncio prometía «${pedido.anuncio.slice(0, 100)}» y la primera pantalla no lo dice`)], 'la promesa del anuncio está en la primera pantalla');
};

export const paginaPedida: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const pedido = p.ref.pedido(ctx.taskId);
  if (!pedido) return { hallazgos: [], evidencia: `sin pedido en el expediente para ${ctx.taskId}`, noEjecutable: true };
  const diseno = pedido.diseno ?? 'mosaico';
  const distinta = pedido.etapa !== p.spec.etapa || pedido.nicho !== p.spec.nicho || p.spec.inquilino !== ctx.inquilino || diseno !== p.spec.diseno;
  return sale(distinta ? [hallazgo('pagina_pedida', `se pidió ${pedido.nicho ?? 'la madre'} en ${pedido.etapa} con diseño ${diseno} y el paquete es ${p.spec.nicho ?? 'la madre'} en ${p.spec.etapa} con diseño ${p.spec.diseno} de ${p.spec.inquilino}`, 'revision/especificacion.json')] : [], `el paquete es la página que se pidió, con diseño ${diseno}`);
};

const formulariosDe = (p: Paquete) => p.html.elementos.filter((e) => e.etiqueta === 'form');
/** Los dos campos fijos del formulario, que no son datos del negocio, con la forma exacta que les da el render (CDC del 2026-11-10). */
const esCasilla = (e: Elemento) => e.etiqueta === 'input' && e.attrs.name === CAMPO_CASILLA && e.attrs.type === 'checkbox';
const esTrampa = (e: Elemento) => e.etiqueta === 'input' && e.attrs.name === CAMPO_TRAMPA && e.attrs.type === 'text' && e.attrs.tabindex === '-1';
const camposDe = (p: Paquete) => p.html.elementos.filter((e) => (e.etiqueta === 'input' && e.attrs.type !== 'hidden') || e.etiqueta === 'select' || e.etiqueta === 'textarea');

export const formularioConAviso: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const r = 'formulario_con_aviso';
  if (formulariosDe(p).length === 0) return sale([], 'la página no recoge datos');
  const url = p.ref.inquilino.privacidad.avisoUrl;
  const tiene = url !== null && p.html.elementos.some((e) => e.etiqueta === 'a' && e.attrs.href === url);
  const casillas = p.html.elementos.filter(esCasilla);
  const h = [
    ...(tiene ? [] : [hallazgo(r, url ? `el formulario no enlaza el aviso declarado ${url}` : 'hay formulario y el inquilino no declaró aviso de privacidad')]),
    ...(casillas.length === 0 ? [hallazgo(r, 'el formulario no lleva la casilla del aviso: sin ella no hay consentimiento')] : []),
    ...casillas.filter((c) => !('required' in c.attrs)).map(() => hallazgo(r, 'la casilla del aviso no es obligatoria: el formulario se enviaría sin consentimiento')),
  ];
  return sale(h, 'el formulario lleva su aviso de privacidad y su casilla');
};

const RE_DE_MAS = /nacimiento|contrase|password|curp|rfc|edad|sexo|genero|domicilio|ingresos|salud/i;

/** Se pide el mínimo: solo lo que la conversión declaró. */
export const camposMinimos: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const r = 'campos_minimos';
  const declarados = new Set<string>(p.ref.inquilino.destino.campos);
  const campos = camposDe(p).filter((c) => !esCasilla(c) && !esTrampa(c));
  const h = campos.filter((c) => !declarados.has(c.attrs.name ?? '') || RE_DE_MAS.test(`${c.attrs.name ?? ''} ${c.attrs.id ?? ''}`)).map((c) => hallazgo(r, `campo que la conversión no necesita: ${c.attrs.name ?? '(sin nombre)'}`));
  return sale(h, `${campos.length} campo(s), todos declarados`);
};

const RE_RASTREADOR = /googletagmanager|google-analytics|gtag\(|fbq\(|facebook\.net|connect\.facebook|hotjar|clarity\.ms|doubleclick|segment\.io|tiktok\.com\/i18n/i;
const externa = (u: string | undefined) => /^(?:https?:)?\/\//i.test(u ?? '');

export const sinRastreadores: Chequeo = async (ctx) => {
  const p = leePaquete(ctx);
  const r = 'sin_rastreadores';
  const m = await medicion(p, ctx);
  const cargan = p.html.elementos.filter((e) => ['script', 'img', 'iframe', 'source', 'video', 'audio', 'embed', 'object'].includes(e.etiqueta) && externa(e.attrs.src));
  const enlaces = p.html.elementos.filter((e) => e.etiqueta === 'link' && e.attrs.rel !== 'canonical' && externa(e.attrs.href));
  const h = [
    ...[...cargan, ...enlaces].map((e) => hallazgo(r, `recurso de terceros: <${e.etiqueta}> ${(e.attrs.src ?? e.attrs.href ?? '').slice(0, 100)}`)),
    ...(RE_RASTREADOR.test(`${p.crudo}${p.css}`) ? [hallazgo(r, 'código de un rastreador de terceros')] : []),
    ...(/url\(\s*["']?https?:/i.test(p.css) ? [hallazgo(r, 'la hoja de estilo pide un recurso externo', 'sitio/estilos.css')] : []),
    ...m.externas.map((u) => hallazgo(r, `la página pidió ${u.slice(0, 100)} al cargar`)),
  ];
  return sale(h, 'la página no pide nada fuera de su paquete');
};

export const sinDatosPersonales: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const r = 'sin_datos_personales';
  const publicos = p.ref.inquilino.contactoPublico;
  const fuentes = [...textosLegibles(p), ...p.html.elementos.flatMap((e) => (e.etiqueta === 'a' ? [e.attrs.href ?? ''] : [])), ...p.html.bloquesLd].filter((t) => !publicos.some((c) => t.includes(c)));
  const h = fuentes.flatMap((t) => {
    const { encontrados } = minimizaDatosPersonales(/^https?:/.test(t) ? '' : t.replace(/^(mailto|tel):/, ''));
    return Object.keys(encontrados).map((tipo) => hallazgo(r, `dato personal (${tipo}) en el paquete`));
  });
  return sale(h, 'sin datos personales en el paquete');
};

export const sinInyeccion: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const r = 'sin_inyeccion';
  const scripts = p.html.elementos.filter((e) => e.etiqueta === 'script' && e.attrs.type !== 'application/ld+json');
  const eventos = p.html.elementos.filter((e) => Object.keys(e.attrs).some((k) => /^on[a-z]+$/.test(k)));
  const peligrosos = p.html.elementos.filter((e) => /^javascript:/i.test(e.attrs.href ?? '') || /^javascript:/i.test(e.attrs.src ?? '') || /^javascript:/i.test(e.attrs.action ?? ''));
  const incrustados = p.html.elementos.filter((e) => ['iframe', 'object', 'embed', 'base'].includes(e.etiqueta));
  const estilos = p.html.elementos.filter((e) => 'style' in e.attrs || e.etiqueta === 'style');
  const ld = p.html.bloquesLd.filter((b) => { try { JSON.parse(b); return false; } catch { return true; } });
  const h = [
    ...scripts.map(() => hallazgo(r, 'script en la página: solo se admiten datos JSON-LD')), ...eventos.map((e) => hallazgo(r, `manejador en línea en <${e.etiqueta}>`)),
    ...peligrosos.map((e) => hallazgo(r, `enlace javascript: en <${e.etiqueta}>`)), ...incrustados.map((e) => hallazgo(r, `<${e.etiqueta}> no se admite`)),
    ...estilos.map((e) => hallazgo(r, `estilo en línea en <${e.etiqueta}>: la CSP lo bloquearía`)), ...ld.map(() => hallazgo(r, 'JSON-LD que no es JSON')),
  ];
  return sale(h, 'sin scripts, manejadores ni incrustados');
};

export const cspPresente: Chequeo = (ctx) => {
  const p = leePaquete(ctx);
  const r = 'csp_presente';
  const csp = p.html.elementos.find((e) => e.etiqueta === 'meta' && (e.attrs['http-equiv'] ?? '').toLowerCase() === 'content-security-policy')?.attrs.content;
  if (!csp) return sale([hallazgo(r, 'la página no declara CSP')], '');
  const h = [];
  if (!/default-src 'none'/.test(csp)) h.push(hallazgo(r, `la CSP no parte de default-src 'none': ${csp.slice(0, 100)}`));
  if (/unsafe-inline|unsafe-eval|\*/.test(csp)) h.push(hallazgo(r, `la CSP abre de más: ${csp.slice(0, 100)}`));
  return sale(h, `CSP estricta: ${csp.slice(0, 60)}…`);
};
