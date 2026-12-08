/**
 * La entrega de propuestas desde los lotes del workspace (PRP-025, fase 4). La skill recibe solo referencias a lotes:
 * el export semanal por anuncio (sin él no hay propuestas) y, si los hay, la clínica, el embudo, el desglose por
 * componente y la prueba A/B, uno por tipo. Con eso y con las órdenes abiertas arma las lecturas del cerebro, propone con
 * el catálogo y deja la entrega en el registro con la huella del catálogo, los lotes y las órdenes que leyó.
 *
 * `verificaPropuestas` re-deriva desde los mismos lotes, las mismas órdenes y el catálogo de hoy: otro catálogo da «no
 * coincide». Como en el análisis, prueba que la entrega se reproduce, no que las propuestas sean buenas.
 */
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { analizaComponentes } from '../creativos/componentes.js';
import { analizaPruebaAB } from '../creativos/estudio-ab.js';
import { huella } from '../comun/huella.js';
import { CONTRATO_GROWTH_NOVA } from '../contrato.js';
import { huellaDelCatalogo, type Catalogo } from '../cerebro/catalogo.js';
import { leeClinica } from '../cerebro/clinica.js';
import { cuadraConRegistro } from '../cerebro/embudo.js';
import { ordenAbiertaDe } from '../cerebro/orden.js';
import { proponeConCifras, type Previas, type Propuestas } from '../cerebro/propone.js';
import type { LecturasDelCerebro } from '../cerebro/reglas.js';
import type { EntregaDePropuestas } from '../cerebro/salida.js';
import { TERMINOS_CLINICA, TERMINOS_EMBUDO, TERMINOS_SEMANA_DE_ANUNCIO } from '../cerebro/terminos.js';
import type { Ambito } from '../marca/inquilinos.js';
import {
  avisosDe, CODIGO_DEL_ANALISIS, DIST, huellaDelCodigo, MUESTRAS_ANUNCIOS, SEMILLA_ANUNCIOS,
  type Diferencia, type Ejecucion, type Entrega, type LoteDeEntrega, type OpcionesDeVerificacion, type Verificacion,
} from './entrega.js';
import { glosarioDeTerminos } from './glosario.js';
import { huellaDelMargen, type LoteGuardado, type TipoDeLote } from './lotes.js';

export const SKILL_PROPUESTAS = 'growth-nova.anuncios_propuestas';

/** Los lotes que lee el cerebro, en el orden en que la entrega los anota. La conciliación no: la clínica la envuelve. */
export const LOTES_DE_PROPUESTAS = ['semanas', 'clinica', 'embudo', 'componentes', 'prueba_ab'] as const satisfies readonly TipoDeLote[];
export type LoteDePropuestas = (typeof LOTES_DE_PROPUESTAS)[number];

/** Lo que el agente lee del almacén para proponer: varios lotes vivos de su ámbito y las órdenes abiertas. */
export interface LectorDePropuestas {
  /** Los lotes vivos de esos ids en el ámbito. Uno ajeno, borrado o que no existe, sencillamente no está. */
  leeVarios(a: Ambito, lotes: readonly string[]): Promise<LoteGuardado[]>;
  /** Las órdenes vigentes y no anuladas del ámbito, con su contenido, por id. */
  ordenesAbiertas(a: Ambito, ahora: Date): Promise<{ readonly orden: string; readonly contenido: string }[]>;
}

const FIJA: Ejecucion = { semilla: SEMILLA_ANUNCIOS, muestras: MUESTRAS_ANUNCIOS };

/** Por qué unos lotes no dan una entrega de propuestas. */
export type MotivoDeLotes = 'no-existe' | 'repetido' | 'sin-semanas';

/** Los lotes por tipo, o el motivo: uno que no es del cerebro es como uno que no existe; dos del mismo tipo, no. */
export function lotesPorTipo(lotes: readonly LoteGuardado[]): Partial<Record<LoteDePropuestas, LoteGuardado>> | MotivoDeLotes {
  const porTipo: Partial<Record<LoteDePropuestas, LoteGuardado>> = {};
  for (const l of lotes) {
    if (!(LOTES_DE_PROPUESTAS as readonly string[]).includes(l.tipo)) return 'no-existe';
    const t = l.tipo as LoteDePropuestas;
    if (porTipo[t]) return 'repetido';
    porTipo[t] = l;
  }
  return porTipo.semanas ? porTipo : 'sin-semanas';
}

/**
 * Las lecturas del cerebro desde los lotes. La semana que cierra la entrega es la última del export semanal: la
 * clínica y el embudo se leen enteros, y la ventana de cada regla la pone el catálogo.
 */
