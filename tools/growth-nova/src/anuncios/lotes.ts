/**
 * La carga de un lote del análisis de anuncios (PRP-024, fase 1): se lee al cargar, no al pedir. El export y el registro
 * se validan aquí con los lectores que ya existen. Un campo que el lector no declara (RF-123), una mezcla de
 * configuraciones de atribución (RF-102) o un campo de más en el registro de ventas (RF-104) detienen la carga. El lote
 * guarda lo que devuelven los lectores con sus
 * parámetros de lectura y el margen con su base: la skill solo recibe la referencia al lote, y nadie puede probar
 * márgenes ni lecturas al pedir hasta que salga el veredicto que quiere.
 *
 * Un rechazo lleva un código y no un dato: los mensajes de los lectores pueden traer fechas o nombres del cliente, y lo
 * que se imprime lo lee el agente del laboratorio (D-1). El mensaje completo viaja aparte, en `detalle`.
 */
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { CAMPOS_COMPONENTES, filasDe, leeComponentes, type FilaDeComponente } from '../creativos/componentes.js';
import { CAMPOS_CELDAS, CAMPOS_PRUEBA_AB, celdasDe, leePruebaAB } from '../creativos/estudio-ab.js';
import { CAMPOS_VENTAS_META, leeRegistro, leeVentasMeta, roasDeEquilibrio, type RegistroDeVentas, type VentasDeMeta } from '../creativos/conciliacion.js';
import { esquemaLecturaClinica, leeContactosDeMeta } from '../cerebro/clinica.js';
import { leeEmbudo, type Embudo } from '../cerebro/embudo.js';
import { CAMPOS_SEMANA_DE_ANUNCIO, leeSemanasDeAnuncio, type SemanaDeAnuncio } from '../cerebro/semanas.js';
import type { Ambito } from '../marca/inquilinos.js';
import { DIA_MS, PLAZO_MAXIMO_DIAS } from './plazos.js';
import { huellaDelMargen, type TipoDeLote } from './tipos.js';

export { esDelAnalisis, huellaDelMargen, TIPOS_DEL_ANALISIS, TIPOS_DEL_CEREBRO, type TipoDeLote, type TipoDelAnalisis } from './tipos.js';
const CON_REGISTRO: ReadonlySet<TipoDeLote> = new Set(['conciliacion', 'clinica']);

export type CodigoDeRechazo =
  | 'lectura-invalida' | 'json-invalido' | 'export-invalido' | 'atribucion-mezclada' | 'registro-invalido'
  | 'margen-invalido' | 'plazo-invalido' | 'control-inexistente' | 'falta-archivo' | 'campo-no-declarado'
  /** PRP-026: Meta respondió con otra versión que la pedida (la fijó al retirar la nuestra). Se revisa el glosario. */
  | 'version-servida-distinta';

export class LoteRechazado extends Error {
  readonly codigo: CodigoDeRechazo;
  /** El mensaje del lector, que puede llevar datos del cliente: va a la carpeta del inquilino, nunca a la pantalla. */
  readonly detalle: string;
  constructor(codigo: CodigoDeRechazo, detalle: string) {
    super(`lote rechazado: ${codigo}`);
    this.name = 'LoteRechazado';
    this.codigo = codigo;
    this.detalle = detalle;
  }
}

const opciones = { ausenteEsCero: z.boolean().default(false) };
export const esquemaLectura = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('componentes'), dimension: z.string().min(1), accion: z.string().min(1), ...opciones }),
  z.strictObject({ tipo: z.literal('prueba_ab'), accion: z.string().min(1), control: z.string().min(1).optional(), ...opciones }),
  z.strictObject({ tipo: z.literal('conciliacion'), accion: z.string().min(1), ...opciones }),
  z.strictObject({ tipo: z.literal('semanas'), acciones: z.array(z.string().min(1)).min(1), ...opciones }),
  esquemaLecturaClinica,
  z.strictObject({ tipo: z.literal('embudo') }),
]);
export type Lectura = z.output<typeof esquemaLectura>;

/** Lo que los lectores devolvieron, por tipo. Es lo único del cliente que el agente lee. */
export type DatosDelLote =
  | { readonly tipo: 'componentes'; readonly filas: readonly FilaDeComponente[] }
  | { readonly tipo: 'prueba_ab'; readonly filas: readonly FilaDeComponente[]; readonly porcentajes: Readonly<Record<string, number | null>> }
  | { readonly tipo: 'conciliacion'; readonly meta: VentasDeMeta }
  | { readonly tipo: 'semanas'; readonly filas: readonly SemanaDeAnuncio[] }
  | { readonly tipo: 'clinica'; readonly meta: VentasDeMeta }
  | { readonly tipo: 'embudo'; readonly embudo: Embudo };

