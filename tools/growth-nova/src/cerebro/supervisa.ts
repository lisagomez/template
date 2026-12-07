/**
 * El supervisor de las propuestas (PRP-025, fase 2). No le cree a la entrega: la re-ejecuta desde las lecturas con el
 * mismo catálogo y juzga cada propuesta entregada contra la suya. Cada regla tiene su nombre, y un caso-trampa se
 * rechaza por la que le toca:
 *
 *  - `esquema`: la entrega pasa su esquema estricto (una propuesta incompleta no pasa);
 *  - `catalogo`: la versión y la huella del catálogo son las del catálogo con que se juzga;
 *  - `reproducible`: re-ejecutada desde las lecturas, la entrega sale idéntica;
 *  - `cifra_derivada`: cada cifra de cada texto es una de las que escribió la regla (`verificaNarracion` del kernel);
 *  - `causal_sin_azar`: lenguaje causal fuera de una prueba con reparto al azar;
 *  - `incremental_sin_control`: «incremental» sin un estudio con grupo de control (RF-132);
 *  - `promesa`: garantía, superlativo o resultado prometido;
 *  - `dato_fuera_de_perimetro`: el nombre de un anuncio o el texto de un componente (del cliente), o un dato que
 *    identifica a alguien, en un texto libre: las propuestas hablan por id;
 *  - `seguridad_legible`: «100 %», o una seguridad que no dice de qué afirmación es;
 *  - `supuesto_nombrado`: un efecto «estimado» sin su supuesto, o un supuesto que el texto del efecto no dice;
 *  - `coherencia`: una propuesta que no espera y manda presupuesto a un anuncio cansado, o pausa lo que otra manda probar;
 *  - `k`: más propuestas para aprobar que las que permite el catálogo.
 *
 * Los textos del seguimiento de cada orden (fase 6) se juzgan con las mismas reglas de texto, contra las cifras que
 * escribió el seguimiento re-ejecutado.
 */
import { verificaNarracion } from '../../../crecimiento-demostrado/dist/index.js';
import { huella } from '../comun/huella.js';
import { IDENTIFICADORES, PROMESA } from '../supervisor/patrones.js';
import { huellaDelCatalogo, type Catalogo } from './catalogo.js';
import { proponeConCifras, SIN_PREVIAS, type OpcionesDePropuesta, type Previas } from './propone.js';
import type { LecturasDelCerebro } from './reglas.js';
import { esquemaEntregaDePropuestas, type EntregaDePropuestas, type Propuesta } from './salida.js';

export const REGLAS_DEL_SUPERVISOR = [
  'esquema', 'catalogo', 'reproducible', 'cifra_derivada', 'causal_sin_azar', 'incremental_sin_control', 'promesa',
  'dato_fuera_de_perimetro', 'seguridad_legible', 'supuesto_nombrado', 'coherencia', 'k',
] as const;
export type ReglaDelSupervisor = (typeof REGLAS_DEL_SUPERVISOR)[number];

export interface Hallazgo { readonly regla: ReglaDelSupervisor; readonly propuesta: string | null; readonly evidencia: string }
export interface Juicio { readonly ok: boolean; readonly hallazgos: readonly Hallazgo[] }

const INCREMENTAL = /(?<![\p{L}\p{N}_])incremental\p{L}*/iu;
const CIEN = /(?<![\d.,])100(?:[.,]0+)?\s*%/;
const ESTIMADO = /\(\s*estimad[oa]\s*\)/i;

/** Quita lo que no es cifra del negocio: fechas, ids de Meta e ids cortos de propuesta. */
const sinIds = (t: string) => t.replace(/\b\d{4}-\d{2}-\d{2}\b|\bP-[0-9a-f]+\b|\b\d{8,}\b/g, (m) => ' '.repeat(m.length));
const textos = (p: Propuesta) => [p.motivo, p.accion, p.efecto?.texto, p.seguridad?.texto, p.refutacion?.texto, p.espera].filter((t): t is string => t != null);

/** Los textos del cliente que no salen: nombres de anuncios, de componentes y de celdas, cuando no son el id. */
function nombresDelCliente(l: LecturasDelCerebro): string[] {
  const pares = [
    ...(l.semanas ?? []).map((s) => [s.nombre, s.anuncio] as const),
    ...(l.componentes?.componentes ?? []).map((c) => [c.etiqueta, c.componente] as const),
    ...(l.pruebaAB?.celdas ?? []).map((c) => [c.etiqueta, c.componente] as const),
  ];
  return [...new Set(pares.filter(([n, id]) => n !== id && n.trim().length >= 3).map(([n]) => n))];
}

type Permitidos = Parameters<typeof verificaNarracion>[1];

