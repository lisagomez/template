/**
 * La hoja de estilo de una página: la marca entra por variables, el resto es estructura compartida y el
 * diseño elegido. Móvil primero. Sin JavaScript, sin dependencias de terceros en tiempo de ejecución. Una marca
 * con fuentes propias las lleva en el paquete; sin ellas, pila del sistema: cero bytes y nada se pide fuera.
 *
 * Los brillos de fondo van del fondo hacia la superficie y nunca más oscuros: el texto que pasa sobre los dos
 * pasa sobre cualquier punto entre ellos. El medidor lee el color de fondo, no el degradado, y por eso esa
 * regla vive aquí.
 */
import { contraste, luminancia } from '../../../pymes-marketing/dist/marca/index.js';
import { mezcla } from '../marca.js';
import type { Bloque, Diseno, MarcaResuelta } from '../contratos.js';
import { cssDeAjustes } from './ajustes.js';
import { cssDeLibre } from './libre.js';
import { cssDeImagenes } from './imagenes.js';
import { CSS_DISENO } from './disenos.js';

/** Gris claro y cálido: lo pidió el laboratorio el 07/11 para la letra de los botones oscuros. */
export const GRIS_BOTON = '#D9D6D0';

/**
 * La letra de un botón con el acento de fondo. Si el botón es oscuro va en gris claro, pero solo si ese gris llega a AA
 * sobre el acento y ninguna regla dura de la marca fija ese color; si no, la de la marca. En un acento claro (el
 * naranja de Turno 25) ningún gris pasa: ahí se queda la tinta.
 */
export function textoDeBoton(m: MarcaResuelta): string {
  const c = m.colores;
  const fijado = m.reglasDuras.some((r) => r.tipo === 'color-exacto' && r.rol === 'sobreAcento');
  const oscuro = luminancia(c.sobreAcento) > luminancia(c.acento);
  return !fijado && oscuro && contraste(GRIS_BOTON, c.acento) >= 4.5 ? GRIS_BOTON : c.sobreAcento;
}

/** Sobre el inverso, el botón usa el acento si se distingue de él (3:1, lo que pide un control); si no, se invierte. */
export function botonSobreOscuro(m: MarcaResuelta): { fondo: string; texto: string } {
  const c = m.colores;
  return contraste(c.acento, c.inverso) >= 3 ? { fondo: c.acento, texto: textoDeBoton(m) } : { fondo: c.sobreInverso, texto: c.inverso };
}

function variables(m: MarcaResuelta): string {
  const c = m.colores;
  const b = botonSobreOscuro(m);
  return `:root{--fondo:${c.fondo};--superficie:${c.superficie};--sutil:${c.sutil};--texto:${c.texto};--texto-suave:${c.textoSuave};--borde:${c.borde};--acento:${c.acento};--sobre-acento:${c.sobreAcento};--acento-suave:${c.acentoSuave};--inverso:${c.inverso};--sobre-inverso:${c.sobreInverso};--inverso-2:${mezcla(c.sobreInverso, c.inverso, 0.1)};--inverso-3:${mezcla(c.sobreInverso, c.inverso, 0.17)};--sobre-inverso-2:${mezcla(c.sobreInverso, c.inverso, 0.78)};--brillo:${mezcla(c.superficie, c.fondo, 0.85)};--sombra:${c.texto}1f;--sombra-fuerte:${c.texto}47;--texto-boton:${textoDeBoton(m)};--boton-oscuro:${b.fondo};--sobre-boton-oscuro:${b.texto};--radio:${m.radio};--f-titulos:${m.tipografia.titulos};--f-cuerpo:${m.tipografia.cuerpo};--f-etiquetas:${m.tipografia.etiquetas}}`;
}

const fuentes = (m: MarcaResuelta) => m.tipografia.archivos.map((a) => `@font-face{font-family:"${a.familia}";src:url(${a.destino}) format("woff2");font-weight:${a.peso};font-style:normal;font-display:swap}`).join('');