export interface EntradaDeLote {
  readonly lectura: unknown;
  /** Los bytes del export tal como llegaron. En la prueba A/B es `{celdas, insights}`, como el CLI de creativos. */
  readonly export: Uint8Array;
  /** Solo en la conciliación y en la clínica: los bytes del registro de ventas, de tres columnas (RF-104). */
  readonly registro?: Uint8Array;
  /** Solo en la conciliación y en la clínica, y obligatorio (D-4): el margen como texto exacto, en (0, 1], y su base. */
  readonly margen?: string;
  readonly baseMargen?: string;
  /** D-3: sin valor por omisión. */
  readonly plazoDias: number;
  readonly cargadoPor: string;
  readonly ahora: Date;
}

export interface LoteListo {
  readonly lote: string;
  readonly tipo: TipoDeLote;
  readonly lectura: Lectura;
  readonly datos: DatosDelLote;
  readonly registro: RegistroDeVentas | null;
  readonly margen: string | null;
  readonly baseMargen: string | null;
  readonly llave: Uint8Array | null;
  readonly huellaExport: string;
  readonly huellaRegistro: string | null;
  readonly huellaMargen: string | null;
  readonly cargadoEn: string;
  readonly cargadoPor: string;
  readonly venceEn: string;
}

/** sha256 de los bytes tal como llegaron: el cliente la compara con `sha256sum`. */
export const huellaDeBytes = (b: Uint8Array): string => `sha256:${createHash('sha256').update(b).digest('hex')}`;


const MARGEN = /^(0\.\d*[1-9]\d*|1(\.0+)?)$/;

const json = (b: Uint8Array, que: string): unknown => {
  try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(b)); } catch (e) { throw new LoteRechazado('json-invalido', `${que}: ${(e as Error).message}`); }
};

const lee = <T>(codigo: CodigoDeRechazo, f: () => T): T => {
  try { return f(); } catch (e) {
    const m = (e as Error).message;
    throw new LoteRechazado(codigo === 'export-invalido' && /mezcla configuraciones de atribución/.test(m) ? 'atribucion-mezclada' : codigo, m);
  }
};

/**
 * RF-123: cada fila del export trae solo campos declarados, los que pide su consulta y los que lee su lector. Meta
 * devuelve los campos que se le piden, así que un export bajado con la consulta indicada pasa; uno con columnas de más
 * se rechaza entero, y se vuelve a bajar o el campo se declara aquí, con su prueba. Nada entra sin que se note.
 */
function camposDeMas(l: Lectura, exportado: unknown): string[] {
  const fuera = (filas: readonly Record<string, unknown>[], permitidos: readonly string[], donde: string) =>
    [...new Set(filas.flatMap((f) => Object.keys(f)))].filter((k) => !permitidos.includes(k)).map((k) => `${donde}${k}`);
  if (l.tipo === 'componentes') return fuera(filasDe(exportado), [...CAMPOS_COMPONENTES, l.dimension], '');
  if (l.tipo === 'conciliacion' || l.tipo === 'clinica') return fuera(filasDe(exportado), CAMPOS_VENTAS_META, '');
  if (l.tipo === 'semanas') return fuera(filasDe(exportado), CAMPOS_SEMANA_DE_ANUNCIO, '');
  if (l.tipo === 'embudo') return []; // su esquema es estricto: un campo de más ya lo rechaza la lectura
  const prueba = (exportado && typeof exportado === 'object' && !Array.isArray(exportado) ? exportado : {}) as Record<string, unknown>;
  return [
    ...Object.keys(prueba).filter((k) => k !== 'celdas' && k !== 'insights'),
    ...fuera(filasDe(prueba.celdas), ['id', 'ads', ...CAMPOS_CELDAS], 'celdas.'), // `id` lo agrega Meta; `ads`, el lector lo lee
    ...fuera(filasDe(prueba.insights), ['campaign_id', ...CAMPOS_PRUEBA_AB], 'insights.'), // una celda puede ser de campañas
  ].sort();
}

