/**
 * PRP-026, fase 1: lo único que se le puede pedir a Meta, derivado de lo que los lectores ya declaran.
 *
 * Ninguna consulta se escribe aquí a mano: cada petición sale de su `consulta*()` y su `fields` es su `CAMPOS_*`, así que
 * lo que el lector rechazaría (RF-123) no se puede pedir, y si mañana el lector pide una columna nueva, la petición la
 * pide sola. La versión de la API va fijada y es la que el glosario registra para los campos que se piden. El periodo va
 * siempre explícito (`time_range`): sin él, Meta usa uno por omisión.
 *
 * Lista cerrada de rutas: los Insights de una cuenta y de un conjunto, las celdas de un estudio, `/me/permissions` y
 * `/me/adaccounts`. Nada más, y nada que escriba.
 */
import { consultaSemanalPorAnuncio, CAMPOS_SEMANA_DE_ANUNCIO } from '../cerebro/semanas.js';
import { consultaDeComponente, CAMPOS_COMPONENTES } from '../creativos/componentes.js';
import { consultaDeVentasMeta, CAMPOS_VENTAS_META } from '../creativos/conciliacion.js';
import { consultaDePruebaAB, CAMPOS_CELDAS, CAMPOS_PRUEBA_AB } from '../creativos/estudio-ab.js';
import { huella } from '../comun/huella.js';

/** La versión de la Graph API: la que el glosario registra en `vigencia.versionApi` de los campos que se piden. */
export const VERSION_API = 'v27.0' as const;
/** El único host real. En pruebas y en el laboratorio, además, `http://127.0.0.1:<puerto>` (el Meta simulado). */
export const HOST_META = 'https://graph.facebook.com' as const;

/** Lo que se le pregunta a `/me/adaccounts`: solo el id de cada cuenta. */
export const CAMPOS_CUENTAS = ['id'] as const;

/** Los `fields` que se pueden pedir, uno por consulta declarada. Un `fields` que no sea exactamente uno de estos se rechaza. */
export const FIELDS_PERMITIDOS: ReadonlySet<string> = new Set([
  CAMPOS_SEMANA_DE_ANUNCIO.join(','), CAMPOS_COMPONENTES.join(','), CAMPOS_VENTAS_META.join(','),
  CAMPOS_PRUEBA_AB.join(','), CAMPOS_CELDAS.join(','), CAMPOS_CUENTAS.join(','),
]);

/** Los parámetros que una petición puede llevar. El token y la prueba los pone el cliente, nunca una consulta. */
export const PARAMETROS_PERMITIDOS: ReadonlySet<string> = new Set(['fields', 'level', 'time_increment', 'time_range', 'breakdowns', 'limit', 'after']);

const v = VERSION_API.replace('.', '\\.');
/** Las rutas de la lista cerrada, con la versión dentro: una ruta sin versión no está en la lista. */
export const RUTAS_PERMITIDAS: readonly RegExp[] = [
  new RegExp(`^/${v}/act_\\d+/insights$`),
  new RegExp(`^/${v}/\\d+/insights$`),
  new RegExp(`^/${v}/\\d+/cells$`),
  new RegExp(`^/${v}/me/permissions$`),
  new RegExp(`^/${v}/me/adaccounts$`),
];

export const rutaPermitida = (ruta: string): boolean => RUTAS_PERMITIDAS.some((r) => r.test(ruta));

/** Los tipos de lote que vienen de Meta. El embudo no: lo arma la clínica. */
export const TIPOS_TRAIBLES = ['semanas', 'clinica', 'conciliacion', 'componentes', 'prueba_ab'] as const;
export type TipoTraible = (typeof TIPOS_TRAIBLES)[number];

export interface Periodo { readonly desde: string; readonly hasta: string }

/** Una petición a Meta: la ruta (sin versión) y sus parámetros, todos texto. La arma este módulo, no quien la usa. */
export interface PeticionDeMeta {
  readonly que: string;
  readonly ruta: string;
  readonly parametros: Readonly<Record<string, string>>;
}

export class ConsultaInvalida extends Error {
  constructor(m: string) {
    super(m);
    this.name = 'ConsultaInvalida';
  }
}

const CUENTA = /^act_\d+$/;
const ID = /^\d+$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function fecha(f: string, que: string): number {
  // Una fecha sola se lee en UTC. Sin hora pegada: `verify:gobernanza` la leería como identificador de caso.
  const t = FECHA.test(f) ? Date.parse(f) : NaN;
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== f) throw new ConsultaInvalida(`${que} no es una fecha AAAA-MM-DD`);
  return t;
}

