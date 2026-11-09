/**
 * Lo que cambia de un diseño a otro: solo composición y color, nunca texto. Cada diseño se pinta con los
 * colores de la marca y nada más, así que el contraste y la proporción los sigue midiendo el Supervisor.
 *
 * Los adornos (puntos, brillos) viven dentro de su caja y se desvanecen antes del borde: una caja que se
 * sale del ancho de la pantalla es un desborde en móvil, y el medidor lo caza.
 */
import type { Diseno } from '../contratos.js';

/** Portada y video al centro: cabecera y primera pantalla sobre el color inverso, de borde a borde, y centradas. */
const OSCURO = `.oscuro .cabecera,.oscuro .hero{background-color:var(--inverso);color:var(--sobre-inverso);box-shadow:0 0 0 100vmax var(--inverso);clip-path:inset(0 -100vmax)}
.oscuro .migas{color:var(--sobre-inverso-2)}
.oscuro .cabecera a:focus-visible,.oscuro .hero a:focus-visible{outline-color:var(--sobre-inverso)}
.oscuro .hero{position:relative;isolation:isolate;grid-template-columns:minmax(0,1fr);justify-items:center;text-align:center;padding-block:2rem 3rem;background-image:radial-gradient(ellipse 60% 42% at 50% 46%,var(--inverso-2),transparent 70%)}
.oscuro .hero::before{content:"";position:absolute;inset:0;z-index:-1;background-image:radial-gradient(var(--inverso-3) 1.5px,transparent 1.5px);background-size:22px 22px;-webkit-mask-image:radial-gradient(ellipse 60% 70% at 50% 35%,#000,transparent 75%);mask-image:radial-gradient(ellipse 60% 70% at 50% 35%,#000,transparent 75%)}
.oscuro .hero__texto{max-width:46rem;display:grid;justify-items:center}
.oscuro .hero .etiqueta{background:var(--inverso-2);color:var(--sobre-inverso);box-shadow:inset 0 0 0 1px var(--inverso-3)}
.oscuro .hero .etiqueta::before{background:var(--boton-oscuro)}
.oscuro .hero .bajada{color:var(--sobre-inverso-2);margin-inline:auto}
.oscuro .hero .acciones{justify-content:center}
.oscuro .hero .boton{background:var(--boton-oscuro);color:var(--sobre-boton-oscuro);box-shadow:0 12px 28px -12px #000000b3}
.oscuro .hero .promesa-hero{background:var(--inverso-2);color:var(--sobre-inverso);border-left-color:var(--boton-oscuro);text-align:left;box-shadow:none}
.oscuro .hero .estado{color:var(--sobre-inverso-2)}
.oscuro .hero .t-sutil{background:var(--inverso-2);color:var(--sobre-inverso);box-shadow:none}
.oscuro .hero .t-superficie{background:var(--inverso-3);color:var(--sobre-inverso);box-shadow:none}
.oscuro .hero .t-inverso{background:var(--inverso-2);color:var(--sobre-inverso-2);box-shadow:inset 0 0 0 1px var(--inverso-3)}
.oscuro .hero .t-acento{background:var(--inverso-3);color:var(--sobre-inverso);box-shadow:none}
@media (min-width:60rem){.oscuro .hero{grid-template-columns:minmax(0,1fr);padding-block:4.5rem 4.5rem}}`;

/** El espacio de video: un marco con el color inverso de la marca y el triángulo al centro. */
const VIDEO = `.video{position:relative;isolation:isolate;display:grid;place-items:center;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:calc(var(--radio)*1.5);background-color:var(--inverso);background-image:radial-gradient(circle at 22% 12%,var(--inverso-3),transparent 62%);box-shadow:0 1px 2px var(--sombra),0 32px 64px -32px var(--sombra-fuerte)}
.video::before{content:"";position:absolute;inset:0;z-index:-1;background-image:radial-gradient(var(--inverso-2) 1.5px,transparent 1.5px);background-size:18px 18px}
.video__boton{display:grid;place-items:center;width:4.5rem;height:4.5rem;border-radius:50%;background:var(--boton-oscuro);color:var(--sobre-boton-oscuro);box-shadow:0 0 0 .625rem var(--inverso-3),0 14px 28px -10px #00000099}
.video__boton svg{width:1.75rem;height:1.75rem;margin-left:.25rem}
.video__rotulo{position:absolute;left:.75rem;top:.75rem;padding:.3125rem .75rem;border-radius:999px;background:var(--inverso-3);color:var(--sobre-inverso);font-family:var(--f-etiquetas);font-weight:500;font-size:.75rem;line-height:1.2;letter-spacing:.04em}`;

const LATERAL = `${VIDEO}
.d-video-lateral .hero{isolation:isolate}
.hero__medio{position:relative;display:grid;gap:1rem}
.chips{display:flex;flex-wrap:wrap;gap:.5rem}
.chips li{display:inline-flex;align-items:center;gap:.375rem;padding:.375rem .75rem;border-radius:999px;background:var(--superficie);box-shadow:inset 0 0 0 1px var(--borde);font-family:var(--f-etiquetas);font-weight:500;font-size:.8125rem;line-height:1.2}
.chips .figura{width:1rem;height:1rem;flex:none}
@media (min-width:60rem){.d-video-lateral .hero__medio::before{content:"";position:absolute;z-index:-1;right:-1rem;top:-1.25rem;width:62%;height:78%;border-radius:calc(var(--radio)*2);background-image:radial-gradient(var(--borde) 1.5px,transparent 1.5px);background-size:16px 16px}}`;

const CENTRAL = `${OSCURO}
${VIDEO}
.d-video-central .hero__medio{width:min(100%,54rem);margin-top:.5rem}
.d-video-central .video{background-color:var(--inverso-2);box-shadow:0 0 0 1px var(--inverso-3),0 40px 80px -40px #000000cc}
.d-video-central .video__rotulo{background:var(--inverso)}`;

const PORTADA = `${OSCURO}
.d-portada .hero .mosaico{width:100%;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:4.25rem}
.d-portada .hero .tesela{grid-row:span 1;text-align:left}
@media (min-width:60rem){.d-portada .hero .mosaico{grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:6rem;margin-top:1rem}}`;

export const CSS_DISENO: Readonly<Record<Diseno, string>> = { mosaico: '', portada: PORTADA, 'video-lateral': LATERAL, 'video-central': CENTRAL };

/** Los que abren sobre el color inverso: cambian el color del botón cuando el acento no se distingue ahí. */
export const abreOscuro = (d: Diseno) => d === 'portada' || d === 'video-central';