function datosDe(l: Lectura, exportado: unknown): DatosDelLote {
  const deMas = camposDeMas(l, exportado);
  if (deMas.length) throw new LoteRechazado('campo-no-declarado', `el export trae campos que su lector no declara (${deMas.join(', ')}): bájalo con la consulta indicada, o declara el campo en el lector con su prueba`);
  if (l.tipo === 'embudo') return { tipo: l.tipo, embudo: lee('export-invalido', () => leeEmbudo(exportado)) };
  const o = { ausenteEsCero: l.ausenteEsCero };
  if (l.tipo === 'componentes') return { tipo: l.tipo, filas: lee('export-invalido', () => leeComponentes(exportado, l.dimension, l.accion, o)) };
  if (l.tipo === 'conciliacion') return { tipo: l.tipo, meta: lee('export-invalido', () => leeVentasMeta(exportado, l.accion, o)) };
  if (l.tipo === 'semanas') return { tipo: l.tipo, filas: lee('export-invalido', () => leeSemanasDeAnuncio(exportado, l.acciones, o)) };
  if (l.tipo === 'clinica') return { tipo: l.tipo, meta: lee('export-invalido', () => leeContactosDeMeta(exportado, l.acciones, o)) };
  const prueba = exportado as { celdas?: unknown; insights?: unknown };
  const filas = lee('export-invalido', () => leePruebaAB({ celdas: prueba?.celdas, insights: prueba?.insights }, l.accion, o));
  const porcentajes = Object.fromEntries(lee('export-invalido', () => celdasDe(prueba?.celdas)).map((c) => [c.id, c.porcentaje]));
  if (l.control != null && !filas.some((f) => f.componente === l.control || f.etiqueta === l.control)) {
    throw new LoteRechazado('control-inexistente', `el control «${l.control}» no es una celda de la prueba`);
  }
  return { tipo: l.tipo, filas, porcentajes };
}

export function preparaLote(e: EntradaDeLote): LoteListo {
  const parsed = esquemaLectura.safeParse(e.lectura);
  if (!parsed.success) throw new LoteRechazado('lectura-invalida', parsed.error.issues.map((i) => `${i.path.join('.') || 'raíz'}: ${i.message}`).join('; '));
  const lectura = parsed.data;
  if (!Number.isInteger(e.plazoDias) || e.plazoDias < 1 || e.plazoDias > PLAZO_MAXIMO_DIAS) throw new LoteRechazado('plazo-invalido', `el plazo de retención (D-3) es un número entero de días, de 1 a ${PLAZO_MAXIMO_DIAS}, sin valor por omisión`);
  const datos = datosDe(lectura, json(e.export, 'export'));
  const concilia = CON_REGISTRO.has(lectura.tipo);
  if (concilia !== (e.registro != null)) throw new LoteRechazado('falta-archivo', concilia ? 'la conciliación y la clínica piden el registro de ventas' : 'solo la conciliación y la clínica llevan registro de ventas');
  const registro = e.registro ? lee('registro-invalido', () => leeRegistro(json(e.registro!, 'registro'))) : null;
  let llave: Uint8Array | null = null;
  if (concilia) {
    if (e.margen == null || !MARGEN.test(e.margen) || !e.baseMargen?.trim()) throw new LoteRechazado('margen-invalido', 'la conciliación y la clínica piden el margen de contribución en (0, 1], como texto, y su base (D-4)');
    lee('margen-invalido', () => roasDeEquilibrio(Number(e.margen)));
    llave = new Uint8Array(randomBytes(32));
  } else if (e.margen != null) {
    throw new LoteRechazado('margen-invalido', 'solo la conciliación y la clínica llevan margen');
  }
  return {
    lote: `lote-${randomUUID()}`, tipo: lectura.tipo, lectura, datos, registro,
    margen: concilia ? e.margen! : null, baseMargen: concilia ? e.baseMargen!.trim() : null, llave,
    huellaExport: huellaDeBytes(e.export), huellaRegistro: e.registro ? huellaDeBytes(e.registro) : null,
    huellaMargen: llave ? huellaDelMargen(e.margen!, llave) : null,
    cargadoEn: e.ahora.toISOString(), cargadoPor: e.cargadoPor, venceEn: new Date(e.ahora.getTime() + e.plazoDias * DIA_MS).toISOString(),
  };
}

/** Lo que el agente lee de un lote vivo. La llave del margen no sale nunca de la base. */
export interface LoteGuardado {
  readonly lote: string;
  readonly tipo: TipoDeLote;
  readonly lectura: Lectura;
  readonly datos: DatosDelLote;
  readonly registro: RegistroDeVentas | null;
  readonly margen: string | null;
  readonly baseMargen: string | null;
  readonly huellaExport: string;
  readonly huellaRegistro: string | null;
  readonly huellaMargen: string | null;
  readonly cargadoEn: string;
  readonly venceEn: string;
}

/** Lo único que el agente necesita del almacén: leer un lote vivo de su ámbito. Uno ajeno o borrado es `null`. */
export interface LectorDeLotes {
  lee(a: Ambito, lote: string): Promise<LoteGuardado | null>;
}