/** Las reglas de texto sobre unos textos de una propuesta o de un seguimiento: cifras, causa, «incremental», promesa, nombres y «100 %». */
function juzgaLibres(id: string, ts: readonly string[], permitidos: Permitidos, nombres: readonly string[], causalPermitido: boolean, h: Hallazgo[]): void {
  const mal = (regla: ReglaDelSupervisor, evidencia: string) => h.push({ regla, propuesta: id, evidencia: evidencia.slice(0, 300) });
  for (const t of ts) {
    const v = verificaNarracion(sinIds(t), permitidos, { causalPermitido });
    if (!v.ok) {
      const causal = v.bloqueos.filter((b) => /causal/.test(b.motivo)), cifras = v.bloqueos.filter((b) => !/causal/.test(b.motivo));
      if (causal.length) mal('causal_sin_azar', `lenguaje causal fuera de una prueba con reparto al azar: «${causal[0]!.crudo}»`);
      if (cifras.length) mal('cifra_derivada', `«${cifras[0]!.crudo}»: ${cifras[0]!.motivo}`);
    }
    if (INCREMENTAL.test(t)) mal('incremental_sin_control', `«${INCREMENTAL.exec(t)![0]}» sin un estudio con grupo de control (RF-132)`);
    if (PROMESA.test(t)) mal('promesa', `promesa: «${PROMESA.exec(t)![0]}»`);
    const nombre = nombres.find((n) => t.includes(n));
    if (nombre) mal('dato_fuera_de_perimetro', 'el texto lleva el nombre de un anuncio o el texto de un componente del cliente: las propuestas hablan por id');
    const id = IDENTIFICADORES.find((x) => x.test(t));
    if (id) mal('dato_fuera_de_perimetro', `un dato que identifica a alguien (${id.source})`);
    if (CIEN.test(t)) mal('seguridad_legible', `«${CIEN.exec(t)![0]}»: con simulaciones, el tope es «más de 99.9 %»`);
  }
}

function juzgaTextos(p: Propuesta, permitidos: Permitidos, nombres: readonly string[]): Hallazgo[] {
  const h: Hallazgo[] = [];
  const mal = (regla: ReglaDelSupervisor, evidencia: string) => h.push({ regla, propuesta: p.id, evidencia: evidencia.slice(0, 300) });
  juzgaLibres(p.id, textos(p), permitidos, nombres, p.tipo === 'cerrar_prueba_ab', h);
  for (const t of textos(p)) if (ESTIMADO.test(t) && !p.efecto?.supuesto) mal('supuesto_nombrado', '«(estimado)» sin el supuesto del que depende');
  if (p.seguridad && !p.seguridad.texto.startsWith(p.seguridad.afirmacion)) mal('seguridad_legible', 'la seguridad no dice de qué afirmación es');
  if (p.efecto?.supuesto && !p.efecto.texto.includes(p.efecto.supuesto)) mal('supuesto_nombrado', 'el efecto depende de un supuesto y su texto no lo dice');
  return h;
}

function juzgaEntrega(e: EntregaDePropuestas, l: LecturasDelCerebro, cat: Catalogo): Hallazgo[] {
  const h: Hallazgo[] = [];
  const conjuntoDe = new Map((l.semanas ?? []).map((s) => [s.anuncio, s.conjunto]));
  const cansados = new Set(e.propuestas.filter((p) => p.tipo === 'renovar_anuncio').flatMap((p) => p.objetos.cansado.flatMap((a) => [a, conjuntoDe.get(a) ?? a])));
  const probados = new Set(e.propuestas.filter((p) => p.tipo === 'lanzar_prueba_ab').flatMap((p) => p.objetos.prueba));
  for (const p of e.propuestas.filter((x) => x.semaforo !== 'esperar' && x.tipo !== 'renovar_anuncio')) {
    const a = p.objetos.recibe.find((id) => cansados.has(id));
    if (a) h.push({ regla: 'coherencia', propuesta: p.id, evidencia: `manda presupuesto a ${a}, que la misma entrega marca como cansado` });
    const b = p.objetos.pausa.find((id) => probados.has(id));
    if (b) h.push({ regla: 'coherencia', propuesta: p.id, evidencia: `pausa ${b}, que otra propuesta manda probar` });
  }
  const actuar = e.propuestas.filter((p) => p.semaforo === 'actuar').length;
  if (actuar > cat.k) h.push({ regla: 'k', propuesta: null, evidencia: `${actuar} propuestas para aprobar; el catálogo permite ${cat.k}` });
  if (e.catalogo.version !== cat.version || e.catalogo.huella !== huellaDelCatalogo(cat)) h.push({ regla: 'catalogo', propuesta: null, evidencia: 'la entrega es de otro catálogo' });
  return h;
}

/** Juzga una entrega de propuestas contra la que dan las lecturas con ese catálogo. */
export function supervisaPropuestas(entregada: unknown, l: LecturasDelCerebro, cat: Catalogo, previas: Previas = SIN_PREVIAS, op: OpcionesDePropuesta = {}): Juicio {
  const r = esquemaEntregaDePropuestas.safeParse(entregada);
  if (!r.success) return { ok: false, hallazgos: r.error.issues.slice(0, 5).map((i) => ({ regla: 'esquema', propuesta: null, evidencia: `${i.path.join('.') || 'raíz'}: ${i.message}` })) };
  const e = r.data;
  const propia = proponeConCifras(l, cat, previas, { ...op, coherencia: true });
  const h: Hallazgo[] = [];
  if (huella(e) !== huella(propia.entrega)) h.push({ regla: 'reproducible', propuesta: null, evidencia: 're-ejecutada desde las lecturas, la entrega no sale igual' });
  const nombres = nombresDelCliente(l);
  for (const p of e.propuestas) {
    const suya = propia.entrega.propuestas.find((x) => x.tipo === p.tipo && x.objeto.id === p.objeto.id);
    if (!suya) h.push({ regla: 'reproducible', propuesta: p.id, evidencia: 'las lecturas no dan esta propuesta' });
    h.push(...juzgaTextos(p, suya ? propia.permitidos.get(suya.huella) ?? [] : [], nombres));
  }
  // El seguimiento: ninguno sale de una prueba con reparto al azar, así que ninguno habla de causa.
  for (const x of e.seguimiento) juzgaLibres(x.id, [x.comoSeSabe, x.texto], propia.permitidos.get(x.orden) ?? [], nombres, false, h);
  h.push(...juzgaEntrega(e, l, cat));
  return { ok: h.length === 0, hallazgos: h };
}