export function lecturasDeLotes(lotes: Partial<Record<LoteDePropuestas, LoteGuardado>>, x: Ejecucion = FIJA): LecturasDelCerebro {
  const { semanas, clinica, embudo, componentes, prueba_ab: ab } = lotes;
  if (semanas?.datos.tipo !== 'semanas') throw new Error('sin el lote semanal por anuncio no hay propuestas');
  const filas = semanas.datos.filas;
  if (!filas.length) throw new Error('el lote semanal no trae semanas');
  const { semilla, muestras } = x;
  const lc = clinica?.datos.tipo === 'clinica' && clinica.lectura.tipo === 'clinica' && clinica.registro && clinica.margen != null
    ? { lectura: leeClinica(clinica.datos.meta, clinica.registro, clinica.lectura, { margen: Number(clinica.margen), semilla, muestras }), registro: clinica.registro }
    : null;
  if (clinica && !lc) throw new Error('lote de clínica incompleto');
  const e = embudo?.datos.tipo === 'embudo' ? embudo.datos.embudo : null;
  const comp = componentes?.datos.tipo === 'componentes' && componentes.lectura.tipo === 'componentes'
    ? analizaComponentes(componentes.datos.filas, { dimension: componentes.lectura.dimension, accion: componentes.lectura.accion, semilla, muestras }) : null;
  const prueba = ab?.datos.tipo === 'prueba_ab' && ab.lectura.tipo === 'prueba_ab'
    ? analizaPruebaAB(ab.datos.filas, { accion: ab.lectura.accion, semilla, muestras, control: ab.lectura.control, porcentajes: ab.datos.porcentajes }) : null;
  return {
    hasta: filas.reduce((m, f) => (f.semana > m ? f.semana : m), filas[0]!.semana),
    semanas: filas, clinica: lc?.lectura ?? null, embudo: e, embudoCuadra: e && lc ? cuadraConRegistro(e, lc.registro).cuadra : null,
    componentes: comp, pruebaAB: prueba,
  };
}

/** Las previas de unas órdenes guardadas: lo que ya se sigue no se vuelve a proponer. */
export const previasDe = (ordenes: readonly { readonly contenido: string }[]): Previas => ({ ordenesAbiertas: ordenes.map((o) => ordenAbiertaDe(o.contenido)) });

/** Las propuestas de esos lotes con esas órdenes y ese catálogo, con la semilla y las muestras fijas del contrato. */
export function propuestasDeLotes(lotes: Partial<Record<LoteDePropuestas, LoteGuardado>>, previas: Previas, cat: Catalogo, x: Ejecucion = FIJA): Propuestas & { readonly lecturas: LecturasDelCerebro } {
  const lecturas = lecturasDeLotes(lotes, x);
  return { ...proponeConCifras(lecturas, cat, previas, x), lecturas };
}

/**
 * Lo que calcula una entrega de propuestas, además del análisis: el cerebro y los patrones del supervisor. La huella va
 * aparte de la del análisis, para que un cambio en el cerebro no deje «no coincide» en las entregas del PRP-024.
 */
export const CODIGO_DE_PROPUESTAS: readonly string[] = [...CODIGO_DEL_ANALISIS, join(DIST, 'cerebro'), join(DIST, 'supervisor')];
let codigoAlArrancar: string | null = null;
const codigoActual = (): string => (codigoAlArrancar ??= huellaDelCodigo(CODIGO_DE_PROPUESTAS));

/** La huella de los términos del cerebro, resueltos contra el glosario: si una definición cambia, cambia la entrega. */
export const huellaDelGlosarioDelCerebro = (): string => huella(glosarioDeTerminos([...TERMINOS_SEMANA_DE_ANUNCIO, ...TERMINOS_CLINICA, ...TERMINOS_EMBUDO]));

const loteDeEntrega = (l: LoteGuardado): LoteDeEntrega => ({ lote: l.lote, tipo: l.tipo, huellaExport: l.huellaExport, huellaRegistro: l.huellaRegistro, huellaMargen: l.huellaMargen });
const enOrden = (lotes: Partial<Record<LoteDePropuestas, LoteGuardado>>) => LOTES_DE_PROPUESTAS.map((t) => lotes[t]).filter((l): l is LoteGuardado => l != null);