/** El periodo, explícito y en orden. Con semanas, de lunes a domingo: el lector solo acepta semanas exactas. */
export function periodoDe(p: Periodo, semanas = false): Periodo {
  const d = fecha(p.desde, '--desde'), h = fecha(p.hasta, '--hasta');
  if (d > h) throw new ConsultaInvalida('--desde va después de --hasta');
  if (semanas && (new Date(d).getUTCDay() !== 1 || new Date(h).getUTCDay() !== 0)) {
    throw new ConsultaInvalida('con semanas, --desde es un lunes y --hasta un domingo: Meta cuenta las semanas desde el inicio del periodo');
  }
  return { desde: p.desde, hasta: p.hasta };
}

const textos = (o: Readonly<Record<string, string | number | undefined>>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).filter(([, x]) => x !== undefined).map(([k, x]) => [k, String(x)]));
const rango = (p: Periodo) => JSON.stringify({ since: p.desde, until: p.hasta });

function cuentaDe(c: string | undefined): string {
  if (!c || !CUENTA.test(c)) throw new ConsultaInvalida('la cuenta va como act_<número>');
  return c;
}
function idDe(x: string | undefined, que: string): string {
  if (!x || !ID.test(x)) throw new ConsultaInvalida(`${que} va como un número`);
  return x;
}

/** Lo que hay que pedir para un tipo de lote. La prueba A/B empieza por las celdas; sus conjuntos, con `insightsDeConjunto`. */
export interface OpcionesDePeticion {
  readonly periodo: Periodo;
  readonly cuenta?: string;
  readonly estudio?: string;
  readonly dimension?: string;
}

export function peticionesDe(tipo: TipoTraible, o: OpcionesDePeticion): PeticionDeMeta[] {
  if (tipo === 'semanas') {
    const p = periodoDe(o.periodo, true), c = consultaSemanalPorAnuncio()[0]!;
    return [{ que: c.que, ruta: c.get.replace('<AD_ACCOUNT_ID>', cuentaDe(o.cuenta)), parametros: { ...textos(c.parametros), time_range: rango(p) } }];
  }
  if (tipo === 'clinica' || tipo === 'conciliacion') {
    const p = periodoDe(o.periodo), c = consultaDeVentasMeta()[0]!;
    return [{ que: c.que, ruta: c.get.replace('<AD_ACCOUNT_ID>', cuentaDe(o.cuenta)), parametros: { ...textos(c.parametros), time_range: rango(p) } }];
  }
  if (tipo === 'componentes') {
    if (!o.dimension) throw new ConsultaInvalida('los componentes piden --dimension');
    const p = periodoDe(o.periodo), c = consultaDeComponente(o.dimension, 'ad');
    return [{ que: `los Insights diarios de cada anuncio desglosados por ${o.dimension}`, ruta: `/${cuentaDe(o.cuenta)}/insights`, parametros: { ...textos(c.parametros), time_range: rango(p) } }];
  }
  periodoDe(o.periodo);
  const celdas = consultaDePruebaAB()[0]!;
  return [{ que: celdas.que, ruta: celdas.get.replace('<AD_STUDY_ID>', idDe(o.estudio, '--estudio')), parametros: textos(celdas.parametros) }];
}

/** Los Insights de un conjunto de una celda de la prueba A/B, con el periodo de la prueba. */
export function insightsDeConjunto(conjunto: string, periodo: Periodo): PeticionDeMeta {
  const c = consultaDePruebaAB()[1]!;
  return { que: c.que, ruta: c.get.replace('<AD_SET_ID>', idDe(conjunto, 'el conjunto')), parametros: { ...textos(c.parametros), time_range: rango(periodoDe(periodo)) } };
}

export const PERMISOS: PeticionDeMeta = { que: 'los permisos que concedió el token', ruta: '/me/permissions', parametros: {} };
export const CUENTAS: PeticionDeMeta = { que: 'las cuentas que alcanza el token', ruta: '/me/adaccounts', parametros: { fields: CAMPOS_CUENTAS.join(',') } };

/**
 * La huella de la consulta canónica: versión, ruta con los ids cambiados por su clase, y parámetros con el periodo. No
 * lleva el id de la cuenta: dos cuentas con la misma consulta dan la misma huella, y la huella no dice qué cuenta es.
 */
export function huellaDeConsulta(p: PeticionDeMeta): string {
  const ruta = p.ruta.replace(/act_\d+/, '<AD_ACCOUNT_ID>').replace(/^\/\d+\//, '/<ID>/');
  return huella({ version: VERSION_API, ruta, parametros: p.parametros });
}
