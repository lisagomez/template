/**
 * La revisión desde el editor: el veredicto del Supervisor sobre la versión actual, con cada hallazgo puesto en la
 * sección que lo causa, y lo que falta confirmar. Aquí no se juzga nada: el Supervisor ya decidió; esto solo dice dónde.
 *
 * Un hallazgo se ubica por el texto que cita entre «comillas» (casi todos lo citan); los que no citan texto se ubican
 * por su regla cuando la regla lo permite (la acción en la primera pantalla, un botón, un dato personal). Lo que no se
 * puede ubicar queda en la página entera: nunca se esconde.
 */
import type { Especificacion } from '../contratos.js';
import { POR_CONFIRMAR } from '../generador.js';
import { htmlDeSeccion } from '../render/html.js';
import { ranurasDe } from './ranuras.js';

export interface HallazgoDelSupervisor { readonly regla: string; readonly evidencia: string; readonly escalar?: boolean }

export interface HallazgoUbicado {
  readonly regla: string;
  /** La familia de la regla, de su descripción («Claims», «Privacidad»…). */
  readonly familia: string;
  readonly evidencia: string;
  /** La sección que lo causa, o `null` si es de la página entera. */
  readonly bloque: number | null;
  /** Lo que el editor no puede cerrar: una persona decide (giro regulado). */
  readonly escala: boolean;
}

export interface Revision {
  readonly version: number;
  readonly huella: string | null;
  readonly reglasHuella: string | null;
  readonly veredicto: 'aprobado' | 'rechazado';
  readonly gates: number;
  readonly pasados: number;
  readonly hallazgos: readonly HallazgoUbicado[];
  readonly cuando: string;
}

const ENTIDADES: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
/** El texto que se lee de una sección: sin etiquetas, con las entidades resueltas y los espacios juntos. */
const textoDe = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e: string) => ENTIDADES[e] ?? '').replace(/\s+/g, ' ');

/** Las citas de la evidencia, de la última a la primera: la última es el texto que causó el hallazgo (la primera puede
 *  ser la regla misma, como «Turno 25» en «El nombre se escribe «Turno 25», con espacio: «Así trabaja Turno25…»»). */
const citas = (evidencia: string) => [...evidencia.matchAll(/«([^»]{3,})»/g)].map((m) => m[1]!.trim().slice(0, 80)).reverse();

const DATO_PERSONAL = /[\w.+-]+@[\w-]+\.[\w.]+|(?:\+?\d[\s-]?){8,}/;

function porRegla(spec: Especificacion, h: HallazgoDelSupervisor, secciones: readonly string[]): number | null {
  const encuentra = (prueba: (html: string) => boolean) => { const i = secciones.findIndex(prueba); return i < 0 ? null : i; };
  if (h.regla === 'cta_en_primera_pantalla') return spec.bloques[0]?.tipo === 'hero' ? 0 : null;
  if (h.regla === 'sin_datos_personales') return encuentra((html) => DATO_PERSONAL.test(textoDe(html)));
  if (h.regla === 'una_accion_principal') {
    const destino = /principal: ([^,\s]+)/.exec(h.evidencia)?.[1];
    if (destino) return encuentra((html) => html.includes(`href="${destino}"`));
    return encuentra((html) => /<a class="boton"(?![^>]*data-accion)/.test(html));
  }
  return null;
}

/** La sección de un hallazgo: por el texto que cita, y si no cita, por su regla. */
export function ubicaHallazgo(spec: Especificacion, h: HallazgoDelSupervisor, secciones = spec.bloques.map((_, i) => htmlDeSeccion(spec, i))): number | null {
  const ranuras = ranurasDe(spec).filter((r) => r.bloque !== null && r.valor && r.valor.length >= 3);
  for (const c of citas(h.evidencia)) {
    const r = ranuras.find((x) => x.valor!.includes(c) || (x.valor!.length >= 12 && c.includes(x.valor!)));
    if (r) return r.bloque;
    const i = secciones.findIndex((html) => textoDe(html).includes(c));
    if (i >= 0) return i;
  }
  return porRegla(spec, h, secciones);
}

/** Los hallazgos del veredicto, cada uno con su sección y su familia. */
export function ubicaHallazgos(spec: Especificacion, hallazgos: readonly HallazgoDelSupervisor[], familias: ReadonlyMap<string, string> = new Map()): HallazgoUbicado[] {
  const secciones = spec.bloques.map((_, i) => htmlDeSeccion(spec, i));
  return hallazgos.map((h) => ({
    regla: h.regla, familia: familias.get(h.regla) ?? h.regla, evidencia: h.evidencia, bloque: ubicaHallazgo(spec, h, secciones), escala: h.escalar === true,
  }));
}

export interface PorConfirmar {
  /** Lo que la página dice que falta (logo, aviso, video, textos nuevos…). */
  readonly pendientes: readonly string[];
  /** Las ranuras que siguen diciendo POR CONFIRMAR, con su sección. */
  readonly ranuras: readonly { readonly ruta: string; readonly bloque: number | null }[];
}

export function porConfirmarDe(spec: Especificacion): PorConfirmar {
  return {
    pendientes: [...spec.pendientes, ...spec.huecos],
    ranuras: ranurasDe(spec).filter((r) => r.valor === POR_CONFIRMAR).map((r) => ({ ruta: r.ruta, bloque: r.bloque })),
  };
}