const BASE = `*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}
body{margin:0;background:radial-gradient(64rem 40rem at 88% -12rem,var(--brillo),transparent 70%) no-repeat,var(--fondo);color:var(--texto);font-family:var(--f-cuerpo);font-size:1.0625rem;line-height:1.55;-webkit-font-smoothing:antialiased}
h1,h2,h3,p,ol,ul,figure{margin:0;padding:0}
ol,ul{list-style:none}
a{color:inherit}
a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid var(--texto);outline-offset:2px}
.saltar{position:absolute;left:-999px;top:0;background:var(--superficie);padding:.75rem 1rem;z-index:2}
.saltar:focus{left:.5rem;top:.5rem}
.marco{width:min(70rem,calc(100% - 2.5rem));margin-inline:auto}
.seccion{padding-block:3.5rem}
.cabecera{padding-block:1rem;display:flex;align-items:center;justify-content:space-between;gap:1rem}
.marca{font-family:var(--f-titulos);font-weight:700;font-size:1.25rem;letter-spacing:-.03em;text-decoration:none;display:inline-flex;align-items:center;min-height:2.75rem}
.marca img{display:block;height:1.75rem;width:auto}
.migas{display:none;font-size:.875rem;color:var(--texto-suave)}
.migas ol{display:flex;gap:.5rem}
.migas li+li::before{content:"/";margin-right:.5rem}
.migas a{display:inline-flex;align-items:center;min-height:2.75rem}
.etiqueta{font-family:var(--f-etiquetas);font-weight:500;font-size:.8125rem;line-height:1.2;letter-spacing:.04em;text-transform:uppercase;color:var(--texto-suave)}
h1{font-family:var(--f-titulos);font-weight:800;font-size:clamp(2.0625rem,8.4vw,3.75rem);line-height:1.06;letter-spacing:-.025em;margin-block:.875rem .875rem;text-wrap:balance}
.hero .etiqueta{display:inline-flex;align-items:center;gap:.5rem;padding:.4375rem .875rem;border-radius:999px;background:var(--superficie);color:var(--texto);box-shadow:inset 0 0 0 1px var(--borde),0 1px 2px var(--sombra)}
.hero .etiqueta::before{content:"";flex:none;width:.5rem;height:.5rem;border-radius:50%;background:var(--acento)}
h2{font-family:var(--f-titulos);font-weight:800;font-size:clamp(1.625rem,5.2vw,2.5rem);line-height:1.12;letter-spacing:-.02em;text-wrap:balance}
h3{font-family:var(--f-titulos);font-weight:700;font-size:1.25rem;line-height:1.25;letter-spacing:-.01em}
.bajada{font-size:1.125rem;line-height:1.5;color:var(--texto-suave);max-width:36rem}
.boton{display:inline-flex;align-items:center;justify-content:center;min-height:3rem;padding:.75rem 1.5rem;border:0;border-radius:var(--radio);background:var(--acento);color:var(--texto-boton);font:inherit;font-weight:700;text-decoration:none;cursor:pointer;box-shadow:0 1px 2px var(--sombra),0 10px 24px -12px var(--sombra-fuerte);transition:transform .12s cubic-bezier(.2,.8,.2,1),box-shadow .2s ease}
.boton:hover{transform:translateY(-1px);box-shadow:0 2px 4px var(--sombra),0 16px 32px -14px var(--sombra-fuerte)}
.boton:active{transform:translateY(1px)}
.secundario{display:inline-flex;align-items:center;min-height:3rem;font-weight:600}
.acciones{display:flex;flex-wrap:wrap;align-items:center;gap:.25rem 1.25rem;margin-top:1.25rem}
.promesa{font-weight:600;line-height:1.4}
.estado{display:flex;flex-wrap:wrap;gap:.25rem .375rem;font-family:var(--f-etiquetas);font-size:.75rem;line-height:1.4;color:var(--texto-suave);margin-top:.5rem}
.promesa-hero{border-left:3px solid var(--acento);border-radius:calc(var(--radio)*.6);background:var(--superficie);padding:.875rem 1rem;margin-top:1.5rem;max-width:34rem;box-shadow:0 1px 2px var(--sombra)}
.estado-solo{margin-top:1rem}
.hero{display:grid;gap:2.25rem;padding-block:.75rem 3.5rem}
.hero--corto{padding-bottom:2rem}
.mosaico{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:4.75rem;gap:.625rem}
.tesela{border-radius:var(--radio);box-shadow:0 1px 2px var(--sombra);padding:.625rem;display:flex;flex-direction:column;justify-content:space-between;gap:.25rem;overflow:hidden;font-family:var(--f-etiquetas);font-weight:500;font-size:.6875rem;line-height:1.2}
.tesela .figura{width:1.75rem;height:1.75rem;flex:none}
.a-s .figura{display:none}
.a-s{grid-row:span 1;justify-content:flex-end}.a-m{grid-row:span 2}.a-l{grid-row:span 3}
.t-sutil{background:var(--sutil);color:var(--texto)}
.t-superficie{background:var(--superficie);color:var(--texto);box-shadow:inset 0 0 0 1px var(--borde),0 1px 2px var(--sombra)}
.t-inverso{background:var(--inverso);color:var(--sobre-inverso)}
.t-acento{background:var(--acento);color:var(--sobre-acento)}
.casos{background:var(--superficie);border-block:1px solid var(--borde)}
.seccion h2::before{content:"";display:block;width:2.5rem;height:.25rem;border-radius:999px;background:var(--acento);margin-bottom:1rem}
.lista-casos{display:grid;gap:3rem;margin-top:2.25rem}
.caso{display:grid;gap:1.25rem}
.caso__figura{background-color:var(--sutil);background-image:radial-gradient(var(--borde) 1px,transparent 1.5px);background-size:14px 14px;border-radius:calc(var(--radio)*1.25);display:flex;flex-direction:column;justify-content:space-between;gap:1.5rem;min-height:9rem;padding:1.25rem;color:var(--texto)}
.caso__figura .figura{width:4rem;height:4rem;padding:.75rem;border-radius:50%;background:var(--superficie);box-shadow:0 1px 2px var(--sombra),0 8px 20px -10px var(--sombra-fuerte)}
.caso__etiquetas{display:flex;flex-wrap:wrap;gap:.5rem;font-family:var(--f-etiquetas);font-weight:500;font-size:.8125rem;line-height:1.2}
.caso__etiquetas span{background:var(--superficie);border-radius:999px;padding:.375rem .75rem;box-shadow:inset 0 0 0 1px var(--borde)}
.caso__texto{display:grid;gap:.625rem}
.caso__detalle{color:var(--texto-suave)}
.caso__promesa{border-top:1px solid var(--borde);padding-top:.75rem;margin-top:.25rem}
.preguntas{display:grid;gap:1.75rem;margin-top:2rem}
.pregunta{display:grid;align-content:start;gap:.5rem;background:var(--superficie);border-radius:calc(var(--radio)*1.25);padding:1.5rem;box-shadow:inset 0 0 0 1px var(--borde),0 1px 2px var(--sombra)}
.respaldo{background:var(--superficie);border-block:1px solid var(--borde)}
.respaldo__lista{display:grid;gap:1rem;margin-top:1.75rem}
.respaldo__lista li{background:var(--fondo);border-radius:var(--radio);padding:1.25rem;box-shadow:inset 0 0 0 1px var(--borde)}
.precio{display:grid;gap:.375rem;background:var(--superficie);border-radius:calc(var(--radio)*1.25);padding:1.5rem;box-shadow:inset 0 0 0 1px var(--borde),0 1px 2px var(--sombra)}
.precio__monto{font-family:var(--f-titulos);font-weight:800;font-size:1.5rem;line-height:1.2}
.oferta{display:grid;gap:.75rem;padding-bottom:2.5rem}
.oferta li{display:grid;grid-template-columns:1.5rem 1fr;gap:.75rem;align-items:start;font-weight:600;background:var(--superficie);border-radius:var(--radio);padding:1rem 1.25rem;box-shadow:inset 0 0 0 1px var(--borde),0 1px 2px var(--sombra)}
.oferta .figura{width:1.5rem;height:1.5rem;color:var(--acento)}
.selector{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:1.25rem}
.selector a{display:inline-flex;align-items:center;min-height:2.75rem;padding:.25rem 1rem;border-radius:999px;background:var(--superficie);box-shadow:inset 0 0 0 1px var(--borde);font-size:.9375rem;font-weight:600;text-decoration:none}
.indice{display:grid;gap:.875rem;margin-top:1.75rem}
.tarjeta-nicho{display:grid;gap:1.5rem;align-content:space-between;background:var(--superficie);box-shadow:inset 0 0 0 1px var(--borde),0 1px 2px var(--sombra);border-radius:calc(var(--radio)*1.25);padding:1.25rem;min-height:13rem;text-decoration:none;transition:transform .2s ease,box-shadow .2s ease}
.tarjeta-nicho:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 1px var(--borde),0 18px 36px -18px var(--sombra-fuerte)}
.tarjeta-nicho .figura{width:3rem;height:3rem}
.tarjeta-nicho h3{margin-top:.5rem}
.cierre{background-color:var(--inverso);background-image:radial-gradient(var(--inverso-2) 1.5px,transparent 1.5px);background-size:20px 20px;color:var(--sobre-inverso)}
.cierre__rejilla{display:grid;gap:2rem}
.cierre .mosaico{grid-auto-rows:4rem}
.cierre .t-sutil{background:var(--inverso-2);color:var(--sobre-inverso)}
.cierre .t-superficie{background:var(--inverso-3);color:var(--sobre-inverso);box-shadow:none}
.cierre .t-inverso{background:var(--inverso-2);color:var(--sobre-inverso-2)}
.cierre .t-acento{background:var(--inverso-3);color:var(--sobre-inverso)}
.tarjeta{background:var(--superficie);color:var(--texto);border-radius:calc(var(--radio)*1.25);padding:1.5rem;display:grid;gap:.875rem;box-shadow:0 32px 64px -32px #00000099}
.tarjeta .bajada{font-size:1.0625rem}
.tarjeta .boton{width:100%}
.nota{font-family:var(--f-etiquetas);font-size:.8125rem;line-height:1.4;color:var(--texto-suave)}
.formulario{display:grid;gap:.875rem}
.campo{display:grid;gap:.25rem}
.campo label{font-weight:600;font-size:.9375rem}
.campo input{font:inherit;min-height:3rem;width:100%;padding:.5rem .75rem;border:1px solid var(--texto-suave);border-radius:calc(var(--radio)*.6);background:var(--superficie);color:var(--texto)}
.aviso{font-size:.875rem;color:var(--texto-suave)}
.aviso a{display:inline-flex;align-items:center;min-height:2.75rem}
.trampa{position:absolute;left:-10000px;top:auto;width:1px;height:1px;overflow:hidden}
.casilla{display:flex;align-items:center;gap:.625rem;min-height:2.75rem;font-size:.9375rem}
.casilla input{width:1.5rem;height:2.75rem;margin:0;accent-color:var(--texto);flex:none;cursor:pointer}
.casilla label{cursor:pointer}
.pie{border-top:1px solid var(--borde);padding-block:2rem;font-size:.9375rem;color:var(--texto-suave);display:grid;gap:.75rem}
.pie__nav{display:flex;flex-wrap:wrap;gap:.25rem 1rem}
.pie__nav a{display:inline-flex;align-items:center;min-height:2.75rem}
@media (min-width:48rem){.migas{display:block}.indice{grid-template-columns:repeat(3,minmax(0,1fr))}.indice li:nth-child(2) .tarjeta-nicho{min-height:16rem}.seccion{padding-block:4.5rem}}
@media (min-width:60rem){
.hero{grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);align-items:center;padding-block:2.5rem 5rem}
.hero--corto{grid-template-columns:minmax(0,48rem);padding-bottom:2.5rem}
.mosaico{grid-auto-rows:5.5rem;gap:.75rem}
.tesela{font-size:.8125rem;padding:.875rem}
.a-s .figura{display:block}.a-s{justify-content:space-between}
.caso{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;gap:3.5rem}
.caso:nth-child(even) .caso__figura{order:2}
.caso__figura{min-height:15rem;padding:1.75rem}
.caso__figura .figura{width:5rem;height:5rem}
.preguntas{grid-template-columns:repeat(3,minmax(0,1fr));gap:2.5rem}
.respaldo__lista{grid-template-columns:repeat(2,minmax(0,1fr));gap:2rem 3.5rem}
.cierre__rejilla{grid-template-columns:minmax(0,1fr) minmax(0,26rem);align-items:center;gap:3.5rem}
.cierre .mosaico{grid-auto-rows:5rem}
}`;

