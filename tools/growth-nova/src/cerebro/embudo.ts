/**
 * El embudo de la clínica (PRP-025, fase 1, pregunta 1): por semana y por campaña, cuántas citas se agendaron, cuántas
 * personas llegaron, cuántas empezaron tratamiento, lo que se cobró y cuántas dijeron en recepción que llegaron por el
 * anuncio. Solo totales: la clínica cuenta por campaña en su sistema y aquí no entra ningún paciente, teléfono ni
 * tratamiento. Los que no vienen de una campaña van en una fila sin campaña.
 *
 * Es un lote aparte del registro de RF-104 y tiene que cuadrar con él: por semana, los inicios del embudo son los
 * pacientes nuevos del registro y lo cobrado es su total.
 *
 * Con el export semanal por anuncio da el embudo del clic al sillón y los números del prototipo: costo por cita
 * agendada, asistencia, costo por paciente nuevo e ingreso por cada peso. El ingreso no es ganancia: la ganancia pide el
 * margen (D-4), y lo concluyente lo da la lectura de la clínica.
 */
import { z } from 'zod';
import { actualizaBeta, intervalo, media, PRIOR_TASA_DEBIL, type Beta } from '../bayes/distribuciones.js';
import { lunesDe, type RegistroDeVentas } from '../creativos/conciliacion.js';
import type { SemanaDeAnuncio } from './semanas.js';

const FECHA = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'fecha AAAA-MM-DD');
const ENTERO = z.number().int().nonnegative();

export const esquemaDeEmbudo = z.strictObject({
  desde: FECHA,
  hasta: FECHA,
  filas: z.array(z.strictObject({
    semana: FECHA,
    /** El id de la campaña en Meta, o `null` para los pacientes que no vienen de una campaña. */
    campana: z.string().min(1).nullable(),
    agendadas: ENTERO, llegaron: ENTERO, iniciaron: ENTERO,
    cobrado: z.number().nonnegative(),
    dijeronAnuncio: ENTERO,
  })),
  /** La meta de asistencia de la clínica, por escrito y con su base. Sin ella no se propone mejorar la asistencia. */
  metaAsistencia: z.strictObject({ valor: z.number().gt(0).lte(1), base: z.string().min(1) }).optional(),
}).superRefine((e, ctx) => {
  const mal = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message });
  if (e.desde > e.hasta) mal(['desde'], 'desde va antes que hasta');
  const vistas = new Set<string>();
  e.filas.forEach((f, i) => {
    if (lunesDe(f.semana) !== f.semana) mal(['filas', i, 'semana'], 'la semana se nombra por su lunes');
    else if (f.semana < lunesDe(e.desde) || f.semana > e.hasta) mal(['filas', i, 'semana'], 'semana fuera del periodo');
    if (f.llegaron > f.agendadas) mal(['filas', i, 'llegaron'], 'llegaron más de las que agendaron');
    if (f.iniciaron > f.llegaron) mal(['filas', i, 'iniciaron'], 'iniciaron más de los que llegaron');
    if (f.dijeronAnuncio > f.llegaron) mal(['filas', i, 'dijeronAnuncio'], 'lo dijeron más de los que llegaron');
    const k = `${f.semana}|${f.campana ?? ''}`;
    if (vistas.has(k)) mal(['filas', i], 'semana y campaña repetidas');
    vistas.add(k);
  });
});
export type Embudo = z.output<typeof esquemaDeEmbudo>;

export function leeEmbudo(x: unknown): Embudo {
  const r = esquemaDeEmbudo.safeParse(x);
  if (!r.success) throw new Error(`el embudo de la clínica no es válido: ${r.error.issues.map((i) => `${i.path.join('.') || 'raíz'}: ${i.message}`).join('; ')}`);
  return r.data;
}

export interface DiferenciaDeCuadre { readonly semana: string; readonly iniciaron: number; readonly pedidos: number; readonly cobrado: number; readonly total: number }

/** Las semanas en que el embudo no cuadra con el registro de RF-104 (vacío: cuadra). Otro periodo no cuadra nunca. */
export function cuadraConRegistro(e: Embudo, r: RegistroDeVentas): { readonly cuadra: boolean; readonly periodo: boolean; readonly diferencias: readonly DiferenciaDeCuadre[] } {
  const semanas = new Map<string, { iniciaron: number; pedidos: number; cobrado: number; total: number }>();
  const de = (s: string) => { if (!semanas.has(s)) semanas.set(s, { iniciaron: 0, pedidos: 0, cobrado: 0, total: 0 }); return semanas.get(s)!; };
  for (const f of e.filas) { const s = de(f.semana); s.iniciaron += f.iniciaron; s.cobrado += f.cobrado; }
  for (const v of r.ventas) { const s = de(lunesDe(v.fecha)); s.pedidos += v.pedidos; s.total += v.total; }
  const diferencias = [...semanas.entries()].sort(([a], [b]) => a.localeCompare(b))
    .filter(([, s]) => s.iniciaron !== s.pedidos || Math.abs(s.cobrado - s.total) > 0.005)
    .map(([semana, s]) => ({ semana, ...s }));
  const periodo = e.desde === r.desde && e.hasta === r.hasta;
  return { cuadra: periodo && !diferencias.length, periodo, diferencias };
}

