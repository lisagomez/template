/**
 * Lo que se revisa antes de publicar (C3 revisión 2, T-18 a T-25, firmada el 2026-11-10). Puro: recibe el paquete ya
 * renderizado de la versión, la aprobación, el veredicto del Supervisor al volver a juzgarlo y lo que la persona
 * confirmó, y devuelve los motivos por los que NO se publica. Sin motivos, se publica.
 *
 * Los tres bloqueos que decidió el laboratorio: nada POR CONFIRMAR, nada con formulario mientras el aviso no esté
 * vigente, y una marca ficticia solo en dominios de prueba. Y la primera de sus tres reglas del 2026-11-10, «se prueba
 * primero en el laboratorio» (Plano, fase 9, RF-68): sin la prueba de una persona del laboratorio sobre la huella
 * aprobada de esa versión, no se publica en ningún dominio. Publicar en un dominio que no es de prueba espera, además, la
 * declaración de una persona (`LANDINGS_PUBLICACION_REAL=1`).
 */
import type { Especificacion, Inquilino } from '../contratos.js';
import type { Archivos } from '../render/paquete.js';
import type { Aprobacion, PruebaDeLaboratorio } from '../almacen/puerto.js';
import { porConfirmarDe } from '../editor/revision.js';
import { RUTA, esDePrueba, publicacionRealAbierta, type Dominio, type Publicacion } from './puerto.js';

export interface Candidata {
  readonly landing: string;
  readonly version: number;
  readonly spec: Especificacion;
  /** El paquete de esa versión, sin marcas del lienzo: es lo que se publicaría. */
  readonly archivos: Archivos;
  readonly inquilino: Inquilino;
  readonly dominio: Dominio | null;
  readonly aprobacion: Aprobacion | null;
  /** La prueba del laboratorio de esa versión, si la hay (RF-68). */
  readonly prueba: PruebaDeLaboratorio | null;
  /** Lo que dijo el Supervisor al juzgar otra vez este paquete exacto. */
  readonly revision: { readonly veredicto: string; readonly huella: string | null; readonly hallazgos: number };
  readonly promesasConfirmadas: readonly string[];
  /** Lo que está publicado hoy en esa ruta de ese dominio. */
  readonly activa: Publicacion | null;
  readonly reemplaza: boolean;
}

export interface ContextoPublicacion { readonly env: Readonly<Record<string, string | undefined>> }

const texto = (v: string | Uint8Array | undefined) => (typeof v === 'string' ? v : v ? Buffer.from(v).toString('utf8') : '');

/** Las promesas que dice la página, tal como las escribió la lista aprobada (la procedencia del paquete). */
export function promesasDe(archivos: Archivos): string[] {
  const p = JSON.parse(texto(archivos.get('revision/procedencia.json')) || '{"textos":[]}') as { textos?: { tipo?: string; texto?: string }[] };
  return [...new Set((p.textos ?? []).filter((t) => t.tipo === 'promesa' && t.texto).map((t) => t.texto!))].sort();
}

const mismas = (a: readonly string[], b: readonly string[]) => a.length === b.length && [...a].sort().every((x, i) => x === [...b].sort()[i]);

function delDominio(c: Candidata, ctx: ContextoPublicacion): string[] {
  const d = c.dominio;
  if (!d || d.inquilino !== c.spec.inquilino) return ['Ese dominio no está dado de alta para este negocio.'];
  const m: string[] = [];
  if (!d.verificado) m.push('El dominio todavía no está verificado: sin eso no recibe certificado ni páginas.');
  if (c.inquilino.ficticia && !esDePrueba(d.hostname)) m.push('Una marca ficticia solo se publica en dominios de prueba (.test o .localhost).');
  if (!esDePrueba(d.hostname) && !publicacionRealAbierta(ctx.env)) m.push('Publicar en internet espera un servidor contratado, el dominio apuntado a él y que una persona lo autorice.');
  const host = new URL(c.spec.url.canonica).hostname;
  if (host !== d.hostname) m.push(`La página declara su dirección en ${host} y el dominio elegido es ${d.hostname}.`);
  if (!RUTA.test(c.spec.url.ruta)) m.push('La ruta de la página no es válida para publicarse.');
  return m;
}

function delPaquete(c: Candidata): string[] {
  const m: string[] = [];
  if (!c.aprobacion || c.aprobacion.version !== c.version) return ['Esta versión no está aprobada.'];
  if (c.revision.veredicto !== 'aprobado') m.push(`El Supervisor la rechazó al juzgarla otra vez: ${c.revision.hallazgos} hallazgo(s).`);
  else if (c.revision.huella !== c.aprobacion.huella) m.push('El paquete ya no es el que se aprobó: la huella cambió. Revísala y apruébala otra vez.');
  if (!c.prueba || c.prueba.version !== c.version || c.prueba.huella !== c.aprobacion.huella) {
    m.push('Falta que el laboratorio la pruebe: una persona del laboratorio abre esta versión en su vista de laboratorio, la recorre (con su formulario, si lo tiene) y deja constancia.');
  }
  const faltan = porConfirmarDe(c.spec).ranuras.length;
  if (faltan) m.push(`Faltan ${faltan} texto(s) por escribir.`);
  const html = [...c.archivos.entries()].filter(([k]) => k.startsWith('sitio/') && k.endsWith('.html')).map(([, v]) => texto(v)).join('\n');
  if (html.includes('POR CONFIRMAR')) m.push('La página todavía dice «POR CONFIRMAR»: complétalo antes de publicar.');
  const conFormulario = c.spec.bloques.some((b) => b.tipo === 'cierre' && b.formulario !== null);
  if (conFormulario && !c.inquilino.privacidad.vigente) m.push('La página lleva formulario y el aviso de privacidad todavía no está vigente (falta la revisión del abogado).');
  return m;
}

function deLaPersona(c: Candidata): string[] {
  const m: string[] = [];
  if (!mismas(promesasDe(c.archivos), c.promesasConfirmadas)) m.push('Confirma las promesas de la página tal como están hoy.');
  const a = c.activa;
  if (a && a.landing === c.landing && a.version === c.version) m.push('Esa versión ya está publicada ahí.');
  else if (a && !c.reemplaza) m.push('Esa dirección ya tiene otra página publicada: di que la reemplazas.');
  return m;
}

/** Los motivos por los que no se publica. Vacío: se publica. */
export function revisaPublicacion(c: Candidata, ctx: ContextoPublicacion): string[] {
  return [...delDominio(c, ctx), ...delPaquete(c), ...deLaPersona(c)];
}