/** La fila del registro de una entrega de propuestas: el lote ancla es el semanal; los demás van en `lotes`. */
export function anotacionDePropuestas(lotes: Partial<Record<LoteDePropuestas, LoteGuardado>>, ordenes: readonly string[], cat: Catalogo, salida: unknown, ahora = new Date()): Entrega {
  const semanas = lotes.semanas!;
  const filas = semanas.datos.tipo === 'semanas' ? semanas.datos.filas : [];
  return {
    entrega: `entrega-${randomUUID()}`, skill: SKILL_PROPUESTAS, lote: semanas.lote,
    huellaExport: semanas.huellaExport, huellaRegistro: null, huellaMargen: null,
    version: CONTRATO_GROWTH_NOVA.version, huellaCodigo: codigoActual(), huellaGlosario: huellaDelGlosarioDelCerebro(),
    node: process.version, semilla: SEMILLA_ANUNCIOS, muestras: MUESTRAS_ANUNCIOS, huellaResultado: huella(salida), cuando: ahora.toISOString(),
    huellaCatalogo: huellaDelCatalogo(cat), lotes: enOrden(lotes).map(loteDeEntrega), ordenes: [...ordenes].sort(),
    semana: filas.reduce<string | null>((m, f) => (m == null || f.semana > m ? f.semana : m), null),
  };
}

/** Las diferencias de los lotes: el que falta (borrado o ajeno) y, de los que están, export, registro y margen. Los vivos se leen por los ids de la entrega, así que no hay de más. */
function diferenciasDeLotes(e: Entrega, vivos: readonly LoteGuardado[], llaves: ReadonlyMap<string, Uint8Array | null>): Diferencia[] {
  const d = new Set<Diferencia>();
  for (const x of e.lotes ?? []) {
    const l = vivos.find((v) => v.lote === x.lote);
    if (!l || l.tipo !== x.tipo) { d.add('lote'); continue; }
    if (l.huellaExport !== x.huellaExport) d.add('export');
    if (l.huellaRegistro !== x.huellaRegistro) d.add('registro');
    const llave = llaves.get(l.lote);
    if (l.huellaMargen !== x.huellaMargen || (llave != null && l.margen != null && huellaDelMargen(l.margen, llave) !== x.huellaMargen)) d.add('margen');
  }
  return [...d];
}

/** Una entrega de propuestas re-ejecutada: si coincide, sus propuestas; si no, `null` y por qué. */
export interface Reproduccion {
  readonly verificacion: Verificacion;
  readonly propuestas: EntregaDePropuestas | null;
}

/**
 * Re-ejecuta una entrega de propuestas: con sus lotes, con las órdenes que leyó (por id) y con el catálogo dado, que es
 * el del repo. Una orden que ya no está, o que se vació con su lote, deja la entrega sin reproducir: «ordenes». Decidir
 * re-deriva así la última entrega: las propuestas no se guardan, y lo que no se reproduce no se decide.
 */
export function reproducePropuestas(
  e: Entrega, vivos: readonly LoteGuardado[], ordenes: readonly { readonly orden: string; readonly contenido: string | null }[], cat: Catalogo,
  o: OpcionesDeVerificacion = {},
): Reproduccion {
  const d: Diferencia[] = diferenciasDeLotes(e, vivos, o.llaves ?? new Map());
  if ((o.codigo ?? codigoActual()) !== e.huellaCodigo) d.push('codigo');
  if (huellaDelGlosarioDelCerebro() !== e.huellaGlosario) d.push('glosario');
  if (huellaDelCatalogo(cat) !== e.huellaCatalogo) d.push('catalogo');
  const leidas = (e.ordenes ?? []).map((id) => ordenes.find((x) => x.orden === id)?.contenido ?? null);
  if (leidas.some((c) => c == null)) d.push('ordenes');
  let propuestas: EntregaDePropuestas | null = null;
  if (!d.includes('lote') && !d.includes('ordenes')) {
    const porTipo = lotesPorTipo(vivos);
    try {
      if (typeof porTipo === 'string') throw new Error(porTipo);
      const p = propuestasDeLotes(porTipo, previasDe(leidas.map((c) => ({ contenido: c! }))), cat, { semilla: e.semilla, muestras: e.muestras });
      if (huella(p.entrega) !== e.huellaResultado) d.push('resultado');
      else propuestas = p.entrega;
    } catch {
      d.push('esquema');
    }
  }
  return { verificacion: { coincide: d.length === 0, diferencias: d, avisos: avisosDe(e) }, propuestas: d.length === 0 ? propuestas : null };
}

/** `verifica` de una entrega de propuestas: si se reproduce, y si no, por qué. */
export const verificaPropuestas = (...x: Parameters<typeof reproducePropuestas>): Verificacion => reproducePropuestas(...x).verificacion;