/**
 * La escala de espacios de la marca, si la declara: el alto de cada sección (sin ajuste es la m) en móvil y desde 48rem.
 * La primera pantalla conserva el suyo. Va después de los ajustes para ganarles a igual especificidad.
 */
export function cssDeEspacios(m: MarcaResuelta): string {
  const e = m.espacios;
  if (!e) return '';
  const regla = (sel: string, t: 's' | 'm' | 'l') => `${sel}{padding-block:${e[t].movil}px}@media (min-width:48rem){${sel}{padding-block:${e[t].escritorio}px}}`;
  return [regla('.seccion', 'm'), ...(['s', 'm', 'l'] as const).map((t) => regla(`.seccion.e-${t}`, t))].join('\n');
}

/** Los ajustes van al final: a igual especificidad ganan sobre la base y el diseño. Sin ajustes, la hoja de siempre. */
export function hojaDeEstilo(m: MarcaResuelta, d: Diseno = 'mosaico', bloques: readonly Bloque[] = []): string {
  const extra = [cssDeLibre(bloques), cssDeImagenes(bloques), cssDeAjustes(bloques), cssDeEspacios(m)].filter(Boolean).join('\n');
  return `${fuentes(m)}${variables(m)}\n${BASE}\n${CSS_DISENO[d]}${CSS_DISENO[d] ? '\n' : ''}${extra}${extra ? '\n' : ''}`;
}