export interface Proporcion { readonly media: number; readonly intervalo: readonly [number, number]; readonly de: number; readonly sobre: number }

/** Una etapa del embudo sobre la anterior: posterior Beta con el prior débil del kernel, intervalo del 90 %. */
export function proporcion(de: number, sobre: number): Proporcion | null {
  if (!sobre || de > sobre) return null;
  const post: Beta = actualizaBeta(PRIOR_TASA_DEBIL.distribucion as Beta, de, sobre - de);
  return { media: media(post), intervalo: intervalo(post, 0.9), de, sobre };
}

export interface EmbudoDeCampana {
  /** El id de la campaña, `null` para lo que no viene de una campaña, o «anuncios» para la suma de las campañas. */
  readonly campana: string | null;
  readonly gasto: number;
  readonly clicsUnicos: number | null;
  readonly contactos: number | null;
  readonly agendadas: number;
  readonly llegaron: number;
  readonly iniciaron: number;
  readonly cobrado: number;
  readonly dijeronAnuncio: number;
  readonly costoPorCita: number | null;
  readonly asistencia: Proporcion | null;
  readonly costoPorPaciente: number | null;
  readonly ingresoPorPeso: number | null;
  readonly parteQueDijoAnuncio: Proporcion | null;
}

const razon = (a: number | null, b: number | null) => (a == null || b == null || b === 0 ? null : a / b);
const sumaONull = (xs: readonly (number | null)[]) => (xs.some((x) => x == null) ? null : xs.reduce<number>((s, x) => s + x!, 0));

function campana(id: string | null, filas: readonly Embudo['filas'][number][], anuncios: readonly SemanaDeAnuncio[]): EmbudoDeCampana {
  const suma = (k: 'agendadas' | 'llegaron' | 'iniciaron' | 'cobrado' | 'dijeronAnuncio') => filas.reduce((s, f) => s + f[k], 0);
  const gasto = anuncios.reduce((s, a) => s + a.gasto, 0);
  const agendadas = suma('agendadas'), llegaron = suma('llegaron'), iniciaron = suma('iniciaron'), cobrado = Math.round(suma('cobrado') * 100) / 100, dijeronAnuncio = suma('dijeronAnuncio');
  const conGasto = id !== null;
  return {
    campana: id, gasto, clicsUnicos: conGasto ? sumaONull(anuncios.map((a) => a.clicsUnicos)) : null, contactos: conGasto ? sumaONull(anuncios.map((a) => a.contactos)) : null,
    agendadas, llegaron, iniciaron, cobrado, dijeronAnuncio,
    costoPorCita: conGasto ? razon(gasto, agendadas) : null, asistencia: proporcion(llegaron, agendadas),
    costoPorPaciente: conGasto ? razon(gasto, iniciaron) : null, ingresoPorPeso: conGasto ? razon(cobrado, gasto) : null,
    parteQueDijoAnuncio: proporcion(dijeronAnuncio, llegaron),
  };
}

/**
 * El embudo de las semanas `desde`…`hasta` (lunes, inclusive): cada campaña, la suma de las campañas («anuncios») y lo
 * que no viene de una campaña. El gasto y los clics salen del export semanal por anuncio; lo demás, del embudo.
 */
export function resumeEmbudo(e: Embudo, anuncios: readonly SemanaDeAnuncio[], ventana: { desde: string; hasta: string }) {
  const dentro = (s: string) => s >= ventana.desde && s <= ventana.hasta;
  const filas = e.filas.filter((f) => dentro(f.semana));
  const semanas = anuncios.filter((a) => dentro(a.semana));
  const ids = [...new Set([...filas.map((f) => f.campana).filter((c): c is string => c !== null), ...semanas.map((a) => a.campana)])].sort();
  const campanas = ids.map((id) => campana(id, filas.filter((f) => f.campana === id), semanas.filter((a) => a.campana === id)));
  return {
    ventana,
    campanas,
    deAnuncios: { ...campana('anuncios', filas.filter((f) => f.campana !== null), semanas) },
    sinCampana: campana(null, filas.filter((f) => f.campana === null), []),
    metaAsistencia: e.metaAsistencia ?? null,
  };
}
export type ResumenDeEmbudo = ReturnType<typeof resumeEmbudo>;
