/**
 * El registro de entregas del análisis de anuncios (PRP-024, fase 3): cada respuesta del agente deja anotado qué lote,
 * qué código, qué glosario, qué semilla y cuántas muestras la produjeron, y la huella de lo que salió. `verificaEntrega`
 * re-ejecuta el análisis desde el lote y compara: prueba que la cifra se reproduce con esas entradas, no que sea correcta.
 *
 * La versión no identifica el código (el kernel cambió el 2026-12-04 sin versión nueva), así que va la huella de los
 * archivos compilados que calculan, y la versión de Node, porque otro V8 puede cambiar un `Math.exp`.
 */
import { createHash, randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { rutaDesde } from '../comun/ruta.js';
import { analizaComponentes } from '../creativos/componentes.js';
import { analizaPruebaAB, CITAS_PRUEBA_AB } from '../creativos/estudio-ab.js';
import { CITAS_CONCILIACION, concilia } from '../creativos/conciliacion.js';
import { huella } from '../comun/huella.js';
import { CONTRATO_GROWTH_NOVA } from '../contrato.js';
import { glosarioDeLaEntrega, huellaDelGlosario } from './glosario.js';
import type { Ambito } from '../marca/inquilinos.js';
import type { LoteGuardado } from './lotes.js';
import { esDelAnalisis, huellaDelMargen, type TipoDeLote, type TipoDelAnalisis } from './tipos.js';
import { SALIDAS } from './salida.js';

/** Semilla y muestras fijas por versión del contrato: no son entrada de la skill. El registro las anota. */
export const SEMILLA_ANUNCIOS = 1;
export const MUESTRAS_ANUNCIOS = 4000;

export interface Ejecucion { readonly semilla: number; readonly muestras: number }
const FIJA: Ejecucion = { semilla: SEMILLA_ANUNCIOS, muestras: MUESTRAS_ANUNCIOS };

/** El tipo y la acción de un lote del análisis. Uno del cerebro (PRP-025) no tiene análisis propio: lo lee `propone`. */
function delAnalisis(l: LoteGuardado): { readonly tipo: TipoDelAnalisis; readonly accion: string } {
  if (!esDelAnalisis(l.tipo) || !('accion' in l.lectura)) throw new Error('el lote es del cerebro: no tiene análisis propio');
  return { tipo: l.tipo, accion: l.lectura.accion };
}

/** La salida cruda de un lote: el análisis que ya existe, con el alcance, las citas y el glosario de la entrega. */
export function salidaDelLote(l: LoteGuardado, x: Ejecucion = FIJA): Record<string, unknown> {
  const lec = l.lectura;
  const d = delAnalisis(l);
  const glosario = glosarioDeLaEntrega(d.tipo, d.accion);
  const { semilla, muestras } = x;
  if (l.datos.tipo === 'componentes' && lec.tipo === 'componentes') {
    return { tipo: l.tipo, ...analizaComponentes(l.datos.filas, { dimension: lec.dimension, accion: lec.accion, semilla, muestras }), glosario };
  }
  if (l.datos.tipo === 'prueba_ab' && lec.tipo === 'prueba_ab') {
    const a = analizaPruebaAB(l.datos.filas, { accion: lec.accion, semilla, muestras, control: lec.control, porcentajes: l.datos.porcentajes });
    return { tipo: l.tipo, ...a, citas: CITAS_PRUEBA_AB, glosario };
  }
  if (l.datos.tipo === 'conciliacion' && l.registro && l.margen != null) {
    return { tipo: l.tipo, ...concilia(l.datos.meta, l.registro, { margen: Number(l.margen), semilla, muestras }), citas: CITAS_CONCILIACION, glosario };
  }
  throw new Error('lote incompleto para su tipo');
}

/** La salida validada por su esquema estricto, o `null` si no cuadra: lo que no está en el esquema no sale. */
export function salidaValidada(l: LoteGuardado, x: Ejecucion = FIJA): Record<string, unknown> | null {
  if (!esDelAnalisis(l.tipo)) return null;
  const v = SALIDAS[l.tipo].safeParse(salidaDelLote(l, x));
  return v.success ? (v.data as Record<string, unknown>) : null;
}

export const DIST = rutaDesde(import.meta.url, '../');

/**
 * Los directorios compilados que calculan: el kernel, los análisis, la salida, la huella, el glosario de Meta y el
 * generador aleatorio del kernel (`crecimiento-demostrado`). Quedan fuera el contrato y la plataforma, que solo aportan
 * la versión, y la versión ya va aparte en cada entrega. `pruebas/anuncios-registro.ts` recorre los imports reales del
 * análisis y exige que cada archivo esté aquí o en esa lista de fuera (revisor fresco: faltaban el generador y `comun`).
 */
export const CODIGO_DEL_ANALISIS: readonly string[] = [
  join(DIST, 'bayes'), join(DIST, 'creativos'), join(DIST, 'anuncios'), join(DIST, 'comun'),
  rutaDesde(import.meta.url, '../../../glosario-meta/dist/'),
  rutaDesde(import.meta.url, '../../../crecimiento-demostrado/dist/'),
];

function archivosJs(raiz: string): string[] {
  return readdirSync(raiz, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith('.js'))
    .map((d) => join(d.parentPath, d.name));
}

/** La huella de los `.js` compilados de esos directorios, por ruta relativa y en orden: un byte cambiado la cambia. */
export function huellaDelCodigo(raices: readonly string[] = CODIGO_DEL_ANALISIS): string {
  const h = createHash('sha256');
  raices.forEach((raiz, i) => {
    for (const f of archivosJs(raiz).sort()) h.update(`${i}/${relative(raiz, f)}\0${createHash('sha256').update(readFileSync(f)).digest('hex')}\n`);
  });
  return `sha256:${h.digest('hex')}`;
}

/** Un lote que leyó una entrega de propuestas, con sus huellas (PRP-025, fase 4). */
export interface LoteDeEntrega {
  readonly lote: string;
  readonly tipo: TipoDeLote;
  readonly huellaExport: string;
  readonly huellaRegistro: string | null;
  readonly huellaMargen: string | null;
}

/** Una fila del registro de entregas: huellas y parámetros, sin una cifra ni un nombre del cliente. */
export interface Entrega {
  readonly entrega: string;
  readonly skill: string;
  readonly lote: string;
  readonly huellaExport: string;
  readonly huellaRegistro: string | null;
  readonly huellaMargen: string | null;
  readonly version: string;
  readonly huellaCodigo: string;
  readonly huellaGlosario: string;
  readonly node: string;
  readonly semilla: number;
  readonly muestras: number;
  readonly huellaResultado: string;
  readonly cuando: string;
  /** Solo en las de propuestas (PRP-025): la huella del catálogo, los lotes que leyó y las órdenes abiertas que leyó. */
  readonly huellaCatalogo: string | null;
  readonly lotes: readonly LoteDeEntrega[] | null;
  readonly ordenes: readonly string[] | null;
  /** Solo en las de propuestas: el lunes de la última semana de su export semanal. «La última entrega» es la de la semana más reciente. */
  readonly semana: string | null;
}

let codigoAlArrancar: string | null = null;
/** La huella del código se calcula una vez por proceso: el código no cambia mientras corre. */
const codigoActual = (): string => (codigoAlArrancar ??= huellaDelCodigo());

/** Lo que una entrega dice que se hizo con otro Node o con otro contrato: no impide coincidir. */
export function avisosDe(e: Entrega): string[] {
  return [
    ...(e.node !== process.version ? [`la entrega se hizo con Node ${e.node}; aquí corre ${process.version}`] : []),
    ...(e.version !== CONTRATO_GROWTH_NOVA.version ? [`la entrega es del contrato ${e.version}; este es el ${CONTRATO_GROWTH_NOVA.version}`] : []),
  ];
}

/** La entrega de una salida ya validada. */
export function anotacion(skill: string, l: LoteGuardado, salida: Record<string, unknown>, ahora = new Date()): Entrega {
  const d = delAnalisis(l);
  return {
    entrega: `entrega-${randomUUID()}`, skill, lote: l.lote,
    huellaExport: l.huellaExport, huellaRegistro: l.huellaRegistro, huellaMargen: l.huellaMargen,
    version: CONTRATO_GROWTH_NOVA.version, huellaCodigo: codigoActual(), huellaGlosario: huellaDelGlosario(d.tipo, d.accion),
    node: process.version, semilla: SEMILLA_ANUNCIOS, muestras: MUESTRAS_ANUNCIOS, huellaResultado: huella(salida), cuando: ahora.toISOString(),
    huellaCatalogo: null, lotes: null, ordenes: null, semana: null,
  };
}

export type Diferencia = 'lote' | 'export' | 'registro' | 'margen' | 'codigo' | 'glosario' | 'catalogo' | 'ordenes' | 'resultado' | 'esquema';
export interface Verificacion {
  readonly coincide: boolean;
  /** Qué no coincide. Vacío si coincide. */
  readonly diferencias: readonly Diferencia[];
  /** Lo que no impide coincidir pero conviene saber: otra versión de Node o del contrato. */
  readonly avisos: readonly string[];
}

export interface OpcionesDeVerificacion {
  /** La llave del lote, para comprobar la huella del margen. Solo la tiene el rol de carga. */
  readonly llave?: Uint8Array | null;
  /** En las de propuestas: la llave de cada lote, por su id. */
  readonly llaves?: ReadonlyMap<string, Uint8Array | null>;
  /** La huella del código contra la que se compara; por omisión, la de este proceso. */
  readonly codigo?: string;
}

/** Re-ejecuta la entrega desde su lote con su semilla y sus muestras, y compara cada huella. */
export function verificaEntrega(e: Entrega, l: LoteGuardado, o: OpcionesDeVerificacion = {}): Verificacion {
  const d: Diferencia[] = [];
  if (e.lote !== l.lote) d.push('lote');
  if (e.huellaExport !== l.huellaExport) d.push('export');
  if (e.huellaRegistro !== l.huellaRegistro) d.push('registro');
  const margenGuardado = e.huellaMargen !== l.huellaMargen;
  const margenRecalculado = o.llave != null && l.margen != null && huellaDelMargen(l.margen, o.llave) !== e.huellaMargen;
  if (margenGuardado || margenRecalculado) d.push('margen');
  if ((o.codigo ?? codigoActual()) !== e.huellaCodigo) d.push('codigo');
  const glosario = esDelAnalisis(l.tipo) ? huellaDelGlosario(delAnalisis(l).tipo, delAnalisis(l).accion) : null;
  if (glosario !== e.huellaGlosario) d.push('glosario');
  const salida = salidaValidada(l, { semilla: e.semilla, muestras: e.muestras });
  if (!salida) d.push('esquema');
  else if (huella(salida) !== e.huellaResultado) d.push('resultado');
  return { coincide: d.length === 0, diferencias: d, avisos: avisosDe(e) };
}

/** Donde se anota cada entrega: solo se agrega. Lo implementa el almacén con el rol del agente. */
export interface RegistroDeEntregas {
  anota(a: Ambito, e: Entrega): Promise<void>;
}

/** El tipo de lote de cada skill del análisis. */
export const TIPO_DE_SKILL: Readonly<Record<string, TipoDeLote>> = {
  'growth-nova.anuncios_componentes': 'componentes', 'growth-nova.anuncios_prueba_ab': 'prueba_ab', 'growth-nova.anuncios_conciliacion': 'conciliacion',
};
